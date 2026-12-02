export const rarities = {
 common: {name:'Обычное', plural:'Обычные', chance:65.4, color:'#b6b9b1'},
 rare: {name:'Редкое', plural:'Редкие', chance:22, color:'#6db9ff'},
 epic: {name:'Эпическое', plural:'Эпические', chance:7, color:'#c098ff'},
 legendary: {name:'Легендарное', plural:'Легендарные', chance:5, color:'#ffd36e'},
 interesting: {name:'Интересность', plural:'Интересность', chance:0.5, color:'#ffb282'},
 insane: {name:'Невменяемый', plural:'Невменяемый', chance:0.1, color:'#ff7495'}
};
export function showcaseWords(words){
 return words.filter(word=>rarities[word.rarity]?.chance>0&&rarities[word.rarity].chance<=5);
}
export function draw(words, random = Math.random, inventory = {}) {
 const pools=Object.entries(rarities).map(([rarity,config])=>({rarity,config,pool:words.filter(w=>w.rarity===rarity&&(config.chance>=7||!inventory[w.id]))})).filter(entry=>entry.pool.length);
 if(!pools.length)return {rarity:'common',word:null};
 let roll=random()*pools.reduce((sum,entry)=>sum+entry.config.chance,0),selected=pools.at(-1);
 for(const entry of pools){roll-=entry.config.chance;if(roll<0){selected=entry;break}}
 return {rarity:selected.rarity,word:selected.pool[Math.min(selected.pool.length-1,Math.floor(random()*selected.pool.length))]};
}
export function parseSave(raw, words){
 const empty={spins:0,inventory:{},last:null};
 try{
  const data=JSON.parse(raw); if(!data||typeof data.inventory!=='object'||!data.inventory) return empty;
  const inventory={};
  for(const word of words){const count=data.inventory[word.id];if(Number.isSafeInteger(count)&&count>0) inventory[word.id]=count;}
  const awarded=Object.values(inventory).reduce((a,b)=>a+b,0);
  const spins=Number.isSafeInteger(data.spins)&&data.spins>=awarded?data.spins:awarded;
  if(!Number.isSafeInteger(awarded))return empty;
  return {spins,inventory,last:words.some(w=>w.id===data.last)&&inventory[data.last]?data.last:null};
 }catch{return empty}
}
