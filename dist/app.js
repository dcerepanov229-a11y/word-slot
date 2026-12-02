import {rarities,draw,parseSave} from './game.mjs?v=20261202-progress5';
import {API_URL} from './config.js?v=20261202-progress5';
import {playSplash,dismissSplash} from './splash.js?v=20261202-intro2';
const $=id=>document.getElementById(id);
const tg=window.Telegram?.WebApp;
try{tg?.ready();tg?.expand();tg?.setHeaderColor('#101114');tg?.setBackgroundColor('#101114')}catch{}
let words=[],state,spinning=false,limit=60,audioEnabled=false,audioContext;
const player=tg?.initDataUnsafe?.user;
let online=!!(API_URL&&tg?.initData);
let stateKnown=!online;
const storageKey=player?.id?`slovo-slot-v1-${player.id}`:'slovo-slot-v1';
function save(){try{localStorage.setItem(online?storageKey+'-server':storageKey,JSON.stringify(state))}catch{$('storage-warning').hidden=false}}
function tone(frequency,duration=.08,volume=.04,delay=0){if(!audioEnabled)return;try{audioContext??=new AudioContext();audioContext.resume();const osc=audioContext.createOscillator(),gain=audioContext.createGain(),t=audioContext.currentTime+delay;osc.type='sine';osc.connect(gain);gain.connect(audioContext.destination);osc.frequency.setValueAtTime(frequency,t);gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(volume,t+.008);gain.gain.exponentialRampToValueAtTime(.001,t+duration);osc.start(t);osc.stop(t+duration+.01)}catch{}}
function beep(rarity){const root={common:440,rare:554,epic:659,legendary:880,interesting:740,insane:988}[rarity];[1,1.25,1.5].forEach((ratio,i)=>tone(root*ratio,.24,.035,i*.08))}
async function api(path,body={}){
 const payload=JSON.stringify({...body,initData:tg.initData});
 for(let attempt=0;attempt<2;attempt++){
  let response;
  try{response=await fetch(API_URL.replace(/\/$/,'')+path,{method:'POST',headers:{'Content-Type':'application/json'},body:payload,signal:AbortSignal.timeout(20000)})}
  catch{if(!attempt)continue;throw Error('Сервер долго отвечает. Нажми «Вращать», чтобы проверить результат этого же вращения.')}
  if(response.status>=500&&!attempt)continue;
  if(!response.ok)throw Error(response.status===401?'Открой игру заново из Telegram.':response.status===429?'Подожди немного и повтори вращение.':'Сервер недоступен. Попробуй ещё раз.');
  try{return await response.json()}catch{if(!attempt)continue;throw Error('Не удалось получить ответ сервера. Попробуй ещё раз.')}
 }
}
let pendingSpinId=null;
try{pendingSpinId=localStorage.getItem(storageKey+'-pending-spin')}catch{}
function pendingSpin(value){pendingSpinId=value;try{if(value)localStorage.setItem(storageKey+'-pending-spin',value);else localStorage.removeItem(storageKey+'-pending-spin')}catch{}}
async function serverSpin(){
 pendingSpin(pendingSpinId||crypto.randomUUID());
 const result=await api('/spin',{requestId:pendingSpinId});
 pendingSpin(null);return result;
}

