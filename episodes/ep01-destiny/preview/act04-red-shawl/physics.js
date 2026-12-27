function step(s,f,h){
 const add=(p,m)=>s.map((x,i)=>x+p[i]*m)
 const a=f(s),b=f(add(a,h/2)),c=f(add(b,h/2)),d=f(add(c,h))
 return s.map((x,i)=>x+h*(a[i]+2*b[i]+2*c[i]+d[i])/6)
}
function pend([a,b,u,v]){
 const {sin,cos}=Math,d=a-b,D=3-cos(2*d),g=9.81
 return [u,v,(-3*g*sin(a)-g*sin(a-2*b)-2*sin(d)*(v*v+u*u*cos(d)))/D,2*sin(d)*(2*u*u+2*g*cos(a)+v*v*cos(d))/D]
}
function lor([x,y,z]){return [10*(y-x),x*(28-z)-y,x*y-8*z/3]}
function trace(s,f,n,h){const r=[s];while(n--)r.push(s=step(s,f,h));return r}
const swings=[120,120.1].map(a=>trace([a*Math.PI/180,-Math.PI/18,0,0],pend,18000,1/300))
const curves=[.506127,.506].map(x=>trace([x,1,1],lor,5000,.008))
