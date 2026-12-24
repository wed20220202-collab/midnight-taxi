'use strict';
const $=id=>document.getElementById(id), scene=$('scene');
let c=scene.getContext('2d'),W,H,base,bay,back,car,rolling,roadY;
const round=Math.round,mod=(v,n)=>(v%n+n)%n;
function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h))}
function line(x,y,u,v,color,t=1){const n=Math.max(Math.abs(u-x),Math.abs(v-y),1);for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,t,t,color)}
function orb(x,y,r,color){for(let i=-r;i<=r;i++){let s=round(Math.sqrt(r*r-i*i));box(x-s,y+i,2*s+1,1,color)}}
function glow(x,y,r,color){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');box(x-r,y-r,r*2,r*2,g)}
function gradient(y,h,cols){let g=c.createLinearGradient(0,y,0,y+h);cols.forEach((cl,i)=>g.addColorStop(i/(cols.length-1),cl));box(0,y,W,h,g)}
function bitmap(w,h,draw,el=document.createElement('canvas')){let ctx=c;el.width=w;el.height=h;c=el.getContext('2d');draw();c=ctx;return el}
function seed(s){return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)}
// Hand-lettered bitmap title
const glyphs=[
['100011111111111','110011111111111','011011001100011','000000110011000','000001100011001','110011000011111','011000001100000','000000001100000','000111111111111','011111111111111','011000011110000','010000111111000','110001101101100','110011001100110','100110001100011'],
['000000110000000','000000011000000','111111111111111','111111111111111','000110001100000','001100011111110','011000111111110','111001100000110','111011011001100','011110001101100','011000110011000','011000011110000','011000001100000','011000111111000','011011110011111'],
['000011100000000','000011100000000','000111111111111','000111111111111','001110000000111','011100000001110','111001110001110','110000111011100','000000011111000','000000001111000','000000011100000','000001111000000','000111110000000','011111000000000','011100000000000'],
['000001110000000','000001110000000','000011111111111','000011111111111','000111000000111','001110000001110','011100000001110','111000000011100','010000000011100','000000000111000','000000001110000','000000111100000','000011111000000','001111100000000','001110000000000'],
['011100000000000','011111000000000','000111100000011','000001100000111','000000000000111','111000000001110','111110000001110','001111000011100','000011000111100','000000001111000','000000011110000','000001111100000','011111111000000','011111100000000','011100000000000'],
['','','','','','','111111111111111','111111111111111','111111111111111','','','','','','']];
bitmap(417,88,()=>{
for(const [dy,pad,color] of [[6,4,'#090822'],[3,3,'#121034'],[5,0,'#a02b54'],[2,0,'#ea6340'],[0,0,null]]){
glyphs.forEach((glyph,k)=>glyph.forEach((row,y)=>[...row].forEach((a,x)=>{
if(+a)box(6+k*68+x*4+Math.floor((15-y)*.82)-pad,5+y*5+dy-pad,4+pad*2,5+pad*2,color||(k<2?(y<9?'#fffef3':y<13?'#e0f5ff':'#acd8ff'):(y<2?'#fff381':y<9?'#ffdf35':y<13?'#ffc01d':'#ff9516')))
})))}
},$('logo'));
let area=0,weather=0,vehicle=0,skin=0;
const palettes=[['#b44119','#f48b13','#ffc91e','#fff191'],['#7b173b','#d63050','#ff5776','#ffcec5'],['#134975','#148ca7','#3ff5d1','#d5fff7'],['#6139ad','#875ac3','#dbafff','#fffaff'],['#323876','#7198d2','#daeaff','#ffffff']];
function city(){
const rand=seed(771+area*279),n=k=>Math.floor(rand()*k);
gradient(0,bay+1,[['#080c2d','#151950','#352775','#833b93','#ff7887'],['#071024','#101e4b','#05568d','#188faa','#92ebb6'],['#0e0927','#301242','#7b2359','#f15a6a','#ffc87d']][area]);
for(let i=0;i<W*.48;i++){
let x=n(W),y=n(bay*.84);box(x,y,1,1,['#7b7abe','#b8bbf7','#fff7dc'][n(3)]);
if(i%17===0){box(x-1,y,3,1,'#e3cffa');box(x,y-1,1,3,'#fff6d7')}
}
let mx=round(W*.835),my=round(H*(W<H?.355:.174)),mr=round(Math.min(H*.055,W*.06));
glow(mx,my,mr*3.6,'#ffd5ada6');orb(mx,my,mr,'#fff3cc');orb(mx-2,my-2,mr-3,'#fff7db');
for(let i=0;i<12;i++){let a=rand()*6.28,r=rand()*mr*.75;orb(mx+Math.cos(a)*r,my+Math.sin(a)*r,n(mr*.18)+1,'#ffebbd')}
for(let i=0;i<W/8;i++){
let x=n(W),y=n(bay*.43)+bay*.51,w=n(49)+5;
for(let j=0;j<4;j++)box(x+j*6,y-j*2,w-j*4,2,['#c56fc14d','#ff9ebe47','#42226457'][i%3])
}
let tx=round(W*.145),ty=round(H*(W<H?.315:.126)),th=bay-ty;
for(let layer=0;layer<3;layer++){
if(layer===1&&!area){
c.save();c.translate(tx,ty);let f=th/118;c.scale(f,f);
glow(0,61,47,'#ff4c5a66');box(0,0,1,37,'#fff6b8');
for(let i=3;i<29;i+=6)box(-1,i,3,3,'#ff5344');
for(let i=25;i<118;i++){
let d=i-25,r=1+Math.pow(d/93,2.7)*23,col=(i<48&&i%10<5)||i>65&&i<71?'#fff5cb':'#ff6329';
box(-r,i,2*r+1,1,'#89224b');box(-r,i,2,1,col);box(r-1,i,2,1,col);
let a=(i%10)/5-1;box(a*r,i,1,1,'#ffb148');box(-a*r,i,1,1,'#ffc570');if(i%10===0)box(-r,i,r*2,1,'#ff8641');
if(i>94)box(-(i-94)*.64,i,1+(i-94)*1.28,1,'#713973')
}
for(let [y,r] of [[36,4],[71,11]]){
box(-r,y,2*r+1,7,'#bd3344');box(-r,y+1,2*r+1,2,'#fff4c2');box(-r+2,y+4,2*r-3,1,'#ffbd63');glow(0,y+1,15,'#ff773377')}
orb(0,0,1,'#ff5846');glow(0,0,7,'#ff203788');c.restore()
}
for(let x=-5;x<W;){
let w=n(13)+6+layer*4,dh=H*(.07+rand()*.12)*(layer===2?.75:1);
if(x<W*.08||x>W*.88)dh*=1.45;
if(!area&&Math.abs(x+w/2-tx)<w*.7+12&&layer>0)dh*=.4;
let y=bay-round(dh),col=['#60347e','#302866','#131b48'][layer],side=['#925099','#4b3778','#23285f'][layer];
box(x+2,y-2,w*.5,3,col);box(x,y,w,bay-y,col);box(x,y,w*.23,bay-y,side);
if(n(3)===1){box(x+3,y-7,1,7,col);box(x+3,y-8,1,1,'#ff587e')}
let colors=[['#ea8fbb','#feab83','#9e5698'],['#ee86bc','#818dde','#ffb581'],['#4ec4ec','#ffd488','#8e8bee','#ff6399']];
let light=colors[layer][n(colors[layer].length)];
for(let j=y+2;j<bay-1;j+=3)for(let i=x+1;i<x+w-1;i+=3)if(rand()<.57)box(i,j,2,1,rand()<.55?light:side);
if(layer===2&&n(3)===1){box(x+w-2,y+1,1,dh*.55,light);glow(x+w-1,y+5,7,light+'99')}
x+=w+n(3)
}
}
box(0,bay-2,W,2,'#101534');gradient(bay,base-bay,['#49347e','#20255b','#1a1845']);
for(let x=0;x<W;x+=3+n(12)){
let col=['#777aff','#ff83be','#ffae65','#69dfff','#c178ed'][n(5)];
for(let y=bay;y<base;y+=1+n(3))box(x+n(6)-3,y,1+n(7),1,col+(y<bay+6?'bd':'6b'))
}
if(area===1){
let r=round(Math.min(W*.131,H*.132)),x=round(.2*W),y=bay-r-3;
for(let d of [-1,1])line(x,y,x+d*r*.48,bay,'#112758',3);
for(let i=0;i<360;i++){
let a=Math.PI*i/180,dx=Math.cos(a),dy=Math.sin(a);
if(i%15===0)line(x,y,x+r*dx,y+r*dy,'#4483b0');
box(x+r*dx,y+r*dy,2,2,i%30<15?'#43f6fc':'#ffe391');
box(x+(r-4)*dx,y+(r-4)*dy,1,1,'#60e4df');
if(i%15===0){box(x+r*dx-2,y+r*dy,5,5,'#122264');box(x+r*dx-1,y+r*dy+1,3,2,'#ffbaff')}
}
orb(x,y,4,'#6ff8de');glow(x,y,r,'#00e8ff55');
}
if(area===2){
for(let k=0;k<7;k++){
let x=round(W*(.04+.15*k)),y=bay-29-k%3*7,col=['#ff2776','#22d7ee','#ffbb43'][k%3];
box(x,y,10,30,'#25153c');box(x+1,y+1,8,28,col);glow(x+4,y,18,col+'66');
for(let j=0;j<4;j++){box(x+2,y+4+6*j,6,3,'#36153b');box(x+3+j%3,y+3+6*j,1,5,'#36153b')}
}
return
}
const bridge=round(W*.76),deck=bay-7,span=round(Math.min(W*.31,H*.65)),top=deck-round(span*.23);
for(let j=-1;j<2;j++){
let left=bridge+span*(j-.5);
for(let i=0;i<span;i++){
let y=top+4+span*.165*Math.sin(Math.PI*i/span);
box(left+i,y,1,1,'#ffdeb4');if(i%5===0)box(left+i,y,1,deck-y,'#a87fc1')
}
box(left-2,top,4,bay-top+2,'#a2b5f2');box(left,top,2,bay-top,'#4f5899');box(left-2,top-1,4,1,'#f9486e');
}
box(bridge-span*1.5,deck,W,3,'#272256');box(bridge-span*1.5,deck,W,1,'#fba4af');
for(let i=bridge-span*1.5;i<W;i+=5)box(i,deck,2,1,'#fffdd1')
}