function render(){
 if(!stateKnown){for(const id of ['collected','spins','legends','count'])$(id).textContent='—';$('progress').textContent='Ожидаем сервер';$('cards').textContent='Коллекция сохранена на сервере. Ожидаем соединение…';$('more').hidden=true;return}
 const owned=Object.keys(state.inventory).length;
 $('collected').innerHTML=`${owned}<span>/ ${words.length}</span>`;$('spins').textContent=state.spins;$('count').textContent=owned;
 $('legends').innerHTML=`${words.filter(w=>w.rarity==='legendary'&&state.inventory[w.id]).length}<span>/ ${words.filter(w=>w.rarity==='legendary').length}</span>`;
 $('progress').textContent=`${(owned/words.length*100).toLocaleString('ru-RU',{maximumFractionDigits:1})}% собрано`;$('bar').style.width=`${owned/words.length*100}%`;
 const query=$('search').value.toLocaleLowerCase('ru').trim(),filter=$('filter').value;
 const found=words.filter(w=>(filter==='all'||w.rarity===filter)&&(!query||w.text.toLocaleLowerCase('ru').includes(query))).sort((a,b)=>Number(!!state.inventory[b.id])-Number(!!state.inventory[a.id]));
 $('cards').replaceChildren();
 if(!owned&&!query&&filter==='all'){
 const intro=document.createElement('div');intro.className='empty';intro.innerHTML='<strong>Всё начинается с одного слова ✳</strong><p>Нажми «Вращать», чтобы открыть первое слово.<br>Закрытые карточки — будущие находки.</p>';$('cards').append(intro);
 }
 for(const w of found.slice(0,limit)){
 const qty=state.inventory[w.id]||0,r=rarities[w.rarity],card=document.createElement('div');card.className=`card${qty?'':' locked'}`;card.style.setProperty('--color',r.color);
 const title=document.createElement('b');title.textContent=qty?w.text:'? ? ?';card.append(title);
 const label=document.createElement('small');label.textContent=`${r.name}${qty?'':' · не открыто'}`;card.append(label);
 if(qty){const count=document.createElement('span');count.className='qty';count.textContent=`×${qty}`;card.append(count)}
 $('cards').append(card);
 }
 if(!found.length)$('cards').textContent=['interesting','insane'].includes(filter)?'Слова этой редкости скоро появятся.':'По этому запросу слов нет.';
 $('more').hidden=found.length<=limit;
}
function showWord(w,fresh){const r=rarities[w.rarity];$('word').textContent=w.text;$('word').style.color=r.color;$('result').style.color=r.color;$('result').textContent=`${r.name} · ${fresh?'Новое в коллекции!':`В коллекции: ×${state.inventory[w.id]}`}`}
async function spin(){
 if(spinning||!words.length)return;
 spinning=true;$('spin').disabled=true;$('spin').textContent='Ловим слово…';document.body.classList.add('spinning');
 tone(220,.15,.035);tone(330,.16,.03,.08);
 try{
  const pending=online?serverSpin():Promise.resolve(draw(words,Math.random,state.inventory));
  // Capture rejection immediately while the visual reel is running.
  const outcome=pending.then(value=>({value}),error=>({error}));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  for(let i=0;i<(reduced?1:18);i++){
   const sample=words[Math.floor(Math.random()*words.length)];$('word').textContent=sample.text;$('word').style.color='#f1f0eb';$('before').textContent=words[Math.floor(Math.random()*words.length)].text;$('after').textContent=words[Math.floor(Math.random()*words.length)].text;
   tone([523,587,659,784,880][i%5],.055,.022);
   await new Promise(resolve=>setTimeout(resolve,reduced?80:45+i*6));
  }
  const result=await outcome;if(result.error)throw result.error;
  const {word:w,rarity}=result.value,fresh=w&&!state.inventory[w.id];
  if(online){state=parseSave(JSON.stringify(result.value.state),words);stateKnown=true;save()}else{if(w)state.inventory[w.id]=(state.inventory[w.id]||0)+1;state.spins++;state.last=w?.id||null;save()}
  if(w)showWord(w,fresh);else{$('word').textContent=rarities[rarity].name;$('word').style.color=rarities[rarity].color;$('result').style.color=rarities[rarity].color;$('result').textContent='Слова скоро появятся · вращение учтено'}
  render();beep(rarity);try{tg?.HapticFeedback?.notificationOccurred('success')}catch{}
 }catch(error){$('word').textContent='Попробуем ещё?';$('result').textContent=error.message}
 finally{document.body.classList.remove('spinning');spinning=false;$('spin').disabled=false;$('spin').innerHTML='Вращать <span>✳</span>'}
}

