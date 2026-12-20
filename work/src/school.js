import * as T from 'three'
import { canvas, asTexture, group, rng } from './utils.js'
import { gbs, schoolOrigin } from './venuePlan.js'
import { localPoint, levels as storeys } from './schoolPlan.js'
import { schoolLevel } from './schoolRooms.js'

const palette = {
  cement: 0xb2afa0,
  pillar: 0xa49e8d,
  trim: 0x373939,
  steel: 0x8b9492,
  oak: 0xbf8951,
  chair: 0x302c29,
  window: 0x547485,
  entry: 0x547485,
  blue: 0x23416b,
  navy: 0x111e37,
  red: 0xa82b16,
  locker: 0x517a76,
  mat: 0x433831,
  paper: 0xd1ccb6,
  wine: 0x85332a,
  screen: 0x89bad1,
  birch: 0xc7b088,
  glow: 0xa7dfd7,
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
  'label',
  'glow',
  'entry',
]
const vertexShader = `

attribute vec2 finish;
varying vec3 p,N,tint;
varying vec2 vUV,kind;
void main(){
  vec4 pos=instanceMatrix*vec4(position,1.);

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
uniform float time, torch, labelRows, pitch, gloom;
uniform vec4 bounds;
uniform sampler2D grain, atlas, contact;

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
  float y=mod(p.y+.09,pitch)-.09;
  float level=floor((p.y+.09)/pitch);
  bool stairs=(abs(p.z+10.94)<1.29 && abs(abs(p.x+1.45)-6.68)<3.68) ||
      (abs(p.z+38.73)<1.27 && abs(p.x-42.13)<3.65);
  bool aula=p.z< -32.&&p.x<5.64&&p.x> -9.66&&p.y>-.1;
  #ifdef MALL
    stairs=false; aula=false;
  #endif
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
      #ifdef MALL
        float band=length(vec2(mod(p.x+19.,38.)-19.,p.z-18.));
        if(abs(p.z)<9. && band<18.) col*=.175;
        if(abs(p.x-10.)<4. && p.z>9. && abs(p.x-10.+2.7*sin(p.z*.125))<.46) col*=.21;
        gloss=.87;
      #endif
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
    // Distant buildings behind dusty panes.
    vec3 ray=normalize(p-cameraPosition);
    vec2 q=ray.xy/max(.15,abs(ray.z))+.05*u;
    q+=vec2(.003*grainy);
    float roof=.085*floor(2.8*sin(q.x*3.2)+sin(q.x*6.8))-.074*level;
    float sky=smoothstep(roof-.044,roof+.045,q.y);
    emit=mix(vec3(.008,.023,.036),vec3(.046,.107,.168),sky);
    vec2 grid=q*vec2(10.,7.);
    emit+=vec3(.41,.224,.078)*step(.89,hash(floor(grid)))*(1.-sky)*(1.-smoothstep(.045,.34,length(fract(grid)-.5)));
    emit+=grainy*.022*vec3(.46,.69,.93);
    col*=.12;
    gloss=.48;
  }
  #ifndef MALL
  if(m==13){
    // The forecourt at ground level behind the dirty entrance doors.
    vec3 ray=normalize(p-cameraPosition);
    emit=mix(vec3(.034,.058,.074),vec3(.012,.026,.041),smoothstep(-.02,.42,ray.y));
    float wet=0.;
    if(ray.y<-.004){
      float far=-cameraPosition.y/ray.y;
      vec2 at=cameraPosition.xz+ray.xz*far;
      wet=smoothstep(.36,.62,grit(at*.021)*.7+grit(at*.09)*.3);
      vec3 paving=vec3(.019,.029,.037)*(.7+.9*grit(at*.31))*(1.-.45*seam(at*.8))*(1.-.4*wet);
      float spill=min(length(at-vec2(11.4,-18.94)),length(at-vec2(35.6,-30.2)));
      paving+=vec3(.05,.085,.1)*exp(-spill*.34);
      emit=mix(emit,paving,exp(-far*.052));
    }
    for(int i=0;i<3;i++){
      vec3 post=i==0?vec3(22.64,4.1,-23.56):vec3(i==1?41.:61.,4.1,-17.);
      vec3 to=post-cameraPosition;
      float miss=length(cross(ray,to));
      float away=length(to);
      float glow=dot(ray,to)>0.?.7*exp(-miss*3.2)+.16*exp(-miss*.52):0.;
      // The same lamp once more in the puddles.
      to.y=-4.1-cameraPosition.y;
      vec3 down=cross(ray,to);
      if(ray.y<0. && dot(ray,to)>0.)glow+=.34*wet*exp(-length(down*vec3(1.,1.6,1.))*.9);
      emit+=vec3(1.,.57,.22)*glow*exp(-away*.028);
      vec2 foot=post.xz-cameraPosition.xz;
      float side=abs(ray.x*foot.y-ray.z*foot.x)/max(.01,length(ray.xz));
      float high=cameraPosition.y+ray.y*length(foot)/max(.01,length(ray.xz));
      if(dot(ray.xz,foot)>0. && high>0. && high<4.)emit*=.25+.75*smoothstep(.05,.09,side);
    }
    float film=grit(u*vec2(.043,.019))*.65+grit(u*.17)*.35;
    emit*=.62+.5*smoothstep(.3,.62,film);
    emit+=vec3(.012,.019,.022)*film*(1.+1.4*smoothstep(1.1,.0,y));
    col*=.1;
    gloss=.42;
  }
  #endif
  if(m==7) emit=vec3(.13,.34,.45)*(.86+.13*sin(u.y*345.+time*2.));
  if(m==11){
    vec2 coord=vec2(mod(kind.y,4.),floor(kind.y/4.));
    col=texture2D(atlas,(coord+vec2(vUV.x,vUV.y)*.992+.004)/vec2(4.,labelRows)).rgb;
    emit=col*tint;
  }
  col*=.94+.13*grainy+.116*dirt;
  vec3 viewDir=normalize(cameraPosition-p);
  float dist=length(p-cameraPosition);
  float row=floor(p.z/5.5+.5);
  float k=floor(p.x/5.4+.5);
  vec3 lamp=vec3(k*5.4,3.17+level*3.55,row*5.5);
  if(p.z> -7.5)lamp.z=-3.7;
  if(p.x>26.5&&p.z< -36.3&&p.z> -42.6)lamp.z=-39.45;
  if(p.x>5.6&&p.z< -31.7&&p.z> -36.3)lamp.z=-34.2;
  if(aula){lamp.y=6.61;lamp.x=-1.98+sign(p.x+1.98)*3.4;}
  #ifdef MALL
    lamp=vec3(k*5.4,level*pitch+pitch-.45,row*5.5);
  #endif
  vec3 delta=lamp-p;
  float power=hash(vec2(k+13.2*level,row+3.));
  float pulse=smoothstep(.81,.97,sin(time*1.27+level*2.15+k*3.1)*.73+.27*sin(time*3.2+k));
  float lit=(power<.45?.018:.85)*(1.-.91*pulse);
  if(abs(k)<.5 || stairs || aula || (k==1.&&row==-3.))lit=.89*(1.-.53*pulse);
  if(aula)lit=1.02*(1.-gloom);
  if(abs(p.z+10.94)<2.7 && abs(abs(p.x+1.45)-6.68)<3.62)lit*=.44;
  vec3 color=stairs?vec3(.99,.53,.25):(power>.71?vec3(1.,.67,.38):vec3(.64,.869,.94));
  if(k==0. && !stairs)color=vec3(.42,.746,.86);
  #ifdef MALL
    lit=(power<.24?.025:.94)*(1.-.89*pulse);
    if(abs(p.z)<8. && power>.18)lit=max(lit,.29);
    if(m==12)emit=col*.28;
  #endif
  if(m==6)emit=color*(1.53*lit+.065);
  vec3 lampDir=normalize(delta);
  float rough=dot(delta,delta);
  float diffuse=max(dot(n,lampDir),0.);
  vec3 reflected=reflect(-viewDir,n);
  float reflection=pow(max(0.,dot(reflected,lampDir)),32.);
  vec3 light=color*lit*(.21+diffuse*3.4)/(1.+rough*.678)*max(.0,1.-smoothstep(1.6,2.84,length(delta.xz)));
  vec3 ambient=vec3(.019,.031,.049)*(.82+.18*n.y);
  float windowLight=exp(-min(abs(p.z),abs(p.z+22.2))*.8);
  ambient+=vec3(.055,.133,.21)*windowLight;
  if(abs(p.x)<4.1 && p.z> -7.)ambient+=vec3(.009,.015,.021);
  float vend=length((p-vec3(7.77,1.28,-18.95))*vec3(1.2,.81,.94));
  ambient+=vec3(.044,.27,.49)*exp(-vend*1.51);
  #ifdef MALL
    ambient=vec3(.045,.062,.084)*(.86+.14*n.y);
    ambient+=vec3(.054,.068,.071)*exp(-abs(abs(p.z)-8.6));
    light+=color*lit*(.28+diffuse*3.5)/(1.+rough*.39);
  #endif
  if(m==1||m==2){
    float streak=grit(vec2(u.x*.089,u.y*.0027));
    col*=1.-.65*smoothstep(.49,.86,streak+dirt*.22)*smoothstep(1.2,2.9,y);
  }
  // Diffuse spill from high glazing. The concrete stays readable between tubes.
  if(!aula) ambient+=vec3(.012,.023,.035);
  if(stairs)ambient+=vec3(.125,.09,.053);
  if(aula){
    ambient+=vec3(.087,.049,.021)+vec3(.063,.11,.157)*smoothstep(42.,52.,-p.z);
    ambient*=1.-.72*gloom;
  }
  // Vertical water damage and mould along the foot of the exposed concrete.
  if((m==1||m==2)&&abs(n.y)<.12){
    float soak=grit(u*vec2(.012,.005))*.58+grit(u*.082)*.21+.14*grainy;
    col=mix(col,col*vec3(.36,.32,.19),smoothstep(.08,.39,soak-y*.52));
    col*=1.-.55*smoothstep(.53,.76,soak);
  }
  vec3 beam=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
  float cone=dot(-viewDir,beam);
  float flash=torch*smoothstep(.836,.993,cone)*(1.1+.55*smoothstep(.977,.999,cone))*max(.0,dot(n,viewDir))/(.48+dist*dist*.034);
  vec3 rgb=col*(ambient+light+vec3(1.,.852,.626)*flash)+emit;
  rgb+=gloss*reflection*lit*color*(.8+.26*grainy)/(1.+rough*.15);
  if(floorSide && abs(y)<.045 && !stairs){
    float ao=texture2D(contact,vec2((p.x-bounds.x)/bounds.z,1.-(p.z-bounds.y)/bounds.w)).r;
    rgb*=ao;
  }
  if(m==3||m==9){
    // Elongated reflections of the ceiling tubes on worn wax.
    vec3 ray=p+reflected*(((3.19-y))/max(.045,reflected.y));
    vec2 glow=vec2((fract(ray.x/5.4+.5)-.5)*5.4,(fract((ray.z+11.)/5.5+.5)-.5)*5.5);
    rgb+=color*.086*lit*exp(-length(glow*vec2(1.4,2.4)))*(.97+grainy)*gloss;
  }
  #ifndef MALL
  if(m==3 && floorSide && p.x> -9.7 && p.x<8.5 && abs(p.z+19.)<1. && level==0.){
    // Fading wet shoe prints in the entrance hall.
    float i=floor(-p.x*1.49);
    vec2 foot=vec2(p.z+19.+.145*mod(i,2.)-.071-.31*sin(i*.47),fract(-p.x*1.49)-.5);
    float sole=1.-smoothstep(.047,.077,length(foot*vec2(1.,.29)));
    rgb*=1.-sole*(.56+.29*grainy)*(.68+.32*cos(foot.y*125.));
  }
  #else
  if(m==3 && floorSide && abs(p.x-10.)<2. && p.z>3. && level==0.){
    float i=floor(p.z*1.52);
    vec2 foot=vec2(p.x-10.+.2*mod(i,2.)-.1+.72*sin(i*.21),fract(p.z*1.52)-.5);
    rgb*=1.-(1.-smoothstep(.04,.075,length(foot*vec2(1.,.3))))*(.5+grainy*.25);
  }
  #endif
  if(m==3&&floorSide){
    float wetPatch=grit(p.xz*.006)*.47+.35*grit(p.xz*.019)+.18*grainy;
    float damp=smoothstep(.552,.671,wetPatch);
    rgb*=1.-damp*.61;
    rgb+=vec3(.069,.104,.132)*damp*pow(1.-max(n.y*viewDir.y,0.),3.);
  }
  float haze=1.-exp(-dist*dist*.0013);
  #ifdef MALL
    haze=1.-exp(-dist*dist*.00058);
    if(level<-.5)rgb*=vec3(.74,.79,.83);
    if(m==3 && floorSide){
      float litBand=pow(max(0.,1.-abs(fract(p.x*.085+.4)-.5)*2.),4.);
      float blur=.55+.39*grit(p.xz*.45);
      rgb+=vec3(.098,.126,.141)*blur*litBand*exp(-abs(abs(p.z)-6.)*.54);
    }
  #endif
  rgb=mix(rgb,vec3(.019,.035,.048),haze);
  // Fluorescent spill in dusty air. The geometry depth clips each halo.
  for(int i=-1;i<=1;i++){
    vec3 bulb=vec3(float(i)*5.4,3.19+level*3.55,-16.65);
    #ifdef MALL
      bulb=vec3(5.4*(floor(cameraPosition.x/5.4+.5)+float(i)),pitch*(1.+level)-.45,0.);
    #endif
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

function panel(c, sign, j, n) {
  const { text, style } = sign
  c.save()
  c.translate((j % 4) * 512, c.canvas.height - (1 + Math.floor(j / 4)) * 144)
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
  if (sign.bg) c.fillStyle = sign.bg
  c.fillRect(0, 0, 512, 144)
  function write(value, x, y, size, color = '#f1e8d5', max = 471) {
    c.fillStyle = color
    c.font = 'bold ' + size + 'px barlow, sans-serif'
    c.textAlign = 'center'
    c.fillText(value, x, y, max)
  }
  if (style === 'shop') {
    c.fillStyle = sign.ink || '#e7eae2'
    c.font = sign.serif ? 'normal 101px Georgia' : 'bold 93px Barlow, sans-serif'
    c.textAlign = 'center'
    c.fillText(text, 256, 103, 470)
  } else if (style === 'clock') {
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

export function makeFloor(plan, n, grain, time, torch, gloom = { value: 0 }) {
  const { boxes, solids, signs } = plan
  const rows = Math.ceil(signs.length / 4)
  // Keep larger mall atlases below the 8192px limit of older devices.
  const labels = canvas(2048, 144 * rows)
  signs.forEach((s, j) => {
    panel(labels, s, j, n)
    const intensity =
      { shop: 0.54, projection: 0.48, exit: 0.72, ink: 0.18, red: 0.132, clock: 0.14 }[s.style] ?? 0.044
    boxes.push({ ...s, y: s.y, d: 0.012, m: 'label', label: j, intensity })
  })
  let atlas = labels
  if (labels.canvas.height > 8192) {
    atlas = canvas(2048, rows * 96)
    atlas.drawImage(labels.canvas, 0, 0, 2048, rows * 96)
  }
  const map = asTexture(atlas)
  const [left, top, width, depth] = plan.bounds || [-30, -54, 108, 54]
  const shade = canvas(1024, 448)
  shade.fillStyle = '#fff'
  shade.fillRect(0, 0, 1024, 448)
  shade.shadowColor = '#000c'
  shade.shadowBlur = 6
  shade.fillStyle = '#666'
  for (const [x, z, w, d] of solids)
    shade.fillRect(
      ((x - left - w / 2) * 1024) / width,
      ((z - top - d / 2) * 448) / depth,
      (w * 1024) / width,
      (d * 448) / depth,
    )
  const contact = new T.CanvasTexture(shade.canvas)
  const geom = new T.BoxGeometry()
  const mat = new T.ShaderMaterial({
    defines: plan.mall ? { MALL: 1 } : {},
    vertexShader,
    fragmentShader,
    uniforms: {
      time,
      torch,
      gloom,
      grain: { value: grain },
      atlas: { value: map },
      labelRows: { value: rows },
      bounds: { value: new T.Vector4(left, top, width, depth) },
      pitch: { value: plan.height || 3.55 },
      contact: { value: contact },
    },
  })
  const mesh = new T.InstancedMesh(geom, mat, boxes.length)
  const attr = new T.InstancedBufferAttribute(new Float32Array(boxes.length * 2), 2)
  const pose = new T.Object3D()
  boxes.forEach(({ m, x, y, z, w, h, d, rot = 0, tilt = 0, label, intensity }, i) => {
    pose.position.set(x, y, z)
    pose.rotation.set(tilt, rot, 0, 'YXZ')
    pose.scale.set(w, h, d)
    pose.updateMatrix()
    mesh.setMatrixAt(i, pose.matrix)
    mesh.setColorAt(i, label != null ? new T.Color().setScalar(intensity) : new T.Color(palette[m] ?? m))
    attr.setXY(i, label != null ? 11 : finishes.indexOf(m) + 1, label ?? 0)
  })
  geom.setAttribute('finish', attr)
  return mesh
}
export function interiorNoise() {
  let grain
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
  return grain
}
export function schoolInterior() {
  const scene = new T.Scene(),
    time = { value: 0 },
    torch = { value: 0 },
    gloom = { value: 0 }
  // Figures keep their place in the city, the rooms have a frame of their own.
  const stage = group(scene)
  stage.rotation.y = -gbs.angle
  const anchor = localPoint({ x: 0, z: 0 })
  stage.position.set(anchor.x, -schoolOrigin, anchor.z)
  scene.background = new T.Color(0x121c20)
  let levels, grain
  function load() {
    if (levels) return levels
    grain = interiorNoise()
    levels = Object.fromEntries(storeys.map((n) => [n, schoolLevel(n)]))
    return levels
  }
  function render(renderer, camera, player, t) {
    const a = player.school
    time.value = t
    torch.value = player.lamp ? 1 : 0
    const pos = localPoint(camera.position)
    camera.position.set(pos.x, camera.position.y - schoolOrigin, pos.z)
    camera.rotation.y -= gbs.angle
    camera.updateMatrixWorld()
    storeys.forEach((n) => {
      const level = levels[n]
      const visible = Math.abs(n - a.floor) <= 1
      if (visible && !level.mesh) {
        level.mesh = makeFloor(level, n, grain, time, torch, gloom)
        scene.add(level.mesh)
      }
      if (level.mesh) level.mesh.visible = visible
    })
    renderer.render(scene, camera)
  }
  return { load, render, scene, stage, gloom }
}
