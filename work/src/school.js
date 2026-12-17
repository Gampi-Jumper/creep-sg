import * as T from 'three'
import { canvas, asTexture, rng } from './utils.js'
import { gbs } from './venuePlan.js'
import { localPoint, levelName, height } from './schoolPlan.js'
import { schoolLevel } from './schoolRooms.js'

const palette = {
  cement: 0xb2afa0,
  pillar: 0xa49e8d,
  trim: 0x373939,
  steel: 0x8b9492,
  oak: 0xbf8951,
  chair: 0x302c29,
  window: 0x547485,
  blue: 0x23416b,
  navy: 0x111e37,
  red: 0xa82b16,
  locker: 0x517a76,
  mat: 0x433831,
  paper: 0xd1ccb6,
  wine: 0x85332a,
  screen: 0x89bad1,
  birch: 0xc7b088,
  dark: 0x161616,
  tile: 0x898a80,
  tube: 0xe8fffb,
  radiator: 0xaaa898,
  parquet: 0x9d6236,
}
const finishes = [
  'cement',
  'pillar',
  'tile',
  'oak',
  'window',
  'tube',
  'screen',
  'radiator',
  'parquet',
  'birch',
]
const vertexShader = `
uniform float scaleY;
attribute vec2 finish;
varying vec3 p,N,tint;
varying vec2 vUV,kind;
void main(){
  vec4 pos=instanceMatrix*vec4(position,1.);
  pos.y*=scaleY;
  p=pos.xyz;
  N=normalize(mat3(instanceMatrix)*normal);
  vUV=uv;
  tint=instanceColor;
  kind=finish;
  gl_Position=projectionMatrix*viewMatrix*pos;
}`

