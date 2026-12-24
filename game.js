'use strict';
const money=v=>'¥'+v.toLocaleString('ja-JP'), panel=$('panel');
let best=0;
try{best=Number(localStorage.getItem('mt_best_v1'))||0}catch{}
$('record').textContent=money(best);
const places=['東京駅','銀座四丁目','お台場海浜公園','六本木ヒルズ','浅草・雷門','新宿駅東口','渋谷駅','東京タワー','豊洲市場','池袋駅西口'];
// Online passenger model: predict completion rates from this driver's
// previous trips. Prefer requests near a 65% predicted success rate.
const requests=[
 {title:'ぴったり停めて！ 誤差1.5m以内',test:g=>Math.abs(g.goal-g.pos)<=1.5,reply:'停車、お見事！'},
 {title:'急いでます！ 7秒以内に到着',test:g=>g.elapsed<=7,reply:'間に合いました！'},
 {title:'ゆっくりお願い。時速55km以下',test:g=>g.peak*3.6<=55,reply:'快適でした！'}];
function pick(g){
let choice=0,high=-2;
g.model.forEach(([yes,no],i)=>{
const p=yes/(yes+no),score=-Math.abs(.65-p)+.28/Math.sqrt(yes+no)+(i===g.ask?-.36:0)+Math.random()*.17;
if(score>high){high=score;choice=i}
});return choice
}
function fresh(){return {mode:'home',pos:0,v:0,press:false,riding:false,person:0,goal:42,tol:4.5,time:90,fare:0,rides:0,perfect:0,wait:0,returning:false,ask:-1,model:[[2,2],[3,2],[2,2]],to:-1,peak:0,elapsed:0,tip:0,feedback:''}}
let g=fresh(),last=0,holding=null;
function release(){holding=null;g.press=false}
function visibility(){
const home=g.mode==='home';
$('home').hidden=!home;$('run').hidden=home;$('pause').hidden=home;$('how').hidden=!home;$('tools').hidden=panel.open;
$('full').hidden=!(document.fullscreenEnabled||document.webkitFullscreenEnabled)
}
function go(mode){
release();if(panel.open)panel.close();g.mode=mode;visibility();last=performance.now()
}
function start(){g=fresh();go('ready');hud()}
function modal(type){
release();
if(type==='pause')g.mode='pause';
$('heading').textContent={help:'遊び方',pause:'休憩中',end:'本日の売上'}[type];
$('guide').hidden=type!=='help';$('result').hidden=type!=='end';
$('share').hidden=type!=='end';$('share').textContent='結果をシェア';$('homeBtn').textContent='タイトルへ';
$('primary').textContent={help:'営業開始',pause:'運転を再開',end:'もう一度遊ぶ'}[type];
$('primary').onclick=type==='pause'?()=>go(g.resume):start;
panel.showModal();panel.scrollTop=0;visibility()
}
function pause(){
if(['play','ready'].includes(g.mode)){g.resume=g.mode;modal('pause')}
}
function finish(){
g.mode='end';g.time=0;
let isBest=g.fare>best;
best=Math.max(best,g.fare);$('record').textContent=money(best);
try{localStorage.setItem('mt_best_v1',best)}catch{}
$('rank').textContent=g.fare>=10000?'伝説の運転手':g.fare>=7500?'湾岸のエース':g.fare>=4500?'ベテラン運転手':g.fare>=1500?'街の頼れる運転手':'新人ドライバー';
$('total').textContent=money(g.fare);$('summary').textContent='送迎 '+g.rides+'組　ぴったり停車 '+g.perfect+'回';
$('newbest').textContent=isBest?'最高売上を更新！':'最高売上 '+money(best);
modal('end')
}
function nextStop(){
const error=Math.abs(g.goal-g.pos),perfect=error<=1,acc=perfect?300:error<=2?150:50;
if(perfect)g.perfect++;
let precision=perfect?'ぴったり！':'誤差 '+error.toFixed(1)+'m';
g.wait=1.36;
if(!g.riding){
g.tip=acc;g.riding=true;g.to=(g.to+1+Math.floor(Math.random()*(places.length-1)))%places.length;
g.feedback=precision+'　ご乗車！';
g.ask=pick(g);g.goal=g.pos+54+Math.floor(Math.random()*23);
g.elapsed=g.peak=0
}else{
const ok=requests[g.ask].test(g);
requests.forEach((q,i)=>g.model[i][q.test(g)?0:1]++);
const reward=800+g.tip+acc+(ok?500:0);
g.fare+=reward;g.rides++;g.feedback=(ok?requests[g.ask].reply:precision)+'　+'+money(reward);
g.riding=false;g.goal=g.pos+38+Math.floor(Math.random()*26);g.person=(g.person+1+Math.floor(Math.random()*3))%4
}
g.tol=Math.max(2.8,4.5-g.rides*.25);release()
}
const brake=9,accel=6;
function tick(dt){
if(g.mode!=='play')return;
g.time-=dt;
if(g.time<=0){finish();return}
if(g.wait>0){g.wait=Math.max(0,g.wait-dt);return}
if(g.riding)g.elapsed+=dt;
if(g.returning){
g.pos=Math.max(g.goal+g.tol-.15,g.pos-10*dt);
if(g.pos<=g.goal+g.tol){g.returning=false;nextStop()}
return
}
let v0=g.v;
g.v=g.press?Math.min(21,g.v+accel*dt):Math.max(0,g.v-brake*dt);
g.pos+=.5*(v0+g.v)*dt;
g.peak=Math.max(g.peak,g.v);
if(g.pos>g.goal+g.tol)release();
if(g.v===0){
if(g.pos>g.goal+g.tol)g.returning=true;
else if(g.goal-g.pos<=g.tol)nextStop()
}
}
function put(id,value){let el=$(id);if(el.textContent!==value)el.textContent=value}
function hud(){
let dist=g.goal-g.pos,remain=dist-g.v*g.v/(2*brake),late=remain < -g.tol;
const now=g.press&&remain<=Math.max(g.tol,g.v*.29);
let hint='離すとブレーキ',action=g.press?'加速中':'長押しで加速',note='';
if(g.mode==='ready'){note='長押しでスタート！'}
else if(g.wait>0){note=g.feedback;action='停車中';hint=g.riding?'目的地へ向かおう':'次のお客さんを探そう'}
else if(g.returning||dist< -g.tol){action='自動でバック';hint='そのままお待ちください'}
else if(now){action='今、離す！';hint='指を離して停車';note=action}
else if(!g.press&&g.v>0){action='ブレーキ中';hint=late?'通り過ぎると自動でバック':remain>g.tol?'もう少し加速しよう':'そのまま停車！'}
else if(g.press){hint='合図が出たら離そう'}
else if(dist<18)hint='短く押して微調整';
put('fare',money(g.fare));put('clock',Math.max(0,g.time).toFixed(1)+' 秒');
$('clock').style.color=g.time<=10?'#ff8585':'white';
put('dest',g.riding?'送迎中　'+places[g.to]+'まで':'空車　お客さんまで');
put('meters',(dist<0?'超過 ':'あと ')+Math.abs(dist).toFixed(1)+' m');
put('wish',g.riding?requests[g.ask].title+(g.ask===1?'（残り'+Math.max(0,7-g.elapsed).toFixed(1)+'秒）':''):'車の中央を黄色い枠に合わせよう');
put('notice',note);put('km',String(Math.round(g.v*3.6)));put('pedal',action);put('hint',hint);
$('pedal').classList.toggle('on',g.press);$('pedal').classList.toggle('release',now)
}
function down(id){
if(holding!==null||g.wait>0||g.returning||panel.open||g.pos>g.goal+g.tol)return;
if(g.mode==='ready')g.mode='play';
if(g.mode==='play'){holding=id;g.press=true}
}
$('pedal').onpointerdown=e=>{e.preventDefault();$('pedal').setPointerCapture(e.pointerId);down(e.pointerId)};
for(let event of ['pointerup','pointercancel','lostpointercapture'])$('pedal').addEventListener(event,e=>{if(holding===e.pointerId)release()});
window.addEventListener('keydown',e=>{
if(panel.open)return;
if(e.code==='Space'&&g.mode!=='home'){e.preventDefault();if(!e.repeat)down('key')}
if(e.code==='Escape'||e.code==='KeyP')pause()
});
window.addEventListener('keyup',e=>{if(e.code==='Space'&&holding==='key')release()});
window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
$('pedal').oncontextmenu=e=>e.preventDefault();
$('start').onclick=start;$('help').onclick=$('how').onclick=()=>modal('help');$('pause').onclick=pause;
$('homeBtn').onclick=()=>{g=fresh();go('home')};
panel.oncancel=e=>{e.preventDefault();if(g.mode==='pause')go(g.resume);else $('homeBtn').click()};
$('full').onclick=async()=>{try{
if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
else await (document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen).call(document.documentElement)
}catch{$('full').hidden=true}};
$('share').onclick=async()=>{
const text='深夜タクシー｜90秒で'+g.rides+'組を送迎！ 売上 '+money(g.fare)+'（'+$('rank').textContent+'）',url=location.href.split(/[?#]/)[0];
try{if(navigator.share)await navigator.share({title:'深夜タクシー',text,url});
else{await navigator.clipboard.writeText(text+' '+url);put('share','結果とURLをコピーしました')}}catch(e){if(e.name!=='AbortError')prompt('結果とURLをコピー',text+' '+url)}
};
function frame(t){
let dt=Math.max(0,(t-last)/1000);last=t;
if(dt>.65&&g.mode==='play')pause();
while(dt>0&&g.mode==='play'){let step=Math.min(dt,1/120);tick(step);dt-=step}
if(g.mode!=='home')hud();
draw(t/1000,g);requestAnimationFrame(frame)
}
visibility();requestAnimationFrame(frame)
