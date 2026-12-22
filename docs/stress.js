(()=>{
const e=id=>document.getElementById(id), key='beast-demo-load-v1';
const raw=new URLSearchParams(location.search);let state={value:32,time:Date.now()},pending=32,lastNotice=false,accountMode=false,demoState=null;
try{const old=JSON.parse(localStorage.getItem(key));if(old&&Number.isFinite(old.value))state=old}catch{}
if(raw.has('demoLoad')&&/^\d{1,3}$/.test(raw.get('demoLoad')))state={value:Math.max(0,Math.min(100,+raw.get('demoLoad'))),time:Date.now()};
const scene=()=>'<div class="pot"><div class="vessel"></div><div class="vessel"></div></div><div class="plinth"></div><div class="bearcrew">'+[0,1,2,3].map(i=>avatar(i)).join('')+'</div><span class="sweat" aria-hidden="true">💧</span>';
e('mainScene').innerHTML=scene();
const floating=document.createElement('aside');floating.id='stressFloat';floating.className='wfloat hidden';floating.setAttribute('aria-label','小兽扛壶浮窗');floating.innerHTML='<button class="wclose" aria-label="关闭浮窗">×</button><div id="floatSceneStress" class="loadscene">'+scene()+'</div><div class="levelrow"><div id="floatLevelStress" class="loadlabel"></div><div class="loadscore" id="floatScoreStress"></div></div><div id="floatAdviceStress" class="wellnote"></div><div class="wellbuttons"><button class="primary" id="floatGame">解压游戏</button><button class="ghost" id="floatLater">稍后</button></div><span class="wellnote" id="floatSource">模拟数据 · 非健康测量</span>';document.body.append(floating);
const badge=document.createElement('button');badge.className='ghost welltopbtn';badge.textContent='小兽负荷';badge.onclick=()=>showStressFloat();document.body.append(badge);
floating.querySelector('.wclose').onclick=e('floatLater').onclick=()=>floating.classList.add('hidden');e('floatGame').onclick=()=>{floating.classList.add('hidden');showPoop()};
for(const [id,i] of [['watchBeast',0],['phoneBeast',0],['gameBeast1',1],['gameBeast2',2],['merch1',0],['merch2',3]])e(id).innerHTML=avatar(i);
const labels=['轻松扛壶','略有鸭梨','小兽有点累','小兽请求休息'],colors=['#527c61','#9b8848','#b47c40','#b45f51'],tips=['今天的壶没那么重，按自己的节奏来。','感觉重量增加了，可以适当调整节奏。','要不要先放下手里的事，休息一下？','小兽扛不住啦！可以离开屏幕休息，或玩一局轻量解压游戏。'];
function paint(notify=true){const n=state.value,l=n<35?0:n<60?1:n<80?2:3;for(const id of ['mainScene','floatSceneStress']){const d=e(id);d.style.setProperty('--sink',l*3+'px');d.style.setProperty('--tilt',l*1.5+'deg');d.classList.toggle('heavy',l>=2)}for(const id of ['wellness','stressFloat'])e(id).style.setProperty('--loadcolor',colors[l]);e('mainScore').textContent=n;e('mainLevel').textContent=labels[l];e('mainMeter').style.width=n+'%';e('mainAdvice').textContent=tips[l];e('mainTime').textContent=(accountMode?'手机记录 · ':'模拟同步 · ')+new Date(state.time).toLocaleTimeString();e('floatScoreStress').textContent=n;e('floatLevelStress').textContent=labels[l];e('floatAdviceStress').textContent=tips[l];badge.textContent='小兽负荷 '+n;if(notify&&l>=2&&!lastNotice&& !raw.has('phone'))showStressFloat();lastNotice=l>=2;}
window.showStressFloat=()=>floating.classList.remove('hidden');
window.presetStress=v=>{pending=v;e('stressSlider').value=v;e('pendingVal').textContent=v;e('watchVal').textContent=v;e('watchLevel').textContent=v<35?'轻松':v<60?'有负荷':v<80?'有点累':'建议休息'};
e('stressSlider').oninput=ev=>presetStress(+ev.target.value);
window.syncStress=()=>{if(accountMode)return;state={value:pending,time:Date.now()};try{localStorage.setItem(key,JSON.stringify(state))}catch{}paint();e('syncStatus').textContent='已同步模拟负荷 '+pending+'。'+(pending>=60?'网页端已触发休息提醒。':'网页端状态已更新。')};
window.addEventListener('storage',ev=>{if(!accountMode&&ev.key===key&&ev.newValue){try{state=JSON.parse(ev.newValue);presetStress(state.value);paint()}catch{}}});
function shareURL(phone=false,snapshot=false){const u=new URL(location.href);u.search='';if(phone)u.searchParams.set('phone','1');if(snapshot&&!accountMode)u.searchParams.set('demoLoad',state.value);return u.href}
async function copy(url){try{await navigator.clipboard.writeText(url);e('syncStatus').textContent='链接已复制：可发到另一台设备。'}catch{e('syncStatus').textContent=url; e('syncStatus').style.overflowWrap='anywhere'}}
window.copyMobileLink=()=>copy(shareURL(true,false));window.copySnapshot=()=>{if(!accountMode)copy(shareURL(false,true))};window.reportRelax=v=>{e('feedbackLine').textContent=v?'已记录本次主观反馈：轻松一点。模拟负荷不变。':'已记录本次主观反馈：暂时没有变化。可以先休息。'};
const prev=goHome;goHome=function(){e('wellness').classList.add('hidden');prev()};window.showWellness=()=>{goHome();e('home').classList.add('hidden');e('wellness').classList.remove('hidden');window.scrollTo(0,0)};
window.setAccountSnapshot=(s,signedIn=false)=>{
if(signedIn&&!accountMode){demoState={...state};lastNotice=false;}
if(!signedIn&&accountMode){state=demoState||{value:32,time:Date.now()};demoState=null;lastNotice=false;}
accountMode=signedIn;
document.querySelector('.demoTag').textContent=signedIn?'账号联动 · 手机共享状态':'三端交互测试 · 模拟数据';
e('floatSource').textContent=signedIn?'手机共享 · 非医疗诊断':'模拟数据 · 非健康测量';
const simulator=e('stressSlider').closest('.wellcard');if(simulator)simulator.style.display=signedIn?'none':'';
if(!signedIn){presetStress(state.value);paint(false);return;}
const t=Date.parse(s?.load_at||'');if(Number.isFinite(s?.load_score)&&Number.isFinite(t)&&t<=Date.now()&&Date.now()-t<86400000){state={value:s.load_score,time:t};paint();return;}
for(const id of ['mainScore','floatScoreStress'])e(id).textContent='—';
for(const id of ['mainLevel','floatLevelStress'])e(id).textContent='等待手机共享';
for(const id of ['mainAdvice','floatAdviceStress'])e(id).textContent='暂无近期负荷参考。请在手机 App 授权并同步。';
e('mainTime').textContent='暂无有效手机记录';e('mainMeter').style.width='0%';badge.textContent='小兽负荷';
for(const id of ['mainScene','floatSceneStress']){e(id).classList.remove('heavy');e(id).style.setProperty('--sink','0px');e(id).style.setProperty('--tilt','0deg');}lastNotice=false;floating.classList.add('hidden');
};
presetStress(state.value);paint(false);if(raw.has('phone')){e('wellness').classList.add('phone-mode');badge.classList.add('hidden')}showWellness();
})();
