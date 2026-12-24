'use strict';
const query=new URLSearchParams(location.search);
const V=/^([2-9]|1[01])$/.test(query.get('v'))?+query.get('v'):11;
const archive=['','初代・90秒の深夜営業','停車位置の予測メーター','連続停車コンボ','雨と雪の運転','車庫と車種選択','エリア別の営業ルート','乗客AIとVIP送迎','運転実績と限定カラー','日替わりチャレンジ','対戦リンクと売上レース','3Dナイトドライブ'];
const cars=[
 ['シティセダン','バランス型',6,9,21],
 ['スプリンター','加速重視',7.7,8.4,23],
 ['ワゴン','ブレーキ重視',5.6,11.5,19.5]
];
const paints=['イエロー','コーラル','ミント','ライラック','パール'];
const regions=['東京タワー','湾岸','ネオン街'], skies=['晴れ','雨','雪'];
const routes=[['東京駅','銀座四丁目','東京タワー','六本木','日比谷'],['お台場海浜公園','豊洲市場','有明','竹芝ふ頭','晴海'],['新宿駅東口','渋谷駅','池袋駅西口','秋葉原','上野広小路']];
const money=n=>'¥'+n.toLocaleString('ja-JP'),panel=$('panel');
function read(key,fallback=0){try{return JSON.parse(localStorage.getItem('mt_'+key))??fallback}catch{return fallback}}
function save(key,val){try{localStorage.setItem('mt_'+key,JSON.stringify(val))}catch{}}
const book=read('career',{runs:0,rides:0,perfect:0,combo:0,vips:0,weather:0,total:0,log:[]});
const medals=[['初乗務','1組を送迎',()=>book.rides>=1],['職人技','ぴったり停車を累計10回',()=>book.perfect>=10],['連続の達人','5連続コンボを達成',()=>book.combo>=5],['雨にも負けず','雨か雪で1組を送迎',()=>book.weather>0],['お得意様','VIPの希望を1回達成',()=>book.vips>0],['一流の運転手','累計売上3万円',()=>book.total>=30000]];
function unlocked(i){return i<3||V>=8&&medals.filter(m=>m[2]()).length>=(i===3?2:5)}
const config=read('choice'+V,V===11?read('choice10',{car:0,sky:0,region:0,color:0}):{car:0,sky:0,region:0,color:0});
let day=()=>Number(new Date(Date.now()+32400000).toISOString().slice(0,10).replaceAll('-',''));
let mode='normal',code=0,rival=null,model,random,route,key,best,ghost=null,brake,accel,vmax,g,last=0,holding=null;
const pack=n=>n.toString(36);
function challenge(){
if(V<10||!location.hash.startsWith('#race='))return null;
let data=location.hash.slice(6);
if(!/^[0-9a-z.]{10,240}$/.test(data))return null;
let parts=data.split('.'),sequence=parts.splice(4,1)[0];
if(!/^[0-5]{1,16}$/.test(sequence))return null;
let [s,a,w,m,...values]=parts.map(x=>parseInt(x,36));
if(!s||s>4294967295||![a,w,m].every(n=>[0,1,2].includes(n))||values.length%2||values.length>32||!values.length)return null;
let list=[],lastTime=0,sum=0;
for(let i=0;i<values.length;i+=2){
let t=values[i],f=values[i+1];
if(!(t>=lastTime+65&&t<=900&&f>=sum+900&&f<=sum+3200&&f%50===0))return null;
list.push([t,f]);lastTime=t;sum=f
}
if(sequence.length<list.length)return null;
return {s,a,w,m,list,sum,sequence}
}
rival=challenge();if(rival)mode='race';
function configure(){
let a=config.region,w=config.sky,m=config.car;
if(mode==='daily'){
code=day();let r=seed(code);r();a=Math.floor(r()*3);w=Math.floor(r()*3);m=Math.floor(r()*3)
}else if(mode==='race'){({s:code,a,w,m}=rival)}
else code=1+Math.floor(Math.random()*4294967294);
vehicle=V>=5?m:0;weather=V>=4?w:0;area=V>=6?a:0;
skin=V>=5&&unlocked(config.color)?config.color:0;
route=V>=6?routes[area]:routes.flat();random=seed(code);
accel=cars[vehicle][2];brake=cars[vehicle][3]*[1,.81,.68][weather];vmax=cars[vehicle][4];
key='v'+V+'_'+(mode==='daily'?code:mode==='race'?'race_'+[code,area,weather,vehicle].join('_'):'normal');
let rec=read(key,{fare:0,list:[]});best=rec.fare;ghost=mode==='race'?rival.list:mode==='daily'?rec.list:null;
model=mode==='normal'&&V>=7?read('ai'+V,null):null;
model??=[[2,2],[3,2],[2,2],[3,2],[2,2],[3,2]];
resize();put('record',money(best));
put('ribbon',mode==='race'?'対戦目標　'+money(rival.sum):mode==='daily'?'本日の挑戦　'+regions[area]+'・'+skies[weather]:[V>=6?regions[area]:'',V>=4?skies[weather]:'',V>=5?cars[vehicle][0]:''].filter(Boolean).join('　/　'));
}
function fresh(){return {mode:'home',pos:0,v:0,press:false,riding:false,person:0,goal:42,tol:4.5,time:90,fare:0,rides:0,perfect:0,wait:0,returning:false,ask:-1,to:-1,peak:0,elapsed:0,tip:0,feedback:'',combo:0,high:0,extra:0,spark:0,vip:false,vips:0,brakes:0,reversed:false,history:[],sequence:"",hits:0,backups:0,bonus:0}}
function put(id,value){if($(id).textContent!==value)$(id).textContent=value}
function show(id,yes){$(id).hidden=!yes}
function release(){holding=null;g.press=false}
function visibility(){
if(V>=11)show('camBtn',g.mode==='ready'||g.mode==='play');
let home=g.mode==='home';
show('home',home);show('run',!home);show('pause',!home);
for(let id of ['how','vers'])show(id,home);
show('tools',!panel.open);
show('full',document.fullscreenEnabled||!!document.webkitFullscreenEnabled);
show('garage',V>=5);show('setup',V>=4);show('records',V>=8);show('help',V<8);
}
function go(state){release();if(panel.open)panel.close();g.mode=state;visibility();last=performance.now()}
function home(){g=fresh();configure();go('home')}
function start(){g=fresh();configure();go('ready');hud()}
function pause(){if(['ready','play'].includes(g.mode)){g.resume=g.mode;go('pause');dialog('休憩中','<div class="muted">残り '+Math.ceil(g.time)+' 秒　／　売上 '+money(g.fare)+'</div>');button('運転を再開',()=>go(g.resume),'gold');button('営業をやめる',home,'plain')}}
function dialog(title,html=''){
put('heading',title);$('content').innerHTML=html;$('buttons').replaceChildren();if(!panel.open)panel.showModal();panel.scrollTop=0;visibility()
}
function button(label,click,cls='sub',parent=$('buttons')){
let el=document.createElement('button');el.className=cls;el.textContent=label;el.onclick=click;parent.append(el);return el
}
function closePanel(){panel.close();visibility()}
function help(){
dialog('遊び方','<p><b>1</b>長押しで加速。指を離すとブレーキ。PCはスペースキーでも運転できます。</p><p><b>2</b>白い針は今離した場合の停車位置。「今、離す！」を目安に中央の緑の帯を狙おう。行き過ぎると自動でバックします。</p><p><b>3</b>90秒で何組を送迎できる？ 1組800円に停車精度と乗客の希望でチップが付きます。</p>'+(V>=3?'<p><b>4</b>誤差2m以内でコンボ。2回目からボーナスが増え、1回につき最大300円！</p>':'')+(V>=7?'<p><b>5</b>3組目ごとにVIPが乗車。希望を叶えるとチップが1,000円に倍増！</p>':''));
if(V===11)msg('タイトルで車を左右にドラッグ。運転中はカメラボタンか C キーで視点を変更できます。');
button('営業開始',start,'gold');button('タイトルへ',closePanel,'plain')
}
function versions(){
dialog('バージョン選択');
for(let i=11;i>=1;i--){
let a=document.createElement('a');a.href=i===1?'v1.html':'?v='+i;a.className='edition'+(i===V?' chosen':'');
a.innerHTML='<strong>v'+i+'</strong>'+archive[i];$('content').append(a)
}button('閉じる',closePanel,'plain')
}
function group(label,values,current,change){
let title=document.createElement('div');title.textContent=label;title.className='caption';$('content').append(title);
let row=document.createElement('div');row.className='choices';$('content').append(row);
values.forEach((s,i)=>button(s,()=>change(i),'option'+(i===current?' chosen':''),row));return row
}
function msg(text){let p=document.createElement('div');p.className='muted';p.textContent=text;$('content').append(p)}
function select(k,i,view){config[k]=i;save('choice'+V,config);configure();view()}
function setup(){
dialog('営業設定');
if(V>=9)group('遊び方',rival?['通常','日替わり','対戦']:['通常','日替わり'],['normal','daily','race'].indexOf(mode),i=>{
mode=['normal','daily','race'][i];configure();setup()
});
if(mode==='normal'){
if(V>=6)group('営業エリア',regions,area,i=>select('region',i,setup));
group('天候',skies,weather,i=>select('sky',i,setup));
msg(['晴れの夜。標準のブレーキで走ります。','雨でブレーキの効きが19%低下。早めに離そう。','雪でブレーキの効きが32%低下。手前から減速！'][weather])
}else{
msg(mode==='daily'?'日本時間の午前0時に更新。全員が同じ条件で走ります。自己ベストと売上を比べよう。':'友達と同じ車・天候・ルートで挑戦。目標は '+money(rival.sum)+'！');
msg(regions[area]+' ／ '+skies[weather]+' ／ '+cars[vehicle][0])
}
if(V>=10)msg('送迎を完了すると、結果画面から友達に対戦リンクを送れます。');
button('決定',closePanel,'gold')
}
function garage(){
dialog('車庫');
let pic=document.createElement('canvas');pic.className='sample';if(V>=11){world3.preview(pic)}else{pic.width=124;pic.height=46;pic.getContext('2d').drawImage(car,0,0)}$('content').append(pic);
if(mode==='normal')group('車種',cars.map(x=>x[0]),vehicle,i=>{config.color=i;select('car',i,garage)});
else msg('チャレンジ中は車種固定');
msg(cars[vehicle][1]+' ／ 加速 '+accel.toFixed(1)+' ／ 制動 '+brake.toFixed(1)+' m/s²');
let row=group('ボディカラー',paints.slice(0,V>=8?5:3),skin,i=>{if(unlocked(i))select('color',i,garage)});
Array.from(row.children).forEach((el,i)=>{el.classList.add('paint');el.style.background=palettes[i][2];el.title=paints[i];el.setAttribute('aria-label',paints[i]);el.disabled=!unlocked(i);el.textContent=el.disabled?'鍵':skin===i?'✓':''});
if(V>=8)msg('実績を2個でライラック、5個でパールを解放。');
button('この車で決定',closePanel,'gold')
}
function records(){
dialog('運転の記録','<div class="muted">このブラウザで終了したv8以降の営業</div><strong id="total">'+money(book.total)+'</strong><div>'+book.runs+'回の営業　'+book.rides+'組を送迎</div>');
for(let [name,desc,ok] of medals){let el=document.createElement('div');el.className='medal'+(ok()?' won':'');el.innerHTML='<b>'+(ok()?'★ ':'☆ ')+name+'</b><span>'+desc+'</span>';$('content').append(el)}
if(book.log.length)msg('直近の売上　'+book.log.map(money).join('  /  '));button('閉じる',closePanel,'plain')
}