// Local light pools follow the ceiling grid. Each floor has independently
// failing tubes. No outdoor fog, sunlight or rain particles pass through.
const fragmentShader = `
uniform float time, torch;
uniform sampler2D grain, atlas, contact;
uniform float storey, scaleY;
varying vec3 p,N,tint;
varying vec2 vUV,kind;
float hash(vec2 p){return fract(sin(dot(p,vec2(17.171,43.27)))*1342.675);}
float grit(vec2 u){return texture2D(grain,u).r;}
float seam(vec2 u){
  vec2 f=abs(fract(u)-.5);
  vec2 s=smoothstep(vec2(.493)-min(fwidth(u),vec2(.1)),vec2(.5),f);
  return max(s.x,s.y);
}
void main(){
  int m=int(kind.x+.5);
  vec3 col=tint;
  vec3 n=normalize(N);
  vec2 u=abs(n.y)>.65?p.xz:vec2(abs(n.x)>.65?p.z:p.x,p.y);
  float grainy=grit(u*.39)-.5;
  float dirt=grit(u*.081)+.5*grit(u*.239)-.75;
  float y=mod(p.y/scaleY+.09,3.12)-.09;
  float level=floor((p.y/scaleY+.09)/3.12);
  bool stairs=abs(p.x)<2.2 && p.z< -11.;
  bool floorSide=n.y>.65;
  float gloss=.035;
  vec3 emit=vec3(0.);
  if(m==1 || m==2){
    if(n.y<-.6){
      col*=.7-.32*seam(u*vec2(1.66,1.66));
      col*=.92+.12*grainy;
    }else{
      vec2 q=u*vec2(.6,.72);
      vec2 bolt=abs(fract(q)-.5)-vec2(.39,.35);
      col*=1.-.27*seam(q)-.52*(1.-smoothstep(.009,.018,length(bolt)));
      col*=.91+.45*dirt+.2*(grit(u*vec2(1.28,.17))-.5);
      col*=.73+.27*smoothstep(.0,.86,y);
    }
  }
  if(m==3){
    if(floorSide){
      col*=1.+.18*dirt-.39*seam(u*1.55);
      gloss=.58+.26*dirt;
    }else if(n.y<-.7) col*=.74-.28*seam(u*1.66);
  }
  if(m==4 || m==9 || m==10){
    vec2 q=m==9?u.yx:u;
    q*=vec2(m==9?7.:2.3,.65);
    q.y+=hash(vec2(floor(q.x),2.));
    col*=.64+.64*grit(q*vec2(1.3,.093))+.14*dirt-.23*seam(q);
    gloss=m==9?.49:.13;
  }
  if(m==8)col*=.69+.28*sin(u.x*126.);
  if(m==5){
    // Distant buildings seen through moving beads of condensation.
    vec2 rain=u*vec2(44.,2.);
    float seed=hash(vec2(floor(rain.x),12.));
    rain.y+=time*(.11+.46*seed)+seed*27.;
    vec2 drop=fract(rain)-.5;
    float drops=(1.-smoothstep(.018,.21,length(drop*vec2(1.,4.))))*step(.58,seed);
    float trail=(1.-smoothstep(.0,.08,abs(drop.x)))*step(.66,seed)*smoothstep(.5,.96,drop.y+.5);
    vec3 ray=normalize(p-cameraPosition);
    vec2 q=ray.xy/max(.15,abs(ray.z))+.05*u;
    q+=vec2(.003*grainy+.012*drops);
    float roof=.085*floor(2.8*sin(q.x*3.2)+sin(q.x*6.8))-.074*level;
    float sky=smoothstep(roof-.044,roof+.045,q.y);
    emit=mix(vec3(.008,.023,.036),vec3(.046,.107,.168),sky);
    vec2 grid=q*vec2(10.,7.);
    emit+=vec3(.41,.224,.078)*step(.89,hash(floor(grid)))*(1.-sky)*(1.-smoothstep(.045,.34,length(fract(grid)-.5)));
    emit+=(.35*drops+.139*trail+grainy*.022)*vec3(.46,.69,.93);
    col*=.12;
    gloss=.48;
  }
  if(m==7) emit=vec3(.13,.34,.45)*(.86+.13*sin(u.y*345.+time*2.));
  if(m==11){
    vec2 coord=vec2(mod(kind.y,4.),floor(kind.y/4.));
    col=texture2D(atlas,(coord+vec2(vUV.x,vUV.y)*.992+.004)/vec2(4.,6.)).rgb;
    emit=col*tint;
  }
  col*=.94+.13*grainy+.116*dirt;
  vec3 viewDir=normalize(cameraPosition-p);
  float dist=length(p-cameraPosition);
  float row=clamp(floor((p.z+9.)/5.56+.5),-1.,1.);
  float k=floor(p.x/5.4+.5);
  vec3 lamp=vec3(k*5.4,2.74+level*3.12,-9.+row*5.56);
  if(stairs)lamp=vec3(0.,3.44+storey*3.12,-16.48);
  lamp.y*=scaleY;
  vec3 delta=lamp-p;
  float power=hash(vec2(k+13.2*level,row+3.));
  float pulse=smoothstep(.81,.97,sin(time*1.27+level*2.15+k*3.1)*.73+.27*sin(time*3.2+k));
  float lit=(power<.45?.018:.85)*(1.-.91*pulse);
  if(abs(k)<.5 || stairs)lit=(row>.5?.145:.83)*(1.-.64*pulse);
  vec3 color=stairs?vec3(.99,.53,.25):(power>.71?vec3(1.,.67,.38):vec3(.64,.869,.94));
  if(k==0. && !stairs)color=vec3(.42,.746,.86);
  if(m==6)emit=color*(1.53*lit+.065);
  vec3 lampDir=normalize(delta);
  float rough=dot(delta,delta);
  float diffuse=max(dot(n,lampDir),0.);
  vec3 reflected=reflect(-viewDir,n);
  float reflection=pow(max(0.,dot(reflected,lampDir)),32.);
  vec3 light=color*lit*(.21+diffuse*3.4)/(1.+rough*.678)*max(.0,1.-smoothstep(1.6,2.84,length(delta.xz)));
  vec3 ambient=vec3(.019,.031,.049)*(.82+.18*n.y);
  float windowLight=exp(-min(abs(p.z),abs(p.z+18.))*.8);
  ambient+=vec3(.055,.133,.21)*windowLight;
  if(abs(p.x)<4.1 && p.z> -7.)ambient+=vec3(.009,.015,.021);
  float vend=length((p-vec3(3.76,(1.08+level*3.12)*scaleY,-9.55))*vec3(1.2,.81,.94));
  ambient+=vec3(.044,.27,.49)*exp(-vend*1.51);
  if(m==1||m==2){
    float streak=grit(vec2(u.x*.089,u.y*.0027));
    col*=1.-.65*smoothstep(.49,.86,streak+dirt*.22)*smoothstep(1.2,2.9,y);
  }
  vec3 beam=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
  float cone=dot(-viewDir,beam);
  float flash=torch*smoothstep(.836,.993,cone)*(1.1+.55*smoothstep(.977,.999,cone))*max(.0,dot(n,viewDir))/(.48+dist*dist*.034);
  vec3 rgb=col*(ambient+light+vec3(1.,.852,.626)*flash)+emit;
  rgb+=gloss*reflection*lit*color*(.8+.26*grainy)/(1.+rough*.15);
  if(floorSide && abs(y)<.045 && !stairs){
    float ao=texture2D(contact,vec2(p.x/42.+.5,-p.z/18.)).r;
    rgb*=ao;
  }
  if(m==3||m==9){
    // Elongated reflections of the ceiling tubes on worn wax.
    vec3 ray=p+reflected*(((2.79-y)*scaleY)/max(.045,reflected.y));
    vec2 glow=vec2((fract(ray.x/5.4+.5)-.5)*5.4,(fract((ray.z+9.)/5.56+.5)-.5)*5.56);
    rgb+=color*.086*lit*exp(-length(glow*vec2(1.4,2.4)))*(.97+grainy)*gloss;
  }
  if(m==3 && floorSide && abs(p.x)<4. && p.z> -10. && level==0.){
    // Fading wet shoe prints in the entrance hall.
    float i=floor(-p.z*1.49);
    vec2 foot=vec2(p.x+.145*mod(i,2.)-.071-.31*sin(i*.47),fract(-p.z*1.49)-.5);
    float sole=1.-smoothstep(.047,.077,length(foot*vec2(1.,.29)));
    rgb*=1.-sole*(.56+.29*grainy)*(.68+.32*cos(foot.y*125.));
  }
  float haze=1.-exp(-dist*dist*.0013);
  rgb=mix(rgb,vec3(.019,.035,.048),haze);
  // Fluorescent spill in dusty air. The geometry depth clips each halo.
  for(int i=-1;i<=1;i++){
    vec3 bulb=vec3(float(i)*5.4,(2.79+level*3.12)*scaleY,-9.);
    vec3 axis=bulb-cameraPosition;
    float depth=dot(axis,-viewDir);
    if(depth>.22 && depth<dist+.25 && abs(cameraPosition.y-bulb.y)<2.85){
      vec3 q=axis+depth*viewDir;
      q.x*=.53;
      rgb+=vec3(.13,.24,.31)*exp(-dot(q,q)*3.9)*.46*(i==0?1.:.17);
    }
  }
  gl_FragColor=vec4(rgb,1.);
  #include <colorspace_fragment>
}`

