// Identity-only Cloudflare account boot; legacy Firebase vault is opt-in.
import {createAccountContext} from './site-account.mjs?v=20261117-hannun-rollout-1';
import {mountSiteAccount} from './account-menu.mjs?v=20261112-header-slot-1';

const siteId=new URL(import.meta.url).searchParams.get('site');
const SITES=Object.freeze({
  hannunae:{
    name:'한눈애',
    accountTarget:'#siteAccountSlot'
  },
  geuriumpoetry:{
    name:'그리움과 시',
    accountTarget:'#siteAccountSlot'
  },
  policyfundfinder:{
    name:'지원한눈',
    accountTarget:'.topbar .header-actions, .mobile-header',
    legacyVaultUrl:'https://policyfundfinder.designboard.net/?legacyAccount=1'
  },
  evchargingstation:{
    name:'충전한눈',
    accountTarget:'.app-header .header-right, .app-header',
    legacyVaultUrl:'?legacyAccount=1'
  },
  hydrogenstation:{
    name:'수소한눈',
    accountTarget:'.topbar, .mobile-map-side-actions, .map-top',
    legacyVaultUrl:'?legacyAccount=1'
  },
  foodhannun:{
    name:'음식한눈',
    accountTarget:'.site-header .header-nav, .site-header .header-inner, .site-header'
  },
  huyanghannun:{
    name:'휴양림한눈',
    accountTarget:'#forest-pilot .hn-header, .site-header .header-actions'
  },
  homecare:{
    name:'돌봄한눈',
    accountTarget:'.stitch-app-header, .head-row, .page-head',
    legacyVaultUrl:'?legacyAccount=1'
  }
});

function mount(){
  const settings=SITES[siteId];
  if(!settings||location.protocol==='file:'||location.hostname==='appassets.androidplatform.net')return;
  if(siteId!=='huyanghannun'&&new URL(location.href).searchParams.get('legacyAccount')==='1'){
    // Explicit recovery of old encrypted backups; never silently merge UID or data.
    import('./boot.mjs?site='+encodeURIComponent(siteId)+'&v=20261029-account-1')
      .catch(()=>console.warn('이전 보관소 화면을 불러올 수 없습니다.'));
    return;
  }
  const account=createAccountContext({
    siteId,
    sdkLoader:()=>import('./cloudflare-site-sdk.mjs?v=20261224-huyang-account-1'),
    accountPageUrl:'https://softm-hannun-account.softm.workers.dev/account',
    legacyVaultUrl:settings.legacyVaultUrl
  });
  const ui=mountSiteAccount({
    siteId,name:settings.name,account,accountTarget:settings.accountTarget,vault:null
  });
  window.SoftmAccounts ||= new Map();
  window.SoftmAccounts.set(siteId,account);
  window.dispatchEvent(new CustomEvent('softm:account-ready',{detail:{siteId,account,backend:'cloudflare'}}));
  window.addEventListener('pagehide',()=>{
    ui.destroy();
    account.destroy();
    if(window.SoftmAccounts?.get(siteId)===account)window.SoftmAccounts.delete(siteId);
  },{once:true});
}
if(siteId){
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});
  else mount();
}