function taxi(occupied){
const dark='#080d25',[shade,orange,gold,sun]=palettes[skin];
function poly(points,col){for(let y=0;y<46;y++){
let hits=[];points.forEach(([x1,y1],i)=>{let [x2,y2]=points[(i+1)%points.length];if((y1<=y&&y2>y)||(y1>y&&y2<=y))hits.push(x1+(x2-x1)*(y-y1)/(y2-y1))});
hits.sort((a,b)=>a-b);for(let j=0;j<hits.length;j+=2)box(round(hits[j]),y,round(hits[j+1])-round(hits[j]),1,col)}}
poly([[1,23],[4,20],[21,18],[33,7],[39,6],[77,6],[82,7],[98,18],[118,20],[123,24],[124,35],[120,38],[4,38],[0,34]],dark);
poly([[3,23],[6,21],[22,19],[34,8],[40,7],[77,7],[81,8],[97,19],[118,21],[121,23],[122,35],[3,35]],gold);
if(vehicle===1){
box(1,17,16,2,dark);box(2,17,14,1,gold);box(6,19,3,3,dark);box(15,18,2,3,dark)
}
if(vehicle===2){
poly([[5,22],[7,10],[11,6],[40,6],[40,21]],dark);
poly([[7,21],[9,11],[12,7],[40,7],[40,21]],gold);
box(12,9,21,11,dark);box(13,10,17,9,'#283864');line(24,10,17,18,'#406491',2);box(12,7,26,1,sun)
}
box(42,7,34,1,sun);box(48,5,21,2,dark);box(50,0,17,6,dark);box(51,1,15,5,'#fffcc4');
['1110111010101','0100101010101','0100111001001','0100101010101','0100101010101'].forEach((s,j)=>[...s].forEach((v,i)=>{if(+v)box(i+52,j+1,1,1,'#db3b2c')}));
poly([[24,20],[36,9],[79,9],[95,20]],dark);
poly([[29,19],[38,10],[54,10],[54,19]],'#26345c');
poly([[59,19],[59,10],[78,10],[91,19]],'#33537a');
poly([[33,19],[43,10],[47,10],[37,19]],'#40618e');
poly([[60,16],[66,10],[71,10],[62,19],[60,19]],'#496e98');
line(79,10,91,18,'#a6dfff');line(36,9,25,19,'#fff394');
function head(x){
box(x-3,16,8,4,dark);box(x-1,12,6,5,dark);box(x,11,5,1,dark);box(x+2,13,3,3,'#ffb376');box(x+4,14,1,1,dark);box(x+2,16,2,2,'#c9674b');box(x,17,4,2,'#b0bfe2')}
head(68);box(67,11,8,1,dark);if(occupied)head(41);
line(71,18,80,19,'#e9c1a4');box(81,17,2,3,dark);box(85,17,6,3,dark);box(86,17,4,1,'#fee579');
box(5,21,112,1,sun);box(3,25,119,8,orange);box(4,25,115,6,gold);
box(2,33,120,3,shade);box(4,34,115,1,'#fbad2a');
box(3,25,115,3,dark);for(let i=7;i<115;i+=4){box(i,25,2,1,sun);box(i+2,26,2,2,sun)}
for(let x of [31,56,89]){box(x,20,1,14,'#a35d2a');box(x+1,22,1,3,'#ffeb6b')}
for(let x of [34,60]){box(x,23,6,1,dark);box(x,22,5,1,'#fff6bd')}
box(69,24,14,6,gold);
['1110111010101','0100101010101','0100111001001','0100101010101','0100101010101'].forEach((s,j)=>[...s].forEach((v,i)=>{if(+v)box(i+69,j+24,1,1,dark)}));
box(1,24,8,6,'#9f2233');box(2,25,6,3,'#ff3e45');box(2,25,6,1,'#ffaf8b');box(2,29,5,1,'#ffe481');box(0,32,11,3,dark);box(1,32,10,1,'#b1a8bb');
box(113,23,10,6,'#602c3a');box(114,24,8,4,'#fffbb9');box(115,24,7,3,'#fff');box(114,28,7,1,orange);box(114,32,10,3,dark);box(115,32,9,1,'#ebd5b6');
for(let x of [21,102]){
orb(x,36,10,shade);orb(x,36,9,dark);orb(x,36,7,'#1d1b31');orb(x,36,5,'#8989a2');orb(x,36,4,'#393752');orb(x,36,2,'#bfc4cf');box(x-2,31,5,1,'#e5ebec');
for(let a=0;a<6.2;a+=1.047)box(x+Math.sin(a)*3,36+Math.cos(a)*3,1,1,'#aaa6bb')
}}
function resize(){
let ratio=innerWidth/innerHeight;
H=round(Math.max(306,222/ratio));W=round(H*ratio);scene.width=W;scene.height=H;c.imageSmoothingEnabled=false;
bay=round(H*.51);base=round(H*.602);roadY=round(H*.697);
back=bitmap(W,H,city);
car=bitmap(124,46,()=>taxi(false));rolling=bitmap(124,46,()=>taxi(true))
}
function lamp(x,dir){
let y=base-round(H*.235);
box(x-2,y,4,base-y+8,'#09112c');box(x-1,y,1,base-y+7,'#645a9a');
box(x-3,base-7,6,15,'#10122d');
line(x,y,x+dir*8,y-6,'#111631',3);box(dir>0?x+8:x-21,y-6,16,3,'#13142f');
let u=x+dir*16;box(u-6,y-4,13,2,'#ffedc9');glow(u,y-3,24,'#ffd4a699');
for(let i=0;i<base-y;i++)box(u-5-i*.24,y-2+i,11+i*.48,1,'#ffcc710b')
}
function walk(x,b,kind,t){
let suit=['#e9547c','#475e99','#6c51a3','#299797'][kind],black='#10102a';
box(x-4,b-10,3,10,black);box(x+1,b-10,3,10,black);box(x-5,b-1,4,1,'#ffe8ce');box(x+1,b-1,4,1,'#ffe8ce');
box(x-5,b-19,10,12,black);box(x-4,b-18,8,10,suit);box(x-1,b-18,2,3,'#ffeecc');
box(x-5,b-26,10,8,black);box(x-4,b-28,8,2,black);box(x-4,b-24,7,5,'#ffc195');box(x-3,b-23,1,2,black);box(x+1,b-23,1,2,black);
let a=Math.sin(t*6)*2;line(x-5,b-18,x-8+a,b-24,suit,3);box(x-8+a,b-26,3,3,'#ffc195');box(x+4,b-12,5,6,'#532447');box(x+4,b-13,2,2,'#ffc195')
}
function draw(t,g){
const home=g.mode==='home',d=home?0:g.pos;
c.drawImage(back,0,0);
if(area===2){
let y=bay-7;
for(let j=0;j<5;j++){
let x=mod(t*30-d*2-j*49,W+285)-55;
box(x,y,48,12,'#c4a8ae');box(x,y+7,48,2,'#e33f59');
for(let i=2;i<46;i+=8)box(x+i,y+2,6,4,'#ffecaf');
}
box(0,y+12,W,3,'#1b1642');for(let x=0;x<W;x+=50)box(x,y+15,4,base-y-15,'#241940')
}
if(weather)box(0,0,W,base,weather===1?'#0b29604a':'#a0cdff1c');

for(let i=0;i<21;i++){
let x=(i*191+39)%W,y=(i*47+9)%round(bay*.73);
c.globalAlpha=Math.max(0,Math.sin(2*t+i*83));box(x-1,y,3,1,'#fff');box(x,y-1,1,3,'#fff')
}
c.globalAlpha=1;
const s=home?Math.min(W*.59/124,H*.18/46):Math.min(W*.33/124,H*.119/46),cw=round(s*124),ch=round(s*46),cx=round(W*(home?.5:.29)),px=cw/5;
let scroll=d*px;
for(let i=0;i<45;i++){let x=mod(107*i+Math.sin(t*.91+i)*3,W),y=bay+mod(i*17+Math.floor(t*3),base-bay);box(x,y,4,1,'#f5d6ff68')}
box(0,base-2,W,11,'#484277');box(0,base+4,W,3,'#8279a7');
for(let x=-mod(scroll*.76,18);x<W;x+=18){box(x,base-14,2,14,'#141634');box(x,base-13,1,12,'#5c5e95');box(x,base+4,1,3,'#292541')}
box(0,base-15,W,2,'#151231');box(0,base-15,W,1,'#9290cd');box(0,base-8,W,1,'#161739');
for(let k of [.065,.935]){let x=mod(k*W-scroll*.76+20,W+40)-20;lamp(x,k<.5?1:-1)}
gradient(base+7,H-base-7,['#323159','#211f47','#10132f','#090c25']);
for(let i=0;i<225;i++){
let x=mod(i*107-scroll,W),y=base+9+mod(i*73,H-base-8);box(x,y,i%23+3,1,['#767ec11c','#9c6fbc27','#06092742'][i%3])
}
for(let x=-mod(scroll*1.13,69);x<W;x+=69)box(x,roadY+round(.043*H),37,2,'#b4aaca8c');
for(let i=0;i<2;i++){let x=mod(W*(i?.935:.065)-scroll*.76+20,W+40)-20;for(let j=0;j<28;j++)box(x+Math.sin(j*55)*11,base+9+j*2,6+j*.5,1,'#fea16c36')}
if(!home){
let target=round(cx+(g.goal-d)*px),rx=round(g.tol*px),left=target-rx,hit=Math.abs(g.goal-d)<=g.tol;
let color=hit?'#6fffd9':'#ffda37';
if(target>W+rx||target<-rx){target=-2*W}

box(left,base+8,rx*2,roadY-base-2,color+'32');box(left,roadY+4,rx*2,2,color);for(let x of [left,left+rx*2])box(x,base+8,2,roadY-base-2,color);
if(!g.riding)walk(target,base+8,g.person,t);else{box(target,base-19,2,27,'#16142d');box(target-6,base-24,14,12,color);box(target-1,base-22,4,8,'#23234f')}
if(g.riding&&g.vip)box(target-7,base-25,16,2,"#fc71ff");for(let j=0;j<6;j++)box(target-6+j,base-37+j,13-j*2,1,color);
for(let j=0;j<5;j++)box(cx-j,roadY+4+j,1+j*2,1,'#fff');
}
let x=cx-round(cw/2),y=roadY-ch;
box(x+1,roadY-3,cw-2,5,'#060820ab');
c.save();c.translate(x,roadY+3);c.scale(1,-.52);c.globalAlpha=.16;
for(let j=0;j<46;j+=2)c.drawImage(car,0,j,124,1,Math.sin(j+t)*2,(j-46)*ch/46,cw,Math.max(1,ch/46));
c.restore();
let hy=y+ch*.55;
for(let i=0;i<cw*.45;i++){c.globalAlpha=.27*(1-i/(cw*.45));box(x+cw-2+i,hy-i*.13,1,3+i*.45,'#fff8b6')}
c.globalAlpha=1;c.drawImage(g.riding?rolling:car,x,y,cw,ch);glow(x+cw-3,hy,18,'#fffcc788');glow(x+3,hy,home||g.press?10:20,'#ff364fbf');
if(g.v>0)for(let a of [21,102])for(let j=0;j<6;j++){let ang=d*3.5+j*1.047;box(x+(a+Math.cos(ang)*3)*s,y+(36+Math.sin(ang)*3)*s,1,1,'#eee')}
}
function details(t,g){
if(weather){
let rain=weather===1;
for(let i=0;i<W*.57;i++){
let x=mod(i*153-t*(rain?68:9)-g.pos*(i%3+1)+(rain?0:Math.cos(t*2+i)*6),W);
let y=mod(i*317+t*(rain?177+i%47:18+i%16),H*.749);
if(rain)line(x,y,x-2,y+5,'#96cfff88');else box(x,y,i%5===0?2:1,i%5===0?2:1,'#e4faffce')
}
}
if(g.spark>0){
let s=1-g.spark;
for(let i=0;i<28;i++){
let x=W*.29+Math.sin(i*31)*s*W*.2,y=roadY-H*.06-s*(.11+.12*Math.sin(i*3))*H+s*s*H*.22;
box(x,y,2,2,['#fff6a0','#fc6e92','#87fff0','#fff'][i%4])
}}
}
resize();window.addEventListener('resize',resize);
