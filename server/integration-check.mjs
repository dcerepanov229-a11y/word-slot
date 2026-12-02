import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHmac} from 'node:crypto';
import fs from 'node:fs';
import worker from './worker.mjs';
const db=new DatabaseSync(':memory:');db.exec(fs.readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
const DB={prepare(sql){return {bind(...args){const stmt=db.prepare(sql);return {async all(){return {results:stmt.all(...args)}},async first(){return stmt.get(...args)||null},async run(){return stmt.run(...args)}}},async all(){return {results:db.prepare(sql).all()}}}}};
const env={DB,BOT_TOKEN:'test-token',APP_ORIGIN:'https://example.com'};
function signed(id){const p=new URLSearchParams({auth_date:String(Math.floor(Date.now()/1000)),user:JSON.stringify({id,first_name:'Тест '+id,username:'user'+id})});const secret=createHmac('sha256','WebAppData').update(env.BOT_TOKEN).digest();p.set('hash',createHmac('sha256',secret).update([...p].sort().map(([k,v])=>`${k}=${v}`).join('\n')).digest('hex'));return p.toString()}
async function call(path,body,origin=env.APP_ORIGIN){return worker.fetch(new Request('https://api.example.com'+path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)}),env)}
const initData=signed(1),requestId=crypto.randomUUID();
assert.equal((await call('/me',{initData:'fake'})).status,401);
assert.equal((await call('/me',{initData},'https://evil.example')).status,403);
assert.equal((await (await call('/me',{initData})).json()).state.spins,0);
const first=await (await call('/spin',{initData,requestId})).json();assert.equal(first.state.spins,1);
assert.deepEqual(await (await call('/spin',{initData,requestId})).json(),first);
assert.equal((await call('/spin',{initData,requestId:crypto.randomUUID()})).status,429);
assert.equal((await (await call('/me',{initData:signed(2)})).json()).state.spins,0);
db.exec('DELETE FROM spins');
assert.deepEqual((await (await call('/leaders',{initData})).json()).leaders,[]);
// Test ranking semantics with synthetic records; fixtures never enter the shipped dictionary.
db.prepare('INSERT INTO spins VALUES(?,?,?,?,?)').run(1,'fixture-1','insane-a','insane',1);
db.prepare('INSERT INTO spins VALUES(?,?,?,?,?)').run(1,'fixture-2','insane-a','insane',2);
db.prepare('INSERT INTO spins VALUES(?,?,?,?,?)').run(2,'fixture-3','insane-b','insane',3);
db.prepare('INSERT INTO spins VALUES(?,?,?,?,?)').run(2,'fixture-4','insane-c','insane',4);
const leaders=(await (await call('/leaders',{initData})).json()).leaders;
assert.deepEqual(leaders.map(p=>[p.id,p.score]),[[2,2],[1,1]]);
console.log('PASS: SQL-backed spin, idempotency, cooldown, auth, CORS, account separation, unique ranking');db.close();
