import * as T from 'three'
import { hubUV } from './hub'
import { rng, clamp } from './utils'

// Shared, tileable channels for porous staining, runoff, pitting and scratches.
// Build once. Mip filtering keeps fine scratches stable in motion.
function makeWearSheet() {
  const n = 512,
    r = rng(875921),
    data = new Uint8Array(n * n * 4)
  const field = new Float32Array(n * n),
    runs = new Float32Array(n * n)
  function layer(out, w, h, strength) {
    const grid = Float32Array.from({ length: w * h }, () => r() - 0.5)
    for (let y = 0; y < n; y++) {
      const v = (y * h) / n,
        j = Math.floor(v),
        a = (v - j) ** 2 * (3 - 2 * (v - j)),
        row = j * w,
        next = ((j + 1) % h) * w
      for (let x = 0; x < n; x++) {
        const u = (x * w) / n,
          i = Math.floor(u),
          b = (u - i) ** 2 * (3 - 2 * (u - i)),
          k = (i + 1) % w
        out[y * n + x] +=
          strength *
          ((1 - a) * ((1 - b) * grid[row + i] + b * grid[row + k]) +
            a * ((1 - b) * grid[next + i] + b * grid[next + k]))
      }
    }
  }
  for (let w = 4; w <= 512; w *= 2) layer(field, w, w, Math.pow(4 / w, 0.54) * 0.59)
  for (let w = 8; w <= 512; w *= 2) layer(runs, w, Math.max(2, w / 16), Math.pow(8 / w, 0.36) * 0.51)
  const byte = (v) => clamp(Math.round(v * 255), 0, 255)
  for (let i = 0; i < n * n; i++) {
    data[i * 4] = byte(0.5 + field[i])
    data[i * 4 + 1] = byte(0.5 + runs[i])
    data[i * 4 + 2] = byte(r())
  }
  function mark(x, y, alpha) {
    const i = ((Math.round(y) & 511) * n + (Math.round(x) & 511)) * 4 + 3
    data[i] = Math.max(data[i], byte(alpha))
  }
  for (let i = 0; i < 1100; i++) {
    const x = r() * n,
      y = r() * n,
      len = 1 + Math.pow(r(), 5) * 51,
      slope = (r() - 0.5) * (i % 4 === 0 ? 2 : 0.28),
      a = 0.24 + r() * 0.76
    for (let j = 0; j < len; j++) {
      const d = j / len
      mark(x + j, y + slope * j + Math.sin(d * 4), a * (1 - 0.68 * d) * (0.6 + 0.4 * r()))
    }
  }
  const tex = new T.DataTexture(data, n, n)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}
let sheet
export function wearSheet() {
  return (sheet ??= makeWearSheet())
}

