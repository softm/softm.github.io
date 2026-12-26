import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.mjs';
import {sha256} from '../src/crypto.mjs';
const base='https://softm-hannun-account.softm.workers.dev';
const token='T'.repeat(43), connect='C'.repeat(43);
function run(path,{site='weatherhannun',intent=connect,selected='',session=token}={}){
 const origin=site==='weatherhannun'?'https://weather.softm.net':'https://ev.softm.net';
 const env={PUBLIC_BASE_URL:base,GOOGLE_CLIENT_ID:'test',GOOGLE_CLIENT_SECRET:'test',
 DB:{prepare(sql){return {bind(){return {first:async()=>sql.includes('connect_intents')?{site,origin}:null,run:async()=>({meta:{changes:1}})}}}}}};
 const Cookie='__Host-sh_connect='+intent+'; __Host-sh_session='+session+'; __Host-sh_weather_selected='+selected;
 return worker.fetch(new Request(base+path,{headers:{Cookie}}),env);
}
test('shared session alone never skips weather choice; successful selection applies to one intent and session',async()=>{
 const info=async opts=>(await (await run('/api/connect/info',opts)).json()).chooseProvider;
 const selected=await sha256(token+':'+connect);
 assert.equal(await info({}),true);
 assert.equal(await info({selected}),false);
 assert.equal(await info({selected,intent:'N'.repeat(43)}),true);
 assert.equal(await info({selected,session:'Z'.repeat(43)}),true);
 assert.equal(await info({site:'evchargingstation'}),undefined);
});
test('Google selection is scoped to weather and leaves other accounts unchanged',async()=>{
 const path='/auth/google?choose=weatherhannun';
 const chosen=await run(path);
 assert.equal(chosen.status,303);
 assert.equal(new URL(chosen.headers.get('location')).searchParams.get('prompt'),'select_account');
 assert.match(chosen.headers.get('set-cookie'),/__Host-sh_weather_flow=/);
 const regular=await run('/auth/google',{site:'evchargingstation'});
 assert.equal(new URL(regular.headers.get('location')).searchParams.has('prompt'),false);
 assert.equal((await run(path,{site:'evchargingstation'})).status,403);
});
