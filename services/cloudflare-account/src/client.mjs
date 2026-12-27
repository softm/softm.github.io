// Opt-in pilot SDK. DOES NOT replace the existing Firebase SDK or Android bridge.
import {seal,unseal} from '../../../shared/platform/v1/crypto.mjs';
const PROOF=/^[A-Za-z0-9_-]{43}$/;
function random(){const b=new Uint8Array(32);crypto.getRandomValues(b);return btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
async function digest(v){const b=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)));return btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
export function createCloudflareAccountClient({baseUrl,siteId}){
  if(typeof baseUrl!=='string'||!/^https:\/\//.test(baseUrl)||typeof siteId!=='string'||!/^[a-z0-9_-]+$/.test(siteId))throw Error('잘못된 계정 설정입니다.');
  const base=new URL(baseUrl);if(base.pathname!=='/'||base.search||base.hash)throw Error('Worker 원본 URL만 사용해 주세요.');
  // Session-scoped, 1h maximum; never persist tokens to permanent localStorage.
  const sessionKey='softm-cloudflare:'+siteId+':'+base.hostname;
  let auth=null;
  try{
    const saved=JSON.parse(sessionStorage.getItem(sessionKey)||'null');
    if(saved&&typeof saved.uid==='string'&&typeof saved.token==='string'&&PROOF.test(saved.token)&&saved.expiresAt>Date.now())auth=saved;
    else sessionStorage.removeItem(sessionKey);
  }catch{try{sessionStorage.removeItem(sessionKey);}catch{}}
  async function api(path,method,body){
    if(!auth)throw Error('로그인해 주세요.');
    const response=await fetch(base.origin+path,{method,headers:{Authorization:'Bearer '+auth.token,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,cache:'no-store'});
    const data=await response.json();
    if(!response.ok){const e=Error(data.message||data.error||'계정 서버에 연결하지 못했습니다.');e.code=data.error;e.status=response.status;throw e;}
    return data;
  }
  // Non-federated test accounts use the same encrypted item API. Never replace a live session.
  async function loginForestTest(username,password){
    if(siteId!=='huyanghannun'||base.origin!=='https://softm-hannun-account.softm.workers.dev'||
       location.origin!=='https://huyanghannun.softm.net')throw Error('지원하지 않는 서비스입니다.');
    const active=()=>auth?.expiresAt>Date.now()||JSON.parse(sessionStorage.getItem(sessionKey)||'null')?.expiresAt>Date.now();
    if(active())throw Error('현재 계정에서 먼저 로그아웃해 주세요.');
    const response=await fetch(base.origin+'/api/apps/huyanghannun/test-session',{
      method:'POST',cache:'no-store',credentials:'omit',redirect:'error',
      headers:{'Content-Type':'application/json'},body:JSON.stringify({username,password})
    });
    if(!response.ok)throw Error(response.status===429?'잠시 후 다시 시도해 주세요.':'테스트 계정 정보를 확인해 주세요.');
    const value=await response.json();
    if(value.uid!=='qa-huyanghannun-20261227-v1'||!PROOF.test(value.accessToken)||value.expiresIn!==3600||active())
      throw Error('테스트 계정을 연결할 수 없습니다.');
    const session={token:value.accessToken,uid:value.uid,displayName:value.displayName,providers:[],expiresAt:Date.now()+3600000};
    sessionStorage.setItem(sessionKey,JSON.stringify(session));
    auth=session;
  }
  async function login(providerOrOptions=null){
    const options=providerOrOptions&&typeof providerOrOptions==='object'?providerOrOptions:{provider:providerOrOptions};
    const provider=options.provider??null;
    if(provider!==null&&!['google','kakao','naver'].includes(provider))throw Error('지원하지 않는 SNS 로그인입니다.');
    // Android must use its system browser. Embedded Google OAuth/WebView popups are unsupported.
    const nativeConfig=siteId==='weatherhannun'&&typeof window.WeatherHannunAndroid?.startCloudflareLogin==='function'
      ?{bridge:window.WeatherHannunAndroid,event:'weatherhannun:auth-return'}
      :siteId==='hydrogenstation'&&typeof window.HydrogenStationAndroid?.startCloudflareLogin==='function'
        ?{bridge:window.HydrogenStationAndroid,event:'hydrogenstation:auth-return'}
      :siteId==='evchargingstation'&&typeof window.EVChargingStationAndroid?.startCloudflareLogin==='function'
        ?{bridge:window.EVChargingStationAndroid,event:'evchargingstation:auth-return'}
      :siteId==='goldsignal'&&typeof window.GoldSignalAndroid?.startCloudflareLogin==='function'
        ?{bridge:window.GoldSignalAndroid,event:'goldsignal:auth-return'}
        :siteId==='foodhannun'&&typeof window.FoodHannunAndroid?.startCloudflareLogin==='function'
          ?{bridge:window.FoodHannunAndroid,event:'foodhannun:auth-return'}
        :siteId==='matjiphannun'&&typeof window.MatjipHannunAndroid?.startCloudflareLogin==='function'
          ?{bridge:window.MatjipHannunAndroid,event:'matjiphannun:auth-return'}
        :siteId==='tojihannun'&&typeof window.TojihannunAndroid?.startCloudflareLogin==='function'
          ?{bridge:window.TojihannunAndroid,event:'tojihannun:auth-return'}:null;
    const nativeBridge=nativeConfig?.bridge||null;
    const nativeEvent=nativeConfig?.event||null;
    const popup=nativeBridge?null:options.popup||window.open('about:blank','_blank','popup,width=480,height=780');
    if(!nativeBridge&&!popup)throw Error('로그인 팝업을 허용해 주세요.');
    try{
      const verifier=random(),proof=await digest(verifier),request=random();
      if(!PROOF.test(verifier)||!PROOF.test(proof)||!PROOF.test(request))throw Error('보안 난수 생성 오류');
      const url=new URL('/connect',base);
      url.searchParams.set('site',siteId);
      url.searchParams.set('origin',location.origin);
      url.searchParams.set('challenge',proof);
      url.searchParams.set('request',request);
      if(provider)url.searchParams.set('provider',provider);
      return await new Promise((resolve,reject)=>{
        let timer,watch,settled=false;
        const closePopup=()=>{try{popup?.close();}catch{}};
        const clean=()=>{
          window.removeEventListener('message',receive);
          if(nativeEvent)window.removeEventListener(nativeEvent,receiveNative);
          clearTimeout(timer);clearInterval(watch);
        };
        const stop=err=>{if(settled)return;settled=true;clean();closePopup();reject(err);};
        const accept=async code=>{
          if(settled)return;
          if(!PROOF.test(code))return stop(Error('잘못된 인증 응답입니다.'));
          settled=true;clean();
          try{
            const response=await fetch(base.origin+'/api/connect/exchange',{method:'POST',headers:{'Content-Type':'application/json'},
              body:JSON.stringify({site:siteId,origin:location.origin,code,verifier})});
            const value=await response.json();
            if(!response.ok)throw Error(value.message||'앱 로그인을 완료하지 못했습니다.');
            auth={token:value.accessToken,uid:value.uid,provider:provider||null,expiresAt:Date.now()+value.expiresIn*1000,
              displayName:typeof value.displayName==='string'?value.displayName.slice(0,120):'',
              photoURL:typeof value.photoURL==='string'?value.photoURL.slice(0,4096):'',
              providers:Array.isArray(value.providers)?value.providers.filter(v=>['google','kakao','naver'].includes(v)):[]};
            try{sessionStorage.setItem(sessionKey,JSON.stringify(auth));}catch{}
            closePopup();resolve({uid:auth.uid,provider:auth.provider});
          }catch(e){closePopup();reject(e);}
        };
        const receive=event=>{
          if(event.source!==popup||event.origin!==base.origin||event.data?.type!=='softm:authorization'||event.data?.requestId!==request)return;
          void accept(event.data.code);
        };
        const receiveNative=event=>{
          if(!nativeBridge||event.detail?.request!==request)return;
          try{nativeBridge.takeCloudflareLoginResult?.();}catch{}
          void accept(event.detail?.code);
        };
        window.addEventListener('message',receive);
        if(nativeBridge&&nativeEvent)window.addEventListener(nativeEvent,receiveNative);
        timer=setTimeout(()=>stop(Error('로그인 시간이 만료됐습니다.')),300000);
        if(nativeBridge){
          try{
            if(nativeBridge.startCloudflareLogin(url.href)!==true)throw Error('Android 앱에서 브라우저를 열 수 없습니다. 앱을 업데이트해 주세요.');
            const waiting=nativeBridge.takeCloudflareLoginResult?.();
            if(waiting){
              const result=JSON.parse(waiting);
              if(result.request===request)void accept(result.code);
            }
          }catch(e){stop(e);}
        }else{
          watch=setInterval(()=>{if(popup.closed)stop(Error('로그인 창이 닫혔습니다.'));},700);
          popup.location.assign(url.href);
        }
      });
    }catch(e){try{popup?.close();}catch{}throw e;}
  }
  function uid(){if(!auth||auth.expiresAt<=Date.now())throw Error('로그인을 다시 해 주세요.');return auth.uid;}
  async function get(itemId,{password}={}){
    const id=encodeURIComponent(itemId),u=uid();
    let result;
    try{result=await api('/api/apps/'+siteId+'/items/'+id,'GET');}
    catch(e){if(e.code==='item-not-found')return null;throw e;}
    return {id:itemId,revision:result.revision,value:await unseal(JSON.parse(result.payload),password,u+'/'+siteId+'/'+itemId)};
  }
  async function put(itemId,value,{password,expectedRevision=0}={}){
    const u=uid(),payload=JSON.stringify(await seal(value,password,u+'/'+siteId+'/'+itemId));
    return (await api('/api/apps/'+siteId+'/items/'+encodeURIComponent(itemId),'PUT',{payload,expectedRevision})).revision;
  }
  async function list({pageSize=30,cursor=null}={}){
    uid();
    if(!Number.isSafeInteger(pageSize)||pageSize<1||pageSize>100)throw Error('잘못된 목록 크기입니다.');
    const params=new URLSearchParams({limit:String(pageSize)});
    if(cursor)params.set('cursor',cursor);
    return api('/api/apps/'+siteId+'/items?'+params,'GET');
  }
  async function remove(itemId,{expectedRevision}={}){
    uid();return api('/api/apps/'+siteId+'/items/'+encodeURIComponent(itemId),'DELETE',{expectedRevision});
  }
  async function exchangeLedger(payload){
    if(siteId!=='gagyebu')throw Error('가계부 전용 API입니다.');
    if(!payload||payload.uid!==uid())throw Error('계정이 변경됐습니다. 다시 로그인해 주세요.');
    const response=await fetch('https://gagyebu-api.softm.workers.dev/api/apps/gagyebu/ledger',{
      method:'POST',headers:{Authorization:'Bearer '+auth.token,'Content-Type':'application/json'},
      body:JSON.stringify(payload),cache:'no-store'
    });
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw Error(data.error||'가계부 서버 연결에 실패했습니다.');
    return data;
  }
  async function exchangeCalcHistory(method='GET',body){
    if(siteId!=='calc'||!['GET','POST','DELETE'].includes(method))throw Error('허용되지 않은 계산 이력 요청입니다.');
    uid();
    const response=await fetch('https://calc-api.softm.workers.dev/api/apps/calc/history',{
      method,headers:{Authorization:'Bearer '+auth.token,...(body?{'Content-Type':'application/json'}:{})},
      body:body?JSON.stringify(body):undefined,cache:'no-store'
    });
    const data=await response.json().catch(()=>({}));
    if(!response.ok){const error=Error(data.error||'계산 이력 서버 연결에 실패했습니다.');error.code=data.error;error.status=response.status;throw error;}
    return data;
  }
  async function exchangeJuyuFavorites(method='GET',body){
    if(!auth?.token)throw Error('로그인이 필요합니다.');
    const response=await fetch('https://juyuhannun-api.softm.workers.dev/api/apps/juyuhannun/favorites',{
      method,headers:{Authorization:'Bearer '+auth.token,...(body?{'Content-Type':'application/json'}:{})},
      body:body?JSON.stringify(body):undefined,cache:'no-store'
    });
    const value=await response.json().catch(()=>({}));
    if(!response.ok){const error=Error(value.message||value.error||'찜한 주유소를 동기화하지 못했습니다.');error.code=value.error;throw error;}
    return value;
  }
  async function requestPersonal(path,method='GET',body){
    uid();
    const allowedPath = /^\/api\/personal\/(?:preferences|places)(?:\/[A-Za-z0-9_-]{1,80})?$/.test(path);
    if(siteId !== 'weatherhannun' || !allowedPath) throw Error('허용되지 않은 개인화 요청입니다.');
    const response=await fetch('https://weatherhannun-personal.softm.workers.dev'+path,{
      method,headers:{Authorization:'Bearer '+auth.token,...(body?{'Content-Type':'application/json'}:{})},
      body:body?JSON.stringify(body):undefined,cache:'no-store'
    });
    const data=await response.json();
    if(!response.ok){const e=Error(data.error||'개인화 저장 오류');e.status=response.status;throw e;}
    return data;
  }
  async function requestAuctionWorkspace(method='GET',body){
    if(siteId!=='auctionhannun'||!['GET','PUT'].includes(method))throw Error('허용되지 않은 경매 작업공간 요청입니다.');
    uid();
    // The auction workspace is NEVER stored in the account D1.
    const response=await fetch('https://auctionhannun-personal.softm.workers.dev/api/workspace',{
      method,headers:{Authorization:'Bearer '+auth.token,...(body?{'Content-Type':'application/json'}:{})},
      body:body?JSON.stringify(body):undefined,cache:'no-store'
    });
    const data=await response.json().catch(()=>({}));
    if(!response.ok){const e=Error(data.message||data.error||'경매 작업공간 서버 연결 오류');e.code=data.error;e.status=response.status;throw e;}
    return data;
  }
  async function logout(){
    try{if(auth&&auth.expiresAt>Date.now())await api('/api/apps/'+siteId+'/logout','POST',{});}
    finally{auth=null;try{sessionStorage.removeItem(sessionKey);}catch{}}
  }
  return {login,loginForestTest,get,put,list,remove,logout,exchangeLedger,exchangeCalcHistory,exchangeJuyuFavorites,requestPersonal,requestAuctionWorkspace,
    get currentUser(){return auth&&auth.expiresAt>Date.now()?{
      uid:auth.uid,provider:auth.provider||null,displayName:auth.displayName||'',photoURL:auth.photoURL||'',
      providerData:(auth.providers||[]).map(provider=>({providerId:provider==='google'?'google.com':provider}))
    }:null;}
  };
}
