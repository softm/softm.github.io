import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import worker from '../src/index.mjs';
import {clientScript} from '../src/ui.mjs';

const base='https://softm-hannun-account.softm.workers.dev';
const origins=['https://softm.github.io','https://weather.softm.net'];
const proof='A'.repeat(43), requestId='B'.repeat(43);
function database(){
 const calls=[];
 return {calls,prepare(sql){return {bind(...args){calls.push({sql,args});return {
  run:async()=>({meta:{changes:1}}),first:async()=>sql.includes('FROM app_sessions')?{user_id:'verified-user'}:null
 };}};}};
}
for(const origin of origins){
 test('weather login, preflight and identity: '+origin,async()=>{
  const DB=database(),env={DB};
  const url=new URL('/connect',base);
  for(const [k,v] of Object.entries({site:'weatherhannun',origin,challenge:proof,request:requestId}))url.searchParams.set(k,v);
  const connect=await worker.fetch(new Request(url),env);
  assert.equal(connect.status,303);
  assert.equal(connect.headers.get('Location'),'/connect');
  assert.ok(DB.calls.some(c=>c.sql.includes('INSERT INTO connect_intents')&&c.args[1]==='weatherhannun'&&c.args[2]===origin&&c.args[3]===proof));
  const preflight=await worker.fetch(new Request(base+'/api/connect/exchange',{method:'OPTIONS',headers:{Origin:origin}}),env);
  assert.equal(preflight.status,204);
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'),origin);
  const identity=await worker.fetch(new Request(base+'/api/apps/weatherhannun/session',{headers:{Origin:origin,Authorization:'Bearer '+proof}}),env);
  assert.equal(identity.status,200);
  assert.deepEqual(await identity.json(),{uid:'verified-user',site:'weatherhannun'});
  assert.equal(identity.headers.get('Access-Control-Allow-Origin'),origin);
  assert.ok(DB.calls.some(c=>c.sql.includes('FROM app_sessions')&&c.args[1]==='weatherhannun'));
  const noToken=await worker.fetch(new Request(base+'/api/apps/weatherhannun/session',{headers:{Origin:origin}}),env);
  assert.equal(noToken.status,401);
 });
}
test('weather custom origin is not authorized for other sites or lookalike hosts',async()=>{
 for(const [site,origin] of [['juyuhannun',origins[1]],['weatherhannun','https://weather.softm.net.evil.example'],['weatherhannun','http://weather.softm.net']]){
  const url=new URL('/connect',base);
  for(const [k,v] of Object.entries({site,origin,challenge:proof,request:requestId}))url.searchParams.set(k,v);
  const res=await worker.fetch(new Request(url),{DB:database()});
  assert.equal(res.status,403);
  assert.equal((await res.json()).error,'site-origin-not-allowed');
 }
 const res=await worker.fetch(new Request(base+'/api/connect/exchange',{method:'OPTIONS',headers:{Origin:'https://evil.example'}}),{});
 assert.equal(res.status,403);
 assert.equal(res.headers.get('Access-Control-Allow-Origin'),null);
});
test('existing EV and homecare origins still pass preflight',async()=>{
 for(const origin of ['https://ev.softm.net','https://dolbomhannun.kr','https://softm.github.io']){
  const res=await worker.fetch(new Request(base+'/api/connect/exchange',{method:'OPTIONS',headers:{Origin:origin}}),{});
  assert.equal(res.status,204);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'),origin);
 }
});
async function handoff(origin,withOpener){
 let target, message;
 const elements=new Map();
 const ctx={
  URL,URLSearchParams,location:{pathname:'/connect',replace(v){target=v;}},
  window:{opener:withOpener?{closed:false,postMessage(...args){message=args;}}:null},
  document:{querySelector(sel){if(!elements.has(sel))elements.set(sel,{});return elements.get(sel);}},
  fetch:async()=>({ok:true,json:async()=>({site:'weatherhannun',origin,request:requestId,code:proof})}),setTimeout:()=>{}
 };
 const program=clientScript.replace('init().catch(e=>status(e.message));','')+
  '\nintent='+JSON.stringify({site:'weatherhannun',origin,name:'날씨한눈'})+';user={consentVersion:"2026-11-11"};finishConnection();';
 await vm.runInNewContext(program,ctx);
 return {target,message};
}
for(const origin of origins){
 test('Android return keeps PKCE fragment and fixed callback: '+origin,async()=>{
  const {target,message}=await handoff(origin,false);
  assert.equal(target,'https://softm.github.io/account/android/weatherhannun/#request='+requestId+'&code='+proof);
  assert.equal(message,undefined);
 });
 test('web popup returns to exact opener: '+origin,async()=>{
  const {target,message}=await handoff(origin,true);
  assert.equal(target,undefined);
  assert.equal(message[0].requestId,requestId);
  assert.equal(message[0].code,proof);
  assert.equal(message[1],origin);
 });
}
