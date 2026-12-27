const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs')
const {render,timing}=Function(['physics','timing','scene'].map(s=>fs.readFileSync(s+'.js','utf8')).join('\n')+'\nreturn {render,timing}')()
async function main(){
 const art={},c=createCanvas(1280,720),ctx=c.getContext('2d')
 for(const file of fs.readdirSync('../../images/act04-red-shawl').filter(s=>s.endsWith('.png')))art[file.split('.')[0]]=await loadImage('../../images/act04-red-shawl/'+file)
 if(process.argv[2]==='test'){
 for(const t of process.argv.slice(3)){render(ctx,art,+t);fs.writeFileSync('/tmp/f'+t+'.jpg',c.toBuffer('image/jpeg'))}
 return}
 for(let k=Number(process.argv[2]||0);k<Number(process.argv[3]||Math.ceil(timing.duration*15));k++){
 render(ctx,art,k/15,!process.env.CLEAN)
 if(!process.stdout.write(c.data()))await new Promise(r=>process.stdout.once('drain',r))
 }
}
main()
