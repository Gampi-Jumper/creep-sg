import {build} from 'esbuild'
import {readFileSync as read} from 'node:fs'
import {inflateSync} from 'node:zlib'
const source=name=>read('src/'+name+'.js','utf8')
const code=source('city').split('export async function createCity')[0]+
source('terrain').split('// Heights')[1].slice(source('terrain').split('// Heights')[1].indexOf('function elevation')).split('export function inTown')[0]+
`
import {streetField} from './paving'
import {mix} from './utils'
export function run(bin){
 const land=streetField(bin('roads'),elevation(bin('height'),bin('center')))
 let n=0,rejected=0,spots=[]
 for(const cell of parse(bin('houses'))){
   if(Math.hypot(cell.x,cell.z)>345)continue
   const {fronts}=dataFor(cell,land,new Uint8Array(bin('tint')))
   for(const f of fronts){
    if(Math.hypot(f.cx,f.cz)>265||f.H<2.49||f.H>4.85||f.levels<2||f.span<2.1)continue
    for(let j=0;j<f.columns;j++)for(let k=0;k<f.levels;k++){
      if(!k&&j===f.door)continue
      const s=(j+.5-f.columns*.5)*f.span
      const q=windowLayout(f.span,f.H,f.swatch,k)
      n++
      if(!f.supports(s,q.bottom,q.top,q.width*1.32)){
        rejected++
        if(!f.supports(s,q.y-.02,q.y+.02,.04)){
          const x=f.cx+s*Math.cos(f.angle),z=f.cz-s*Math.sin(f.angle)
          spots.push([x,z,k,f.angle,f.H].map(n=>+n.toFixed(2)))
        }
      }
    }
   }
 }
 console.log({n,rejected,spots:spots.sort((a,b)=>Math.hypot(a[0]+42,a[1]-16)-Math.hypot(b[0]+42,b[1]-16)).slice(0,4)})
}`
await build({stdin:{contents:code,resolveDir:process.cwd()+'/src'},bundle:true,format:'esm',platform:'node',outfile:'lanes/eval-support.mjs'})
;(await import('./eval-support.mjs')).run(k=>{const b=inflateSync(read('assets/'+k+'.bin'));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)})
