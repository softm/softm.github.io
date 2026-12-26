export function page(){
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>한눈과 해요 · 내 계정</title>
<style>
:root{font-family:-apple-system,BlinkMacSystemFont,"Noto Sans KR",system-ui,sans-serif;color:#192638;background:#f5f7fb}*{box-sizing:border-box}body{margin:0}main{max-width:480px;margin:28px auto;padding:20px}.logo{font-size:14px;font-weight:800;color:#53627a;letter-spacing:.02em}.heading{margin:20px 0 6px;font-size:29px;line-height:1.24}p{color:#627184;line-height:1.65}.card{margin:18px 0;padding:22px;border:1px solid #e4e9f0;border-radius:18px;background:#fff;box-shadow:0 9px 28px #1b2a4810}.btn{display:block;width:100%;cursor:pointer;border:1px solid #dce2eb;border-radius:12px;background:#fff;padding:13px;margin:10px 0;font:600 15px inherit;text-align:left;color:#192638}.btn:focus-visible{outline:3px solid #4b7ed9}.btn[hidden]{display:none!important}.btn:disabled{opacity:.5;cursor:not-allowed}.btn.primary{background:#1d344e;color:#fff;text-align:center}.btn.subtle{border:0;background:#f3f6f9;text-align:center}.btn.danger{color:#b33636}.muted{font-size:13px}.user{display:flex;align-items:center;gap:12px}.avatar{height:46px;width:46px;object-fit:cover;border-radius:100%;background:#e5eaf1}.circle{height:46px;width:46px;border-radius:50%;background:#e5eaf1;display:grid;place-items:center;font-weight:700}.username{font-weight:750}.provider-row{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:10px 0}.tag{padding:4px 7px;background:#eaf5ed;border-radius:7px;font-size:12px;color:#246639}.notice{padding:10px 12px;border-radius:10px;background:#fff5e9;color:#8f520c}.small-link{font-size:13px;color:#586878}.btn[data-provider]{position:relative;min-height:50px;text-align:center;font-size:15px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:12px}.btn[data-provider]::before{font-weight:900;font-size:19px;line-height:1}.btn[data-provider="google"]{background:#fff;border:1px solid #dadce0;color:#202124}.btn[data-provider="google"]::before{content:"G";color:#4285f4}.btn[data-provider="kakao"]{background:#fee500;border-color:#fee500;color:#191919}.btn[data-provider="kakao"]::before{content:"●";color:#191919}.btn[data-provider="naver"]{background:#03c75a;border-color:#03c75a;color:#fff}.btn[data-provider="naver"]::before{content:"N";color:#fff}.btn[data-provider]:disabled{opacity:.6;filter:saturate(.65)}label{display:block;margin:11px 0;color:#435369;font-size:13px}label input{margin-right:7px}#status{min-height:20px;font-size:13px}footer{margin:25px 0;color:#8792a2;font-size:12px;text-align:center}
</style></head><body><main><div class="logo">한눈과 해요 · SOFTM ACCOUNT</div><h1 class="heading">내 계정, 간편하게.</h1><p>Google·카카오·네이버로 로그인하고 여러 한눈 서비스를 하나의 계정으로 이용하세요.</p>
<section class="card" id="login" hidden><h2>간편 로그인</h2><button class="btn" data-provider="google">Google로 계속하기</button><button class="btn" data-provider="kakao">카카오로 계속하기</button><button class="btn" data-provider="naver">네이버로 계속하기</button><p class="muted">로그인은 신원 확인에만 사용하며 SNS 게시글은 읽지 않습니다.</p></section>
<section class="card" id="profile" hidden><div class="user"><div id="avatar" class="circle">나</div><div><div id="name" class="username"></div><div class="muted">로그인됨</div></div></div>
<h3>연결된 로그인 수단</h3><div id="providers"></div>
<p class="muted">다른 SNS를 연결하면 다음부터 같은 계정으로 로그인할 수 있습니다. 이메일이 같다고 자동으로 합치지는 않습니다.</p>
<button id="logout" class="btn subtle">로그아웃</button><button id="withdraw" class="btn danger" disabled title="기존 Firebase 계정 이전 검증 후 활성화">회원탈퇴 (이전 준비 중)</button></section>
<section class="card" id="terms" hidden><h2>회원가입 완료</h2><p>SNS 인증이 완료되었습니다. 아래 약관에 동의하면 회원가입이 완료됩니다.</p><label><input id="t1" type="checkbox"> <a href="https://softm.github.io/account/terms.html" target="_blank" rel="noopener">이용약관</a>에 동의합니다.</label><label><input id="t2" type="checkbox"> <a href="https://softm.github.io/account/privacy.html" target="_blank" rel="noopener">개인정보 처리 안내</a>를 확인했습니다.</label><button id="accept" class="btn primary">동의하고 가입 완료</button><button id="signup-cancel" class="btn subtle" type="button">가입 취소하고 로그아웃</button></section>
<section class="card" id="connect" hidden><h2 id="connect-heading">가계부에 로그인하는 중…</h2><p id="connect-name"></p><p class="muted" id="connect-detail">인증이 완료되면 원래 앱으로 자동 돌아갑니다. 별도 연결 버튼을 누를 필요가 없습니다.</p><button id="connect-button" class="btn primary" hidden>다시 연결하기</button><button id="cancel" class="btn subtle">취소</button></section>
<p id="status" role="status" aria-live="polite"></p><footer>회원 기록은 계정에, 앱 데이터 관리는 각 서비스에</footer></main><script src="/client.js" defer></script></body></html>`;
}
export const clientScript=String.raw`
const $=x=>document.querySelector(x),SITE=location.pathname==='/connect';let user=null,intent=null,busy=false,autoConnecting=false,connectionSent=false;
function status(s){$('#status').textContent=s;}
async function call(path,method='GET',body){
 const r=await fetch(path,{method,credentials:'same-origin',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,cache:'no-store'});
 let data={};try{data=await r.json();}catch{}if(!r.ok)throw Error(data.message||data.error||'요청을 완료하지 못했습니다.');return data;
}
function action(el,fn){el.addEventListener('click',async()=>{if(busy)return;busy=true;status('처리 중입니다…');try{await fn();}catch(e){status(e.message)}finally{busy=false;}});}
async function finishConnection(){
 if(!SITE||!intent||!user||user.consentVersion!=='2026-11-11'||autoConnecting||connectionSent)return;
 autoConnecting=true;
 $('#connect-button').hidden=true;
 $('#connect-heading').textContent=intent.name+' 로그인 완료 중…';
 $('#connect-detail').textContent='원래 앱으로 자동 돌아갑니다.';
 status('');
 try{
  const v=await call('/api/connect/authorize','POST',{});
  if(intent.origin==='https://appassets.androidplatform.net'&&intent.site==='gagyebu'){
    // Native Android handoff: no opener in a system browser. The one-time
    // code stays in the URL fragment and is bound to the app's PKCE verifier.
    const returnUrl=new URL('https://softm.github.io/account/android/gagyebu/');
    returnUrl.hash=new URLSearchParams({request:v.request,code:v.code}).toString();
    connectionSent=true;
    location.replace(returnUrl.href);
    return;
  }
  if((!window.opener||window.opener.closed)&&intent.site==='foodhannun'&&intent.origin==='https://softm.github.io'){
    // 음식한눈 Android: external browser → app handoff, never an embedded OAuth WebView.
    // Only the PKCE-bound, one-time code enters the URL fragment, not bearer tokens.
    const returnUrl=new URL('https://softm.github.io/account/android/foodhannun/');
    returnUrl.hash=new URLSearchParams({request:v.request,code:v.code}).toString();
    connectionSent=true;
    location.replace(returnUrl.href);
    return;
  }
  if((!window.opener||window.opener.closed)&&intent.site==='matjiphannun'&&intent.origin==='https://appassets.androidplatform.net'){
    // 맛집한눈의 로컬 WebView는 시스템 브라우저에서 인증하고 PKCE 일회용 코드만 앱으로 돌려보낸다.
    const returnUrl=new URL('https://softm.github.io/account/android/matjiphannun/');
    returnUrl.hash=new URLSearchParams({request:v.request,code:v.code}).toString();
    connectionSent=true;
    location.replace(returnUrl.href);
    return;
  }
  if((!window.opener||window.opener.closed)&&intent.site==='weatherhannun'&&['https://softm.github.io','https://weather.softm.net'].includes(intent.origin)){
    // Android uses the system browser; never perform OAuth inside an embedded WebView.
    // The one-time code is PKCE-bound and travels only in the URL fragment.
    const returnUrl=new URL('https://softm.github.io/account/android/weatherhannun/');
    returnUrl.hash=new URLSearchParams({request:v.request,code:v.code}).toString();
    connectionSent=true;
    location.replace(returnUrl.href);
    return;
  }
  if((!window.opener||window.opener.closed)&&intent.site==='hydrogenstation'&&intent.origin==='https://softm.github.io'){
    const returnUrl=new URL('https://softm.github.io/account/android/hydrogenstation/');
    returnUrl.hash=new URLSearchParams({request:v.request,code:v.code}).toString();
    connectionSent=true;
    location.replace(returnUrl.href);
    return;
  }
  if((!window.opener||window.opener.closed)&&intent.site==='evchargingstation'&&intent.origin==='https://softm.github.io'){
    const returnUrl=new URL('https://softm.github.io/account/android/evchargingstation/');
    returnUrl.hash=new URLSearchParams({request:v.request,code:v.code}).toString();
    connectionSent=true;
    location.replace(returnUrl.href);
    return;
  }
  if((!window.opener||window.opener.closed)&&intent.site==='goldsignal'&&intent.origin==='https://goldsignal.designboard.net'){
    // GoldSignal Android also uses the system browser. Return only a one-time,
    // PKCE-bound code through the public handoff page; bearer tokens never enter the URL.
    const returnUrl=new URL('https://softm.github.io/account/android/goldsignal/');
    returnUrl.hash=new URLSearchParams({request:v.request,code:v.code}).toString();
    connectionSent=true;
    location.replace(returnUrl.href);
    return;
  }
  if((!window.opener||window.opener.closed)&&intent.site==='tojihannun'&&intent.origin==='https://tojihannun.designboard.net'){
    // 토지한눈 Android도 OAuth를 WebView에 넣지 않고 시스템 브라우저에서 처리한다.
    // 앱에는 PKCE에 묶인 일회용 코드만 URL fragment로 되돌린다.
    const returnUrl=new URL('https://softm.github.io/account/android/tojihannun/');
    returnUrl.hash=new URLSearchParams({request:v.request,code:v.code}).toString();
    connectionSent=true;
    location.replace(returnUrl.href);
    return;
  }
  if((!window.opener||window.opener.closed)&&intent.site==='homecare'&&intent.origin==='https://dolbomhannun.kr'){
    // Existing 돌봄한눈 APK accepts only #code on its verified Android App Link.
    // Keep a user-initiated App Link when the browser blocks automatic return.
    if(v.site!==intent.site||v.origin!==intent.origin||!/^[A-Za-z0-9_-]{43}$/.test(v.code))throw Error('잘못된 인증 응답입니다.');
    const returnUrl=new URL('https://dolbomhannun.kr/auth-callback.html');
    returnUrl.hash=new URLSearchParams({code:v.code}).toString();
    const link=document.createElement('a');
    link.className='btn primary';
    link.href=returnUrl.href;
    link.textContent='돌봄한눈 앱으로 돌아가기';
    $('#connect-heading').textContent='돌봄한눈 로그인 인증 완료';
    $('#connect-detail').textContent='1분 이내에 아래 버튼을 눌러 앱에서 로그인을 완료해 주세요.';
    $('#connect-button').before(link);
    if(new URLSearchParams(location.search).get('transport')==='homecare-android'){
      link.hidden=true;
      $('#connect-detail').textContent='돌봄한눈 앱으로 돌아가고 있습니다.';
      const showFallback=()=>{
        link.hidden=false;
        $('#connect-detail').textContent='앱이 열리지 않으면 1분 이내에 아래 버튼을 눌러 주세요.';
      };
      setTimeout(showFallback,1500);
      try{location.replace('intent://dolbomhannun.kr/auth-callback.html'+returnUrl.hash+
        '#Intent;scheme=https;package=net.softm.care.homecare;end');}catch{showFallback();}
    }
    $('#cancel').hidden=true;
    connectionSent=true;
    return;
  }
  if(!window.opener||window.opener.closed)throw Error('가계부에서 로그인 창을 다시 열어 주세요.');
  window.opener.postMessage({type:'softm:authorization',requestId:v.request,code:v.code},v.origin);
  connectionSent=true;
  $('#connect-heading').textContent='연결 요청을 전달했습니다';
  $('#connect-detail').textContent=intent.name+' 서비스로 돌아가고 있습니다.';
  setTimeout(()=>window.close(),1100);
 }catch(e){
  $('#connect-heading').textContent='자동 로그인을 완료하지 못했습니다';
  $('#connect-detail').textContent=e.message||'가계부에서 다시 시도해 주세요.';
  $('#connect-button').hidden=false;
  status(e.message||'연결이 실패했습니다.');
 }finally{autoConnecting=false;}
}
async function refresh(){
 if(SITE&&!intent)return;
 if(SITE&&intent.chooseProvider){
  $('#login').hidden=false;
  $('#profile').hidden=$('#terms').hidden=$('#connect').hidden=true;
  $('#login h2').textContent='날씨한눈 로그인 · 회원가입';
  $('.heading').textContent='SNS 계정을 선택하세요';
  $('.heading + p').textContent='처음 이용하시면 인증 후 약관 동의를 거쳐 가입합니다.';
  return;
 }
 const result=await call('/api/me');user=result.user;
 const member=!!user&&user.consentVersion==='2026-11-11';
 $('#login').hidden=!!user;
 $('#profile').hidden=!member||SITE;
 $('#terms').hidden=!user||member;
 $('#connect').hidden=!SITE||!intent||!member;
 if(!user)return;
 if(!member){
  // OAuth establishes identity only; show membership completion before
  // any profile, linked-provider controls or site authorization.
  return;
 }
 $('#name').textContent=user.name||'나의 한눈 계정';
 const ava=$('#avatar');ava.replaceChildren();
 if(user.avatar){const img=new Image();img.className='avatar';img.referrerPolicy='no-referrer';img.src=user.avatar;img.alt='프로필';ava.append(img);}else ava.textContent=(user.name||'나')[0];
 const root=$('#providers');root.replaceChildren();
 for(const provider of ['google','kakao','naver']){
  const row=document.createElement('div');row.className='provider-row';const label=document.createElement('span');label.textContent={google:'Google',kakao:'카카오',naver:'네이버'}[provider];row.append(label);
  if(user.providers.includes(provider)){const span=document.createElement('span');span.textContent='연결됨';span.className='tag';row.append(span);}
  else{const b=document.createElement('button');b.className='btn';b.style.width='auto';b.style.margin='0';b.textContent='연결';b.disabled=provider==='naver'&&!result.naverPublic;b.addEventListener('click',()=>location.assign('/auth/'+provider+'?mode=link'));row.append(b);}
  root.append(row);
 }
 $('#withdraw').disabled=!result.deletionEnabled;
 $('#withdraw').textContent=result.deletionEnabled?'회원탈퇴':'회원탈퇴 (이전 준비 중)';
 if(SITE&&intent)await finishConnection();
}
async function init(){
 if(SITE){try{intent=await call('/api/connect/info');$('#connect-name').textContent=intent.name+' 계정을 연결하고 있습니다.';}catch(e){status(e.message);}}
 const health=await call('/health');
 for(const b of document.querySelectorAll('[data-provider]')){
  const id=b.dataset.provider;
  if(!health.providers?.[id]){b.disabled=true;b.textContent=({google:'Google',kakao:'카카오',naver:'네이버'}[id])+(id==='naver'&&!health.naverPublic?' · 승인 대기':' · 연결 준비 중');}
  else b.addEventListener('click',()=>location.assign('/auth/'+id+(intent?.site==='weatherhannun'?'?choose=weatherhannun':'')));
 }
 if(health.registrationLocked)status('기존 계정 이전 검증 중입니다. 등록되지 않은 새 계정은 아직 이용할 수 없습니다.');
 action($('#logout'),async()=>{await call('/api/logout','POST',{});await refresh();status('로그아웃했습니다.');});
 action($('#signup-cancel'),async()=>{await call('/api/logout','POST',{});await refresh();status('회원가입을 완료하지 않고 로그아웃했습니다.');});
 action($('#accept'),async()=>{if(!$('#t1').checked||!$('#t2').checked)throw Error('필수 약관 두 항목을 확인해 주세요.');await call('/api/consent','POST',{version:'2026-11-11',accepted:true});await refresh();status('가입이 완료됐습니다.');});
 action($('#withdraw'),async()=>{if(!confirm('회원탈퇴하면 복구할 수 없습니다. 계속하시겠습니까?'))return;const v=prompt('확인을 위해 회원탈퇴를 입력해 주세요.');if(v!=='회원탈퇴')return;await call('/api/account/delete','POST',{confirmation:v});await refresh();status('탈퇴가 완료됐습니다.');});
 action($('#connect-button'),async()=>finishConnection());
 $('#cancel').addEventListener('click',()=>window.close());
 await refresh();
 const reason=new URLSearchParams(location.search).get('error');if(reason)status('SNS 연결을 마치지 못했습니다. 다시 시도해 주세요.');
}
init().catch(e=>status(e.message));
`;
