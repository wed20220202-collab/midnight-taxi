'use strict';
let world3;
function installWorld(){
const canvas=$('scene'),ctx=canvas.getContext('2d');
$('game').classList.add('drive3');
$('logo').insertAdjacentHTML('afterend','<div class="wordmark"><b>深夜</b><b>タクシー</b></div>');
$('tools').insertAdjacentHTML('afterbegin','<button id="camBtn" aria-label="カメラ切替" class="icon" hidden><svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2"><path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/></svg></button>');
document.querySelector('.drive .speed').append($('lineInfo'));
let high=!!read('elevated'),rot=.93,drag=null,hold=0,theta=.93;
function switchCam(){high=!high;save('elevated',high);$('camBtn').classList.toggle('active',high)}
$('camBtn').onclick=switchCam;
$('camBtn').classList.toggle('active',high);
window.addEventListener('keydown',e=>{if(!panel.open&&!e.repeat&&e.code==='KeyC'&&g.mode!=='home')switchCam()});
canvas.onpointerdown=e=>{if(g.mode!=='home')return;drag=[e.clientX,rot];canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(drag&&g.mode==='home'){rot=Math.min(1.22,Math.max(-1.22,drag[1]-(e.clientX-drag[0])*3/innerWidth));hold=performance.now()+5500}};
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=()=>drag=null;
let w,h,f,eye,dist,horizon,cs,sn,sceneKey='',sky,clock=0,prev=-1,wasHome=true;
let pen=ctx;
const {sin,cos,abs,max,min,PI,sqrt,floor}=Math,TAU=2*PI;
// World coordinates in metres. The taxi centre is the moving origin.
// Horizontal camera orbit with a shifted projection centre keeps towers vertical.
function camera(width,height,angle,distance,scale,level,focus){
w=width;h=height;cs=cos(angle);sn=sin(angle);dist=distance;f=scale*dist;horizon=level*h;eye=.8+(focus*h-horizon)/scale
}
function pt(x,y,z){
let depth=dist+z*cs-x*sn;
let k=f/max(.12,depth);
return [w*.5+(x*cs+z*sn)*k,horizon+(eye-y)*k,k,depth]
}
function path(points){
pen.beginPath();let prev=points[points.length-1],used=false;
for(let p of points){
if((prev[3]<.25)!==(p[3]<.25)){
let u=(.25-prev[3])/(p[3]-prev[3]),X=prev[0]+(p[0]-prev[0])*u,Y=prev[1]+(p[1]-prev[1])*u,Z=prev[2]+(p[2]-prev[2])*u;
let edge=pt(X,Y,Z);pen.lineTo(edge[0],edge[1]);used=true
}
if(p[3]>=.25){let k=f/p[3];pen.lineTo(w*.5+(p[0]*cs+p[2]*sn)*k,horizon+(eye-p[1])*k);used=true}
prev=p
}return used
}
function shape(col,points,stroke=0){
for(let p of points)p[3]=dist+p[2]*cs-p[0]*sn;
if(!path(points))return;
if(stroke){pen.strokeStyle=col;pen.lineWidth=stroke;pen.stroke()}else{pen.closePath();pen.fillStyle=col;pen.fill()}
}
function face(col,...p){shape(col,p)}
function line3(col,size,...p){shape(col,p,max(.6,pt(...p[0])[2]*size))}
function road(col,x1,x2,z1,z2,y=0){face(col,[x1,y,z1],[x2,y,z1],[x2,y,z2],[x1,y,z2])}
function wall(col,x,z1,z2,b,t){face(col,[x,b,z1],[x,b,z2],[x,t,z2],[x,t,z1])}
function end(col,z,x1,x2,b,t){face(col,[x1,b,z],[x2,b,z],[x2,t,z],[x1,t,z])}
function cuboid(x,y,z,X,Y,Z,front,side,top){
let l=x-X/2,r=x+X/2,a=z-Z/2,b=z+Z/2;
wall(side||front,sn*dist>x?r:l,a,b,y,y+Y);end(front,a,l,r,y,y+Y);
if(eye>y+Y)road(top||side||front,l,r,a,b,y+Y)
}
function grad(y1,y2,...cols){
let gr=pen.createLinearGradient(0,y1,0,y2);
cols.forEach((col,i)=>gr.addColorStop(i/(cols.length-1),col));return gr
}
function halo(x,y,rx,ry,color){
if(rx<=0||ry<=0||x+rx<0||x-rx>w||y+ry<0||y-ry>h)return;
pen.save();pen.translate(x,y);pen.scale(rx,ry);
let fill=pen.createRadialGradient(0,0,0,0,0,1);fill.addColorStop(0,color);fill.addColorStop(1,'transparent');
pen.fillStyle=fill;pen.fillRect(-1,-1,2,2);pen.restore()
}
function flare(x,y,z,r,col,aspect=1){
let p=pt(x,y,z);if(p[3]>1)halo(p[0],p[1],p[2]*r,p[2]*r*aspect,col)
}
function dot(x,y,r,col){
pen.beginPath();pen.arc(x,y,r,0,TAU);pen.fillStyle=col;pen.fill()
}
function stroke(x,y,u,v,width,col){pen.beginPath();pen.moveTo(x,y);pen.lineTo(u,v);pen.lineWidth=width;pen.strokeStyle=col;pen.stroke()}
function textAt(s,x,y,z,size,col,tilt=0){
let p=pt(x,y,z);if(p[3]<.5)return;
pen.save();pen.translate(p[0],p[1]);let sx=tilt?max(.12,(dist*cs+z)/p[3]):1;pen.transform(sx,tilt*sx,0,1,0,0);pen.fillStyle=col;pen.font='900 '+max(2,p[2]*size)+'px Arial,sans-serif';pen.textAlign='center';pen.textBaseline='middle';pen.fillText(s,0,0);pen.restore()
}
function background(){
sky=document.createElement('canvas');sky.width=w;sky.height=h;let saved=pen;pen=sky.getContext('2d');
let rand=seed(8103+area),base=horizon+h*.046;
pen.fillStyle=grad(0,base,...[['#070e29','#1e2453','#6c438e','#fc809e'],['#040e27','#113260','#165984','#e194a2'],['#110b29','#321742','#742967','#ff617f']][area]);pen.fillRect(0,0,w,h);
for(let i=0;i<150;i++)dot(rand()*w,rand()*horizon,max(.6,rand()*h*.0016),'#e5ecff99');
let mx=w*.82,my=h*.133,mr=min(w*.036,h*.034);
halo(mx,my,mr*3.6,mr*3.6,'#ffe4b68a');dot(mx,my,mr,'#fff5d0');
for(let l=0;l<3;l++){
for(let x=-2;x<w;){
let bw=(.013+.034*rand())*h,bh=(.045+rand()*.117-l*.012)*h,top=base-bh;
pen.fillStyle=['#494274','#282952','#111b3d'][l];pen.fillRect(x,top,bw,bh);pen.fillRect(x+bw*.3,top-bw*.15,bw*.4,bw*.2);
if(rand()<.38)dot(x+bw*.5,top-bw*.15,max(.7,h*.0013),'#ff5c67');
for(let y=top+3;y<base;y+=max(3,h*.006)){
for(let j=x+2;j<x+bw-1;j+=max(2,h*.004))if(rand()<.36){
pen.fillStyle=rand()<.45?'#8bbcff94':'#ffe09994';pen.fillRect(j,y,max(1,h*.002),max(1,h*.0023))
}}
x+=bw+rand()*3
}
}
let cx=w*(w/h<.8?.126:.184),b=horizon+h*.043,R=min(h*.132,w*.1);
if(area===0){
let ht=min(h*.245,w*.36),top=b-ht,arm=t=>.002*h+ht*.137*Math.pow(t,3.1);
halo(cx,top+ht*.63,ht*.35,ht*.62,'#ff591455');
stroke(cx,top,cx,top+ht*.46,max(1.4,ht*.013),'#ffc891');
for(let i=2;i<10;i+=2)stroke(cx,top+ht*i/34,cx,top+ht*(i+1)/34,ht*.015,'#ff481d');
for(let i=6;i<22;i++){
let a=i/22,q=(i+1)/22,y=top+a*ht,Y=top+q*ht;
for(let d of [-1,1]){
stroke(cx+d*arm(a),y,cx+d*arm(q),Y,.012*ht,'#ff7635');
stroke(cx+d*arm(a),y,cx-d*arm(q),Y,.005*ht,'#ffa451')
}
stroke(cx-arm(a),y,cx+arm(a),y,.006*ht,'#ffda7b')
}
for(let e of [.43,.69]){
let rw=arm(e)+ht*.027,y=top+ht*e;
pen.fillStyle='#ff6724';pen.fillRect(cx-rw,y,rw*2,.037*ht);
pen.fillStyle='#fff8ba';pen.fillRect(cx-rw,y+1,rw*2,.014*ht)
}
dot(cx,top,1.8,'#ff4747')
}else if(area===1){
for(let i=0;i<32;i++){let a=TAU*i/32,x=cx+R*cos(a),y=b-R+R*sin(a);
stroke(cx,b-R,x,y,1,'#74e7ff');stroke(x,y,cx+R*cos(a+TAU/32),b-R+R*sin(a+TAU/32),2,'#76ffe1');dot(x,y,R*.042,i%2?'#ffcc74':'#ff58b9')}
}
// Reflected skyline, then nearer ripples on the bay.
let horizonY=round(horizon);
if(area!==2){
pen.fillStyle=grad(horizonY,horizonY+h*.37,'#332e61','#1c244f','#141d41','#101633');pen.fillRect(0,horizonY,w,h);
let rnd=seed(672+area);
for(let j=0;j<84;j++){
let x=j===0?cx:rnd()*w,len=h*(j===0?.21:rnd()*.14+.02);
let col=j===0?'#ff7337':['#729bff','#ff909f','#ffde9b','#617ffc','#94d8ff'][j%5];
halo(x,horizonY+len*.38,h*.017,len*.84,col+'37');
for(let i=0;i<45;i++){
let k=rnd(),X=x+(rnd()-.5)*(.008+.022*k)*h;
pen.fillStyle=col+(i%3===0?'55':'2c');pen.fillRect(X,horizonY+k*len,rnd()*h*.016+1,rnd()*h*.002+1)
}}
for(let i=0;i<480;i++){pen.fillStyle='#b7d5ff1a';pen.fillRect(rnd()*w,horizonY+rnd()*h*.28,rnd()*h*.054+2,1)}
}
pen=saved
}

// Facade panels and road markings are geometries in the same camera space.
function cityBlock(side,z,i){
let x=side<0?-11:13,sz=8.8,top=6+mod(i*13,17),a=z-sz,b=z+sz;
let p=pt(x,0,a),q=pt(x,0,b);
if(q[3]<1||(p[3]>1&&max(p[0],q[0])<0&&side<0)||(p[3]>1&&min(p[0],q[0])>w&&side>0))return;
let dark=i%2?'#151a38':'#20234c',light=['#f257b0','#82dfff','#ff9869','#84a4ff'][mod(i,4)];
end('#10142d',a,x,x+side*8,0,top);
for(let row=1;row<top-1;row+=2.4)for(let col=0;col<4;col++){
let u=x+(.46+col*1.94)*side;
end(mod(col*4+floor(row)+i,5)<2?'#727dbe':'#273054',a,u,u+1.53*side,row,row+1.35)
}
wall(dark,x,a,b,0,top);
wall('#444874',x,a,b,top-.21,top);
for(let y=4;y<top-1;y+=2.4){
for(let j=0;j<6;j++){
let n=mod(i*11+j*7+floor(y*2)*3,13);
wall(n<2?light:n<4?'#ffe099':n<7?'#5864a6':'#263461',x,a+j*2.8+.55,a+j*2.8+2.5,y,y+1.12)
}}
wall('#171433',x,a,b,0,3.7);wall(light,x,a,b,2.8,3.17);
for(let j=0;j<8;j++)wall(j%4?'#f395a8':'#524778',x,a+j*2.15+.4,a+j*2.15+2.38,.24,2.38);
let sx=x-side*.91;
cuboid(sx,3,z-3,1.5,5.2,.35,light,'#501f54','#ffb5db');
for(let j=0;j<3;j++)textAt(['居酒屋','劇場前','遊戯場','中華街','珈琲店'][mod(i,5)][j],sx,7.1-j*1.48,z-3.21,1.06,'#fff5eb');
flare(sx,5.4,z-3.25,2,light+'47',2.5)
}
function lamp3(x,z){
let s=x<0?1:-1,y=6.75;
let p=pt(x,y,z);if(p[3]<2||p[0]<-w*.33||p[0]>w*1.33)return;
line3('#11182f',.125,[x,.1,z],[x,6,z],[x+s*.61,y,z],[x+s*1.8,y,z]);
line3('#8696bd',.026,[x-.04,.1,z],[x-.04,6,z],[x+s*.61,y,z]);
cuboid(x,0,z,.25,.72,.25,'#172040','#384473');
cuboid(x+1.67*s,y-.13,z,1.25,.1,.38,'#ffe7af','#fffadc','#526078');
flare(x+1.67*s,y-.13,z,2.4,'#ffcc746e');flare(x+1.67*s,y-.13,z,.98,'#fff6d4b5',.5);
flare(x+s*1.67,0,z,1.85,'#ffb06630',.38)
}
function street(t,g,home){
let offset=home?0:g.pos;
let a0=mod(-offset,18);
pen.drawImage(sky,0,0);
if(area!==2){
for(let i=0;i<54;i++){
let x=mod(i*217+sin(i+t)*7-offset*.09,w),y=horizon+mod(i*59,.16*h);stroke(x,y,x+4+sin(i+t*2)*4,y,1.1,'#f3c6e86b')
}
}else{pen.fillStyle='#20213e';pen.fillRect(0,horizon,w,h-horizon)}
let surface=grad(horizon,h,'#595678','#313955','#1e233c','#141729','#0d1021');
road(surface,-2.56,5.82,-26,1100);

for(let i=7;i>=-2;i--){
let z=i*18+a0,idx=round((offset+z)/18);
if(area===2){cityBlock(-1,z,idx);cityBlock(1,z,idx+2)}
if(area===0&&!home&&mod(idx,6)===2){road('#182242',6.7,25,z-9,z+9);cityBlock(1,z,idx)}
}
for(let i=0;i<2;i++){
let x=i?5.8:-2.55,d=i?1:-1;
road('#333859',x,x+d*(area===2?8:1.25),-18,500,.06);
road('#d3d7ed',x-d*.41,x-d*.31,-18,160);
road('#111c32',x-d*.25,x,-18,160);
for(let j=8;j>=-2;j--){
let z=j*18+a0,idx=round((offset+z)/18);
for(let k=0;k<6;k++){
let u=z+k*3;
wall(k%2?'#273357':'#3d4765',x,u,u+3,0,.32);
road('#72809b',x,x+d*.22,u,u+3,.32);
cuboid(x+d*.1,.3,u,.075,.74,.1,'#1b2038','#575e80','#7683aa');
if(k%2===0)wall('#ffba56',x-d*.035,u,u+.23,.22,.29)
}
for(let y of [.56,1.01]){
wall('#161e39',x,z,z+18,y,y+.09);road('#8693b4',x,x+.115*d,z,z+18,y+.09)
}
if((idx+i)%2===0)lamp3(x+.45*d,z+11)
}
}
for(let j=0;j<3;j++){
let x=j===0?-1.98:j===1?1.86:5.06;
for(let i=-3;i<=19;i++){
let z=i*7.6+mod(-offset,7.6);
if(j===1)road('#fff1d4',x,x+.135,z,z+3.85);
else road('#8594b5',x,x+.065,z,z+7.2)
}
}
for(let i=0;i<150;i++){
let x=-2.44+mod(i*59.01,8.16),z=mod(i*7.57-offset,49)-11;
let p=pt(x,0,z);if(p[3]>1&&p[0]>0&&p[0]<w&&p[1]<h)stroke(p[0],p[1],p[0]+p[2]*.06,p[1],1,'#a1b9d921')
}
if(!home){
let z=mod(44-offset,103);
if(z>10&&z<92){
for(let x of [-2.84,6.1])cuboid(x,0,z,.19,6.4,.19,'#263044','#5c6690');
cuboid(1.63,5.95,z,9,.22,.26,'#444b65','#192243');
cuboid(1.63,4.86,z-.16,6.9,1.68,.15,'#d3eee4','#173953');
end('#006957',z-.26,-1.75,5.01,4.93,6.47);
textAt(['芝公園   銀座','臨海副都心   豊洲','新宿   渋谷'][area],1.63,5.96,z-.29,.62,'#fff');
textAt(['Shibakoen     Ginza','Rinkai     Toyosu','Shinjuku     Shibuya'][area],1.63,5.37,z-.29,.33,'#fff')
}
}
pen.fillStyle=grad(horizon-.055*h,horizon+.11*h,'#746ac000','#a28fb94a','#413e7200');pen.fillRect(0,horizon-h*.055,w,h*.165);
if(weather===1){
for(let i=0;i<35;i++){
let x=i%2?4.78:-1.65,z=mod(i*3.07-offset,37)-6;
road(i%4?'#8790ff29':'#ffc87f33',x,x+sin(i)*.37,z,z+1.66)
}}
}

// v12: rotate the street grid into the taxi's local frame before projecting.
function district(t,g,home){
let n=home?{x:V===15?-1.45:0,z:-16,yaw:0}:g.city;
let C=cos(n.yaw),S=sin(n.yaw);
let ex=n.x+dist*(sn*C-cs*S),ez=n.z+dist*(-cs*C-sn*S);
function P(x,y,z){let u=x-n.x,v=z-n.z;return [u*C-v*S,y,u*S+v*C]}
function tile(col,x,z,X,Z,y=0){face(col,P(x,y,z),P(X,y,z),P(X,y,Z),P(x,y,Z))}
function panel3(col,x,z,X,Z,b,T){face(col,P(x,b,z),P(X,b,Z),P(X,T,Z),P(x,T,z))}
function pointAt(x,y,z){return pt(...P(x,y,z))}
let angle=n.yaw-theta,shift=mod(-angle/TAU*4*w,w);
if(n.mirror){pen.drawImage(sky,0,0,w,h)}else{pen.drawImage(sky,round(shift)-w,0);pen.drawImage(sky,round(shift),0);}
pen.fillStyle=grad(horizon,h,'#474a71','#343957','#232743','#161b35','#0b1026');
pen.fillRect(0,horizon,w,h-horizon);
let L=BLOCK,bx=round(n.x/L),bz=round(n.z/L);
let objects=[],glows=['#ffad60','#b796ff','#61e3ff','#ff739a','#ecbc8a'];
function queue(x,z,r,cb){
 let p=pointAt(x,0,z);
 if(p[3]<-r||p[3]>154)return;
 if(p[3]>r&&abs(p[0]-w*.5)>w*.5+p[2]*r*(1+w/(2*f)))return;
 objects.push([Math.hypot(x-ex,z-ez),cb])
}
function hash(a,b){return Math.abs((Math.imul(a+79,173249)^Math.imul(b+61,70127))|0)}
function shop(x,z,rx,rz,idx){if(V>=13&&!home&&abs(x-ex)<rx+3&&abs(z-ez)<rz+3)return;
let height=(5+(idx%8)*2.4)*(area===2?1.45:1);
let hue=glows[idx%5],left=x-rx,right=x+rx,bottom=z-rz,top=z+rz;
let near=pointAt(x,0,z)[3]<62;
let wallTone=['#1d2144','#272343','#172840','#202d58'][idx%4];
function front(x1,z1,x2,z2,tint){
 let dx=x2-x1,dz=z2-z1;
 function rect(col,u,v,b,T){panel3(col,x1+dx*u,z1+dz*u,x1+dx*v,z1+dz*v,b,T)}
 rect(tint,0,1,0,height);rect('#4a5075',0,1,height-.26,height);
 let rows=near?2.65:4.9;
 for(let a=4;a<height-1.55;a+=rows){
  rect('#101933',.03,.97,a-.1,a+1.6);
  for(let j=0;j<(near?5:3);j++){
   let l=near?5:3,r=mod(idx+floor(a)*7+j*3,11);
   rect(r<2?hue:r<4?'#f9c386':r<6?'#708fd7':'#263354',(.23+j)/l,(.9+j)/l,a,a+1.42)
  }
 }
 rect('#111836',0,1,0,3.7);
 rect(hue,.01,.99,2.64,3.26);rect('#ffe8d599',.01,.99,3.24,3.34);
 for(let i=0;i<6;i++)rect(i===3?'#424768':i%3?'#d69682':'#ecbb97',i/6+.015,(i+1)/6-.01,.38,2.41);
 if(!near)return;
 for(let j=0;j<5;j++)rect('#ffebbf88',.08+j*.17,.13+j*.17,1.9,2.2);
 if(idx%3!==0){
  let p=pointAt(x1+dx*.19,5,z1+dz*.19);
  if(p[3]<4||p[0]<0||p[0]>w)return;
  let ratio=Math.min(p[2],w*.073),names=['珈琲','食堂','書店','旅館','酒場','映画','薬局'];
  let label=names[idx%names.length],X=p[0],Y=p[1];
  halo(X,Y,ratio*1.8,ratio*2.6,hue+'48');
  pen.fillStyle='#140f32';pen.fillRect(X-.71*ratio,Y-1.39*ratio,1.42*ratio,2.78*ratio);
  pen.fillStyle=hue;pen.fillRect(X-.61*ratio,Y-1.29*ratio,1.22*ratio,2.58*ratio);
  pen.fillStyle='#11182e';pen.font='900 '+ratio*.97+'px sans-serif';pen.textBaseline='middle';pen.textAlign='center';
  pen.fillText(label[0],X,Y-.51*ratio);pen.fillText(label[1],X,Y+.57*ratio)
 }
}
if(ex<left)front(left,bottom,left,top,wallTone);
if(ex>right)front(right,top,right,bottom,wallTone);
if(ez<bottom)front(right,bottom,left,bottom,'#171a39');
if(ez>top)front(left,top,right,top,'#222b4d');
if(eye>height)tile('#282841',left,bottom,right,top,height)
}
function signal(x,z,axis){
let p=pointAt(x,0,z);if(p[3]<1.2)return;
let u=axis?-Math.sign(x-round(x/L)*L):0,v=axis?0:-Math.sign(z-round(z/L)*L);
let tx=x+u*3.1,tz=z+v*3.1;
line3('#151931',.14,P(x,0,z),P(x,5.13,z),P(tx,5.13,tz));
line3('#8e9cb5',.04,P(x+.04,.18,z+.04),P(x+.04,5.1,z+.04));
let a=pointAt(tx,4.86,tz);if(a[3]<1.5)return;
let k=a[2];
pen.fillStyle='#0c132c';pen.fillRect(a[0]-.65*k,a[1]-.24*k,1.3*k,.48*k);

if(V>=14){
 let h=axis?0:1;
 let light=phase14(round(x/64)*64,round(z/64)*64,h,home?0:n.clock).lamp;
 let col=['#37ffc1','#ffcf27','#ff374c'][light];
 let opacity=h?abs(sin(angle)):abs(cos(angle));
 if(opacity>.48){
  pen.fillStyle='#0c132c';pen.fillRect(a[0]-1.09*k,a[1]-.38*k,2.18*k,.76*k);
  for(let j=0;j<3;j++)dot(a[0]+(j-1)*k*.677,a[1],k*.24,j===light?col:['#18373e','#44372c','#502331'][j]);
  halo(a[0]+(light-1)*k*.677,a[1],k*1.24,k*1.24,col+'90')
 }
 return
}
for(let j=0;j<3;j++)dot(a[0]+(j-1)*k*.39,a[1],k*.134,['#4cffbd','#594635','#572735'][j]);
halo(a[0]-.39*k,a[1],k*.73,k*.73,'#14ffa556')
}
function tree(x,z){
 let a=pointAt(x,2.4,z);if(a[3]<(V>=13?4.4:2))return;
 line3('#311d30',.27,P(x,0,z),P(x,2.95,z));
 for(let j=0;j<4;j++)dot(a[0]+sin(j*2)*.48*a[2],a[1]-(j*.31)*a[2],1.14*a[2],['#0a2635','#0e3541','#17505b','#255d69'][j])
}
function lights(x,z){
 let a=pointAt(x,4.6,z);if(a[3]<1.5)return;
 line3('#14233c',.12,P(x,0,z),P(x,4.62,z));
 let k=a[2];halo(a[0],a[1],k*2,k*2,'#ffce8059');
 dot(a[0],a[1],.17*k,'#fff4d2')
}
for(let i=bx-2;i<=bx+2;i++)for(let j=bz-2;j<=bz+2;j++){
 let x=i*L,z=j*L,mid=pointAt(x+32,0,z+32);
 if(mid[3]<-47||mid[3]>190)continue;
 if(mid[3]>47&&abs(mid[0]-w*.5)>w*.5+mid[2]*47*(1+w/(2*f)))continue;
 let id=hash(i,j),park=area===1?id%3!==0:area===0?id%4===1:id%11===1;
 tile('#6e7596',x+6,z+6,x+58,z+58,.04);
 tile('#373a59',x+6.28,z+6.28,x+57.72,z+57.72,.1);
 if(park){
  tile(area===1?'#10365a':'#132e39',x+8,z+8,x+56,z+56,.12);
  for(let k=0;k<6;k++){
   let d=10+8*k;
   queue(x+8,z+d,2,()=>tree(x+8,z+d));queue(x+56,z+d,2,()=>tree(x+56,z+d));
   queue(x+d,z+8,2,()=>tree(x+d,z+8));queue(x+d,z+56,2,()=>tree(x+d,z+56))
  }
 }else{
  for(let a=0;a<3;a++)for(let b=0;b<3;b++){
   if(a===1&&b===1)continue;
   let X=x+16.5+a*15.5,Z=z+16.5+b*15.5;
   queue(X,Z,11,()=>shop(X,Z,7.59,7.59,hash(i*3+a,j*3+b)))
  }
 }
 for(let d of [1,-1]){
  let sx=x+32+d*25,sz=z+32+d*25;
  queue(sx,z+28,1,()=>lights(sx,z+28));queue(x+28,sz,1,()=>lights(x+28,sz));
  queue(sx,sz,3,()=>signal(sx,sz,1));queue(sx,z+64-(sz-z),3,()=>signal(sx,z+64-(sz-z),0))
 }
}
for(let i=bx-2;i<=bx+2;i++)for(let j=bz-2;j<=bz+2;j++){
 let x=i*L,z=j*L,p=pointAt(x,0,z);
 if(p[3]<-65||p[3]>185)continue;

 if(V===15){
  // Two left-hand lanes per direction, a solid amber centre and dashed white dividers.
  for(let k of [-1,1]){
   tile('#ffc455',x+k*.045,z+9.4,x+k*.14,z+54.6);
   tile('#ffc455',x+9.4,z+k*.045,x+54.6,z+k*.14);
   if(p[3]>-48&&p[3]<75)for(let offset of [1.42,4.24]){
    let along=k>0?46:18;
    for(let axis of [0,1]){
     function paintArrow(u,v){return axis?P(x+along+v*k,.02,z+k*(offset+u)):P(x-k*(offset+u),.02,z+along+v*k)}
     shape('#e8eafbca',[[0,2],[-.53,.24],[-.14,.6],[-.14,-1.7],[.14,-1.7],[.14,.6],[.53,.24]].map(q=>paintArrow(...q)))
    }
   }
  }
 }
 for(let s of [-1,1]){
  tile('#d9dcec',x+(V===15?5.63:5.48)*s,z+6,x+(V===15?5.74:5.59)*s,z+58);
  tile('#d9dcec',x+6,z+(V===15?5.63:5.48)*s,x+58,z+(V===15?5.74:5.59)*s);
  for(let k=0;k<6;k++){
   let u=11+k*7.45;
   tile('#ccd1ea99',x+(V===15?2.77:2.18)*s,z+u,x+(V===15?2.91:2.3)*s,z+u+3.4);
   tile('#ccd1ea99',x+u,z+(V===15?2.77:2.18)*s,x+u+3.4,z+(V===15?2.91:2.3)*s)
  }
  if(p[3]>-12&&p[3]<105){
   for(let l=-5;l<=5;l++){
    tile('#d4daecbb',x+l-.29,z+s*6.3,x+l+.29,z+s*8.46);
    tile('#d4daecbb',x+s*6.3,z+l-.29,x+s*8.46,z+l+.29)
   }
   tile('#e0dfec',x-5.5,z+s*9.1,x+5.5,z+s*9.32);
   tile('#e0dfec',x+s*9.1,z-5.5,x+s*9.32,z+5.5)
  }
 }
}

if(!home&&V>=13){
 function marker13(tar){
  let [x,z,horizontal,level]=tar,primary=tar===n.target;
  let col=inside13(n,tar)?'#51ffcf':primary?'#ffdb41':'#ffb749';
  let lo=g.tol;
  let project=(u,y,v)=>horizontal?P(x+v,y,z+u):P(x+u,y,z+v);
  function mark(color,u,v,U,V){
   face(color,project(u,.04,v),project(U,.04,v),project(U,.04,V),project(u,.04,V))
  }
  mark(col+(primary?'36':'19'),-4.95,-lo,4.95,lo);
  for(let d of [-1,1]){
   mark(col,4.81*d,-lo,4.96*d,lo);
   for(let m=-5;m<5;m++)mark(col,m,d*lo,m+.72,d*(lo-.21))
  }
  let side=horizontal?1:-1;
  let [X,Y,Z]=project(side*(V===15?5.84:5.36),0,0);
  queue(horizontal?x:x+side*(V===15?5.84:5.36),horizontal?z+side*(V===15?5.84:5.36):z,2,()=>{
   let p=pt(X,2.35+.1*sin(t*4),Z);if(p[3]<1.9||p[3]>97)return;
   let k=min(100,p[2]);
   if(!g.riding){
    let suit=['#f75088','#67c7ff','#b791fa'][level],flesh='#ffc699';
    for(let d of [-1,1])cuboid(X+d*.114,0,Z,.15,.86,.27,'#10132d','#222856');
    cuboid(X,.81,Z,.52,.63,.35,suit,'#323557');
    cuboid(X,1.43,Z,.39,.37,.32,flesh,'#db8664');
    cuboid(X,1.72,Z,.43,.18,.36,'#241a37');
    line3(suit,.138,[X+.18,1.32,Z],[X+.46,1.43,Z],[X+.5+.1*sin(6*t),1.84,Z]);
    cuboid(X+.5+.1*sin(6*t),1.84,Z,.13,.15,.15,flesh)
   }else{
    cuboid(X,0,Z,.084,1.74,.08,'#eaefff');
    cuboid(X,1.39,Z,.71,.67,.12,'#078e85','#145477');
    textAt('P',X,1.71,Z-.08,.51,'white')
   }
   let r=max(5,min(w*.036,k*.36));
   halo(p[0],p[1],r*2,r*2,col+'5a');
   pen.fillStyle=col;pen.beginPath();pen.moveTo(p[0]-r,p[1]-r);pen.lineTo(p[0]+r,p[1]-r);pen.lineTo(p[0],p[1]);pen.fill()
  })
 }
 for(let tar of n.spots)marker13(tar);
 if(g.riding){
  // Direction chevrons follow the road with no influence on motion.
  for(let i=1;i<n.guide.length;i++){
   let a=n.guide[i-1],b=n.guide[i],len=hyp13(a,b);
   let dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len;
   for(let j=5;j<len-2;j+=6){
    let x=b[0]-j*dx,z=b[1]-j*dz,p=pointAt(x,0,z);
    if(p[3]<3||p[3]>90)continue;
    let wing=d=>P(x-dx*.79+dz*d,.075,z-dz*.79-dx*d);
    line3('#ffdc55ce',.14,wing(-.72),P(x,.075,z),wing(.72))
   }
  }
 }
}
if(V===12&&!home&&!n.final&&!n.curve){
 let origin=activeNode(n),d=n.d,fw=headings[d],side=headings[(d+1)%4];
 function pointer(k,color) {
  let target=stepNode(origin,mod(d+k,4),12);
  let last=stepNode(origin,d,-15);
  for(let i=1;i<=12;i++){
   let q=i/12,r=1-q;
   let u=origin[0]-15*r*r*fw[0]+q*q*(target[0]-origin[0]);
   let v=origin[1]-15*r*r*fw[1]+q*q*(target[1]-origin[1]);
   line3(color,.36,P(last[0],.05,last[1]),P(u,.05,v));last=[u,v]
  }
  let tip=stepNode(target,mod(d+k,4),2.3);
  face(color,P(...[tip[0],.07,tip[1]]),...[1,-1].map(s=>{let a=stepNode(target,mod(d+k+1,4),s*1.04);return P(a[0],.07,a[1])}))
 }
 if(n.target&&n.path[0]!==n.choice)pointer(n.path[0],'#ffdf46');
 pointer(n.choice,'#54efff')
}

// Project the traffic meshes through the same world-space camera as the road.
function trafficMesh14(a){
 let police=a.police,ca=cos(a.angle),sa=sin(a.angle);
 let eyeX=(ex-a.x)*ca-(ez-a.z)*sa,eyeZ=(ex-a.x)*sa+(ez-a.z)*ca;
 let Q=(u,y,v)=>P(a.x+ca*u+sa*v,y,a.z-sa*u+ca*v);
 let p=pointAt(a.x,0,a.z);
 if(p[3]<3.8||p[3]>133)return;
 let [coat,shade,shine]=police?['#f2f3fa','#bccadf','#ffffff']:[
  ['#6376ac','#354772','#a9c1e8'],['#e26d59','#9a3449','#ffae83'],['#e6decc','#8287a2','#fffbee'],
  ['#398780','#175065','#7ad9c1'],['#5265a2','#252953','#828ed4'],['#ac7597','#653d68','#f097ba']
 ][a.id%6];
 let tall=!police&&a.id%3===0,roof=tall?1.79:1.48,z0=tall?-1.83:-1.39;
 let front=eyeZ>0?1:-1,side=eyeX>0?1:-1;
 function plate(col,l,r,z,b,t){face(col,Q(l,b,z),Q(r,b,z),Q(r,t,z),Q(l,t,z))}
 function flank(col,x,l,r,b,t){face(col,Q(x,b,l),Q(x,b,r),Q(x,t,r),Q(x,t,l))}
 function cap(col,l,r,b,t,y){face(col,Q(l,y,b),Q(r,y,b),Q(r,y,t),Q(l,y,t))}
 cap('#070b1dbb',-1,1,-2.13,2.13,.02);
 let rear=front<0,light=rear?'#ff3b54':'#fff5c5';
 for(let d of [-1,1]){
  let v=front*2.02;
  face(rear?'#ff38412d':'#c4dcff2a',Q(d*.8,.02,v),Q(d*.45,.02,v),Q(d*.31,.02,v*1.72),Q(d*1.2,.02,v*1.72));
  flank('#070c1c',side*.922,d*1.36-.32,d*1.36+.32,.03,.58);
  flank('#7683a0',side*.927,d*1.36-.2,d*1.36+.2,.15,.47)
 }
 let B=front*2.04,F=side*.91;
 if(abs(eyeX)>.9){
  flank(police?'#15192a':shade,F,-2.04,2.04,.29,.91);
  flank(coat,F,-2.04,2.04,police?.6:.47,.9);
  flank(shine,F,-1.98,1.98,.82,.88);
  if(police&&p[3]<26){
   let m=pt(...Q(F,.75,0));pen.save();pen.font='900 '+max(6,m[2]*.23)+'px sans-serif';pen.textAlign='center';pen.fillStyle='#11152a';pen.fillText('警 視 庁',m[0],m[1]+m[2]*.07);pen.restore()
  }
 }
 if(abs(eyeZ)>2){
  plate(police?'#121729':shade,-.91,.91,B,.24,.9);
  plate(coat,-.91,.91,B,.52,.9);
  plate('#131a2b',-.48,.48,B,.39,.69);plate('#e9e9cd',-.22,.22,B,.42,.575);
  for(let d of [-1,1])plate(light,d*.5,d*.847,B,.59,.76)
 }
 cap(shine,-.91,.91,-2.04,2.04,.91);
 let R=tall?-1.65:-.89;
 if(abs(eyeX)>.72){
  face(shade,Q(F,.91,z0),Q(F,.91,1.34),Q(.73*side,roof,.65),Q(.73*side,roof,R));
  for(let j of [0,1]){
   let lo=j?-.15:z0+.12,hi=j?1.15:-.23;
   face('#162640',Q(F,.97,lo),Q(F,.97,hi),Q(side*.75,roof-.058,j?.57:hi),Q(side*.75,roof-.058,j?lo:R+.09))
  }
 }
 let Z=rear?z0:1.34,T=rear?R:.65;
 face('#15233e',Q(-.846,.91,Z),Q(.846,.91,Z),Q(.71,roof,T),Q(-.71,roof,T));
 face('#506689',Q(-.71,roof,T),Q(.71,roof,T),Q(.737,roof-.134,T+(Z-T)*.2),Q(-.737,roof-.134,T+(Z-T)*.2));
 cap(shine,-.73,.73,R,.65,roof);
 if(abs(eyeZ)>2)for(let d of [-1,1]){
  let q=pt(...Q(.678*d,.69,B));if(q[3]<2)continue;
  let r=q[2]*(rear?(a.braking?1.07:.53):.85);
  halo(q[0],q[1],r,r*.65,rear?'#ff193cc7':'#fff2b99e');
  dot(q[0],q[1],max(.8,q[2]*.066),rear?'#ff9986':'#fff')
 }
 if(police){
  cap('#0f1934',-.6,.6,-.29,.11,roof+.05);
  for(let d of [-1,1]){
   let q=pt(...Q(d*.32,roof+.18,-.13)),on=sin(n.clock*9)*d>0,k=q[2];
   pen.fillStyle=on?'#ff2441':'#a80e2a';pen.fillRect(q[0]-.26*k,q[1]-.1*k,.52*k,.2*k);
   if(on){halo(q[0],q[1],k*1.6,k*1.12,'#ff0825dc');dot(q[0],q[1],k*.087,'#fff6c5')}
  }
 }
}
if(V>=14){
 let stream=home&&V===15?[{x:-4.22,z:13,d:0,id:1},{x:1.43,z:20,d:2,id:0},{x:-15,z:4.22,d:1,id:2}]:home?[{x:-3.28,z:10,d:0,id:0},{x:3.28,z:19,d:2,id:1},{x:-15,z:3.28,d:1,id:2}]:n.traffic;
 for(let a of stream)queue(a.x,a.z,2.5,()=>trafficMesh14({...a,angle:a.d*PI/2}));
 if(n.chase){let patrol=n.chase;if(n.mirror||pointAt(patrol.x,0,patrol.z)[3]>dist+1)queue(patrol.x,patrol.z,3,()=>trafficMesh14(patrol))}
 if(n.ticket){
  let f=min(1,(n.ticket.duration-n.ticket.left)/.88);
  let dx=n.side*2.54,dz=2.2-8*(1-f)**2;
  let car={x:n.x+dx*C+dz*S,z:n.z-dx*S+dz*C,angle:n.yaw-.08*n.side,id:2,police:true,braking:true};
  queue(car.x,car.z,3,()=>trafficMesh14(car))
 }
}

objects.sort((a,b)=>b[0]-a[0]);for(let item of objects)item[1]();
pen.fillStyle=grad(horizon-h*.05,horizon+h*.1,'#8e7dcd00','#8778bf39','#8e7dcd00');
pen.fillRect(0,horizon-h*.05,w,h*.15);
if(V===12&&!home&&n.final)stopZone(t,g)
}

function otherCars(time,g){
for(let i=0;i<3;i++){
let z=mod(23+i*44+time*(13+i*.85)-g.pos,132)-9;
if(z< -4)continue;
let x=3.61;
road('#14142b',x-1,x+1,z-2,z+2);
cuboid(x,.23,z,1.72,.69,4.1,'#222a47','#384265','#7484a8');
cuboid(x,.90,z+.04,1.52,.54,2.88,'#101528','#172c50','#647594');
for(let d of [-1,1]){
cuboid(x+d*.64,.53,z-2.07,.41,.16,.07,'#ff5055');flare(x+d*.64,.61,z-2.13,.78,'#ff1a38a1');
end('#101122',z-1.9,x+d*.69-.105,x+d*.69+.105,0,.26)
}
}
}
function stopZone(t,g){
let z=g.goal-g.pos,a=z-g.tol,b=z+g.tol;
if(b< -8||a>115)return;
let col=abs(z)<=g.tol?'#57ffce':'#ffdc43';
road(col+'42',-1.76,1.75,a,b);
for(let s of [-1,1]){
road(col,1.7*s,1.81*s,a,b);road(col,-1.8,1.8,z+s*g.tol,z+s*g.tol+.13);
for(let k=0;k<3;k++){
let v=a+k*1.3-2.9;line3(col,.075,[s*1.67,.01,v],[s*1.42,.01,v+.4],[s*1.16,.01,v])
}}
let x=V===12?-2.92:-2.18;
if(!g.riding){
let suit=['#d1528b','#73a3df','#ce8ffe','#62dfcf'][g.person],skin='#ffbc92';
for(let s of [-1,1])cuboid(x+.11*s,0,z,.14,.83,.23,'#1c2141','#343348');
cuboid(x,.72,z,.51,.67,.32,suit,'#393456','#ffe2d0');
cuboid(x,1.37,z,.34,.36,.29,skin,'#dd835d');cuboid(x,1.64,z,.39,.16,.34,'#170f24');
line3(suit,.15,[x+.2,1.28,z],[x+.43,1.45,z],[x+.5+.09*sin(6*t),1.85,z]);
cuboid(x+.5+.09*sin(6*t),1.85,z,.13,.16,.15,skin)
}else{
cuboid(x,0,z,.07,1.7,.07,'#dedde7');cuboid(x,1.34,z,.63,.65,.09,'#007e74','#fff');
textAt('P',x,1.66,z-.06,.49,'white')
}
let p=pt(x,2.32+.09*sin(4*t),z);if(p[3]<1)return;
let r=max(7,min(w*.041,p[2]*.3));
pen.fillStyle=col;pen.beginPath();pen.moveTo(p[0]-r,p[1]-r);pen.lineTo(p[0]+r,p[1]-r);pen.lineTo(p[0],p[1]);pen.fill()
}

function wheel(x,z,rotation){
let d=Math.sign(x),y=.355;
function ring(r,offset,clr){
let pts=[];
for(let i=0;i<32;i++){let a=TAU*i/32;pts.push([x+d*offset,y+sin(a)*r,z+cos(a)*r])}
shape(clr,pts)
}
ring(.409,-.02,'#2d2033');ring(.392,0,'#080a14');
for(let i=0;i<30;i++){
let a=TAU*i/30,b=TAU*(i+1)/30;
let at=(u,v)=>[x+d*v,y+sin(u)*.35,z+cos(u)*.35];
face('#0c101e',at(a,-.15),at(b,-.15),at(b,.02),at(a,.02))
}
ring(.353,.02,'#131729');ring(.324,.025,'#090c19');ring(.254,.029,'#bac5de');ring(.235,.031,'#343852');ring(.203,.033,'#131932');
for(let i=0;i<10;i++){
let a=TAU*i/10+rotation;
let p=(q,r)=>[x+d*.037,y+sin(q)*r,z+cos(q)*r];
face(i%2?'#a3b2cd':'#697490',p(a-.15,.08),p(a+.12,.08),p(a+.23,.231),p(a+.01,.231))
}
ring(.088,.04,'#d5dcf1');ring(.064,.045,'#222742');ring(.029,.048,'#e5ebfd')
}
function taxiMesh(g,home){
let [deep,orange,gold,sun]=palettes[skin],wagon=vehicle===2,sport=vehicle===1;
let roof=wagon?1.75:sport?1.35:1.52,carLength=wagon?2.32:2.24,side=sn<0?-1:1;
let dark='#0b1225',trim='#22243a',z0=-carLength;
function ramp(b,t,...cols){return grad(pt(0,t,0)[1],pt(0,b,0)[1],...cols)}
let sidePaint=ramp(.19,.96,sun,gold,gold,orange,deep);
let shadePaint=ramp(.19,.95,gold,orange,orange,deep);
function contour(width,a,b,bevel,y){return [[-width+bevel,y,a],[width-bevel,y,a],[width,y,a+bevel],[width,y,b-bevel],[width-bevel,y,b],[-width+bevel,y,b],[-width,y,b-bevel],[-width,y,a+bevel]]}
function connect(bot,top,color){
for(let i=0;i<8;i++){
let j=(i+1)%8,A=bot[i],B=bot[j],C=top[i],dx=B[0]-A[0],dz=B[2]-A[2],dy=C[1]-A[1];
let facing=(dist*sn-A[0])*dz*dy+(-dist*cs-A[2])*(-dx)*dy+(eye-A[1])*(dx*(C[2]-A[2])-dz*(C[0]-A[0]));
if(facing<-.00001)continue;
shape(Array.isArray(color)?color[i]:color,[A,B,top[j],C])
}}
let shadow=pt(0,0,0);
halo(shadow[0],shadow[1],shadow[2]*3.15,shadow[2]*.73,'#050514ea');
road('#060718bd',-.91,.91,z0,2.24);
for(let d of [-1,1]){
flare(d*.69,.01,z0,.8,'#ff234f72',.34);
face('#ff324624',[d*.82,0,z0],[d*.48,0,z0],[d*.36,0,z0-1.29],[d*1.03,0,z0-1.6]);
face('#fff1ac19',[d*.82,.02,2],[d*.44,.02,2],[d*.1,.02,6],[d*1.64,.02,6])
}
for(let z of [-1.43,1.43]){
end('#090911',z-.25,-.93,-.66,.015,.43);end('#090911',z-.25,.66,.93,.015,.43)
}
let A=contour(.898,z0+.04,2.2,.155,.175),B=contour(.965,z0-.035,2.27,.149,.32),C=contour(.955,z0,2.235,.144,.51),D=contour(.951,z0+.033,2.21,.14,.858),E=contour(.896,z0+.09,2.15,.18,.955);
connect(A,B,deep);connect(B,C,[orange,deep,sidePaint,gold,orange,orange,sidePaint,deep]);connect(C,D,[shadePaint,orange,sidePaint,sun,gold,sun,sidePaint,orange]);connect(D,E,[gold,gold,sun,sun,sun,sun,sun,gold]);
shape(ramp(.8,1.36,sun,gold),E);
let low=contour(.91,z0-.038,2.262,.155,.291),high=contour(.962,z0-.04,2.269,.155,.333);
connect(low,high,trim);
for(let d of [-1,1]){
if(d*dist*sn<.93)continue;
let x=d*.96;
wall(deep,x,-1.05,1.05,.24,.28);wall(sun,x,-1.03,1.03,.29,.313);
wall(trim,x,-1.23,1.17,.727,.816);
for(let j=0;j<28;j++){
let z=-1.21+j*.083;
wall('#fff3cb',x,z,z+.042,.728,.77);wall('#fff3cb',x,z+.042,z+.083,.77,.812)
}
for(let z of [-1.11,-.1,1.01]){
line3('#442b38a6',.009,[x,.934,z],[x,.66,z-.028],[x,.304,z+.037])
}
for(let z of [-.93,.04]){
wall('#241f2a',x,z,z+.203,.842,.881);wall('#e3d8c0',x,z+.022,z+.202,.865,.881)
}
for(let z of [-1.43,1.43])wheel(d*.97,z,-g.pos/.35)
}
let tail=z0-.01;
end(deep,tail,-.78,.78,.483,.506);
end(trim,tail,-.791,.791,.707,.74);end('#cec1a0',tail,-.782,.782,.73,.743);
end(dark,tail,-.3,.3,.358,.595);end('#e3e6e0',tail-.006,-.278,.278,.374,.576);end('#07503d',tail-.009,-.267,.267,.385,.566);
let tilt=sn*(eye-.49)/(max(.45,dist*cs-carLength));
textAt('品川  500',0,.527,tail-.012,.043,'#e5fff0',tilt);
textAt('11-83',0,.442,tail-.015,.115,'white',tilt);
textAt('M I D N I G H T',0,.799,tail-.01,.052,'#211437',tilt);
for(let d of [-1,1]){
end(dark,tail,d*.364,d*.817,.538,.728);
end('#9e0a32',tail-.008,d*.39,d*.81,.555,.716);
end('#ff2544',tail-.012,d*.4,d*.81,.578,.706);
end('#ffb1a0',tail-.015,d*.433,d*.792,.663,.691);
end('#fff3ae',tail-.016,d*.415,d*.514,.591,.625);
end('#580c2c',tail-.016,d*.74,d*.76,.552,.717);if(V>=13&&!home&&g.v<0)flare(d*.46,.61,tail-.04,.45,'#ffffffea',.6);
if(d*sn*dist>.8){
face('#fa2647',[d*.811,.562,tail],[d*.952,.562,z0+.166],[d*.952,.715,z0+.166],[d*.811,.715,tail]);
wall('#fc792c',d*.955,z0+.163,z0+.335,.568,.707)
}
let power=home?.62:g.v>0&&!g.press?.99:.42;
flare(d*.614,.638,tail-.035,power,'#ff092f9c',.65);
flare(d*.606,.647,tail-.038,.42,'#ff452d9e',.34)
}
if(sport){
for(let x of [-.58,.58])cuboid(x,.95,-1.97,.085,.139,.118,dark);
cuboid(0,1.082,-2.01,1.85,.042,.23,dark,trim,'#44435b')
}
let rear=wagon?-2.09:sport?-1.83:-1.68;
let topRear=wagon?-1.87:sport?-.96:-1.01,topFront=wagon?.59:.465;
let glass=contour(.894,rear,1.289,.108,.95),cap=contour(.732,topRear,topFront,.116,roof-.053);
connect(glass,cap,[ramp(.85,roof,'#6675b2','#2b375c','#101932'),deep,ramp(.86,roof,'#3f6490','#182c49','#0e162f'),gold,'#3c526c',gold,ramp(.86,roof,'#496da3','#152943','#0e1728'),deep]);
let roofLine=contour(.726,topRear+.025,topFront-.025,.128,roof);
connect(cap,roofLine,gold);shape(ramp(1,roof+.23,'#ffedc1',sun,gold),roofLine);
for(let d of [-1,1]){
let L=(v,z)=>[d*(.895-.163*v),.95+(roof-.053-.95)*v,z];
let R=(v,x)=>[x,.95+(roof-.053-.95)*v,rear+(topRear-rear)*v];
face(d>0?gold:orange,R(0,d*.778),R(0,d*.713),R(1,d*.564),R(1,d*.62));
face('#9bc9ff24',R(.33,d*.68),R(.33,d*.3),R(.96,d*.09),R(.96,d*.46));
if(d*sn*dist>.91){
face(gold,L(0,rear+.105),L(0,rear+.38),L(1,topRear+.27),L(1,topRear+.112));
face('#a8e8ff29',L(.06,.2),L(.06,.63),L(.92,.22),L(.92,-.15));
face('#a7beff29',L(.06,-.91),L(.06,-.66),L(.88,-.92),L(.88,-1.04));
face(dark,L(0,-.18),L(0,-.04),L(1,-.13),L(1,-.27));
if(wagon)face(dark,L(0,-1.25),L(0,-1.19),L(1,-1.19),L(1,-1.25));
face(sun,L(0,1.08),L(0,1.18),L(1,topFront-.116),L(1,topFront-.204));
line3('#e5d5b3',.018,L(0,rear+.11),L(0,1.18));
cuboid(d*1.015,1.01,.956,.27,.129,.174,dark,orange,gold)
}}
for(let i=1;i<6;i++){let y=i/7,xx=.68-.12*y;line3('#a1aada40',.006,[-xx,.95+(roof-.053-.95)*y,rear+(topRear-rear)*y],[xx,.95+(roof-.053-.95)*y,rear+(topRear-rear)*y])}
if(!home&&(V>=13?g.city.braking:g.v&&!g.press))end('#ff274a',rear-.004,-.24,.24,.965,1.01);
let lampZ=-.282;
cuboid(0,roof,lampZ,.676,.037,.267,'#10182a');
cuboid(0,roof+.035,lampZ,.61,.184,.224,'#fff3a4','#ffe051','#fffccc');
textAt('TAXI',0,roof+.124,lampZ-.116,.142,'#1c1625',sn*(eye-roof)/(max(.4,dist*cs-.28)));
flare(0,roof+.12,lampZ,.68,'#ffe3654a',.56)
}

function overlays(t,g){
if(weather){
let rain=weather===1;
for(let i=0;i<min(340,w*.34);i++){
let x=mod(i*247.83-t*(rain?140:20)-g.pos*3,w),y=mod(i*63.91+t*(rain?490+i%161:43+i%47),h);
if(rain)stroke(x,y,x-4,y+13,1,'#c4edff70');else dot(x+sin(t+i)*9,y,1+i%5*.37,'#e7f7ffb9')
}}
if(g.spark>0)for(let i=0;i<33;i++){
let s=1-g.spark;dot(w*.5+sin(i*91)*s*min(w,h)*.44,h*(.54-s*(.19+.14*cos(i*5))+s*s*.29),2+i%3,['#fff8ad','#ffa77e','#69fede'][i%3])
}
pen.fillStyle=grad(h*.66,h,'#06091b00','#06091bc4','#060916f7');pen.fillRect(0,h*.66,w,h*.34);
pen.fillStyle=grad(0,h*.22,'#0106244f','#01062400');pen.fillRect(0,0,w,h*.22)
}

let lastMirror=-1;
function mirror15(t,g){
 if(t-lastMirror<.05)return;
 lastMirror=t;
 let n=g.city,canvas=$('rear15');
 let temp=canvas.getContext('2d');
 let saved=[w,h,f,eye,dist,horizon,cs,sn,theta,pen];
 pen=temp;theta=0;
 // Rear-facing camera mounted just behind the cabin. Flip horizontally like a mirror.
 camera(520,126,0,1,310,.32,.72);
 eye=1.84;
 pen.save();pen.translate(520,0);pen.scale(-1,1);
 district(t,{...g,city:{...n,yaw:n.yaw+PI,mirror:true}},false);
 pen.restore();
 [w,h,f,eye,dist,horizon,cs,sn,theta,pen]=saved
}

let dimKey='',still=false,simT=0;
function render(t,g){
let home=g.mode==='home',elapsed=t-prev;
if(t>=0&&elapsed<(V>=13&&!home?.014:.026)&&wasHome===home)return;
if(elapsed>0&&elapsed<.3&&g.mode==='play')simT+=elapsed;
if(g.mode==='ready')simT=0;
prev=t;let wasTitle=wasHome;wasHome=home;
if(!drag&&performance.now()>hold)rot+=((.909+.086*sin(t*.29))-rot)*.028;
let ratio=min(1.75,window.devicePixelRatio||1,1810/max(innerWidth,innerHeight));
let width=round(innerWidth*ratio),height=round(innerHeight*ratio),portrait=width<height*.8;
if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
let target=home?rot:V>=13?clamp13(-g.city.steer*g.v*.013,-.18,.18):0;
theta=home?rot:V>=13&&wasTitle!==home?0:theta+(target-theta)*.23;
let scale=home?min(height*.133,width*.176):min(height*(high?.078:.093),width*.148);if(V>=13&&!home)scale=min(height*(high?.061:.076),width*.122);
if(V>=14&&!home&&g.city.ticket)scale*=.79;
camera(width,height,theta,home?8.7:(high?12.2:10.75)+abs(g.v)*.042,scale,home?(portrait?.326:.284):V>=13?(high?.155:.259):high?.215:.301,home?(portrait?.507:.49):V>=13?.512:.545);
let key=[w,h,area,horizon].join('_');if(key!==sceneKey){sceneKey=key;background()}
if(V>=12)district(t,g,home);else{
street(t,g,home);
if(!home){otherCars(simT,g);stopZone(t,g)}
}
taxiMesh(g,home);overlays(t,g);if(!home&&V===15&&g.city.chase)mirror15(t,g)
}
function preview(el){
el.width=590;el.height=250;pen=el.getContext('2d');
camera(590,250,.94,9,106,.025,.46);taxiMesh({pos:0},true);pen=ctx;prev=-1
}
world3={render,preview}
}
