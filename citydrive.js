'use strict';
const query=new URLSearchParams(location.search);
const V=/^([2-9]|1[012])$/.test(query.get('v'))?+query.get('v'):12;
const archive=['','初代・90秒の深夜営業','停車位置の予測メーター','連続停車コンボ','雨と雪の運転','車庫と車種選択','エリア別の営業ルート','乗客AIとVIP送迎','運転実績と限定カラー','日替わりチャレンジ','対戦リンクと売上レース','3Dナイトドライブ','交差点とルート選択'];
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
const config=read('choice'+V,V===12?read('choice11',{car:0,sky:0,region:0,color:0}):V===11?read('choice10',{car:0,sky:0,region:0,color:0}):{car:0,sky:0,region:0,color:0});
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
if(!(t>=lastTime+65&&t<=900&&f>=sum+900&&f<=sum+(V===12?4700:3200)&&f%50===0))return null;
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
put('ribbon',mode==='race'?'対戦目標　'+money(rival.sum):mode==='daily'?'本日の挑戦　'+regions[area]+'・'+skies[weather]:[V===12?'交差点モード':'',V>=6?regions[area]:'',V>=4?skies[weather]:'',V>=5&&V!==12?cars[vehicle][0]:''].filter(Boolean).join('　/　'));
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
function start(){g=fresh();configure();if(V===12)initCity();go('ready');hud()}
function pause(){if(['ready','play'].includes(g.mode)){g.resume=g.mode;go('pause');dialog('休憩中','<div class="muted">残り '+Math.ceil(g.time)+' 秒　／　売上 '+money(g.fare)+'</div>');button('運転を再開',()=>go(g.resume),'gold');button('営業をやめる',home,'plain')}}
function dialog(title,html=''){
put('heading',title);$('content').innerHTML=html;$('buttons').replaceChildren();if(!panel.open)panel.showModal();panel.scrollTop=0;visibility()
}
function button(label,click,cls='sub',parent=$('buttons')){
let el=document.createElement('button');el.className=cls;el.textContent=label;el.onclick=click;parent.append(el);return el
}
function closePanel(){panel.close();visibility()}
function help(){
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
for(let i=12;i>=1;i--){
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
g.goal=g.pos+length;g.elapsed=g.peak=g.brakes=0;if(V===12)length=chooseDestination();
let top=Math.min(vmax,Math.sqrt(2*length/(1/accel+1/brake)));
g.limit=Math.ceil((length/top+.5*top*(1/accel+1/brake)+.72)*2)/2;if(V===12)g.limit+=g.city.path.length*1.5
}else{
let success=requests[g.ask][1]();
if(mode==='normal')requests.forEach((q,i)=>{let b=model[i];b[q[1]()?0:1]++;if(b[0]+b[1]>25){b[0]*=.7;b[1]*=.7}});
if(success){g.hits++;if(g.vip)g.vips++}
const reward=(V===12?fares[g.city.level]:800)+g.tip+tip+(success?(g.vip?1000:500):0);
g.fare+=reward;g.rides++;g.history.push([Math.round((90-g.time)*10),g.fare]);
g.feedback=(success?requests[g.ask][2]:text)+' +'+money(reward);
g.riding=g.vip=false;g.goal=g.pos+38+Math.floor(random()*26);g.person=(g.person+1+Math.floor(random()*3))%4;if(V===12)seekFare()
}
g.tol=Math.max(2.8,4.5-g.rides*.25);g.reversed=false;release()
}
function tick(dt){
if(g.mode!=='play')return;
g.time-=dt;g.spark=Math.max(0,g.spark-dt*1.45);
if(g.time<=0){finish();return}
if(g.wait>0){g.wait=Math.max(0,g.wait-dt);return}
if(g.riding)g.elapsed+=dt;if(V===12){tickCity(dt);return}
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
if(V===12)msg('右左折 '+g.city.turns+'回　／　再案内 '+g.city.missed+'回');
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
$('pedal').classList.toggle('on',g.press);$('pedal').classList.toggle('release',now);if(V===12)updateNav()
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
if(V===12&&g.mode!=='home')mapView();if(V>=11)world3.render(t/1000,g);else{draw(t/1000,g);details(t/1000,g);}requestAnimationFrame(frame)
}
window.addEventListener('hashchange',()=>{rival=challenge();mode=rival?'race':'normal';home()});
if(V>=11)installWorld();if(V===12)setupCity();put('vers','v'+V);document.title='深夜タクシー v'+V+' | MIDNIGHT TAXI';home();requestAnimationFrame(frame)
