'use strict';
const query=new URLSearchParams(location.search);
const V=/^([2-9]|1[012345])$/.test(query.get('v'))?+query.get('v'):15;
const archive=['','初代・90秒の深夜営業','停車位置の予測メーター','連続停車コンボ','雨と雪の運転','車庫と車種選択','エリア別の営業ルート','乗客AIとVIP送迎','運転実績と限定カラー','日替わりチャレンジ','対戦リンクと売上レース','3Dナイトドライブ','交差点とルート選択','フリーハンドルと自由走行','交通・取締りと車両強化','追跡と自由営業'];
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
const config=read('choice'+V,V===15?read('choice14',read('choice13',read('choice12',{car:0,sky:0,region:0,color:0}))):V>=14?read('choice13',read('choice12',{car:0,sky:0,region:0,color:0})):V>=13?read('choice12',{car:0,sky:0,region:0,color:0}):V===12?read('choice11',{car:0,sky:0,region:0,color:0}):V===11?read('choice10',{car:0,sky:0,region:0,color:0}):{car:0,sky:0,region:0,color:0});
let day=()=>Number(new Date(Date.now()+32400000).toISOString().slice(0,10).replaceAll('-',''));
let mode='normal',code=0,rival=null,model,random,route,key,best,ghost=null,brake,accel,vmax,g,last=0,holding=null;
const pack=n=>n.toString(36);
function challenge(){
if(V<10||!location.hash.startsWith('#race='))return null;
let data=location.hash.slice(6);
if(V===15){
 if(!/^[0-9a-z]{1,10}(\.[0-9a-z]{1,10}){5}$/.test(data))return null;
 const [s,a,w,m,rides,sum]=data.split('.').map(x=>parseInt(x,36));
 if(!s||s>4294967295||![a,w,m].every(x=>x<3)||rides<1||!Number.isSafeInteger(sum)||sum<900*rides||sum>4700*rides||sum%50)return null;
 return {s,a,w,m,rides,sum,sequence:'',list:[]}
}
if(!/^[0-9a-z.]{10,240}$/.test(data))return null;
let parts=data.split('.'),sequence=parts.splice(4,1)[0];
if(!/^[0-5]{1,16}$/.test(sequence))return null;
let [s,a,w,m,...values]=parts.map(x=>parseInt(x,36));
if(!s||s>4294967295||![a,w,m].every(n=>[0,1,2].includes(n))||values.length%2||values.length>32||!values.length)return null;
let list=[],lastTime=0,sum=0;
for(let i=0;i<values.length;i+=2){
let t=values[i],f=values[i+1];
if(!(t>=lastTime+65&&t<=900&&f>=sum+900&&f<=sum+(V>=12?4700:3200)&&f%50===0))return null;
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
accel=cars[vehicle][2];brake=cars[vehicle][3]*[1,.81,.68][weather];vmax=cars[vehicle][4];if(V>=14)tune14();
key='v'+V+'_'+(mode==='daily'?code:mode==='race'?'race_'+[code,area,weather,vehicle].join('_'):'normal');
let rec=read(key,{fare:0,list:[]});best=rec.fare;ghost=mode==='race'?rival.list:mode==='daily'?rec.list:null;
model=mode==='normal'&&V>=7?read('ai'+V,null):null;
model??=[[2,2],[3,2],[2,2],[3,2],[2,2],[3,2]];
resize();put('record',money(best));
put('ribbon',mode==='race'?'対戦目標　'+money(rival.sum):mode==='daily'?'本日の挑戦　'+regions[area]+'・'+skies[weather]:[V===15?'時間無制限':V>=14?'交通取締り':V>=13?'マニュアル操作':V===12?'交差点モード':'',V>=6?regions[area]:'',V>=4?skies[weather]:'',V>=5&&V<12?cars[vehicle][0]:''].filter(Boolean).join('　/　'));
}
function fresh(){return {mode:'home',pos:0,v:0,press:false,riding:false,person:0,goal:42,tol:4.5,time:V===15?Infinity:90,fare:0,rides:0,perfect:0,wait:0,returning:false,ask:-1,to:-1,peak:0,elapsed:0,tip:0,feedback:'',combo:0,high:0,extra:0,spark:0,vip:false,vips:0,brakes:0,reversed:false,history:[],sequence:"",hits:0,backups:0,bonus:0}}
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
function go(state){release();if(V>=13)resetInputs();if(panel.open)panel.close();g.mode=state;visibility();last=performance.now()}
function home(){if(V>=14)$('game').classList.remove('caught14','pursued15');g=fresh();configure();go('home')}
function start(free=false){g=fresh();configure();if(V>=13)init13(free===true);if(V===12)initCity();go('ready');hud()}
function pause(){if(V===15)return pause15();if(['ready','play'].includes(g.mode)){g.resume=g.mode;go('pause');dialog('休憩中','<div class="muted">'+(g.free?'フリー走行':'残り '+Math.ceil(g.time)+' 秒')+'　／　売上 '+money(g.fare)+'</div>');if(V>=14)msg('所持金 '+money(wallet14.cash)+'　／　罰金支払 '+money(g.city.fines));button('運転を再開',()=>go(g.resume),'gold');button(g.free?'走行を終える':'営業をやめる',home,'plain')}}
function dialog(title,html=''){
put('heading',title);$('content').innerHTML=html;$('buttons').replaceChildren();if(!panel.open)panel.showModal();panel.scrollTop=0;visibility()
}
function button(label,click,cls='sub',parent=$('buttons')){
let el=document.createElement('button');el.className=cls;el.textContent=label;el.onclick=click;parent.append(el);return el
}
function closePanel(){panel.close();visibility()}
function help(){if(V===15)return how15();if(V>=13)return how13()
if(V===12){
dialog('街の走り方','<p><b>1</b>空車のときは交差点の手前で左・直進・右からお客さんを選びます。長距離ほど基本運賃が高くなります。</p><p><b>2</b>長押しで加速、離すとブレーキ。合図を目安に黄色い枠で停車してください。</p><p><b>3</b>乗車後は黄色のナビを確認。青い方向に進むので、曲がる前に進路を選びます。曲がり損ねたら次の交差点だけ進路を自動選択します。変更も可能です。</p><p><b>4</b>制限時間は90秒。停車精度やコンボ、乗客の希望を達成すると追加チップ！</p>');
msg('PCは方向キーの左・上・右、または A・W・D で進路選択。スペースで加速、Cでカメラ切替。');
button('営業開始',start,'gold');button('タイトルへ',closePanel,'plain');return
}
dialog('遊び方','<p><b>1</b>長押しで加速。指を離すとブレーキ。PCはスペースキーでも運転できます。</p><p><b>2</b>白い針は今離した場合の停車位置。「今、離す！」を目安に中央の緑の帯を狙おう。行き過ぎると自動でバックします。</p><p><b>3</b>90秒で何組を送迎できる？ 1組800円に停車精度と乗客の希望でチップが付きます。</p>'+(V>=3?'<p><b>4</b>誤差2m以内でコンボ。2回目からボーナスが増え、1回につき最大300円！</p>':'')+(V>=7?'<p><b>5</b>3組目ごとにVIPが乗車。希望を叶えるとチップが1,000円に倍増！</p>':''));
if(V===11)msg('タイトルで車を左右にドラッグ。運転中はカメラボタンか C キーで視点を変更できます。');
button('営業開始',start,'gold');button('タイトルへ',closePanel,'plain')
}
function versions(){
dialog('バージョン選択');
for(let i=15;i>=1;i--){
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
if(V>=14)configure();dialog('車庫');
let pic=document.createElement('canvas');pic.className='sample';if(V>=11){world3.preview(pic)}else{pic.width=124;pic.height=46;pic.getContext('2d').drawImage(car,0,0)}$('content').append(pic);
if(V>=14){if(mode==='normal')button('車両強化　／　所持金 '+money(wallet14.cash),()=>upgrades14(),'tune14',$('content'));else msg('日替わり・対戦は標準性能です。通常に戻すと車両強化ができます。')}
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



// v14. Wallet and installed parts are one local save, shared by all runs.
const rules14=[['信号無視',500,3],['他車と接触',1000,5],['お客さんと接触',2000,8]];
const parts14=[['最高速度',3,'km/h'],['加速力',.95,'m/s²'],['ブレーキ',1.4,'m/s²'],['ハンドル',.035,'°']];
const prices14=[1200,2400,4800];
let wallet14,local14=true;
function load14(){
 let data=read('garage14',null);
 if(data&&Number.isSafeInteger(data.cash)&&data.cash>=0&&Array.isArray(data.parts)&&data.parts.length===3&&data.parts.every(a=>Array.isArray(a)&&a.length===4&&a.every(b=>Number.isInteger(b)&&b>=0&&b<=3)))wallet14=data;
 else if(!wallet14){
  wallet14={cash:Math.max(0,Math.trunc(book.total)||0),parts:cars.map(()=>[0,0,0,0])};
  save14()
 }
}
function save14(){
 try{localStorage.setItem('mt_garage14',JSON.stringify(wallet14));local14=true}catch{local14=false}
}
function credit14(amount){
 load14();let paid=Math.max(-wallet14.cash,amount);
 wallet14.cash+=paid;save14();return paid
}
function tune14(){
 load14();
 if(mode==='normal'){
  let [speed,thrust,stop]=wallet14.parts[vehicle];
  vmax+=speed*3;accel+=thrust*.95;brake+=stop*1.4*[1,.81,.68][weather]
 }
 put('balance14','所持金 '+money(wallet14.cash));show('balance14',true)
}
function buy14(car,i,level){
 load14();
 if(car!==vehicle||mode!=='normal'||level!==wallet14.parts[car][i]||level>=3||wallet14.cash<prices14[level])return upgrades14('所持金と装備を更新しました');
 wallet14.cash-=prices14[level];wallet14.parts[car][i]++;save14();configure();
 upgrades14(parts14[i][0]+'を Lv.'+(level+1)+' に強化しました')
}
function upgrades14(note=''){
 load14();dialog('車両強化');
 let root=$('content'),state=wallet14.parts[vehicle];
 root.innerHTML='<div class="purse14">'+cars[vehicle][0]+'<strong>'+money(wallet14.cash)+'</strong></div>';
 let pic=document.createElement('canvas');pic.className='sample workshop14';world3.preview(pic);root.append(pic);
 let base=[cars[vehicle][4],cars[vehicle][2],cars[vehicle][3],.51];
 parts14.forEach(([title,gain,unit],i)=>{
  let l=state[i],cost=prices14[l],row=document.createElement('div');row.className='part14';
  let val=k=>{let x=base[i]+gain*k;return i===0?Math.round(x*3.6):i===3?Math.round(x*180/Math.PI):+x.toFixed(2)};
  row.innerHTML='<div>'+title+' <small>Lv.'+l+'</small><br><span>'+val(l)+(cost?' → '+val(l+1):'')+' '+unit+'</span></div>';
  let b=button(cost?money(cost)+' 強化':'MAX',()=>buy14(vehicle,i,l),'buy14',row);
  b.disabled=!cost||wallet14.cash<cost;root.append(row)
 });
 msg(!local14?'端末に保存できません。今回のページ内のみ有効です。':note||'表示は晴天時の性能。購入するとこの車に装着されます。');
 button('車庫に戻る',garage,'sub');button('タイトルへ',closePanel,'plain')
}
function rulesHelp14(){
 dialog('交通ルールと罰金','<div class="muted">赤で停止線に進入すると違反。黄色は停止の準備。交差点を通過中に赤に変わっても違反になりません。</div>');
 for(let [why,price,time] of rules14)msg(why+'　'+money(price)+' ／ 拘束 '+time+'秒');
 msg(V===15?'違反時に罰金を引き落とし、パトカーが追跡します。55m離すと追跡終了。捕まると最も重い違反の秒数だけ拘束されます。罰金は所持金が上限でフリー走行も対象です。':'パトカーに止められると運転できません。拘束中も営業の時計は進みます。罰金は所持金が上限。フリー走行も対象です。');
 msg('送迎のたびに運賃が所持金に入ります。車庫で車種ごとに強化できます。日替わり・対戦では標準性能で競います。');
 msg('初回はこのブラウザの過去の累計売上を引き継ぎます。端末間の共有はありません。');
 button('戻る',V===15?how15:how13,'gold')
}

// The same clock drives the lamps, AI cars, approach display and ticket checks.
// North/south (0) and east/west (1) alternate, with an all-red clearance.
function phase14(x,z,h,time){
 let u=mod(time+(Math.round(x/64)-Math.round(z/64))*1.65+h*11.2,22.4);
 return {lamp:u<6.8?0:u<8.6?1:2,secs:(u<6.8?6.8:u<8.6?8.6:22.4)-u}
}
function next14(x,z,h,sign,time,front){
 let a=h?x:z,b=h?z:x;
 let cross=sign*64*Math.ceil((a*sign+9.2+front)/64);
 let X=h?cross:grid13(b),Z=h?grid13(b):cross;
 return {x:X,z:Z,h,sign,dist:(cross-a)*sign-9.2-front,...phase14(X,Z,h,time)}
}
function approach14(n){
 let h=Math.abs(Math.sin(n.yaw))>.70710678?1:0;
 let sign=Math.sign(h?Math.sin(n.yaw):Math.cos(n.yaw));
 return next14(n.x,n.z,h,sign,n.clock,2.24)
}
function crossed14(n,x,z,step){
 if(Math.abs(step)<1e-8)return false;
 let h=Math.abs(x-n.x)>Math.abs(z-n.z)?1:0;
 let sign=Math.sign(h?x-n.x:z-n.z);
 let a=next14(n.x,n.z,h,sign,n.clock,2.24);
 if(a.lamp!==2||a.dist<0||a.dist>=(h?x-n.x:z-n.z)*sign)return false;
 return Math.abs(h?z-a.z:x-a.x)<6
}
function begin14(){
 let n=g.city;
 Object.assign(n,{clock:0,traffic:[],tickAI:0,fill:0,ticket:null,fines:0,counts:[0,0,0]});
 populate14(n,true);advanceAI14(n,0);paint14()
}
// Keep a rolling neighbourhood of through traffic in left-hand lanes.
function populate14(n,first=false){
 n.traffic=n.traffic.filter(a=>Math.max(Math.abs(a.x-n.x),Math.abs(a.z-n.z))<177);
 let bx=grid13(n.x),bz=grid13(n.z);
 for(let i=-3;i<=2;i++)for(let j=-3;j<=2;j++){
  let X=bx+i*64,Z=bz+j*64;
  for(let d=0;d<4;d++){
   let h=d%2,sign=d<2?1:-1;
   let id=Math.abs((Math.imul(X/64+47,10783)^Math.imul(37+Z/64,2281)^Math.imul(d+11,5323)));
   let a=23+id%19;
   let lane=V===15?((id>>>4)&1?4.22:1.43):3.28;
   if(V===15&&X===0&&Z===-64&&!h)lane=sign>0?4.22:1.43;
   let x=h?X+a:X-sign*lane,z=h?Z+sign*lane:Z+a;
   if(X===0&&Z===-64&&!h)z=sign===1?-15:-35;
   let range=Math.max(Math.abs(x-n.x),Math.abs(z-n.z));
   if(range>169||range<(first?10:100))continue;
   if(!first&&(h?x-n.x:z-n.z)*sign>-99)continue;
   if((first?id:id+Math.floor(n.clock/6))%5<2&&!(X===0&&(Z===0||Z===-64)))continue;
   if(n.traffic.some(c=>c.d===d&&Math.abs(c.x-x)+Math.abs(c.z-z)<52))continue;
   n.traffic.push({x,z,d,h,sign,id,top:8.3+(id%7)*.62,v:first&&range<55?5:8,braking:false})
  }
 }
}
// Distances in the lane frame. Keep a gap to the taxi and to queued vehicles.
function advanceAI14(n,dt){
 for(let a of n.traffic){
  let {x,z,h,sign}=a,s=next14(x,z,h,sign,n.clock,2.04);
  let room=100,cruise=a.top;
  if(s.lamp===2||s.lamp===1&&s.dist>a.v*a.v/12+.6)room=Math.max(0,s.dist-.55);
  let dx=n.x-x,dz=n.z-z,along=(h?dx:dz)*sign,across=Math.abs(h?dz:dx);
  let angle=n.yaw-a.d*Math.PI/2;
  let fw=Math.abs(Math.cos(angle)),lat=Math.abs(Math.sin(angle));
  if(across<1.16+fw*.98+lat*2.24&&along>0)
   room=Math.min(room,Math.max(0,along-3.08-2.24*fw-.98*lat));
  for(let b of n.traffic){
   if(b===a)continue;
   let ahead=(h?b.x-x:b.z-z)*sign;if(ahead<=0||ahead>30)continue;
   let side=Math.abs(h?b.z-z:b.x-x);
   if(b.d===a.d&&side<1)room=Math.min(room,Math.max(0,ahead-5.85));
   if(b.h!==h&&side<3.15&&s.dist>0&&s.dist<18)room=Math.min(room,Math.max(0,s.dist-.55))
  }
  let want=Math.min(cruise,Math.sqrt(room*9));
  a.braking=want<a.v-.15||room<1;
  a.v=clamp13(want,Math.max(0,a.v-dt*8),a.v+dt*3.6);
  let ds=Math.min(room,a.v*dt);
  if(ds<dt*a.v||room<.005)a.v=0;
  if(h)a.x+=sign*ds;else a.z+=sign*ds
 }
}
function traffic14(n,dt){
 n.clock+=dt;n.fill-=dt;
 if(n.fill<=0){populate14(n);n.fill=.85}
 n.tickAI+=dt;
 if(n.tickAI>=1/40){advanceAI14(n,n.tickAI);n.tickAI=0}
}
// Separating-axis test for a rotated taxi and a cardinally aligned AI car.
function overlap14(x,z,yaw,b){
 let dx=b.x-x,dz=b.z-z;
 if(Math.abs(dx)>4.6||Math.abs(dz)>4.6)return false;
 let S=Math.sin(yaw),C=Math.cos(yaw),s=Math.abs(S),c=Math.abs(C);
 let rx=b.h?2.04:.91,rz=b.h?.91:2.04;
 return Math.abs(dx)<rx+2.23*s+.96*c&&Math.abs(dz)<rz+2.23*c+.96*s&&
 Math.abs(dx*C-dz*S)<.96+rx*c+rz*s&&Math.abs(dx*S+dz*C)<2.23+rx*s+rz*c
}
function offence14(n,x,z,yaw,step){
 if(Math.abs(step)<1e-8)return -1;
 if(!g.riding&&!g.free){
  let s=Math.sin(yaw),c=Math.cos(yaw);
  for(let [X,Z,h,l,id] of n.spots){
   let curb=V===15?5.84:5.36,dx=X-(h?0:curb)-x,dz=Z+(h?curb:0)-z;
   if(Math.abs(dx*c-dz*s)<1.22&&Math.abs(dx*s+dz*c)<2.46){n.contact=id;return 2}
  }
 }
 if(crossed14(n,x,z,step))return 0;
 if(n.traffic.some(a=>overlap14(x,z,yaw,a)))return 1;
 return -1
}
function detain14(n,k){
 let [why,price,duration]=rules14[k],paid=-credit14(-price);
 n.ticket={why,price,paid,duration,left:duration,k};n.fines+=paid;n.counts[k]++;
 g.v=0;g.combo=0;n.warning=0;resetInputs();
 // Stop the taxi in place until the officer releases it.
 n.side=(Math.sin(n.yaw)* (n.z-grid13(n.z))-Math.cos(n.yaw)*(n.x-grid13(n.x)))>=0?1:-1;
 if(k===2)n.lastStop=n.target;
 paint14()
}
function release14(n){
 let k=n.ticket.k;n.ticket=null;recover13();
 if(V===14&&k===0){
  let h=Math.abs(Math.sin(n.yaw))>.7;
  if(h)n.x=grid13(n.x)-Math.sign(Math.sin(n.yaw))*14;
  else n.z=grid13(n.z)-Math.sign(Math.cos(n.yaw))*14
 }
 n.trail=0;scan13();resetInputs();paint14()
}
function paint14(){
 let n=g.city,t=n.ticket;
 show('citation14',!!t);show('signal14',!t);show('notice',!t);
 $('game').classList.toggle('caught14',!!t);
 $('reset13').disabled=!!t;
 if(t){
  put('reason14',t.why);put('loss14','罰金 '+money(t.price)+(t.price>t.paid?'　支払 '+money(t.paid):''));
  put('detain14','拘束　'+t.left.toFixed(1)+' 秒');
  $('bar14').style.width=100*t.left/t.duration+'%';
  put('cash14','所持金 '+money(wallet14.cash));return
 }
 let a=approach14(n),d=Math.max(0,Math.ceil(a.dist));
 $('signal14').dataset.lamp=a.lamp;
 put('lamp14',['青','黄','赤'][a.lamp]+'　'+d+' m');
 put('secs14',Math.ceil(a.secs)+'秒');
 if(a.lamp&&d<Math.max(12,g.v*g.v/(2*brake*1.33)+Math.abs(g.v)*.6+2)&&!g.wait&&!n.warning&&g.v>=0)
  put('notice',a.lamp===2?(g.v>0?'赤信号　停止線でストップ':'赤信号　青まで '+Math.ceil(a.secs)+'秒'):'黄信号　減速しよう')
}


// v15. A rider belongs to a block for the entire shift. Visiting the same
// block again doesn't reroll a fare or bring a served passenger back.
function hash15(i,j,h,salt=0){
 let r=code^Math.imul(i+13,73856093)^Math.imul(j-23,19349663)^Math.imul(h+salt*3,83492791);
 r=Math.imul(r^(r>>>16),0x7feb352d);r=Math.imul(r^(r>>>15),0x846ca68b);
 return (r^(r>>>16))>>>0
}
function waiting15(i,j,h){
 // One pickup per group of five segments, with a random position.
 let k=h?i:j,l=h?j:i,group=Math.floor(k/5);
 if(mod(k,5)!==hash15(group,l,h)%5)return null;
 let id=i+','+j+','+h;
 let shift=hash15(i,j,h,1)%19-9;
 return [i*64+(h?32+shift:0),j*64+(h?0:32+shift),h,hash15(i,j,h,2)%3,id,shift]
}
function vacant15(n){
 n.spots=[];n.guide=[];n.remaining=0;n.target=null;
 let x=Math.round(n.x/64),z=Math.round(n.z/64),best=Infinity;
 for(let i=x-2;i<=x+1;i++)for(let j=z-2;j<=z+1;j++)for(let h=0;h<2;h++){
  let t=waiting15(i,j,h);if(!t||n.served.has(t[4]))continue;
  let dx=t[0]-n.x,dz=t[1]-n.z,dist=Math.hypot(dx,dz);
  if(dist>54)continue;
  n.spots.push(t);
  let forward=dx*Math.sin(n.yaw)+dz*Math.cos(n.yaw);
  let score=dist+(forward< -5?34:0);
  if(inside13(n,t))score=-1;
  if(score<best){best=score;n.target=t}
 }
 if(n.target){
  n.guide=route13(n,n.target);
  n.remaining=n.guide.slice(1).reduce((sum,b,i)=>sum+hyp13(n.guide[i],b),0)
 }
}
function init15(n){
 Object.assign(n,{x:-1.45,served:new Set(),chase:null,caught:0,escapes:0,trace:[],tripViolations:0,alert:'',alertEnd:0,contact:null});
 trace15(n);
}
function trace15(n){
 let p=n.trace.at(-1);
 if(!p||Math.hypot(p.x-n.x,p.z-n.z)>.52){
  n.trace.push({x:n.x,z:n.z});if(n.trace.length>95)n.trace.shift()
 }
}
function waypoint15(n){
 // Start behind the taxi, following the actual route back through turns.
 let prev={x:n.x,z:n.z},length=0,path=[];
 for(let i=n.trace.length-1;i>=0;i--){
  let p=n.trace[i],gap=Math.hypot(prev.x-p.x,prev.z-p.z);
  if(gap<.001)continue;
  path.unshift(prev);
  if(length+gap>=26){
   let r=(26-length)/gap;
   return {x:prev.x+(p.x-prev.x)*r,z:prev.z+(p.z-prev.z)*r,path}
  }
  length+=gap;prev=p
 }
 path.unshift(prev);
 let horizontal=delta13(prev.x)>delta13(prev.z);
 let sign=Math.sign(horizontal?Math.sin(n.yaw):Math.cos(n.yaw))||1;
 return {x:prev.x-(horizontal?sign*(26-length):0),z:prev.z-(horizontal?0:sign*(26-length)),path}
}
function violation15(n,k){
 let [why,cost,duration]=rules14[k];
 let paid=-credit14(-cost);
 n.counts[k]++;n.fines+=paid;n.tripViolations++;g.combo=0;
 if(!n.chase){
  let spawn=waypoint15(n),dest=spawn.path[0];
  n.chase={...spawn,police:true,id:2,angle:Math.atan2(dest.x-spawn.x,dest.z-spawn.z),
   v:8,lock:0,gap:Math.hypot(n.x-spawn.x,n.z-spawn.z),duration:0,why,k,price:0,paid:0,repeats:0};
 }
 let car=n.chase;car.repeats++;car.price+=cost;car.paid+=paid;
 if(duration>=car.duration){car.duration=duration;car.why=why;car.k=k}
 n.alert=why+'　−'+money(paid);n.alertEnd=n.clock+2.1;
 if(k!==0){
  g.v=0;resetInputs();
  if(k===2){n.served.add(n.contact);n.contact=null;scan13()}
 }
}
function capture15(n,a){
 n.chase=null;n.caught++;g.v=0;resetInputs();n.warning=0;
 let {k,why,price,paid,duration}=a;
 n.ticket={why,price,paid,duration,left:duration,k};
 n.side=Math.sin(n.yaw)*(n.z-grid13(n.z))-Math.cos(n.yaw)*(n.x-grid13(n.x))>=0?1:-1;
 paint14()
}
function chase15(n,dt){
 trace15(n);let a=n.chase;if(!a)return;
 let last=a.path.at(-1)||a;
 if(Math.hypot(last.x-n.x,last.z-n.z)>.48)a.path.push({x:n.x,z:n.z});
 let top=15.8+Math.min(2.2,(a.repeats-1)*.8);
 a.v=Math.min(top,a.v+dt*3.8);
 let travel=a.v*dt;
 while(travel>0&&a.path.length){
  let p=a.path[0],dx=p.x-a.x,dz=p.z-a.z,d=Math.hypot(dx,dz);
  if(d<.001){a.path.shift();continue}
  let angle=Math.atan2(dx,dz);
  a.angle+=Math.atan2(Math.sin(angle-a.angle),Math.cos(angle-a.angle))*Math.min(1,dt*13);
  let step=Math.min(travel,d);
  if(Math.hypot(a.x-n.x,a.z-n.z)<=4.55)break;
  a.x+=dx/d*step;a.z+=dz/d*step;travel-=step;
  if(step>=d)a.path.shift()
 }
 a.gap=Math.hypot(n.x-a.x,n.z-a.z);
 a.lock=a.gap<6.4?a.lock+dt:0;
 if(a.lock>=.75){capture15(n,a);return}
 if(a.gap>=55){
  n.chase=null;n.escapes++;n.alert='追跡を振り切った！';n.alertEnd=n.clock+2.6;
 }
}
function hud15(n){
 let a=n.chase;
 $('game').classList.toggle('pursued15',!!a);
 show('pursuit15',!!a);
 if(a){
  put('range15',Math.round(a.gap)+' m');
  put('wanted15',a.gap<9?'パトカー接近':'追跡中');
  $('gap15').style.width=clamp13(100*a.gap/55,0,100)+'%';
  put('notice',n.clock<n.alertEnd?n.alert:a.gap<9?'確保されそう！':'55 m 離すと逃走成功')
 }else if(n.clock<n.alertEnd&&!n.ticket)put('notice',n.alert)
}
function pause15(){
 if(!['ready','play'].includes(g.mode))return;
 g.resume=g.mode;go('pause');let n=g.city;
 dialog('休憩中','<div class="muted">'+(g.free?'フリー走行':'送迎 '+g.rides+'組　売上 '+money(g.fare))+'</div>');
 msg('所持金 '+money(wallet14.cash)+'　／　罰金支払 '+money(n.fines));
 msg('逃走成功 '+n.escapes+'回　／　確保 '+n.caught+'回');
 if(n.chase)msg('追跡中です。走行を終えても支払い済みの罰金は戻りません。');
 button('運転を再開',()=>go(g.resume),'gold');
 button(g.free?'走行を終える':'営業を終えて精算',g.free?home:()=>{n.chase=null;finish()},'plain')
}
function how15(){
 dialog('時間無制限の夜間営業','<p><b>1</b>片側2車線の街を走ってお客さんを探そう。近くにいると地図に黄色い点が出ます。黄色の枠で停車して乗車し、目的地へ送ると入金されます。</p><p><b>2</b>左右にハンドルをドラッグ。アクセルを離すと減速し、停車後にブレーキを押し直すとバックします。</p><p><b>3</b>違反するとパトカーが追跡。距離を55mまで広げると逃走成功。追いつかれると拘束されます。追跡中は乗降できません。</p>');
 msg('運賃は送迎ごとに保存。休憩メニューの「営業を終えて精算」で成績を記録します。フリー走行は送迎なしで罰金あり。');
 msg('PC　W 加速　A・D 操舵　S 制動・後退　Space 停車　R 復帰　C 視点　P 休憩');
 button('交通ルール・罰金・車両強化',rulesHelp14,'tune14',$('content'));
 button('営業開始',()=>start(),'gold');button('タイトルへ',closePanel,'plain')
}

// v13: continuous control. The centre of each road is a multiple of 64 m.
// Only the driver controls yaw. Navigation has no access to the controls.
const keys13=new Set(),fingers13=new Map();
let steering13=null,axis13=0;
const clamp13=(x,l,h)=>Math.max(l,Math.min(x,h));
const grid13=x=>64*Math.round(x/64);
const delta13=x=>Math.abs(x-grid13(x));
const hyp13=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function resetInputs(){
 keys13.clear();fingers13.clear();axis13=0;steering13=null;
 if(g?.city){g.city.reverse=false;g.city.steer=0;g.city.braking=false;g.press=false}
}
function init13(free){
 resetInputs();g.free=free;
 g.city={x:0,z:-56,yaw:0,steer:0,reverse:false,braking:false,distance:0,
   target:null,level:0,lastStop:null,warning:0,bumps:0,guide:[],spots:[],trail:0};
 if(V===15)init15(g.city); scan13();if(V>=14)begin14();
}
function active13(){return !(V>=14&&g.city?.ticket)&&!panel.open&&(g.mode==='ready'||g.mode==='play')}
function input13(){
 const bind={KeyW:'go',ArrowUp:'go',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyS:'stop',ArrowDown:'stop',Space:'brake'};
 window.addEventListener('keydown',e=>{
  if(!active13())return;
  if(e.code==='KeyR'){e.preventDefault();if(!e.repeat)recover13();return}
  if(!bind[e.code])return;
  e.preventDefault();
  if(e.repeat)return;
  keys13.add(e.code);
  if(bind[e.code]==='stop'&&g.v===0&&!g.wait)g.city.reverse=true;
 });
 window.addEventListener('keyup',e=>keys13.delete(e.code));
 for(let [id,kind] of [['gas13','go'],['stop13','stop'],['wheel13','wheel']]){
  const el=$(id);
  const move=e=>{
   if(steering13!==e.pointerId)return;
   let r=el.getBoundingClientRect();
   axis13=clamp13((e.clientX-r.left-r.width*.5)/(.41*r.width),-1,1);
  };
  el.onpointerdown=e=>{
   e.preventDefault();
   if(!active13()||e.button!==0||kind==='wheel'&&steering13!==null)return;
   el.setPointerCapture(e.pointerId);fingers13.set(e.pointerId,kind);
   if(kind==='wheel'){steering13=e.pointerId;move(e)}
   if(kind==='stop'&&g.v===0&&!g.wait)g.city.reverse=true;
  };
  if(kind==='wheel')el.onpointermove=move;
  el.oncontextmenu=e=>e.preventDefault();
  el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{
   fingers13.delete(e.pointerId);
   if(steering13===e.pointerId){axis13=0;steering13=null}
  };
 }
 $('dash13').firstElementChild.append(document.querySelector('.drive .speed'));
 $('reset13').onclick=recover13;
 $('free13').onclick=()=>start(true);
 $('game').classList.add('city12','city13');if(V>=14)$('game').classList.add('city14');if(V===15)$('game').classList.add('city15');
 show('free13',true);show('cockpit13',true);show('map12',true);
}
function controls13(){
 let held=new Set(fingers13.values());
 let on=(k,a,b)=>held.has(k)||keys13.has(a)||keys13.has(b);
 return {go:on('go','KeyW','ArrowUp'),stop:on('stop','KeyS','ArrowDown'),brake:keys13.has('Space'),
 steer:steering13!==null?axis13:Number(on('right','KeyD','ArrowRight'))-Number(on('left','KeyA','ArrowLeft'))}
}
function recover13(){
 if(!active13()||g.wait)return;
 let n=g.city,dx=delta13(n.x),dz=delta13(n.z);
 let vertical=Math.min(dx,dz)<5&&Math.max(dx,dz)<6?Math.abs(Math.cos(n.yaw))>.707:dx<dz;
 if(vertical){n.x=grid13(n.x);n.yaw=Math.cos(n.yaw)>=0?0:Math.PI}
 else{n.z=grid13(n.z);n.yaw=Math.sin(n.yaw)>=0?Math.PI/2:-Math.PI/2}
 if(V===15){
  let x=grid13(n.x),z=grid13(n.z);
  for(let lane of [1.45,4.22,-1.45,-4.22]){
   let X=vertical?x-lane*Math.sign(Math.cos(n.yaw)):n.x,Z=vertical?n.z:z+lane*Math.sign(Math.sin(n.yaw));
   if(!n.traffic.some(b=>overlap14(X,Z,n.yaw,b))){n.x=X;n.z=Z;break}
  }
 }
 g.v=n.warning=n.trail=0;resetInputs();scan13()
}
// A capsule around the car hits the four rounded corners of each block.
function clear13(x,z,a){
 let s=Math.sin(a),c=Math.cos(a);
 for(let k of [-1.36,-.68,0,.68,1.36]){
  let dx=Math.max(0,6-delta13(x+k*s)),dz=Math.max(0,6-delta13(z+k*c));
  if(dx*dx+dz*dz<1.04)return false
 }
 return true
}
function tick13(dt){
 if(!active13()||g.wait>0)return;
 let n=g.city,u=controls13(),v=g.v;
 if(!u.stop||u.brake||u.go)n.reverse=false;
 if(g.mode==='ready'&&(u.go||n.reverse))g.mode='play';
 n.warning=Math.max(0,n.warning-dt);
 let target=u.steer;
 let rate=(target*n.steer<0||!target)?6.8:3.3;
 n.steer+=clamp13(target-n.steer,-rate*dt,rate*dt);
 if(g.mode==='ready')return;
 g.press=u.go&&!u.stop&&!u.brake;
 let stopping=u.brake||u.stop&&!n.reverse||g.press&&v<0;
 if(stopping&&!n.braking&&v>1&&g.riding)g.brakes++;
 n.braking=stopping;
 if(stopping||(!n.reverse&&!g.press)){
  let decel=stopping?brake*1.33:3.25;
  g.v=Math.sign(v)*Math.max(0,Math.abs(v)-decel*dt)
 }else if(n.reverse){
  if(!g.reversed){g.reversed=true;g.backups++}
  g.v=Math.max(-5.5,v-dt*4);
 }else g.v=Math.min(vmax,v+accel*dt);
 let ds=(v+g.v)*dt*.5;
 // Reduced steering lock at high speed, with the same geometry in reverse.
 let lock=(.51+(V>=14&&mode==='normal'?wallet14.parts[vehicle][3]*.035:0))/(1+.0039*v*v),da=ds*Math.tan(lock*n.steer)/2.64;
 let yaw=n.yaw+da,mid=n.yaw+.5*da;
 let x=n.x+ds*Math.sin(mid),z=n.z+ds*Math.cos(mid);
 if(V===15){
  let k=offence14(n,x,z,yaw,ds);
  if(k===1&&n.clock<(n.blockedUntil||0)){g.v=0;return}
  if(k>=0){
   violation15(n,k);
   if(k===1)n.blockedUntil=n.clock+1.2;
   if(k!==0)return
  }
 }else if(V===14){let k=offence14(n,x,z,yaw,ds);if(k>=0){detain14(n,k);return}}
 if(clear13(x,z,yaw)){
  n.x=x;n.z=z;n.yaw=yaw;n.distance+=Math.abs(ds);g.pos+=ds;
  n.trail+=Math.abs(ds);g.peak=Math.max(g.peak,Math.abs(g.v));
 }else{
  if(!n.warning)n.bumps++;
  n.warning=1.25;g.v=0
 }
 if(n.trail>.24||g.v===0&&v!==0){n.trail=0;scan13()}
 if(!n.chase&&!g.free&&!g.v&&n.target&&inside13(n,n.target)){
  let offset=n.target[2]?n.target[0]-n.x:n.target[1]-n.z;
  g.goal=g.pos+offset*((n.target[2]?Math.sin(n.yaw):Math.cos(n.yaw))<0?-1:1);
  if(V===15&&!g.riding)n.served.add(n.target[4]);n.lastStop=n.target;n.warning=0;arrive();resetInputs();scan13()
 }
}
function inside13(n,t){
 return Math.abs(t[2]?t[0]-n.x:t[1]-n.z)<=g.tol&&Math.abs(t[2]?t[1]-n.z:t[0]-n.x)<5.1
}
function rider13(x,z,h){
 return [x,z,h,mod(Math.round(x/32)*7+Math.round(z/32)*11+2*h+2,3)]
}
function dispatch13(){
 let n=g.city,[x,z,h,l]=n.lastStop;
 n.level=l;
 let sign=(h?Math.sin(n.yaw):Math.cos(n.yaw))>=0?1:-1;
 let d=h?(sign>0?1:3):(sign>0?0:2),turn=random()<.5?1:-1;
 let p=stepNode([x,z],d,32-sign*(n.lastStop[5]||0));
 d=mod(d+turn,4);
 if(l>0)p=stepNode(p,d);
 if(l>1){d=mod(d-turn,4);p=stepNode(p,d)}
 n.target=[...midPoint(p,d),d%2,l];
 return 64*(1+l)
}
// Shortest route on the orthogonal grid, computed from both ends of each segment.
function route13(n,t){
 let p=[n.x,n.z],x=grid13(n.x),z=grid13(n.z),h=delta13(n.z)<delta13(n.x);
 let a=h?[n.x,z]:[x,n.z],start=h?[[x,z],[x+(n.x>=x?64:-64),z]]:[[x,z],[x,z+(n.z>=z?64:-64)]];
 let ends=[-32,32].map(k=>[t[0]+(k-(t[5]||0))*t[2],t[1]+(k-(t[5]||0))*(1-t[2])]);
 let best=Infinity,out=[];
 function consider(seq){
  let m=0,list=[a];
  for(let b of seq){let l=hyp13(list.at(-1),b);if(l>.01){m+=l;list.push(b)}}
  if(m<best){best=m;out=list}
 }
 if(h===!!t[2]&&(h?z===t[1]:x===t[0]))consider([t]);
 for(let b of start)for(let e of ends){
  consider([b,h?[e[0],b[1]]:[b[0],e[1]],e,t]);
  consider([b,h?[b[0],e[1]]:[e[0],b[1]],e,t])
 }
 return out
}
function scan13(){
 let n=g.city,p=[n.x,n.z],x=grid13(n.x),z=grid13(n.z);
 if(g.free){
  n.target=null;n.spots=[];n.guide=[];n.remaining=0;return
 }
 if(V===15&&!g.riding)return vacant15(n);
 if(!g.riding){
  let list=[];
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
   let a=x+i*64,b=z+j*64;
   for(let t of [rider13(a,b+32,0),rider13(a+32,b,1)]){
    if(n.lastStop&&eqPos(n.lastStop,t)||hyp13(p,t)>119)continue;
    list.push(t)
   }
  }
  n.spots=list;
  let best=Infinity;
  for(let t of list){
   let dx=t[0]-n.x,dz=t[1]-n.z,front=dx*Math.sin(n.yaw)+dz*Math.cos(n.yaw);
   let score=hyp13(p,t)+(front< -6?49:0)-.13*front;
   if(inside13(n,t))score=-100;
   if(score<best){n.target=t;best=score}
  }
 }else n.spots=[n.target];
 n.guide=route13(n,n.target);
 n.remaining=n.guide.slice(1).reduce((s,b,i)=>s+hyp13(n.guide[i],b),0);
}

function nav13(n){
 let p=[n.x,n.z],d=hyp13(p,n.target),a=n.guide;
 if(inside13(n,n.target))return '枠内で停車';
 if(d<15||a.length<2){
  let f=(n.target[0]-n.x)*Math.sin(n.yaw)+(n.target[1]-n.z)*Math.cos(n.yaw);
  return (f<0?'後方 ':'あと ')+d.toFixed(1)+' m'
 }
 let q=a[1],left=hyp13(a[0],q),next=a[2];
 let bearing=Math.atan2(q[0]-n.x,q[1]-n.z)-n.yaw;
 if(next&&left<6)bearing=Math.atan2(next[0]-n.x,next[1]-n.z)-n.yaw;
 if(Math.cos(bearing)<-.48)return '目的地は後方';
 if(next){
  let side=(q[1]-a[0][1])*(next[0]-q[0])-(q[0]-a[0][0])*(next[1]-q[1]);
  if(Math.abs(side)>.01)return (left>7?Math.ceil(left)+' m 先 ':'')+(side>0?'↱ 右折':'↰ 左折')
 }
 return '↑ 直進　'+Math.ceil(n.remaining)+' m'
}
function hud13(){
 let n=g.city,v=Math.abs(g.v),t=n.target,u=controls13(),near=t?hyp13([n.x,n.z],t):Infinity;
 let park=t&&inside13(n,t);
 put('fare',g.free?'∞':money(g.fare));put('clock',g.free?'FREE':V===15?g.rides+' 組':Math.max(0,g.time).toFixed(1)+' 秒');
 $('clock').style.color=g.free?'#75f2ea':g.time<=10?'#ff8585':'white';
 let compass=['北','北東','東','南東','南','南西','西','北西'][mod(Math.round(n.yaw*4/Math.PI),8)];
 put('dest',g.free?regions[area]+'　／　フリー走行':g.riding?(g.vip?'VIP　':'送迎中　')+route[g.to]+'　'+Math.ceil(n.remaining)+' m':!t?'空車　／　'+regions[area]+'周辺':'空車　'+tripName[t[3]]+'　'+money(fares[t[3]]));
 put('meters',g.free?compass+'　'+mod(Math.round(n.yaw*180/Math.PI),360)+'°':g.riding?nav13(n):!t?'お客さんを探そう':V===15?nav13(n):park?'枠内で停車':'お客さんまで '+Math.ceil(n.remaining)+' m');
 let wish=g.riding?requests[g.ask][0]+(g.ask===1&&V<15?' あと'+Math.max(0,g.limit-g.elapsed).toFixed(1)+'秒':''):g.free?(V>=14?'時間無制限・罰金あり':'時間無制限　送迎なし'):!t?'近くのお客さんは地図に黄色で表示':'黄色の枠で停車して乗車';
 put('wish',wish);
 put('km',String(Math.round(v*3.6)));
 let info=skies[weather]+'　'+(n.distance/1000).toFixed(2)+' km';
 if(V<15&&ghost?.length){let peer=0;for(let [t,sum] of ghost)if(t<=(90-g.time)*10)peer=sum;
 info=(mode==='race'?'対戦':'自己ベスト')+'比 '+money(g.fare-peer)}else if(V===15&&mode==='race')info='目標 '+money(rival.sum);
 put('lineInfo',info);put('gear13',g.v<0||n.reverse?'R':'D');
 put('notice',g.wait>0?g.feedback:n.warning?'縁石に接触　バックか ↻ で復帰':park?'ブレーキで停車':near<10+v*v/(brake*2.66)&&v>4?'減速しよう':'');
 $('rim13').style.transform='rotate('+(n.steer*113)+'deg)';
 $('gas13').classList.toggle('held',u.go);
 $('stop13').classList.toggle('held',u.stop||u.brake);
 put('stopText13',n.reverse||g.v<0?'バック':'ブレーキ');
 if(V>=14)paint14();if(V===15)hud15(n);
 put('coach13',g.mode==='ready'?'ハンドルを左右にドラッグ':n.reverse?'後退中':'停車後にブレーキを押し直すと後退');
}
function map13(){
 let n=g.city,ctx=$('map12').getContext('2d'),s=Math.sin(n.yaw),c=Math.cos(n.yaw);
 let scale=g.riding?clamp13(105/Math.max(70,n.remaining),.75,1.28):1.34;
 let proj=([x,z])=>[130+scale*((x-n.x)*c-(z-n.z)*s),138-scale*((x-n.x)*s+(z-n.z)*c)];
 function line(a,b,col,l){ctx.strokeStyle=col;ctx.lineWidth=l;ctx.beginPath();ctx.moveTo(...proj(a));ctx.lineTo(...proj(b));ctx.stroke()}
 ctx.fillStyle='#0c1732';ctx.fillRect(0,0,260,240);ctx.lineCap='round';
 let x=grid13(n.x),z=grid13(n.z);
 for(let k=-5;k<=5;k++){
  line([x+64*k,z-380],[x+64*k,z+380],'#3b5175',15);
  line([x-380,z+64*k],[x+380,z+64*k],'#3b5175',15)
 }
 for(let i=1;i<n.guide.length;i++)line(n.guide[i-1],n.guide[i],'#ffd544',6);
 for(let t of n.spots){
  let [u,v]=proj(t),focus=t===n.target;
  if(focus){let f=Math.max(1,Math.abs(u-130)/116,Math.abs(v-138)/(v<138?124:88));u=130+(u-130)/f;v=138+(v-138)/f}
  ctx.beginPath();ctx.arc(u,v,focus?10:6,0,Math.PI*2);
  ctx.fillStyle=focus?'#ffca22':'#ffef9f';ctx.fill();
  ctx.lineWidth=3;ctx.strokeStyle=focus?'#fff':'#091328';ctx.stroke()
 }
 if(V>=14)for(let a of n.traffic){let [u,v]=proj([a.x,a.z]);ctx.fillStyle=a.braking?'#ee8393':'#bbcbee';ctx.fillRect(u-3,v-3,6,6)}
 if(n.chase){
  let [px,py]=proj([n.chase.x,n.chase.z]);px=clamp13(px,12,248);py=clamp13(py,12,228);
  ctx.beginPath();ctx.arc(px,py,10,0,Math.PI*2);ctx.fillStyle='#ff344e';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke()
 }
 ctx.fillStyle='#48eeff';ctx.strokeStyle='#07122c';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(130,118);ctx.lineTo(143,153);ctx.lineTo(130,147);ctx.lineTo(117,153);ctx.closePath();ctx.stroke();ctx.fill()
}
function how13(){
 dialog('自由に運転しよう','<p><b>1</b>左のハンドルを左右にドラッグしながら、右のアクセルを長押し。ハンドルを離すと前輪が正面に戻ります。</p><p><b>2</b>アクセルを離すとゆっくり減速。ブレーキで停車し、もう一度ブレーキを長押しするとバック。縁石で動けなくなったら ↻ で道路に復帰。</p><p><b>3</b>黄色の枠で停車して乗車。地図の黄色い線を参考に、目的地の枠で停車すると精算。営業は90秒、フリー走行は送迎なし、時間無制限で記録対象外です。</p>');
 msg('PC　W / ↑ 加速　A・D / ←・→ ハンドル　S / ↓ 制動・後退　Space 停車　R 復帰　C 視点　P 休憩');
 if(V>=14)button('交通ルール・罰金・車両強化',rulesHelp14,'tune14',$('content'));
 button('営業開始',()=>start(),'gold');button('フリー走行',()=>start(true));button('タイトルへ',closePanel,'plain')
}

// v12. Road nodes are on a 64 m grid. Stops live halfway along a road,
// accessible from either end. Heading 0 points north and 1 east.
const BLOCK=64,RADIUS=8,ENTRY=BLOCK-RADIUS,ARC=Math.PI*RADIUS/2;
const headings=[[0,1],[1,0],[0,-1],[-1,0]];
const tripName=['近距離','中距離','長距離'],fares=[800,1450,2200],turnName=['左折','直進','右折'];
function stepNode(p,d,k=BLOCK){
const [u,v]=headings[d];return [p[0]+k*u,p[1]+k*v]
}
function midPoint(a,d){return stepNode(a,d,BLOCK/2)}
function eqPos(a,b){return a[0]===b[0]&&a[1]===b[1]}
function roadPath(node,heading,target){
// Shortest path in the directed street graph. U-turns are excluded.
const seen=new Set(),queue=[{node,heading,turns:[]}];
for(let i=0;i<queue.length;i++){
 const item=queue[i],id=item.node.join(':')+':'+item.heading;
 if(seen.has(id))continue;
 seen.add(id);
 for(let turn of [0,-1,1]){
  let d=mod(item.heading+turn,4),turns=item.turns.concat(turn);
  if(eqPos(midPoint(item.node,d),target))return turns;
  queue.push({node:stepNode(item.node,d),heading:d,turns})
 }
}
}
function initCity(){
g.city={node:[0,-64],d:0,s:32,x:0,z:-32,yaw:0,choice:0,curve:null,path:[],target:null,
  final:false,level:1,missed:0,turns:0,reroute:0,street:0};
setRouteDistance()
}
function activeNode(n){return stepNode(n.node,n.d)}
function choicePoint(n,turn){return midPoint(activeNode(n),mod(n.d+turn,4))}
function selectDirection(v){
if(!['play','ready'].includes(g.mode)||panel.open)return;
let n=g.city;if(!n||n.final||n.curve)return;
n.choice=v;setRouteDistance();updateNav()
}
function setRouteDistance(){
let n=g.city;
if(n.final){g.goal=g.pos+32-n.s;return}
let path=n.target?n.path:[n.choice];
g.goal=g.pos+32-n.s+path.reduce((m,a)=>m+BLOCK+(a?(ARC-2*RADIUS):0),0)
}
function chooseDestination(){
let n=g.city,t= random()<.5?-1:1;
let turns=[[t],[t,0],[t,0,-t]][n.level];
let d=n.d,p=activeNode(n);
for(let a of turns){d=mod(d+a,4);n.target=midPoint(p,d);p=stepNode(p,d)}
n.path=roadPath(activeNode(n),n.d,n.target);n.final=false;n.choice=0;n.reroute=0;
setRouteDistance();return g.goal-g.pos
}
function seekFare(){
let n=g.city;n.final=false;n.path=[];n.target=null;n.choice=0;n.reroute=0;setRouteDistance()
}
function enterCrossing(){
let n=g.city,t=n.choice,d=mod(n.d+t,4),node=activeNode(n);
if(!n.target){
 n.level=t+1;n.target=midPoint(node,d)
}else if(t!==n.path[0]){n.missed++;n.reroute=2.8}
if(t)n.turns++;
n.curve={node,t,d,old:n.d,travel:0,length:t?ARC:2*RADIUS};
n.street++;n.choice=0
}
function moveCity(ds){
let n=g.city;g.pos+=ds;
if(n.curve){
 let q=n.curve;
 q.travel+=ds;
 if(q.travel>=q.length){
  n.node=q.node;n.d=q.d;n.s=RADIUS+q.travel-q.length;n.curve=null;
  n.final=eqPos(midPoint(n.node,n.d),n.target);
  n.path=n.final?[]:roadPath(activeNode(n),n.d,n.target);if(!n.final&&n.reroute>0)n.choice=n.path[0];setRouteDistance()
 }
}else{
 n.s+=ds;
 if(!n.final&&n.s>=ENTRY){enterCrossing();n.curve.travel=n.s-ENTRY;n.s=ENTRY}
}
let v=headings[n.d],p;
n.yaw=n.d*Math.PI/2;
if(n.curve){
 let q=n.curve,phi=q.travel/RADIUS;
 let ahead=q.t?RADIUS*Math.sin(phi):q.travel,side=q.t*RADIUS*(1-Math.cos(phi));
 p=stepNode(n.node,n.d,ENTRY+ahead);
 p[0]+=v[1]*side;p[1]-=v[0]*side;
 n.yaw+=q.t*phi
}else p=stepNode(n.node,n.d,n.s);
n.x=p[0];n.z=p[1]
}
function tickCity(dt){
let n=g.city;n.reroute=Math.max(0,n.reroute-dt);
if(g.returning){
 moveCity(-Math.min(10*dt,n.s-32-g.tol+.1));
 if(n.s<=32+g.tol){g.returning=false;arrive()}
 return
}
let v=g.v,limit=vmax;
if(!n.final){
 let approach=n.curve?n.curve.t:n.choice;
 let exit=n.curve?midPoint(n.curve.node,n.curve.d):choicePoint(n,approach);
 let lastBlock=!n.target||eqPos(exit,n.target);
 let metres=Math.max(0,ENTRY-n.s);
 if(approach)limit=Math.min(vmax,Math.sqrt(9.5**2+2*10*metres));
 else if(lastBlock)limit=Math.min(vmax,Math.sqrt(2*brake*15+16*metres))
}
if(g.press)g.v=Math.min(v+accel*dt,Math.max(limit,v-14*dt));
else g.v=Math.max(0,v-brake*dt);
let dx=.5*(v+g.v)*dt;
if(n.final&&n.s+dx>BLOCK-12){dx=BLOCK-12-n.s;g.v=0}
moveCity(dx);g.peak=Math.max(g.peak,g.v);
if(!n.final)return;
if(n.s>32+g.tol)release();
if(g.v===0){
 if(n.s>32+g.tol){g.returning=g.reversed=true;g.backups++}
 else if(32-n.s<=g.tol)arrive()
}
}
function setupCity(){
$('game').classList.add('city12');
let keys={ArrowLeft:-1,KeyA:-1,ArrowUp:0,KeyW:0,ArrowRight:1,KeyD:1};
window.addEventListener('keydown',e=>{
 if(e.code in keys&&!panel.open&&g.mode!=='home'){e.preventDefault();if(!e.repeat)selectDirection(keys[e.code])}
});
for(let b of $('choices12').children){
 let go=()=>selectDirection(Number(b.dataset.turn));
 b.onpointerdown=e=>{e.preventDefault();go()};b.onclick=go;
 b.oncontextmenu=e=>e.preventDefault()
}
}
function updateNav(){
let n=g.city,driving=!n.final,turn=n.path[0],atFork=driving&&!n.curve;
show('choices12',atFork&&g.wait<=0);show('map12',true);
$('game').classList.toggle('onRoad',driving);
let cur=n.choice+1;
let distLabel=Math.max(0,Math.ceil(ENTRY-n.s))+' m';
if(driving){
 let guide=g.riding?turnName[turn+1]:'行き先を選択';
 put('dest',g.riding?(g.vip?'VIP　':'')+route[g.to]+'まで '+Math.ceil(g.goal-g.pos)+' m':'空車　次のお客さんを選択');
 put('meters',n.curve?turnName[n.curve.t+1]+'中':g.riding?distLabel+' で '+guide:'交差点まで '+distLabel);
 put('wish',n.reroute>0?'再案内　次の進路を自動選択':g.riding?requests[g.ask][0]+(g.ask===1?' 残り'+Math.max(0,g.limit-g.elapsed).toFixed(1)+'秒':''):'基本運賃　近 ¥800・中 ¥1,450・長 ¥2,200');
 
 show('forecast',false);
 put('notice',g.wait>0?g.feedback:n.curve?'交差点を通過中':'');
 put('pedal',g.wait>0?'停車中':g.press?'加速中':'長押しで加速');
 $('pedal').classList.remove('release');
 put('hint',g.wait>0?'次のルートを準備中':n.curve?'そのまま長押し':g.riding?'黄色がナビ、青が選択中':'青が進行方向・交差点の手前で選択');
 for(let [i,id] of ['left12','mid12','right12'].entries()){
  let btn=$(id).parentNode;
  btn.classList.toggle('selected12',i===cur);
  btn.classList.toggle('advised',g.riding&&i===turn+1);
  btn.setAttribute('aria-pressed',i===cur?'true':'false');
  put(id,g.riding?(turn+1===i?'ナビ':turnName[i]):tripName[i])
 }
}else if(!g.riding)put('wish',tripName[n.level]+'　基本運賃 '+money(fares[n.level])+'　黄色い枠で停車');
if(g.wait>0)put('hint',g.riding?'目的地へ向かおう':'次のお客さんを選ぼう')
}
function mapView(){
let n=g.city,ctx=$('map12').getContext('2d'),s=Math.sin(n.yaw),c=Math.cos(n.yaw);
let zoom=n.target?Math.max(.54,Math.min(1.27,133/Math.max(70,Math.hypot(n.target[0]-n.x,n.target[1]-n.z)))):1.27;
let proj=p=>[130+zoom*((p[0]-n.x)*c-(p[1]-n.z)*s),151-zoom*((p[0]-n.x)*s+(p[1]-n.z)*c)];
function line(a,b,col,width){ctx.strokeStyle=col;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(...proj(a));ctx.lineTo(...proj(b));ctx.stroke()}
function point(p,col,r){ctx.fillStyle=col;ctx.beginPath();ctx.arc(...proj(p),r,0,Math.PI*2);ctx.fill()}
ctx.fillStyle='#101834';ctx.fillRect(0,0,260,240);ctx.lineCap='round';
let x=Math.round(n.x/BLOCK)*BLOCK,z=Math.round(n.z/BLOCK)*BLOCK;
for(let i=-6;i<=6;i++){
 line([x+64*i,z-400],[x+64*i,z+400],'#3c4c71',12);
 line([x-400,z+64*i],[x+400,z+64*i],'#3c4c71',12)
}
let p=[n.x,n.z],q=activeNode(n),d=n.d;
if(!n.final&&!n.curve){
 line(p,q,'#38e4ff',7);
 if(!n.target)for(let k=-1;k<=1;k++)point(choicePoint(n,k),'#ffda50',9);
 else{
 let h=q;
 for(let i=0;i<n.path.length;i++){
  d=mod(d+n.path[i],4);
  let next=i===n.path.length-1?n.target:stepNode(h,d);
  line(h,next,'#ffce38',7);h=next
 }}
 if(!n.target||n.choice!==n.path[0])line(q,choicePoint(n,n.choice),'#38e4ff',6)
}else if(n.final)line(p,n.target,'#ffc946',7);
if(n.target)point(n.target,'#ffcf3a',9);
ctx.fillStyle='#5ef0ff';ctx.strokeStyle='#07162d';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(130,134);ctx.lineTo(144,164);ctx.lineTo(130,159);ctx.lineTo(116,164);ctx.closePath();ctx.fill();ctx.stroke()
}

const requests=[
 ['ぴったり停めて！ 誤差1.5m以内',()=>Math.abs(g.goal-g.pos)<=1.5,'停車、お見事！'],
 V===15?['安全運転で！ 違反はゼロで',()=>g.city.tripViolations===0,'安心できました！']:['急いでます！',()=>g.elapsed<=g.limit,'間に合いました！'],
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
g.ask=pick();if(V<15)g.sequence+=g.ask;else g.city.tripViolations=0;let length=54+Math.floor(random()*23);
g.goal=g.pos+length;g.elapsed=g.peak=g.brakes=0;if(V===12)length=chooseDestination();if(V>=13)length=dispatch13();
let top=Math.min(vmax,Math.sqrt(2*length/(1/accel+1/brake)));
g.limit=Math.ceil((length/top+.5*top*(1/accel+1/brake)+.72)*2)/2;if(V===12)g.limit+=g.city.path.length*1.5;if(V>=13)g.limit+=6+g.city.level*3
}else{
let success=requests[g.ask][1]();
if(mode==='normal')requests.forEach((q,i)=>{let b=model[i];b[q[1]()?0:1]++;if(b[0]+b[1]>25){b[0]*=.7;b[1]*=.7}});
if(success){g.hits++;if(g.vip)g.vips++}
const reward=(V>=12?fares[g.city.level]:800)+g.tip+tip+(success?(g.vip?1000:500):0);
g.fare+=reward;if(V>=14)credit14(reward);g.rides++;if(V<15)g.history.push([Math.round((90-g.time)*10),g.fare]);
g.feedback=(success?requests[g.ask][2]:text)+' +'+money(reward);
g.riding=g.vip=false;g.goal=g.pos+38+Math.floor(random()*26);g.person=(g.person+1+Math.floor(random()*3))%4;if(V===12)seekFare()
}
g.tol=Math.max(2.8,4.5-g.rides*.25);g.reversed=false;release()
}
function tick(dt){
if(g.mode!=='play')return;
if(V<15&&!g.free)g.time-=dt;g.spark=Math.max(0,g.spark-dt*1.45);
if(g.time<=0){finish();return}
if(V>=14){let n=g.city;traffic14(n,dt);if(V===15&&!n.ticket)chase15(n,dt);if(n.ticket){n.ticket.left-=dt;if(g.riding)g.elapsed+=dt;if(n.ticket.left<=0)release14(n);return}}
if(g.wait>0){g.wait=Math.max(0,g.wait-dt);return}
if(g.riding)g.elapsed+=dt;if(V>=13){tick13(dt);return}if(V===12){tickCity(dt);return}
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
function raceURL(){if(V===15)return location.origin+location.pathname+'?v=15#race='+[code,area,weather,vehicle,g.rides,g.fare].map(pack).join('.');
let list=[code,area,weather,vehicle].map(pack).concat(g.sequence,g.history.flat().map(pack));
return location.origin+location.pathname+'?v='+V+'#race='+list.join('.')
}
async function share(btn,duel){
let text='深夜タクシー v'+V+(V===15?'｜':'｜90秒で')+g.rides+'組を送迎、売上 '+money(g.fare)+(duel?'！ 同じ条件で勝負しよう！':'！');
let url=duel?raceURL():location.origin+location.pathname+'?v='+V;
try{if(navigator.share)await navigator.share({title:'深夜タクシー',text,url});else{await navigator.clipboard.writeText(text+' '+url);btn.textContent='コピーしました！'}}
catch(e){if(e.name!=='AbortError')prompt('結果とリンクをコピー',text+' '+url)}
}
function finish(){
if(V>=14){g.city.ticket=null;resetInputs();paint14()}g.mode='end';g.time=g.spark=0;release();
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
if(V===12)msg('右左折 '+g.city.turns+'回　／　再案内 '+g.city.missed+'回');if(V>=14){msg('信号無視 '+g.city.counts[0]+'　他車接触 '+g.city.counts[1]+'　乗客接触 '+g.city.counts[2]);msg('罰金支払 '+money(g.city.fines)+'　所持金 '+money(wallet14.cash))}if(V>=13)msg('走行距離 '+(g.city.distance/1000).toFixed(2)+' km　／　縁石接触 '+g.city.bumps+'回');if(V===15)msg('逃走成功 '+g.city.escapes+'回　／　確保 '+g.city.caught+'回');
if(V>=3)msg('最高 '+g.high+' コンボ　／　希望達成 '+g.hits+'件');
if(V>=13)msg('低速でハンドルを大きく切ると、小回りが利きます。');else if(V>=7)msg(g.backups>=2?'次は合図より少し早く離してみよう。':g.perfect<3?'白い針が中央に届く少し前に指を離そう。':'停車が正確！ 次は連続コンボを狙おう。');
let won=before.filter(m=>m[2]());if(won.length)msg('実績解除　'+won.map(m=>m[0]).join('・'));
button('もう一度遊ぶ',start,'gold');
if(V>=10&&g.rides)button('友達に対戦リンクを送る',e=>share(e.currentTarget,true));
button('結果をシェア',e=>share(e.currentTarget,false));button('タイトルへ',home,'plain')
}
function hud(){if(V>=13)return hud13();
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
$('pedal').classList.toggle('on',g.press);$('pedal').classList.toggle('release',now);if(V===12)updateNav()
}
function down(id){
if(holding!==null||g.wait>0||g.returning||panel.open||g.pos>g.goal+g.tol)return;
if(g.mode==='ready')g.mode='play';
if(g.mode==='play'){holding=id;g.press=true}
}
function lift(id){if(holding===id){if(g.v>0&&g.riding)g.brakes++;release()}}
if(V<13){
$('pedal').onpointerdown=e=>{e.preventDefault();$('pedal').setPointerCapture(e.pointerId);down(e.pointerId)};
for(let type of ['pointerup','pointercancel','lostpointercapture'])$('pedal').addEventListener(type,e=>lift(e.pointerId));}
window.addEventListener('keydown',e=>{
if(panel.open)return;
if(V<13&&e.code==='Space'&&g.mode!=='home'){e.preventDefault();if(!e.repeat)down('key')}
if(e.code==='Escape'||e.code==='KeyP')pause()
});
window.addEventListener('keyup',e=>{if(V<13&&e.code==='Space')lift('key')});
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
if(V>=13&&g.mode==='ready'){if(V>=14)traffic14(g.city,Math.min(dt,.05));tick13(Math.min(dt,.05));dt=0}if(dt>.65&&g.mode==='play')pause();
while(dt>0&&g.mode==='play'){let step=Math.min(dt,1/120);tick(step);dt-=step}
if(g.mode!=='home')hud();
if(V>=13&&g.mode!=='home')map13();if(V===12&&g.mode!=='home')mapView();if(V>=11)world3.render(t/1000,g);else{draw(t/1000,g);details(t/1000,g);}requestAnimationFrame(frame)
}
window.addEventListener('hashchange',()=>{rival=challenge();mode=rival?'race':'normal';home()});
if(V>=11)installWorld();if(V===12)setupCity();if(V>=13)input13();put('vers','v'+V);document.title='深夜タクシー v'+V+' | MIDNIGHT TAXI';home();requestAnimationFrame(frame)
