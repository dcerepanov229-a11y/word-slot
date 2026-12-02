import assert from 'node:assert/strict';
import fs from 'node:fs';
import {rarities,draw,parseSave,showcaseWords} from './dist/game.mjs';
const words=JSON.parse(fs.readFileSync('dist/words.json','utf8'));
assert.equal(words.length,1117);assert.equal(new Set(words.map(w=>w.text.toLocaleLowerCase('ru'))).size,1117);assert.equal(new Set(words.map(w=>w.id)).size,1117);
for(const [key,count] of Object.entries({common:600,rare:250,epic:100,legendary:50,interesting:110,insane:7}))assert.equal(words.filter(w=>w.rarity===key).length,count);
assert.equal(words.filter(w=>w.rarity==='interesting'&&w.text.endsWith('ость')).length,100);
for(const text of 'жинка друн ч меллстрой боров литвин сыр дод прадод бэбка'.split(' '))assert.equal(words.find(w=>w.text===text)?.rarity,'interesting');
for(const text of 'драздроперма хуй Мишенька долбакюй маразмот хуесосность очкодав'.split(' '))assert.equal(words.find(w=>w.text===text)?.rarity,'insane');
assert.equal(Object.values(rarities).reduce((n,r)=>n+r.chance,0),100);
const showcase=showcaseWords(words);assert.equal(showcase.length,167);assert.ok(showcase.every(w=>rarities[w.rarity].chance<=5));assert.deepEqual(new Set(showcase.map(w=>w.rarity)),new Set(['legendary','interesting','insane']));assert.deepEqual(showcaseWords([{rarity:'unknown'}]),[]);
for(const [roll,expected] of [[0,'common'],[.64999,'common'],[.65,'rare'],[.86999,'rare'],[.87,'epic'],[.93999,'epic'],[.94,'legendary'],[.98999,'legendary'],[.99,'interesting'],[.99499,'interesting'],[.995,'insane'],[.99999,'insane']]){let n=0;const result=draw(words,()=>n++?0:roll);assert.equal(result.rarity,expected);assert.equal(result.word.rarity,expected)}
assert.deepEqual(parseSave('{bad',words),{spins:0,inventory:{},last:null});
assert.deepEqual(parseSave(JSON.stringify({spins:99,inventory:{w0001:2,w0002:-3,unknown:1},last:'w0001'}),words),{spins:99,inventory:{w0001:2},last:'w0001'});
const emptyPool=words.filter(w=>w.rarity!=='insane');assert.deepEqual(draw(emptyPool,()=>.999),{rarity:'insane',word:null});
console.log('PASS: dictionary, uniqueness, rarity counts, probability boundaries, save validation');
