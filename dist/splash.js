import {rarities,showcaseWords} from './game.mjs?v=20261202-intro1';

export function playSplash(words){
 const pool=showcaseWords(words),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const slots=document.querySelectorAll('.splash-track');
 if(!pool.length)return Promise.resolve();
 slots.forEach((track,column)=>{
  const rows=[];
  for(let i=0;i<12;i++){
   const word=pool[(Math.floor(Math.random()*pool.length)+i+column)%pool.length];
   const row=document.createElement('span');row.textContent=word.text;row.style.color=rarities[word.rarity].color;rows.push(row);
  }
  track.replaceChildren(...rows,...rows.map(row=>row.cloneNode(true)));
 });
 document.getElementById('splash').classList.add('rolling');
 return new Promise(resolve=>{
  const skip=document.getElementById('splash-skip');
  skip.disabled=false;
  const finish=()=>{clearTimeout(timer);skip.disabled=true;skip.removeEventListener('click',finish);resolve()};
  const timer=setTimeout(finish,reduced?250:2400);
  skip.addEventListener('click',finish);
 });
}

export function dismissSplash(){
 const splash=document.getElementById('splash');
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return Promise.resolve();
 document.body.classList.add('splash-exiting');splash.classList.add('exiting');
 return new Promise(resolve=>{
  const finish=()=>{clearTimeout(timer);splash.removeEventListener('animationend',onEnd);resolve()};
  const onEnd=event=>{if(event.target===splash&&event.animationName==='splash-dissolve')finish()};
  const timer=setTimeout(finish,850);
  splash.addEventListener('animationend',onEnd);
 });
}