function panel(c, sign, j, b, n) {
  const { text, style } = sign
  c.save()
  c.translate((j % 4) * 512, (5 - Math.floor(j / 4)) * 144)
  c.beginPath()
  c.rect(0, 0, 512, 144)
  c.clip()
  c.fillStyle =
    {
      exit: '#137353',
      red: '#ab4229',
      board: '#1c3935',
      projection: '#8ca8b0',
      notice: '#875a38',
      menu: '#382324',
    }[style] || '#182b31'
  c.fillRect(0, 0, 512, 144)
  function write(value, x, y, size, color = '#f1e8d5', max = 471) {
    c.fillStyle = color
    c.font = 'bold ' + size + 'px barlow, sans-serif'
    c.textAlign = 'center'
    c.fillText(value, x, y, max)
  }
  if (style === 'clock') {
    c.translate(256, 72)
    c.scale(512 / 144, 1)
    c.fillStyle = '#eee6ce'
    c.beginPath()
    c.arc(0, 0, 66, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#182229'
    for (let i = 0; i < 60; i++) {
      c.rotate(Math.PI / 30)
      c.fillRect(-1.5, -63, i % 5 === 0 ? 4 : 1.5, i % 5 === 0 ? 11 : 4)
    }
    c.rotate(-0.126)
    c.fillRect(-3, -37, 6, 42)
    c.rotate(-1.24)
    c.fillRect(-2, -52, 4, 56)
    c.fillStyle = '#ac3324'
    c.rotate(3.1)
    c.fillRect(-1, -52, 2, 59)
  } else if (style === 'graphic') {
    const art = text === 'SfG'
    c.fillStyle = art ? '#c46e32' : '#972c21'
    c.fillRect(0, 0, 512, 144)
    c.fillStyle = art ? '#1a3748' : '#e0c899'
    for (let i = 0; i < 10; i++) {
      c.beginPath()
      c.moveTo(0, 55 + i * 7)
      c.lineTo(512, 5 + i * 7)
      c.lineTo(512, 8 + i * 7)
      c.lineTo(0, 58 + i * 7)
      c.fill()
    }
    c.scale(3.7, 1)
    write(text, 48, 32, 30, '#fff5db', 80)
    write(art ? 'GESTALTUNG' : 'TECHNIK', 67, 133, 13, '#fff5db', 114)
  } else if (style === 'notice') {
    const r = rng(j + 741)
    for (let i = 0; i < 11; i++) {
      c.save()
      c.translate(42 + (i % 6) * 83, 40 + Math.floor(i / 6) * 64)
      c.rotate((r() - 0.5) * 0.22)
      c.fillStyle = ['#d0bfa5', '#dcb061', '#dad5c9', '#779995'][i % 4]
      c.fillRect(-34, -32, 68, 62)
      write(['GBS', 'KURSE', 'INFO', '2026'][i % 4], 0, -16, 12, '#392822', 61)
      c.fillStyle = '#554e41'
      for (let k = 0; k < 6; k++) c.fillRect(-25, -10 + k * 5, 22 + r() * 29, 2)
      c.restore()
    }
  } else if (style === 'directory') {
    for (let i = 0; i < b.floors.length; i++)
      write(levelName(i) + '     ' + b.floors[i][0] + '    /    ' + b.floors[i][1], 256, 21 + i * 22, 20)
  } else if (style === 'board' || style === 'menu') {
    write(text, 136, 49, 29, '#d4d5c4', 230)
    write(style === 'menu' ? 'Geschlossen' : '17.12.    /    23:47', 134, 80, 17)
    c.strokeStyle = '#bfcdc4'
    c.lineWidth = 1.7
    for (let i = 0; i < 5; i++) c.strokeRect(288 + 14 * i, 23 + 10 * i, 105, 59)
    if (n === 5) write('Du bist noch hier.', 132, 123, 18, '#f0bc8d')
  } else if (style === 'projection') {
    write('GBS', 256, 73, 51, '#273540')
    write('Kein Signal', 256, 106, 18, '#324653')
  } else write(text, 256, 105, Math.min(113, (1080 * sign.h) / sign.w), undefined, 474)
  c.restore()
}

function makeFloor(plan, b, n, grain, time, torch) {
  const { boxes, solids, signs } = plan
  const labels = canvas(2048, 864)
  signs.forEach((s, j) => {
    panel(labels, s, j, b, n)
    const intensity = { projection: 0.48, exit: 0.72, ink: 0.18, red: 0.132, clock: 0.14 }[s.style] ?? 0.044
    boxes.push({ ...s, y: s.y, d: 0.012, m: 'label', label: j, intensity })
  })
  const map = asTexture(labels)
  const shade = canvas(1024, 448)
  shade.fillStyle = '#fff'
  shade.fillRect(0, 0, 1024, 448)
  shade.shadowColor = '#000c'
  shade.shadowBlur = 13
  shade.fillStyle = '#666'
  for (const [x, z, w, d] of solids)
    shade.fillRect(
      512 + ((x - w / 2) * 1024) / 42,
      448 + ((z - d / 2) * 448) / 18,
      (w * 1024) / 42,
      (d * 448) / 18,
    )
  const contact = new T.CanvasTexture(shade.canvas)
  const geom = new T.BoxGeometry()
  const mat = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      time,
      torch,
      grain: { value: grain },
      atlas: { value: map },
      contact: { value: contact },
      storey: { value: n },
      scaleY: { value: b.pitch / height },
    },
  })
  const mesh = new T.InstancedMesh(geom, mat, boxes.length)
  const attr = new T.InstancedBufferAttribute(new Float32Array(boxes.length * 2), 2)
  const pose = new T.Object3D()
  boxes.forEach(({ m, x, y, z, w, h, d, rot = 0, tilt = 0, label, intensity }, i) => {
    pose.position.set(x, y, z)
    pose.rotation.set(tilt, rot, 0)
    pose.scale.set(w, h, d)
    pose.updateMatrix()
    mesh.setMatrixAt(i, pose.matrix)
    mesh.setColorAt(i, label != null ? new T.Color().setScalar(intensity) : new T.Color(palette[m]))
    attr.setXY(i, label != null ? 11 : finishes.indexOf(m) + 1, label ?? 0)
  })
  geom.setAttribute('finish', attr)
  return mesh
}
export function schoolInterior() {
  const scene = new T.Scene(),
    time = { value: 0 },
    torch = { value: 0 }
  scene.background = new T.Color(0x121c20)
  let current, levels, grain
  function load(b) {
    if (current === b) return levels
    for (const obj of [...scene.children]) {
      obj.geometry.dispose()
      obj.material.uniforms.atlas.value.dispose()
      obj.material.uniforms.contact.value.dispose()
      obj.material.dispose()
      obj.dispose()
      scene.remove(obj)
    }
    current = b
    if (!grain) {
      const noise = canvas(512),
        r = rng(4332),
        img = noise.createImageData(512, 512)
      for (let i = 0; i < img.data.length; i += 4) {
        img.data[i] = r() * 255
        img.data[i + 3] = 255
      }
      noise.putImageData(img, 0, 0)
      grain = new T.CanvasTexture(noise.canvas)
      grain.wrapS = grain.wrapT = T.RepeatWrapping
    }
    levels = b.floors.map((_, n) => schoolLevel(b, n))
    return levels
  }
  function render(renderer, camera, player, t) {
    const a = player.school
    time.value = t
    torch.value = player.lamp ? 1 : 0
    const pos = localPoint(camera.position, current)
    camera.position.set(pos.x, camera.position.y - current.y, pos.z)
    camera.rotation.y -= gbs.angle
    camera.updateMatrixWorld()
    levels.forEach((level, n) => {
      const visible = Math.abs(n - a.floor) <= 1
      if (visible && !level.mesh) {
        level.mesh = makeFloor(level, current, n, grain, time, torch)
        scene.add(level.mesh)
      }
      if (level.mesh) level.mesh.visible = visible
    })
    renderer.render(scene, camera)
  }
  return { load, render }
}
