const S=timing.starts, clamp=x=>Math.max(0,Math.min(1,x))
const cuts=[[0,'01'],[5,'02'],[S[4],'03'],[S[7],'04'],[S[9],'05'],[S[10],'06'],[S[13],'07'],[S[19],'08'],[S[20],'08a'],[S[20]+3.6,'08'],[S[23],'07'],[S[24],'05'],[S[25],'09'],[S[26]-1,'10'],[S[26]+2,'11a'],[S[26]+4.6,'11b'],[S[27],'12'],[S[28],'13'],[S[29],'14'],[S[30],'11b'],[S[30]+2,'12'],[S[30]+4.5,'10'],[S[31],'14'],[S[32],'07'],[S[32]+4,'13'],[S[33],'14']]
function render(c,art,t,subs=true){
 const idx=cuts.findLastIndex(([start])=>start<=t)
 function line(points,color,w){
 c.beginPath();for(let [x,y] of points)c.lineTo(x,y);c.strokeStyle=color;c.lineWidth=w;c.stroke()}
 function label(s,x,y,size,color){
 c.fillStyle=color;c.textAlign='center';c.font=size+'px "Noto Serif CJK SC","Songti SC",serif';c.fillText(s,x,y)}
 function shot(i){
 let [start,key]=cuts[i],p=clamp((t-start)/((cuts[i+1]?.[0]||timing.duration)-start)),im=art[({'04':'03','07':'06'})[key]||key]
 let z=['03','04','06','07','11a','11b'].includes(key)?1:key==='08a'?1.6-.22*p:key==='14'?1.08-.08*p:1+.06*p
 c.drawImage(im,(1-z)*1280*(key==='08a'?.95:.5),(1-z)*720*(key==='08a'?.16:.4),1280*z,720*z)
 if(key==='03'){
 label('初始数值示例',630,195,27,'#795338')
 label('0.506127',630,310,75,'#22465a')
 if(t>S[4]+6)label('≈  0.506',625,440,72,'#a34323')
 }
 if(key==='04'){
 label('两次模拟  ·  洛伦兹模型示意',630,175,28,'#513f31')
 line([[243,215],[243,495],[1010,495]],'#967453',2)
 for(let j=0;j<2;j++){
 c.setLineDash(j?[8,5]:[])
 line(curves[j].slice(0,1+Math.floor(5000*clamp(p*1.35))).map(([x],k)=>[245+k*.15,354-x*6.3]),j?'#bb4821':'#113e55',j?3:4)
 c.setLineDash([])
 label(j?'0.506':'0.506127',j?790:470,545,27,j?'#a43e20':'#113e55')
 }}
 if(key==='06'||key==='07'){
 const frame=Math.min(18000,Math.max(0,Math.floor(300*.72*(t-S[11]-(start>=S[32]?112:start>=S[23]?45:1.5)))))
 for(let j=0;j<2;j++){
 const X=530+j*400,Y=295,L=93
 const points=([a,b])=>[[X,Y],[X+L*Math.sin(a),Y+L*Math.cos(a)],[X+L*(Math.sin(a)+Math.sin(b)),Y+L*(Math.cos(a)+Math.cos(b))]]
 const rods=points(swings[j][frame])
 line([[X,0],[X,Y]],"#987342",3);line([[X-51,Y],[X+51,Y]],'#917148',5)
 if(key==='07')line(swings[j].slice(Math.max(0,frame-330),frame+1).map(q=>points(q)[2]),'#ebaf5d88',2)
 line(rods,'#935528',10);line(rods,'#ffd78a',5)
 for(let [x,y] of rods){
 c.beginPath();c.arc(x,y,14,0,7);let g=c.createRadialGradient(x-5,y-6,1,x,y,15);g.addColorStop(0,'#fff4be');g.addColorStop(.55,'#d49037');g.addColorStop(1,'#60300f');c.fillStyle=g;c.fill();c.strokeStyle='#f7cb76';c.lineWidth=1.5;c.stroke()}
 if(t<S[11]+1.5)label(j?'120.1°':'120.0°',X,525,32,'#f4dbaa')
 }}
 if(key==='11a')label('假如她早几分钟出门……',420,105,35,'#fff3d7')
 }
 shot(idx)
 let fade=clamp((t-cuts[idx][0])/.75)
 if(idx&&fade<1&&!['07','04','11b'].includes(cuts[idx][1])){
 c.save();c.globalAlpha=1-fade;shot(idx-1);c.restore()}
 let cue=timing.cues.find(q=>q.t<=t&&t<q.end)
 if(cue&&subs){
 let g=c.createLinearGradient(0,523,0,720);g.addColorStop(0,'#04102300');g.addColorStop(.56,'#041023d0');g.addColorStop(1,'#041023ef');c.fillStyle=g;c.fillRect(0,520,1280,200)
 cue.words.forEach((s,k)=>label(s,640,668-54*(cue.words.length-1-k),43,'#fff5e0'))
 }
}
