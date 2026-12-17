import {pod} from './awakening.js'
import { hubUV } from './hub'
import * as T from 'three'
import { vec, rng, canvas, TAU } from './utils'

// Droplets stay in world space as the player walks. Only cells leaving the
// volume wrap around, so camera turns do not drag the shower across the view.
export function weather(scene, land, lights) {
  const random = rng(74153)
  const emit = Array.from({ length: 4 }, () => vec())
  const time = { value: 0 }
  const rain = new T.InstancedBufferGeometry()
  const base = new T.PlaneGeometry(1, 1)
  rain.index = base.index
  rain.setAttribute('position', base.attributes.position)
  const count = 6350
  const seeds = new Float32Array(count * 4)
  for (let i = 0; i < seeds.length; i++) seeds[i] = random()
  rain.setAttribute('seed', new T.InstancedBufferAttribute(seeds, 4))
  rain.instanceCount = count
  const cloth = new T.Mesh(
    rain,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { time, emit: { value: emit } },
      vertexShader: `
     attribute vec4 seed;
     uniform float time;
     uniform vec3 emit[4];
     varying float warm;
     varying vec2 shape;
     varying float bright;
     void main(){
       vec3 extent=vec3(31.,15.,31.);
       vec3 travel=vec3(-.66-seed.w*.46,-(6.2+seed.w*2.6),.24);
       vec3 p=mod(seed.xyz*extent+time*travel-cameraPosition+extent*.5,extent)-extent*.5;
       float distanceToEye=length(p);
       p.x+=.06*sin(time*1.61+p.y*.6+seed.y*39.);
       vec3 screenRight=normalize(cross(travel,p));
       p+=travel*.022*position.y+screenRight*position.x*max(.0052,distanceToEye*.00185);
       shape=position.xy;
       warm=0.;for(int j=0;j<4;j++){vec3 l=emit[j]-p-cameraPosition;warm+=exp(-.205*dot(l,l));}
       bright=(.168+seed.w*.34)*smoothstep(.8,3.4,distanceToEye)*(1.-smoothstep(8.,15.,distanceToEye));
       bright*=1.05+1.16*warm;
       vec2 world=p.xz+cameraPosition.xz;
       float alt=p.y+cameraPosition.y;
       if(distance(world,vec2(${pod.x}.0,${pod.z}.0))<1.42 && alt<${(land.ground(pod.x,pod.z)+2.86).toFixed(3)})bright=0.;
       vec2 booth=mat2(.9971,.0762,-.0762,.9971)*(world-vec2(18.4,-245.2));
       if(alt<20.59 && abs(booth.x)<16.1 && booth.y> -3.8 && booth.y<3.79-.0128*booth.x*booth.x)bright=0.;
       vec2 hub=${hubUV};
       if(world.x< -350.){
        if(hub.x> -97. && hub.x<92. && hub.y> -22. && hub.y<16.6 && alt<28.)bright=0.;
        if(abs(hub.x+13.5)<79.5 && abs(hub.y+33.8)<4.1 && alt<25.9)bright=0.;
        if(abs(hub.x-78.1)<11.3 && abs(hub.y-32.45)<13.15 && alt<33.6)bright=0.;
        if(abs(hub.x+78.92)<5. && abs(hub.y-37.98)<21.6 && alt<24.5)bright=0.;
        if(alt<23. && ((abs(hub.y-60.5)<3.92 && (abs(hub.x-43.4)<21.4 || abs(hub.x-105.)<12.6)) ||
          (abs(hub.x-105.)<12.6 && (abs(hub.y-43.)<2. || abs(hub.y-77.55)<2.1)) ||
          (abs(hub.x-54.4)<10.4 && abs(hub.y-76.14)<2.)))bright=0.;
       }
       gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*p,1.);
     }`,
      fragmentShader: `
     varying float warm;
     varying vec2 shape;
     varying float bright;
     void main(){
       vec2 edge=1.-abs(shape*2.);
       gl_FragColor=vec4(mix(vec3(.55,.70,.84),vec3(1.,.76,.4),min(warm*1.4,1.)),edge.x*edge.y*bright);
     }`,
    }),
  )
  cloth.frustumCulled = false
  cloth.renderOrder = 30
  scene.add(cloth)
  // Low vapour has a separate speed and scale from the background haze.
  const tex = canvas(256)
  const id = tex.createImageData(256, 256)
  const f = new Float32Array(65536)
  for (let r = 4; r <= 128; r *= 2) {
    const field = Array.from({ length: r * r }, () => random())
    for (let i = 0; i < 65536; i++) {
      let u = ((i % 256) * r) / 256,
        v = ((i >> 8) * r) / 256,
        x = Math.floor(u),
        y = Math.floor(v)
      u -= x
      v -= y
      u = u * u * (3 - 2 * u)
      v = v * v * (3 - 2 * v)
      const x1 = (x + 1) % r,
        y1 = (y + 1) % r
      f[i] +=
        Math.pow(4 / r, 0.71) *
        ((1 - v) * ((1 - u) * field[y * r + x] + u * field[y * r + x1]) +
          v * ((1 - u) * field[y1 * r + x] + u * field[y1 * r + x1]))
    }
  }
  for (let i = 0; i < 65536; i++) {
    let x = (i % 256) / 128 - 1,
      y = (i >> 8) / 128 - 1
    const a = Math.pow(Math.max(0, 1 - x * x - y * y), 2) * Math.max(0, f[i] - 0.77)
    id.data.set([255, 255, 255, Math.min(255, 222 * a)], i * 4)
  }
  tex.putImageData(id, 0, 0)
  const cloud = new T.CanvasTexture(tex.canvas)
  const mist = []
  for (let i = 0; i < 72; i++) {
    const m = new T.Sprite(
      new T.SpriteMaterial({
        map: cloud,
        color: 0x88a6bb,
        transparent: true,
        depthWrite: false,
        fog: false,
      }),
    )
    m.scale.set(9 + random() * 23, 1.7 + random() * 4.2, 1)
    m.renderOrder = 4
    scene.add(m)
    mist.push({ m, x: random() * 120, z: random() * 120, phase: random() * TAU })
  }
  return (p, t, indoor) => {
    cloth.visible = !indoor
    time.value = t
    emit.forEach((v, i) => v.copy(lights[i].position))
    for (const b of mist) {
      const { m, phase } = b
      m.visible = !indoor
      if (indoor) continue
      const ox = T.MathUtils.euclideanModulo(b.x - p.x - t * 0.32, 120) - 60
      const oz = T.MathUtils.euclideanModulo(b.z - p.z + Math.cos(phase + t * 0.09) * 1.3, 120) - 60
      const x = p.x + ox,
        z = p.z + oz,
        d = Math.hypot(ox, oz)
      m.position.set(x, land.ground(x, z) + 0.83 + 0.44 * Math.sin(t * 0.35 + phase), z)
      m.material.opacity =
        0.163 * T.MathUtils.smoothstep(d, 3, 12) * (1 - T.MathUtils.smoothstep(d, 46, 60))
    }
  }
}
