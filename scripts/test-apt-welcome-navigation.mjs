import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync(new URL('../public/apt-welcome/welcome.js',import.meta.url),'utf8');
const fn=src.slice(src.indexOf('function renderSelection()'),src.indexOf('async function refreshLeaders()'));
for(const cap of [6,10,15,20,25,30,35]){
 const nodes=new Map(),el=id=>{if(!nodes.has(id))nodes.set(id,{});return nodes.get(id);};
 const browse={},item={key:'test|24',name:'test',area:'서울 마포구 아현동',lat:37.55,lng:126.95,py:24,price:cap*10000,asOf:'2026-12-06'};
 const ctx={el,browse,welcomeActive:true,currentCap:cap,leaders:new Map([[cap,item]]),bands:{[cap]:[cap+'억',cap+'억']},description:{},selection:{},reset:{},headlineBudget:{},headlineArea:{classList:{toggle(){},remove(){}}},isPyeongchon:()=>false,initialDistricts:{x:true},districtName:()=> 'x',pins:[],renderMap(){},location:{origin:'https://aptmap-dev.vercel.app'},URL};
 vm.runInNewContext(fn+'\nrenderSelection();',ctx);
 assert.equal(browse.href,'/?cap='+cap);
 assert.equal(el('go-map').href,'/?cap='+cap+'#test%7C24');
}
console.log('All 7 price bands: full list CTA and separate leader detail verified');
