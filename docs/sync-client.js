/* Transport-independent account API. No health data is written until explicit consent. */
(function(root){
 const C=root.BEAST_SYNC_CONFIG||{}, url=String(C.url||'').replace(/\/$/,''), key=C.key||'';
 const ready=/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)&&typeof key==='string'&&key.length>20;
 const native=root.webkit?.messageHandlers?.syncBridge;
 if(!native&&root.location?.hash?.includes('access_token='))root.history?.replaceState(null,'',root.location.pathname+root.location.search);
 let session=null, refreshing=null;
 const pending=new Map();
 root.beastNativeResult=(id,value)=>{const p=pending.get(id);if(p){pending.delete(id);clearTimeout(p.timer);value?.error?p.reject(Error(value.error)):p.resolve(value)}};
 function bridge(action,body={}){
   return new Promise((resolve,reject)=>{const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");const timer=setTimeout(()=>{pending.delete(id);reject(Error('网络请求超时，请重试。'))},25000);pending.set(id,{resolve,reject,timer});native.postMessage({id,action,...body})});
 }
 function storage(action,value){
   if(native)return bridge(action,action==='save'?{value:JSON.stringify(value)}:{}).then(x=>x.value?JSON.parse(x.value):null);
   try{if(action==='save')sessionStorage.setItem('beast-auth-v1',JSON.stringify(value));else if(action==='clear')sessionStorage.removeItem('beast-auth-v1');else return Promise.resolve(JSON.parse(sessionStorage.getItem('beast-auth-v1')||'null'));}catch{}
   return Promise.resolve(null);
 }
 async function request(path,method='GET',body,token,prefer){
   if(!ready)throw Error('尚未配置同步服务。');
   let status,data;
   if(native){const res=await bridge('request',{path,method,body:body??null,token:token||'',prefer:prefer||''});status=res.status;data=res.data;}
   else {
     const headers={apikey:key,'Content-Type':'application/json'};
     if(token)headers.Authorization='Bearer '+token;
     if(prefer)headers.Prefer=prefer;
     const r=await fetch(url+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',credentials:'omit',redirect:'error'});
     status=r.status;const raw=await r.text();try{data=raw?JSON.parse(raw):null}catch{data=null;}
   }
   if(status<200||status>=300){const message=status===401?'登录已失效，请重新登录。':status===429?'请求过于频繁，请稍后重试。':status===400?'操作未成功，请检查账号密码或邮箱验证状态。':status===403?'没有访问权限。':'同步服务暂不可用（'+status+'）。';const e=Error(message);e.status=status;throw e;}
   return data;
 }
 function accept(data){if(!data?.access_token||!data?.refresh_token||!data?.user?.id)throw Error('请先验证邮箱后登录。');session={access_token:data.access_token,refresh_token:data.refresh_token,expires_at:data.expires_at||Math.floor(Date.now()/1000)+(data.expires_in||3600),user:{id:data.user.id,email:data.user.email||''}};return storage('save',session).then(()=>session.user);}
 async function login(email,password){return accept(await request('/auth/v1/token?grant_type=password','POST',{email,password}));}
 async function signup(email,password){const r=await request('/auth/v1/signup','POST',{email,password});if(r?.access_token){await accept(r);return true;}return false;}
 async function logout(){const old=session;session=null;await storage('clear');if(old?.access_token)try{await request('/auth/v1/logout?scope=local','POST',undefined,old.access_token)}catch{}}
 async function token(){if(!session)throw Error('请先登录。');if(session.expires_at>Date.now()/1000+60)return session.access_token;if(!refreshing){const old=session;refreshing=(async()=>{try{const data=await request('/auth/v1/token?grant_type=refresh_token','POST',{refresh_token:old.refresh_token});if(session!==old)throw Error('账号已切换。');await accept(data);return session.access_token;}catch(e){if(session===old&&[400,401].includes(e.status)){session=null;await storage('clear');}throw e;}finally{refreshing=null;}})();}return refreshing;}
 async function restore(){if(!ready)return null;try{session=await storage('load');if(session){await token();return session.user;}}catch{session=null;await storage('clear');}return null;}
 const base='/rest/v1/companion_snapshots';
 async function read(){const t=await token();const rows=await request(base+'?select=*&limit=1','GET',undefined,t);return Array.isArray(rows)?rows[0]||null:null;}
 async function write(snapshot){const t=await token();const body={...snapshot,user_id:session.user.id};const rows=await request(base+'?on_conflict=user_id','POST',body,t,'resolution=merge-duplicates,return=representation');return rows?.[0]||null;}
 async function erase(){const t=await token();return request(base+'?user_id=eq.'+encodeURIComponent(session.user.id),'DELETE',undefined,t);}
 root.BeastSync={ready,login,signup,logout,restore,read,write,erase,user:()=>session?.user||null};
})(window);
