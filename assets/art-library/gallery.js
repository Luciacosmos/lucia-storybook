(function(){
var A=window.ART,sel={cat:'',act:'',grade:''},$=function(i){return document.getElementById(i)};
function actOf(r){var m=r.id.match(/^E(\d+)-A(\d+)/);if(m)return '第'+(+m[1])+'集第'+(+m[2])+'幕';if(/^CH/.test(r.id))return '人物素材';var e=r.id.match(/^E(\d+)/);return e?'第'+(+e[1])+'集 独立原画':'其他'}
function bar(el,key,opts,label){el.textContent=label+'：';[['','全部']].concat(opts).forEach(function(o){var b=document.createElement('button');b.textContent=o[1];if(sel[key]===o[0])b.className='on';b.onclick=function(){sel[key]=o[0];draw()};el.appendChild(b)})}
function esc(s){var d=document.createElement('div');d.textContent=s;return d.innerHTML}
function draw(){
 bar($('cats'),'cat',Object.keys(A.cats).sort().map(function(k){return [k,k+' '+A.cats[k]]}),'分类');
 var acts=[];A.items.forEach(function(r){var a=actOf(r);if(acts.indexOf(a)<0)acts.push(a)});
 bar($('acts'),'act',acts.map(function(a){return [a,a]}),'来源');
 bar($('grades'),'grade',Object.keys(A.grades).map(function(k){return [k,k+' '+A.grades[k]]}),'复用');
 var g=$('grid');g.textContent='';var n=0;
 A.items.forEach(function(r){
  if(sel.cat&&r.cats.indexOf(sel.cat)<0)return;if(sel.act&&actOf(r)!==sel.act)return;if(sel.grade&&r.grade!==sel.grade)return;n++;
  var c=document.createElement('div');c.className='c';c.innerHTML='<img loading="lazy" src="thumbs/'+r.id+'.jpg" alt=""><p><span class="g">'+r.grade+'</span>'+esc(r.title)+'</p>';
  c.onclick=function(){show(r)};g.appendChild(c)});
 $('count').textContent='共 '+n+' 张';
}
function show(r){
 var rows=[['编号',r.id],['来源',actOf(r)],['原始文件','<code>'+esc(r.path)+'</code>（'+r.w+' × '+r.h+'）'],['分类',r.cats.map(function(k){return A.cats[k]}).join('、')],
  ['画面内容',esc(r.content)],['人物和姿态',esc(r.pose)],['时间与光线',esc(r.light)],['可复用的情境',esc(r.reuse)],['适合局部取景的位置（原图像素）',esc(r.crop)],
  ['复用等级',r.grade+' '+A.grades[r.grade]],['备注',esc(r.note||'—')],['已经用在',esc(r.used||'—')]];
 $('dbox').innerHTML='<img src="thumbs/'+r.id+'.jpg" alt=""><h2>'+esc(r.title)+'</h2><dl>'+rows.map(function(x){return '<dt>'+x[0]+'</dt><dd>'+x[1]+'</dd>'}).join('')+'</dl><p><button id="x">关闭</button></p>';
 $('detail').hidden=false;$('x').onclick=function(){$('detail').hidden=true};
}
$('detail').onclick=function(e){if(e.target===this)this.hidden=true};
draw();
})();
