/* 钟表宇宙（第二幕 07）：照搬 ../act02-clock-test/scene.js（ChatGPT 交付），只为接进播放器改了五处：
   ① 包进函数，对外是 SB.clock = { ready, ok, render(本镜秒数, a, b) }；② 画布改成页面里的 #clock；
   ③ 图层路径 clock/*.webp（sky 是 jpg；尺寸没动，支点坐标照旧）；④ 传动轮直接用 drive / follower 图层，去掉 cog() 和 init()；
   ⑤ 镜头进度 a（齿轮 → 女子）、b（拉远到全景）由播放器按旁白落点传进来，原来是按 0–28 秒写死的。
   ⑥ 人物默认换成侧后方（见下面 SIDE）。
   图层顺序、位置、转速（主轮 1.55°/秒，从轮反向 ×32/20，半齿距 9°）、天体支杆都没改。 */
(function(){
// 人物：默认用侧后方（跨集素材 05「回头张望」左右翻转，脸朝右边的太阳；Lucia 2026-12-27 问起后换的）；网址加 ?woman=back 看交付时的背影（09）
const SIDE=!/[?&]woman=back/.test(location.search),SIDE_X=507,SIDE_Y=1507;
const W=1672,H=941, rad=Math.PI/180;
const assets='sky flora plain leaf rosette sun moon mars jupiter walk woman woman-side drive follower'.split(' '),pics={};
const stage=document.getElementById('clock'),ctx=stage.getContext('2d');
const ready=Promise.all(assets.map(async n=>{let p=pics[n]=new Image;p.src='clock/'+n+(n==='sky'?'.jpg':'.webp');await p.decode()}));
function place(c,n,x,y,w,a=0,alpha=1,cx=pics[n].width/2,cy=pics[n].height/2){
 let p=pics[n],s=w/p.width;c.save();c.translate(x,y);c.rotate(a*rad);c.globalAlpha*=alpha;c.scale(s,s);c.drawImage(p,-cx,-cy);c.restore()
}
function circle(c,x,y,r,color,width=0){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke()}else{c.fillStyle=color;c.fill()}
}
// Tooth pitch radius = 10z. Involute flanks, 20 degree pressure angle, small clearance.
function brass(c,x,y,X,Y,w){
 c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);for(let [col,v] of [['#422a22',w+3],['#b97f43',w],['#f3cd82',w*.27]]){c.strokeStyle=col;c.lineWidth=v;c.stroke()}
}
function orrery(c,t){
 c.save();c.translate(854,204);
 for(let r of [158,247,324,370,376,386]){circle(c,0,0,r,'#37251c',r>360?8:4);circle(c,0,0,r,'#daa354',r>360?5:1.7)}
 for(let i=0;i<144;i++){c.rotate(Math.PI/72);c.fillStyle='#e3b06a';c.fillRect(376,-1,10,2)}
 for(let [n,r,d,v,w] of [['mars',158,141,1.45,112],['moon',247,-34,.82,158],['jupiter',324,11,.45,176],['jupiter',247,209,.82,100],['mars',324,72,.45,84]]){
 let a=(d+t*v)*rad,x=r*Math.cos(a),y=r*Math.sin(a);brass(c,0,0,x,y,6);
 circle(c,x,y,10,'#cb934d');place(c,n,x,y,w,0,1,...({moon:[315,321],mars:[321,309],jupiter:[295,307]}[n]))
 }
 place(c,'sun',0,0,232,0,1,333,311);c.restore()
}
function smooth(x){x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
function render(t,a,b){
 let c=ctx;t=Math.max(t,0);c.save();c.scale(stage.width/W,stage.height/H);
 a=smooth(a);b=smooth(b);let scale=2.12-.65*a-.47*b;
 let x=(1-a)*1240+a*584,y=(1-a)*698+a*364;
 c.setTransform(stage.width/W,0,0,stage.height/H,0,0);
 let off=(center,size)=>Math.max(size*(1-scale),Math.min(0,size/2-(center*(1-b)+size/2*b)*scale));
 c.translate(off(x,W),off(y,H));c.scale(scale,scale);
 c.drawImage(pics.sky,0,0,W,H);
 place(c,'leaf',30,22,502,-10,.78,313,314);place(c,'plain',-93,411,403,8,.8,312,298);
 place(c,'rosette',626,509,341,4,.55,309,314);place(c,'plain',1707,41,779,-9,.87,312,298);
 place(c,'leaf',1325,300,292,12,.46,313,314);
 place(c,'flora',535,990,620,16,.44,314,298);
 orrery(c,t);
 const phi=Math.atan2(-312,416)/rad;
 place(c,'drive',1080,882,688,phi+1.55*t);
 place(c,'follower',1496,570,448,phi+180+9-1.55*t*32/20);
 place(c,'walk',-146,464,1230,0,1,0,0);
 brass(c,1077,678,1077,892,23);for(let yy of [678,744,758,869,884])brass(c,1059,yy,1095,yy,10);for(let [rr,col] of [[25,'#38251f'],[22,'#e0a551'],[17,'#885225'],[13,'#eec577']])circle(c,1077,675,rr,col);
 if(window.SB.clock.noWoman){}else if(SIDE)place(c,'woman-side',342,614,234,0,1,SIDE_X,SIDE_Y);else place(c,'woman',342,614,234,0,1,509,1497);   // noWoman：第四幕用，栈道上不站人
 let g=c.createLinearGradient(0,760,0,H);g.addColorStop(0,'#03172b00');g.addColorStop(1,'#041a30e6');c.fillStyle=g;c.fillRect(0,760,W,181);c.restore()
}
window.SB.clock={ready:ready,ok:false,render:render};ready.then(function(){window.SB.clock.ok=true});
})();