const requests=[
 ['ぴったり停めて！ 誤差1.5m以内',()=>Math.abs(g.goal-g.pos)<=1.5,'停車、お見事！'],
 ['急いでます！',()=>g.elapsed<=g.limit,'間に合いました！'],
 ['ゆっくりお願い。時速55km以下',()=>g.peak*3.6<=55,'快適でした！'],
 ['ブレーキは1回まででお願い',()=>g.brakes<=1&&!g.reversed,'滑らかでした！'],
 ['行き過ぎずに停めてね',()=>g.pos<=g.goal&&!g.reversed,'ちょうどいい位置！'],
 ['バックせずに誤差2m以内で！',()=>!g.reversed&&Math.abs(g.goal-g.pos)<=2,'さすがですね！']
];
function pick(){
if(mode==='race'&&g.rides<rival.sequence.length)return +rival.sequence[g.rides];
let roll=seed(code+g.rides*13721),n=V>=7?6:3,choice=0,high=-2;roll();
for(let i=0;i<n;i++){
let [y,no]=model[i],p=y/(y+no);
let score=-Math.abs(.65-p)+.28/Math.sqrt(y+no)+(i===g.ask?-.38:0)+roll()*.23;
if(mode!=='normal')score=roll()+(i===g.ask?-2:0);
if(score>high){high=score;choice=i}
}return choice
}
function arrive(){
let e=Math.abs(g.goal-g.pos),perfect=e<=1,tip=perfect?300:e<=2?150:50;
if(perfect)g.perfect++;
if(V>=3){
g.combo=e<=2&&!g.reversed?g.combo+1:0;g.high=Math.max(g.high,g.combo);
let extra=Math.min(300,Math.max(0,g.combo-1)*50);g.bonus+=extra;tip+=extra;
if(perfect||g.combo>=2)g.spark=1
}
let text=perfect?'ぴったり！':'誤差 '+e.toFixed(1)+'m';
g.wait=1.12;
if(!g.riding){
g.tip=tip;g.riding=true;g.to=(g.to+1+Math.floor(random()*(route.length-1)))%route.length;
g.vip=V>=7&&(g.rides+1)%3===0;g.feedback=text+(g.vip?' VIP乗車！':' ご乗車！');
g.ask=pick();g.sequence+=g.ask;let length=54+Math.floor(random()*23);
g.goal=g.pos+length;g.elapsed=g.peak=g.brakes=0;
let top=Math.min(vmax,Math.sqrt(2*length/(1/accel+1/brake)));
g.limit=Math.ceil((length/top+.5*top*(1/accel+1/brake)+.72)*2)/2
}else{
let success=requests[g.ask][1]();
if(mode==='normal')requests.forEach((q,i)=>{let b=model[i];b[q[1]()?0:1]++;if(b[0]+b[1]>25){b[0]*=.7;b[1]*=.7}});
if(success){g.hits++;if(g.vip)g.vips++}
const reward=800+g.tip+tip+(success?(g.vip?1000:500):0);
g.fare+=reward;g.rides++;g.history.push([Math.round((90-g.time)*10),g.fare]);
g.feedback=(success?requests[g.ask][2]:text)+' +'+money(reward);
g.riding=g.vip=false;g.goal=g.pos+38+Math.floor(random()*26);g.person=(g.person+1+Math.floor(random()*3))%4
}
g.tol=Math.max(2.8,4.5-g.rides*.25);g.reversed=false;release()
}
function tick(dt){
if(g.mode!=='play')return;
g.time-=dt;g.spark=Math.max(0,g.spark-dt*1.45);
if(g.time<=0){finish();return}
if(g.wait>0){g.wait=Math.max(0,g.wait-dt);return}
if(g.riding)g.elapsed+=dt;
if(g.returning){
g.pos=Math.max(g.goal+g.tol-.15,g.pos-10*dt);
if(g.pos<=g.goal+g.tol){g.returning=false;arrive()}
return
}
let v=g.v;
g.v=g.press?Math.min(vmax,v+accel*dt):Math.max(0,v-brake*dt);
g.pos+=.5*(v+g.v)*dt;g.peak=Math.max(g.peak,g.v);
if(g.pos>g.goal+g.tol)release();
if(g.v===0){
if(g.pos>g.goal+g.tol){g.returning=g.reversed=true;g.backups++}
else if(g.goal-g.pos<=g.tol)arrive()
}
}
function raceURL(){
let list=[code,area,weather,vehicle].map(pack).concat(g.sequence,g.history.flat().map(pack));
return location.origin+location.pathname+'?v='+V+'#race='+list.join('.')
}
async function share(btn,duel){
let text='深夜タクシー v'+V+'｜90秒で'+g.rides+'組を送迎、売上 '+money(g.fare)+(duel?'！ 同じ条件で勝負しよう！':'！');
let url=duel?raceURL():location.origin+location.pathname+'?v='+V;
try{if(navigator.share)await navigator.share({title:'深夜タクシー',text,url});else{await navigator.clipboard.writeText(text+' '+url);btn.textContent='コピーしました！'}}
catch(e){if(e.name!=='AbortError')prompt('結果とリンクをコピー',text+' '+url)}
}
function finish(){
g.mode='end';g.time=g.spark=0;release();
let record=g.fare>best;
if(record){best=g.fare;save(key,{fare:best,list:g.history})}
put('record',money(best));
let before=medals.filter(m=>!m[2]());
if(V>=7&&mode==='normal')save('ai'+V,model);
if(V>=8){
book.runs++;book.total+=g.fare;book.rides+=g.rides;book.perfect+=g.perfect;book.vips+=g.vips;
book.combo=Math.max(book.combo,g.high);if(weather)book.weather+=g.rides;
book.log=[g.fare,...book.log].slice(0,4);save('career',book)
}
let rank=g.fare>=12000?'伝説の運転手':g.fare>=9000?'湾岸のエース':g.fare>=6000?'ベテラン運転手':g.fare>=1500?'街の頼れる運転手':'新人ドライバー';
let heading=mode==='race'?(g.fare>rival.sum?'勝利！':g.fare===rival.sum?'引き分け':'惜しくも敗北'):mode==='daily'?'本日の挑戦':'営業終了';
dialog(heading,'<div id="rank">'+rank+'</div><strong id="total">'+money(g.fare)+'</strong><div>送迎 '+g.rides+'組　ぴったり '+g.perfect+'回</div><div id="newbest">'+(record?'最高売上を更新！':'最高売上 '+money(best))+'</div>');
if(mode==='race')msg('対戦相手 '+money(rival.sum)+' ／ 差額 '+money(Math.abs(g.fare-rival.sum)));
if(V>=3)msg('最高 '+g.high+' コンボ　／　希望達成 '+g.hits+'件');
if(V>=7)msg(g.backups>=2?'次は合図より少し早く離してみよう。':g.perfect<3?'白い針が中央に届く少し前に指を離そう。':'停車が正確！ 次は連続コンボを狙おう。');
let won=before.filter(m=>m[2]());if(won.length)msg('実績解除　'+won.map(m=>m[0]).join('・'));
button('もう一度遊ぶ',start,'gold');
if(V>=10&&g.rides)button('友達に対戦リンクを送る',e=>share(e.currentTarget,true));
button('結果をシェア',e=>share(e.currentTarget,false));button('タイトルへ',home,'plain')
}
function hud(){
let dist=g.goal-g.pos,remain=dist-g.v*g.v/(2*brake),late=remain< -g.tol;
let now=g.press&&remain<=Math.max(1.6,g.v*(1+accel/brake)*.18);
let hint='離すとブレーキ',action=g.press?'加速中':'長押しで加速',note='';
if(g.mode==='ready')note='長押しでスタート！';
else if(g.wait>0){note=g.feedback;action='停車中';hint=g.riding?'目的地へ向かおう':'次のお客さんを探そう'}
else if(g.returning||dist< -g.tol){action='自動でバック';hint='そのままお待ちください'}
else if(now){action='今、離す！';hint='指を離して停車';note=action}
else if(!g.press&&g.v>0){action='ブレーキ中';hint=late?'通り過ぎると自動でバック':remain>g.tol?'もう少し加速しよう':'そのまま停車！'}
else if(g.press)hint='合図が出たら離そう';
else if(dist<18)hint='短く押して微調整';
put('fare',money(g.fare));put('clock',Math.max(0,g.time).toFixed(1)+' 秒');
$('clock').style.color=g.time<=10?'#ff8585':'white';
put('dest',g.riding?(g.vip?'VIP　':'送迎中　')+route[g.to]+'まで':'空車　お客さんまで');
put('meters',(dist<0?'超過 ':'あと ')+Math.abs(dist).toFixed(1)+' m');
let request=g.riding?requests[g.ask][0]+(g.ask===1?' あと'+Math.max(0,g.limit-g.elapsed).toFixed(1)+'秒':''):'車の中央を黄色い枠に合わせよう';
put('wish',request);put('notice',note);put('km',String(Math.round(g.v*3.6)));put('pedal',action);put('hint',hint);
let info=[];
if(V>=4)info.push(skies[weather]);
if(g.combo>=2)info.push(g.combo+' COMBO');
if(ghost?.length){
let peer=0;for(let [t,sum] of ghost)if(t<=(90-g.time)*10)peer=sum;
let diff=g.fare-peer;info.push((mode==='race'?'相手':'自己ベスト')+'比 '+(diff>0?'+':diff<0?'−':'')+money(Math.abs(diff)))
}
put('lineInfo',info.join('　'));
show('forecast',!note&&!g.returning&&dist>=-g.tol);
$('marker').style.left=(50-49*Math.max(-1,Math.min(1,remain/16)))+'%';
$('band').style.width=100*g.tol/16+'%';
put('prediction','停車予測　'+(remain>=0?'手前 ':'超過 ')+Math.abs(remain).toFixed(1)+' m');
$('pedal').classList.toggle('on',g.press);$('pedal').classList.toggle('release',now)
}
function down(id){
if(holding!==null||g.wait>0||g.returning||panel.open||g.pos>g.goal+g.tol)return;
if(g.mode==='ready')g.mode='play';
if(g.mode==='play'){holding=id;g.press=true}
}
function lift(id){if(holding===id){if(g.v>0&&g.riding)g.brakes++;release()}}
$('pedal').onpointerdown=e=>{e.preventDefault();$('pedal').setPointerCapture(e.pointerId);down(e.pointerId)};
for(let type of ['pointerup','pointercancel','lostpointercapture'])$('pedal').addEventListener(type,e=>lift(e.pointerId));
window.addEventListener('keydown',e=>{
if(panel.open)return;
if(e.code==='Space'&&g.mode!=='home'){e.preventDefault();if(!e.repeat)down('key')}
if(e.code==='Escape'||e.code==='KeyP')pause()
});
window.addEventListener('keyup',e=>{if(e.code==='Space')lift('key')});
window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
$('pedal').oncontextmenu=e=>e.preventDefault();
$('start').onclick=start;$('help').onclick=$('how').onclick=help;$('pause').onclick=pause;
$('garage').onclick=garage;$('setup').onclick=setup;$('records').onclick=records;$('vers').onclick=versions;
panel.oncancel=e=>{e.preventDefault();if(g.mode==='pause')go(g.resume);else if(g.mode==='end')home();else closePanel()};
$('full').onclick=async()=>{try{
if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
else await (document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen).call(document.documentElement)
}catch{show('full',false)}};
function frame(t){
let dt=Math.max(0,(t-last)/1000);last=t;
if(dt>.65&&g.mode==='play')pause();
while(dt>0&&g.mode==='play'){let step=Math.min(dt,1/120);tick(step);dt-=step}
if(g.mode!=='home')hud();
if(V===11)world3.render(t/1000,g);else{draw(t/1000,g);details(t/1000,g);}requestAnimationFrame(frame)
}
window.addEventListener('hashchange',()=>{rival=challenge();mode=rival?'race':'normal';home()});
if(V===11)installWorld();put('vers','v'+V);document.title='深夜タクシー v'+V+' | MIDNIGHT TAXI';home();requestAnimationFrame(frame)
