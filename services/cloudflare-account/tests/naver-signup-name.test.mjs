import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import worker from '../src/index.mjs';
import { exchangeProfile } from '../src/oauth.mjs';
import { sha256,random,now } from '../src/crypto.mjs';

test('Naver real name is separate from nickname and absent name stays blank',async()=>{
 const old=globalThis.fetch;
 try{
  let profile={id:'test-provider-subject',nickname:'별명',name:'테스트 이름'};
  globalThis.fetch=async url=>Response.json(String(url).includes('/token')?{access_token:'fake-token'}:{response:profile});
  const env={NAVER_CLIENT_ID:'fake',NAVER_CLIENT_SECRET:'fake',NAVER_PUBLIC_ENABLED:'false'};
  const args={code:'fake',state:'fake',redirectUri:'https://example.test/callback',review:true};
  let p=await exchangeProfile('naver',env,args);
  assert.equal(p.name,'별명');assert.equal(p.verifiedNaverName,'테스트 이름');
  delete profile.name;p=await exchangeProfile('naver',env,args);assert.equal(p.verifiedNaverName,'');
 }finally{globalThis.fetch=old;}
});
test('homecare verified name is opt-in, expiring, token-bound and sole-Naver only',async()=>{
 const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('../account-schema.sql',import.meta.url),'utf8'));
 const uid='test-user',token=random(),hash=await sha256(token);
 db.prepare('INSERT INTO users(id,display_name,created_at) VALUES(?,?,?)').run(uid,'기존 표시 이름',now());
 db.prepare('INSERT INTO identities(subject_hash,user_id,provider,created_at) VALUES(?,?,?,?)').run('naver-digest',uid,'naver',now());
 db.prepare('INSERT INTO app_sessions(token_hash,user_id,site,expires_at) VALUES(?,?,?,?)').run(hash,uid,'homecare',now()+300);
 db.prepare('INSERT INTO naver_signup_names(user_id,name,expires_at) VALUES(?,?,?)').run(uid,'실제 회원 이름',now()+300);
 const env={DB:{prepare(query){return {bind(...args){return {async first(){return db.prepare(query).get(...args)||null;}};}};}}};
 const request=(opt=true,bearer=token)=>worker.fetch(new Request('https://softm-hannun-account.softm.workers.dev/api/apps/homecare/session',{headers:{Origin:'https://dolbomhannun.kr',Authorization:'Bearer '+bearer,...(opt?{'X-Homecare-Naver-Signup':'1'}:{})}}),env);
 assert.equal((await (await request()).json()).naverSignupName,'실제 회원 이름');
 assert.equal((await (await request(false)).json()).naverSignupName,undefined);
 assert.equal((await request(true,random())).status,401);
 db.prepare('UPDATE naver_signup_names SET expires_at=?').run(now()-1);
 assert.equal((await (await request()).json()).naverSignupName,undefined);
 db.prepare('UPDATE naver_signup_names SET expires_at=?').run(now()+300);
 db.prepare('INSERT INTO identities(subject_hash,user_id,provider,created_at) VALUES(?,?,?,?)').run('google-digest',uid,'google',now());
 assert.equal((await (await request()).json()).naverSignupName,undefined);
 assert.equal(db.prepare('SELECT display_name FROM users WHERE id=?').get(uid).display_name,'기존 표시 이름');
 db.close();
});
