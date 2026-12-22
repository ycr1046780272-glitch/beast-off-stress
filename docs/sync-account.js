(function(){
 const api=window.BeastSync, box=document.getElementById('accountPanel');if(!box||!api)return;
 const phone=box.dataset.role==='phone',native=!!window.webkit?.messageHandlers?.syncBridge;
 const $=id=>box.querySelector('[data-sync="'+id+'"]');
 box.innerHTML='<h2>'+ (phone?'连接电脑网页':'登录小兽账号')+'</h2><p class="sync-notice">手机与电脑使用同一邮箱账号。同步信息仅对登录该账号的人可见。</p><div data-sync="config" hidden class="sync-notice">账号服务尚未配置，当前不接受登录或上传。请先完成 Supabase 项目接入。</div><form data-sync="form"><label>邮箱<input data-sync="email" type="email" autocomplete="email" required placeholder="你的邮箱"></label><label>密码<input data-sync="password" type="password" minlength="8" autocomplete="current-password" required placeholder="至少 8 位"></label><div class="sync-actions"><button type="submit">登录</button><button type="button" class="alt" data-sync="register">注册账号</button></div></form><div data-sync="session" hidden><p><strong data-sync="who"></strong></p>'+(phone?'<p class="sync-notice">手机是本测试版的数据来源。点击立即同步后，才会上传所选内容；可开启 App 前台自动更新。</p><label class="sync-check"><input type="checkbox" data-sync="drink"> 同步今日饮品总量与个人目标（不上传饮品明细）</label><label class="sync-check"><input type="checkbox" data-sync="load"> 同步小兽身体负荷参考值和记录时间（不上传心率、HRV 或健康记录）</label><label class="sync-check"><input type="checkbox" data-sync="auto"> App 前台自动同步所选内容</label><p class="sync-notice">昵称、角色、能量及所选内容将传至项目的 Supabase 数据库。在切换至另一账号前，请确认当前设备资料属于该账号。</p><div class="sync-actions"><button data-sync="publish">立即同步</button><button class="sync-danger" data-sync="erase">清除云端资料</button><button class="alt" data-sync="logout">退出账号</button></div>':'<div data-sync="summary" class="sync-summary"></div><div class="sync-actions"><button data-sync="refresh">刷新手机信息</button><button class="alt" data-sync="logout">退出账号</button></div>')+'</div><p data-sync="message" class="sync-notice" role="status" aria-live="polite"></p>';
 const msg=t=>{$('message').textContent=t;};
 let working=false, autoTimer=null, lastSent='', generation=0;
 function show(){const u=api.user();$('form').hidden=!!u||!api.ready;$('session').hidden=!u;$('config').hidden=api.ready;if(u)$('who').textContent=u.email||'已登录';if(!phone)window.setAccountSnapshot?.(null,!!u);if(!u&&autoTimer){clearTimeout(autoTimer);autoTimer=null;}if(!phone&&u)refresh();}
 async function run(fn){if(working)return;working=true;box.querySelectorAll('button').forEach(b=>b.disabled=true);try{await fn()}catch(e){msg(e.message||'操作失败，请重试。');if(!api.user())show();}finally{working=false;box.querySelectorAll('button').forEach(b=>b.disabled=false);}}
 $('form').addEventListener('submit',ev=>{ev.preventDefault();run(async()=>{await api.login($('email').value.trim(),$('password').value);$('password').value='';msg('已登录。');show();});});
 $('register').onclick=()=>{if(!$('form').reportValidity())return;run(async()=>{const signed=await api.signup($('email').value.trim(),$('password').value);$('password').value='';msg(signed?'注册成功，请选择同步范围。':'请打开邮箱完成验证，然后返回登录。');show();});};
 $('logout').onclick=()=>run(async()=>{generation++;if(phone){['drink','load','auto'].forEach(x=>$(x).checked=false);lastSent='';}await api.logout();show();msg('已退出。云端已同步记录不会自动删除。');});
 const names=['梨梨','鱼鱼','卷卷','躺躺'];
 function display(s){const area=$('summary');area.replaceChildren();if(!s){area.textContent='手机尚未上传资料，登录手机 App 并点击「立即同步」。';return;}
   const avatar=document.createElement('img');avatar.src='beast-'+Math.max(0,Math.min(3,Number(s.beast)||0))+'.svg';avatar.className='sync-avatar';avatar.alt='';
   const title=document.createElement('h3');title.textContent=(s.nickname||'我的小兽')+' · '+names[s.beast];area.append(avatar,title);
   const grid=document.createElement('div');grid.className='sync-grid';const day=new Date();const today=day.getFullYear()+'-'+String(day.getMonth()+1).padStart(2,'0')+'-'+String(day.getDate()).padStart(2,'0');
   const stale=s.load_at&&Date.now()-Date.parse(s.load_at)>86400000;
   const rows=[['松弛能量',s.energy],['饮品记录',s.drink_ml==null?'未共享':s.drink_day!==today?'非今日记录':s.drink_ml+' mL'],['饮品目标',s.drink_goal>0?s.drink_goal+' mL':'未设置 / 未共享'],['身体负荷参考',s.load_score==null?'未共享':stale?'记录已过期':s.load_score+' /100']];
   rows.forEach(([a,b])=>{const c=document.createElement('div'),l=document.createElement('small'),v=document.createElement('strong');l.textContent=a;v.textContent=b;c.append(l,v);grid.append(c)});area.append(grid);
   const t=document.createElement('p');t.className='sync-notice';t.textContent='手机同步于 '+new Date(s.updated_at).toLocaleString('zh-CN')+'。负荷是实验性参考，非医疗诊断。';area.append(t);
 }
 let fetching=false;
 async function refresh(){if(phone||!api.user()||fetching)return;fetching=true;const g=generation;try{const s=await api.read();if(g!==generation)return;display(s);window.setAccountSnapshot?.(s,true);msg('手机信息已刷新。');}catch(e){if(g===generation){msg(e.message);window.setAccountSnapshot?.(null,!!api.user());if(!api.user())show();}}finally{fetching=false;}}
 if(phone){
   function snapshot(){const s=window.beastPhoneSnapshot?.();if(!s)throw Error('本机数据尚未准备好。');return {nickname:s.nickname,beast:s.beast,energy:s.energy,drink_day:$('drink').checked?s.drink_day:null,drink_ml:$('drink').checked?s.drink_ml:null,drink_goal:$('drink').checked?s.drink_goal:null,load_score:$('load').checked?s.load_score:null,load_at:$('load').checked?s.load_at:null};}
   async function publish(force){if(!api.user()||(!force&&!$('auto').checked)||!native)return;const s=snapshot(),fingerprint=JSON.stringify(s);if(!force&&fingerprint===lastSent)return;const result=await api.write(s);lastSent=fingerprint;msg('已同步 '+new Date(result?.updated_at||Date.now()).toLocaleTimeString('zh-CN'));}
   $('publish').onclick=()=>run(()=>publish(true));
   $('erase').onclick=()=>{if(!confirm('删除这个账号云端的小兽资料？手机本地记录不会受影响。'))return;run(async()=>{$('auto').checked=false;['drink','load'].forEach(x=>$(x).checked=false);await api.erase();lastSent='';msg('云端资料已清除。');});};
   function schedule(){if(!api.user()||!$('auto').checked||working||document.hidden)return;clearTimeout(autoTimer);autoTimer=setTimeout(()=>run(()=>publish(false)),700);}
   window.beastSyncChanged=schedule;
   ['drink','load','auto'].forEach(k=>$(k).onchange=()=>{if(k==='auto'&&$('auto').checked){schedule();return;}if(k!=='auto'){msg('共享范围已变更。点击「立即同步」更新云端。');schedule();}});
   document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule();});
   if(!native){$('register').disabled=true;}
 }else{$('refresh').onclick=refresh;setInterval(()=>{if(!document.hidden)refresh()},15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});}
 api.restore().then(show);show();
})();