// Static furniture is batched into instanced boxes or world-space meshes.
// Keep dirt on a moving train in each carriage's own coordinate system.
export function worn(material, finish = 'metal', { moving = false, base = 0 } = {}) {
  if (material.userData.worn) return material
  material.userData.worn = true
  wearSheet()
  const defines = '#define WEAR_' + finish.toUpperCase() + '\n' + (moving ? '#define LOCAL_WEAR\n' : '')
  material.customProgramCacheKey = () => defines
  material.onBeforeCompile = (s) => {
    s.uniforms.wearMap = { value: sheet }
    s.uniforms.wearBase = { value: base }
    s.vertexShader =
      defines +
      varyings +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    wearUV=uv;
    #ifdef LOCAL_WEAR
      wearPosition=position;
      wearNormal=normal;
    #else
      vec4 site=vec4(position,1.);
      #ifdef USE_INSTANCING
        site=instanceMatrix*site;
      #endif
      wearPosition=(modelMatrix*site).xyz;
      wearNormal=vec3(0.);
    #endif
   `,
      )
    s.fragmentShader =
      defines +
      varyings +
      'uniform sampler2D wearMap;\nuniform float wearBase;\n' +
      s.fragmentShader
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + stains)
        .replace('#include <opaque_fragment>', glints + '\n#include <opaque_fragment>')
  }
  return material
}
const varyings = `
varying vec3 wearPosition,wearNormal;
varying vec2 wearUV;
`
const stains = `
  #ifdef LOCAL_WEAR
    vec3 planeAxis=abs(normalize(wearNormal));
  #else
    vec3 planeAxis=abs(normal*mat3(viewMatrix));
  #endif
  vec3 site=wearPosition;
  float h=site.y-wearBase;
  // Project in metres so a wide wall and a small post have matching grain.
  vec2 uvGrime=planeAxis.y>.68 ? site.xz :
    vec2(planeAxis.x>planeAxis.z?site.z:site.x,site.y);
  #if defined(WEAR_WALL) || defined(WEAR_SHUTTER)
    uvGrime.x=dot(site.xz,planeAxis.z>.7?vec2(.7758,.6310):vec2(.6310,-.7758));
  #endif
  vec4 broad=texture2D(wearMap,uvGrime*vec2(.177,.222));
  vec4 flakes=texture2D(wearMap,uvGrime*.557+vec2(.34,.16));
  vec4 pores=texture2D(wearMap,uvGrime*1.506);
  float grain=flakes.b-.5;
  float blotch=broad.r*.56+flakes.r*.31+pores.r*.13+.096*grain;
  float drip=smoothstep(.46,.82,broad.g*.62+flakes.g*.29+pores.g*.09+.079*grain);
  float pit=smoothstep(.59,.79,.6*flakes.r+.4*pores.b);
  float scuff=clamp(flakes.a*1.67+pores.a,0.,1.);
  float grimy=smoothstep(.35,.72,blotch);
  vec2 border=min(wearUV,1.-wearUV);
  float sideDirt=1.-smoothstep(.0,.029,min(border.x,border.y));
  float damp=0.;
  float cover=.08+.22*grimy+.21*drip+.038*sideDirt;
  float rust=0.;
  #ifdef WEAR_VEHICLE
    // Fine road spray, chalked paint, and thin runs from window seals.
    float spray=1.-smoothstep(.32,1.28,h-.64*(blotch-.4)-.19*grain);
    float skirting=1.-smoothstep(.16,.6,h);
    float trim=exp(-5.*abs(h-1.064));
    float leaks=drip*(.3+.6*trim+.35*smoothstep(2.45,3.3,h));
    cover=.11+.19*grimy+.29*leaks+.085*sideDirt+.08*scuff;
    cover+=spray*(.23+.24*grimy+.12*pit)+skirting*.19;
    rust=smoothstep(.5,.99,grimy*.51+pit*.19+leaks*.3+sideDirt*.22+spray*.22);
    float chip=smoothstep(.64,.93,scuff*.62+pit*.25+sideDirt*.39);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.291,.284,.25),chip*.76);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.174,.135,.081),spray*(.14+.59*pit+.16*grimy));
    damp=.36+.5*drip;
  #elif defined(WEAR_GLASS)
    float film=.11+.56*grimy+.31*drip+.33*sideDirt;
    cover=.16+.52*film;
    diffuseColor.a=mix(diffuseColor.a,.86,min(.84,film*.75));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.18,.153),drip*.53+grimy*.22);
    damp=.39+.55*drip;
  #elif defined(WEAR_WALL)
    float floorLine=1.-smoothstep(.36,1.34,h-.83*(blotch-.38));
    float leak=smoothstep(1.4,3.18,h+.87*(flakes.r-.5)+.68*drip);
    float streaks=drip*(.38+.62*leak);
    cover=.19+.19*grimy+.3*streaks+.24*floorLine+.23*leak*grimy+.12*pit+.09*scuff;
    rust=smoothstep(.54,.92,.49*grimy+.34*streaks+.34*leak+.16*pit);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.084,.105,.079),floorLine*grimy*.78);
    damp=leak*drip;
  #elif defined(WEAR_FLOOR)
    float pool=smoothstep(.51,.67,broad.r*.69+flakes.r*.25+pores.r*.06);
    damp=.18+.76*pool;
    cover=.2+.26*grimy+.22*pool+.1*pit+.066*scuff;
  #elif defined(WEAR_CEILING)
    cover=.29+.32*grimy+.13*pit+.09*scuff;
    rust=smoothstep(.56,.78,blotch+.18*sideDirt)*.72;
  #elif defined(WEAR_SHUTTER)
    cover=.19+.24*grimy+.32*drip+.18*sideDirt+.17*scuff;
    rust=smoothstep(.5,.83,.41*grimy+.46*drip+.23*sideDirt+.23*pit);
  #else
    cover+=.023+.13*scuff+sideDirt*.094+.103*pit;
    rust=smoothstep(.58,.88,.5*grimy+.25*drip+.21*sideDirt+.17*pit);
  #endif
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.21,.068,.017),rust*.84);
  float age=clamp(1.-cover+grain*.123,.074,1.);
  diffuseColor.rgb*=age*vec3(1.,.989,.962);
  totalEmissiveRadiance*=age*age;
`
const glints = `
  #if NUM_POINT_LIGHTS > 0 && (defined(WEAR_FLOOR)||defined(WEAR_GLASS)||defined(WEAR_VEHICLE))
    vec3 gleam=vec3(0.);
    vec3 reflectDir=reflect(-normalize(vViewPosition),normal);
    for(int j=0;j<NUM_POINT_LIGHTS;j++){
      vec3 toLight=pointLights[j].position+vViewPosition;
      float d2=dot(toLight,toLight);
      float highlight=pow(max(0.,dot(reflectDir,normalize(toLight))),mix(19.,146.,damp));
      gleam+=pointLights[j].color*highlight/(1.+d2);
    }
    outgoingLight+=min(gleam,vec3(1.5))*(.08+.28*damp)*(.73+.27*pores.r);
    #ifdef WEAR_FLOOR
      // Reflect the lit segments of the two actual ceiling strips on damp tiles.
      vec3 upRay=reflectDir*mat3(viewMatrix);
      vec2 world=site.xz+upRay.xz*3.446/max(.065,upRay.y);
      vec2 corridor=${hubUV};
      bool east=corridor.x>0.;
      float across=corridor.x-(east?76.:-78.25);
      float along=corridor.y+(east?52.:48.);
      float row=floor(along/3.82+.5);
      float run=mod(row+(across>0.?3.:0.),7.);
      float blur=.078+.29*(1.-damp)+.18*flakes.r;
      float stripe=1.-smoothstep(.0,blur,abs(abs(across)-(east?2.401:1.5925)+grain*.13));
      stripe*=1.-smoothstep(1.49,1.94,abs(along-row*3.82));
      if(run<3. && row>=0. && row<(east?21.:17.)){
         outgoingLight+=vec3(.134,.215,.189)*stripe*pow(damp,2.)*(.29+.71*pores.r);
      }
    #endif
  #endif
`
