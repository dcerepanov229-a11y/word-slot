import words from '../dist/words.json' with {type:'json'};
import {draw} from '../dist/game.mjs';
import {verifyTelegram} from './auth.mjs';
async function stateFor(db,id){
 const {results}=await db.prepare('SELECT word_id,COUNT(*) AS qty FROM spins WHERE user_id=? GROUP BY word_id').bind(id).all();
 const inventory={};let spins=0;for(const row of results){spins+=row.qty;if(row.word_id&&words.some(w=>w.id===row.word_id))inventory[row.word_id]=row.qty}
 const last=await db.prepare('SELECT word_id FROM spins WHERE user_id=? ORDER BY created DESC LIMIT 1').bind(id).first();
 return {inventory,spins,last:last?.word_id||null};
}
export default {async fetch(request,env){
 const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin'};
 const origin=request.headers.get('Origin');
 if(origin===env.APP_ORIGIN){headers['Access-Control-Allow-Origin']=origin;headers['Access-Control-Allow-Headers']='Content-Type';headers['Access-Control-Allow-Methods']='POST,OPTIONS'}
 const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers});
 if(origin&&origin!==env.APP_ORIGIN)return reply({error:'origin'},403);
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(request.method!=='POST')return reply({error:'method'},405);
 if(Number(request.headers.get('content-length'))>20000)return reply({error:'body'},413);
 let body;try{const raw=await request.text();if(raw.length>20000)return reply({error:'body'},413);body=JSON.parse(raw)}catch{return reply({error:'body'},400)}
 let user;try{user=await verifyTelegram(body.initData,env.BOT_TOKEN)}catch{return reply({error:'auth'},401)}
 try{
 const name=[user.first_name,user.last_name].filter(Boolean).join(' ').slice(0,200);
 const photo=typeof user.photo_url==='string'&&user.photo_url.startsWith('https://')?user.photo_url:null;
 await env.DB.prepare('INSERT INTO players(id,username,name,photo_url) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET username=excluded.username,name=excluded.name,photo_url=excluded.photo_url').bind(user.id,user.username||null,name,photo).run();
 const path=new URL(request.url).pathname;
 if(path==='/me')return reply({state:await stateFor(env.DB,user.id)});
 if(path==='/leaders'){
 const {results}=await env.DB.prepare("SELECT p.id,p.username,p.name,p.photo_url,COUNT(DISTINCT s.word_id) AS score FROM players p JOIN spins s ON s.user_id=p.id WHERE s.rarity='insane' AND s.word_id IS NOT NULL GROUP BY p.id ORDER BY score DESC,MIN(s.created),p.id LIMIT 50").all();
 return reply({leaders:results});
 }
 if(path==='/spin'){
 if(typeof body.requestId!=='string'||!/^[a-f0-9-]{36}$/.test(body.requestId))return reply({error:'requestId'},400);
 let event=await env.DB.prepare('SELECT word_id,rarity FROM spins WHERE user_id=? AND request_id=?').bind(user.id,body.requestId).first();
 if(!event){
 const {word,rarity}=draw(words,()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296),now=Date.now();
 // Atomic cooldown also prevents concurrent requests from bypassing the spin interval.
 await env.DB.prepare('INSERT OR IGNORE INTO spins(user_id,request_id,word_id,rarity,created) SELECT ?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM spins WHERE user_id=? AND created>?)').bind(user.id,body.requestId,word?.id||null,rarity,now,user.id,now-1500).run();
 event=await env.DB.prepare('SELECT word_id,rarity FROM spins WHERE user_id=? AND request_id=?').bind(user.id,body.requestId).first();
 if(!event)return reply({error:'cooldown'},429);
 }
 return reply({word:words.find(w=>w.id===event.word_id)||null,rarity:event.rarity,state:await stateFor(env.DB,user.id)});
 }
 return reply({error:'not_found'},404);
 }catch{return reply({error:'server'},500)}
}};
