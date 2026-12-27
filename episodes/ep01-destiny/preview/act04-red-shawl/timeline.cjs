let iGlobal
const fs=require('fs'),lines=require('./narration.json')
let t=0,cues=[],starts=[0]
function wrap(s){
 const fixed={2:[9],4:s.startsWith("有")?[13]:[3,14,25],6:[13,20],14:[10,18],19:[8],20:[16,30],24:[7,19,34,42],26:[6,20,28],28:[11,19,28,37],31:[14,23]}[iGlobal];if(fixed)return [...fixed,s.length].map((b,j)=>s.slice(fixed[j-1]||0,b)).filter(Boolean)
 if(s.length<=16)return [s]
 let k=Array.from(s,(x,i)=>i+1).filter(i=>i>=5&&i<=16&&s.length-i>=4&&!/[，。：、]/.test(s[i])).sort((a,b)=>score(a)-score(b))[0]
 function score(i){return Math.abs(i-Math.min(15,s.length/2))-(/[，。：、]/.test(s[i-1])?8:0)}
 return [s.slice(0,k),...wrap(s.slice(k))]
}
lines.forEach((s,i)=>{
 iGlobal=i+1
 starts.push(t)
 for(const phrase of s.match(/[^。]+。?/g)){
 let arr=wrap(phrase)
 while(arr.length){let words=arr.splice(0,2),end=t+Math.max(2,words.join('').length/4.6+.24);cues.push({n:i+1,t,end,words});t=end}
 }
 t+=.28
})
const stamp=t=>new Date(Math.round(t*1000)).toISOString().slice(11,23).replace('.',',')
fs.writeFileSync('act4.srt',cues.map(({t,end,words},i)=>[i+1,stamp(t)+' --> '+stamp(end),...words].join('\n')+'\n').join('\n'))
fs.writeFileSync('timing.js','const timing='+JSON.stringify({starts,cues,duration:t+1})+';\n')
console.log(t,starts.map(Math.round))
