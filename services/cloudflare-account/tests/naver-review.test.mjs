import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.mjs';
import {sha256,random} from '../src/crypto.mjs';
const base='https://softm-hannun-account.softm.workers.dev';
const code='test-only-code-1234567890';
function db(){
  let intent,attempt;
  return {prepare(sql){return {bind(...args){return {
    async run(){if(sql.startsWith('INSERT INTO connect_intents'))intent={token_hash:args[0],site:args[1],origin:args[2],challenge:args[3],request_id:args[4]};if(sql.startsWith('INSERT INTO oauth_attempts'))attempt={state_hash:args[0],provider:args[1],mode:args[2],link_uid:args[3],nonce:args[4],verifier:args[5]};return {meta:{changes:1}};},
    async first(){if(sql.startsWith('SELECT site,origin'))return intent?.token_hash===args[0]?intent:null;if(sql.startsWith('DELETE FROM oauth_attempts')){if(attempt?.state_hash!==args[0])return null;const result=attempt;attempt=null;return result;}throw Error(sql);}
  };}}}};
}
const env=async()=>({DB:db(),PUBLIC_BASE_URL:base,NAVER_PUBLIC_ENABLED:'false',NAVER_CLIENT_ID:'fake',NAVER_CLIENT_SECRET:'fake',NAVER_REVIEW_CODE_HASH:await sha256(code)});
const req=(path,options)=>new Request(base+path,options);
const connectPath=(site='homecare',origin='https://dolbomhannun.kr')=>'/connect?'+new URLSearchParams({site,origin,challenge:random(),request:random(),provider:'naver',review:'1'});
test('ordinary Naver start and connect remain blocked',async()=>{const e=await env();assert.equal((await worker.fetch(req('/auth/naver?review=1'),e)).status,503);const url=new URL(connectPath(),base);url.searchParams.delete('review');assert.equal((await worker.fetch(new Request(url),e)).status,503);});
test('review must have configured code and homecare web context',async()=>{const e=await env();assert.equal((await worker.fetch(req('/review/naver'),e)).status,401);assert.equal((await worker.fetch(req(connectPath('weatherhannun','https://softm.github.io')),e)).status,403);delete e.NAVER_REVIEW_CODE_HASH;assert.equal((await worker.fetch(req(connectPath()),e)).status,403);});
test('review code is POST-only, validated and bound to one OAuth state',async()=>{const e=await env();const connected=await worker.fetch(req(connectPath()),e);assert.equal(connected.status,303);assert.equal(connected.headers.get('Location'),'/review/naver');const cookie=connected.headers.get('Set-Cookie').split(';')[0];assert.equal((await worker.fetch(req('/review/naver',{headers:{Cookie:cookie}}),e)).status,200);
const post=async(value,origin=base,fetchSite='same-origin')=>worker.fetch(req('/review/naver',{method:'POST',headers:{Cookie:cookie,Origin:origin,'Sec-Fetch-Site':fetchSite,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({code:value})}),e);
assert.equal((await post('bad')).status,403);assert.equal((await post(code,'https://evil.invalid')).status,403);
assert.equal((await post(code,'null','cross-site')).status,403);
const started=await post(code,'null');assert.equal(started.status,303);const auth=new URL(started.headers.get('Location'));assert.equal(auth.origin,'https://nid.naver.com');const oauthCookie=started.headers.get('Set-Cookie').split(';')[0];
const callback='/auth/callback/naver?'+new URLSearchParams({state:auth.searchParams.get('state'),code:'fake'});
const denied=await worker.fetch(req(callback,{headers:{Cookie:oauthCookie}}),e);assert.equal(denied.headers.get('Location'),'/account?error=login');assert.equal(denied.headers.has('Set-Cookie'),false);
});