$('spin').disabled=true;
async function init(){let splashDone=Promise.resolve();try{
 const response=await fetch('./words.json',{signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('words');words=await response.json();
 if(!words.length||new Set(words.map(w=>w.id)).size!==words.length||words.some(w=>!rarities[w.rarity]||typeof w.text!=='string'))throw Error('dictionary');
 splashDone=playSplash(words);
 let raw=null;try{raw=localStorage.getItem(online?storageKey+'-server':storageKey)}catch{$('storage-warning').hidden=false}
 state=parseSave(raw,words);stateKnown=!online||raw!==null;render();
 if(online){try{state=parseSave(JSON.stringify((await api('/me')).state),words);stateKnown=true;save()}catch{$('result').textContent=stateKnown?'Нет связи с сервером. Показана последняя сохранённая коллекция.':'Прогресс сохранён на сервере. Сейчас нет связи. Попробуй вращение или зайди позже.'}}
 if(state.last)showWord(words.find(w=>w.id===state.last),false);render();$('spin').disabled=false;
 $('odds-list').innerHTML=Object.entries(rarities).map(([key,r])=>`<div class="odds-row" style="--color:${r.color}"><div><b>${r.plural}</b></div><strong>${r.chance}%</strong></div>`).join('');
 }catch(error){$('result').textContent=words.length?'Не удалось подключиться к серверу. Открой игру заново из Telegram или попробуй позже.':'Не удалось загрузить слова. Обнови страницу.'}
 finally{await splashDone;await dismissSplash();$('splash').hidden=true;document.querySelector('main').inert=false;document.body.classList.remove('entering','splash-exiting')}}
$('spin').addEventListener('click',spin);
for(const id of ['search','filter'])$(id).addEventListener(id==='search'?'input':'change',()=>{limit=60;render()});
$('more').addEventListener('click',()=>{limit+=60;render()});
document.querySelectorAll('.tab').forEach(button=>button.addEventListener('click',()=>{document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b===button));for(const view of ['collection','odds','leaders'])$(view).hidden=view!==button.dataset.view;if(button.dataset.view==='leaders')loadLeaders()}));
$('sound').addEventListener('click',()=>{audioEnabled=!audioEnabled;$('sound').setAttribute('aria-pressed',String(audioEnabled));$('sound').setAttribute('aria-label',audioEnabled?'Выключить звук':'Включить звук');$('sound').classList.toggle('enabled',audioEnabled);beep('common')});
function avatar(user){const el=document.createElement('span');el.className='avatar';el.textContent=(user?.first_name||user?.name||'?').slice(0,1).toUpperCase();const url=user?.photo_url;if(url){try{if(new URL(url).protocol==='https:'){const img=document.createElement('img');img.src=url;img.alt='';img.referrerPolicy='no-referrer';img.addEventListener('error',()=>img.remove());el.append(img)}}catch{}}return el}
function renderProfile(){const el=$('profile');el.append(avatar(player));const text=document.createElement('span');text.textContent=player?(player.username?'@'+player.username:[player.first_name,player.last_name].filter(Boolean).join(' ')):'Гость · открой в Telegram для своего профиля';el.append(text)}
async function loadLeaders(){const el=$('leader-list');el.replaceChildren();if(!API_URL||!tg?.initData){el.textContent='Открой игру из Telegram, чтобы увидеть общий рейтинг.';return}el.textContent='Загружаем лидеров…';try{const {leaders}=await api('/leaders');el.replaceChildren();if(!leaders.length){el.textContent='Первое место пока свободно. Невменяемых слов ещё ни у кого нет.';return}leaders.forEach((user,i)=>{const row=document.createElement('div');row.className='leader-row';row.append(avatar(user));const name=document.createElement('span');name.textContent=user.username?'@'+user.username:user.name;row.append(name);const score=document.createElement('strong');score.textContent=user.word;row.append(score);el.append(row)})}catch(error){el.textContent='Нет связи с рейтингом. Проверь соединение и нажми «Обновить». Локальные находки в топ не входят.'}}
$('refresh-leaders').addEventListener('click',loadLeaders);
const palettes={green:['Зелёный','#d5fa43'],pink:['Розовый','#ff98d2'],blue:['Голубой','#85d8ff'],red:['Красный','#ff8888'],yellow:['Жёлтый','#ffe074'],brown:['Коричневый','#cfa17c'],purple:['Фиолетовый','#c4a0ff']};
let prefs={palette:'green',background:'none'};try{prefs={...prefs,...JSON.parse(localStorage.getItem('slovo-appearance')||'{}')}}catch{}
const backgrounds={none:['Без фона',null],nami:['Нами','assets/nami.jpg'],chara:['Chara','assets/chara.jpg'],marin:['Марин Китагава','assets/marin.jpg'],gigachad:['Гигачад','assets/gigachad.jpg']};
function applyPrefs(){if(!palettes[prefs.palette])prefs.palette='green';if(!backgrounds[prefs.background])prefs.background='none';document.documentElement.style.setProperty('--acid',palettes[prefs.palette][1]);const image=backgrounds[prefs.background][1];document.documentElement.style.setProperty('--wallpaper',image?`url("${image}")`:'none');document.body.classList.toggle('has-wallpaper',!!image);document.querySelectorAll('[data-palette]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.palette===prefs.palette)));document.querySelectorAll('[data-background]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.background===prefs.background)));try{localStorage.setItem('slovo-appearance',JSON.stringify(prefs))}catch{}}
for(const [id,[name,color]] of Object.entries(palettes)){const button=document.createElement('button');button.className='swatch';button.dataset.palette=id;button.style.setProperty('--swatch',color);button.textContent=name;button.addEventListener('click',()=>{prefs.palette=id;applyPrefs()});$('palettes').append(button)}
for(const [id,[name,image]] of Object.entries(backgrounds)){const button=document.createElement('button');button.className='background-choice';button.dataset.background=id;if(image){const img=document.createElement('img');img.src=image;img.alt='';button.append(img)}const text=document.createElement('span');text.textContent=name;button.append(text);button.addEventListener('click',()=>{prefs.background=id;applyPrefs()});$('backgrounds').append(button)}
for(const type of ['palette','background']){$(type+'-toggle').addEventListener('click',()=>$(type+'-dialog').showModal());$(type+'-dialog').querySelector('.close').addEventListener('click',()=>$(type+'-dialog').close())}
renderProfile();applyPrefs();init();



