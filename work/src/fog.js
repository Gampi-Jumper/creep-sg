import * as T from 'three'
import { rng, vec } from './utils'

// Periodic, filtered density field. The same sample moves through the street,
// through each luminaire and through the reflected view.
function volume() {
  const n = 64,
    rand = rng(5490),
    data = new Float32Array(n ** 3)
  for (let size = 4; size <= 64; size *= 2) {
    const lattice = Float32Array.from({ length: size ** 3 }, () => rand() - 0.5)
    const value = (i, j, k) => lattice[(i % size) + size * ((j % size) + size * (k % size))]
    const smooth = (u) => u * u * (3 - 2 * u)
    const weight = (4 / size) ** 0.63
    for (let z = 0; z < n; z++)
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const u = (x * size) / n,
            v = (y * size) / n,
            w = (z * size) / n,
            i = u | 0,
            j = v | 0,
            k = w | 0
          const a = smooth(u - i),
            b = smooth(v - j),
            c = smooth(w - k)
          let sum = 0
          for (let layer = 0; layer < 2; layer++) {
            const h = k + layer
            const bottom = value(i, j, h) * (1 - a) + value(i + 1, j, h) * a
            const top = value(i, j + 1, h) * (1 - a) + value(i + 1, j + 1, h) * a
            sum += ((1 - b) * bottom + b * top) * (layer ? c : 1 - c)
          }
          data[x + n * (y + n * z)] += weight * sum
        }
  }
  const tex = new T.Data3DTexture(
    Uint8Array.from(data, (q) => Math.min(255, Math.max(0, 128 + 220 * q))),
    n,
    n,
    n,
  )
  tex.format = T.RedFormat
  tex.wrapS = tex.wrapT = tex.wrapR = T.RepeatWrapping
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

export function mist(scene, land, city, lights, moon) {
  const noise = volume()
  const terrain = new Uint8Array(512 * 384)
  for (let z = 0; z < 384; z++)
    for (let x = 0; x < 512; x++)
      terrain[x + 512 * z] = T.MathUtils.clamp(
        Math.round(land.survey.base(x * 2 - 703, z * 2 - 383) * 2 + 64),
        0,
        255,
      )
  const datum = new T.DataTexture(terrain, 512, 384, T.RedFormat)
  datum.magFilter = datum.minFilter = T.LinearFilter
  datum.needsUpdate = true
  const lamps = Array.from({ length: 8 }, () => new T.Vector4(0, 0, 0, 0))
  const uniforms = {
    mistCloud: { value: noise },
    mistLand: { value: datum },
    mistBulbs: { value: lamps },
    mistInfo: { value: new T.Vector4() },
    mistHue: { value: lamps.map(() => new T.Color()) },
    mistAxis: { value: lamps.map(() => vec()) },
    mistMoon: { value: moon },
  }
  // Attach shared uniforms while preserving the existing surface shader and cache key.
  const seen = new Set()
  const attach = (root) => root.traverse((m) => {
    const mat = m.material
    if (mat?.userData.nightSky) {
      Object.assign(mat.uniforms, uniforms)
      return
    }
    if (!mat || !mat.fog || !(mat.isMeshLambertMaterial || mat.isMeshBasicMaterial) || seen.has(mat))
      return
    seen.add(mat)
    const compile = mat.onBeforeCompile,
      key = mat.customProgramCacheKey()
    mat.customProgramCacheKey = () => key + '-mist'
    mat.onBeforeCompile = function (s, renderer) {
      compile.call(this, s, renderer)
      if (mat.isMeshBasicMaterial) {
        s.fragmentShader = '#define MIST_SURFACE\n' + fogParameters + s.fragmentShader
      }
      Object.assign(s.uniforms, uniforms)
      // Scatter in linear light, before conversion to screen colours. The
      // reflection camera writes linear light directly to its render target.
      s.fragmentShader = s.fragmentShader
        .replace('#include <fog_fragment>', '')
        .replace(
          '#include <colorspace_fragment>',
          '#include <fog_fragment>\n#include <colorspace_fragment>',
        )
    }
  })
  attach(scene)
  const origin = vec(1e4, 0, 0),
    ray = vec(),
    direction = vec(),
    previous = vec()
  const down = vec(0, -1, 0)
  let moving = false
  const update = (player, camera, t, indoor) => {
    camera.getWorldDirection(direction)
    uniforms.mistInfo.value.set(
      t,
      land.ground(player.p.x, player.p.z),
      player.lamp ? 1 : 0,
      indoor ? 1 : 0,
    )
    if (
      origin.distanceToSquared(camera.position) > 0.09 ||
      direction.dot(previous) < 0.997 ||
      moving || lights.changed ||
      lights.slice(0, 10).some((b) => b.moving)
    ) {
      moving = lights.changed = false
      previous.copy(direction)
      origin.copy(camera.position)
      let count = 0
      for (const lamp of lights) {
        if (lamp.d2 > 65 * 65 || count === lamps.length) break
        ray.subVectors(lamp.position, origin)
        const d = ray.length()
        if (d < 0.05 || (!lamp.moving && d > 5 && ray.dot(direction) < 0.24 * d)) continue
        if (!indoor && city.cast(origin, ray.multiplyScalar(1 / d), d - 0.33)) continue
        if (lamp.moving) moving = true
        uniforms.mistHue.value[count].setHex(lamp.tint || 0xffab60)
        const axis = uniforms.mistAxis.value[count]
        if (lamp.moving) {
          axis.copy(lamp.axis)
          axis.y -= 0.056
          axis.normalize()
        } else axis.copy(down)
        const level = (lamp.dim ?? 1) * (lamp.moving ? 1.05 : Math.min(1.5, lamp.level / 32))
        lamps[count++].set(
          lamp.position.x,
          lamp.position.y,
          lamp.position.z,
          level * (1 - T.MathUtils.smoothstep(d, 44, 65)),
        )
      }
      for (; count < lamps.length; count++) lamps[count].w = 0
    }
  }
  update.attach = attach
  return update
}
export const fogParameters = `
#if defined(LAMBERT) || defined(MIST_SURFACE)
  uniform highp sampler3D mistCloud;
  uniform sampler2D mistLand;
  uniform vec4 mistBulbs[8];
  uniform vec3 mistHue[8],mistAxis[8];
  uniform vec3 mistMoon;
  uniform vec4 mistInfo;
  #if defined(LAMBERT) && defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS];
  #endif
  #ifdef MIST_SKY
    uniform mat4 skyShadowMatrix;
    uniform sampler2D skyShadowMap;
  #endif
  float vapourAt(vec3 q) {
    vec3 wind=vec3(.39,.012,-.14)*mistInfo.x;
    return texture(mistCloud,(q+wind)*vec3(.029,.108,.031)).r;
  }
  float moonVisibility(vec3 q){
    #ifdef MIST_SKY
      vec3 uvw=(skyShadowMatrix*vec4(q,1.)).xyz;
      float outside=max(abs(uvw.x-.5),abs(uvw.y-.5));
      float lit=step(uvw.z-.00014,unpackRGBAToDepth(texture2D(skyShadowMap,uvw.xy)));
      return mix(lit,.47,smoothstep(.403,.5,outside));
    #elif defined(LAMBERT) && defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      vec3 uvw=(directionalShadowMatrix[0]*vec4(q,1.)).xyz;
      float outside=max(abs(uvw.x-.5),abs(uvw.y-.5));
      float lit=texture2DCompare(directionalShadowMap[0],uvw.xy,uvw.z-.00014);
      return mix(lit,.47,smoothstep(.403,.5,outside));
    #else
      return .18;
    #endif
  }
  // Accumulate front to back on the same distance intervals for geometry
  // and sky. A rooftop simply terminates the last interval partway through.
  float mistJitter(){
    return (fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.42;
  }
  vec4 airColumn(vec3 beam,float reach,float density,float jitter){
    if(mistInfo.w>.5){
      float through=exp(-reach*.018);
      return vec4(vec3(.019,.037,.039)*(1.-through),through);
    }
    float phase=max(0.,dot(beam,mistMoon));
    float silver=pow(phase,9.)+.94*pow(phase,50.);
    // Less reflected street light reaches the upper layers of haze.
    vec3 uplight=mix(vec3(1.),vec3(.54,.61,.72),smoothstep(.26,.91,beam.y));
    float start=0.,through=1.;
    vec3 scatter=vec3(0.);
    for(int i=0;i<8;i++){
      float end=min(reach,1.5*float((i+1)*(i+1)));
      float mid=mix(start,end,.5+jitter);
      vec3 q=cameraPosition+beam*mid;
      vec2 groundUV=(q.xz+vec2(704.,384.))/vec2(1024.,768.);
      float fieldHeight=(texture2D(mistLand,groundUV).r*255.-64.)*.5;
      float outOfMap=smoothstep(.47,.5,max(abs(groundUV.x-.5),abs(groundUV.y-.5)));
      float h=max(0.,q.y-mix(fieldHeight,mistInfo.y,outOfMap));
      float n=vapourAt(q);
      float low=exp(-.64*h)*smoothstep(.28,.81,n);
      float mass=.054+exp(-.113*h)*(.31+1.02*n)+.15*exp(-.3*h)+low*2.55;
      float light=moonVisibility(q);
      vec3 tint=mix(vec3(.012,.024,.034),vec3(.044,.077,.101),light);
      tint*=uplight;
      tint+=vec3(.043,.071,.09)*silver*(.09+light);
      tint+=vec3(.022,.038,.044)*low;
      float depth=mass*(end-start)*density*(.57+.82*smoothstep(2.,16.,mid));
      float absorbed=1.-exp(-depth);
      scatter+=tint*(through*absorbed);
      through*=1.-absorbed;
      start=end;
      if(end>=reach||through<.004)break;
    }
    return vec4(scatter,through);
  }
  // Integrate a cone along the part of the sightline in front of the surface.
  // Headlights face along the car's axis, lanterns shine downwards.
  vec3 lightInMist(vec3 beam,float reach,float jitter){
    vec3 scattered=vec3(0.);
    for(int i=0;i<8;i++){
      vec4 bulb=mistBulbs[i];
      if(bulb.w<=0.)continue;
      vec3 l=bulb.xyz-cameraPosition;
      float along=dot(l,beam);
      float mid=clamp(along,0.,reach);
      vec3 delta=mid*beam-l;
      float d2=dot(delta,delta);
      bool moving=mistAxis[i].y>-.8;
      if(d2>(moving?196.:55.))continue;
      float glow=moving ? .213/(.32+d2*2.9)+.0015 : .325/(.47+d2)+.011;
      glow*=pow(max(0.,1.-d2/(moving?15.:49.)),2.);
      glow*=smoothstep(-.48,1.42,along)*smoothstep(-2.2,1.8,reach-along);
      glow*=exp(-.032*mid)*smoothstep(.1,2.8,mid);
      float swirl=.36+1.32*vapourAt(cameraPosition+mid*beam);
      float intensity=glow*swirl;
      vec3 axis=mistAxis[i];
      float depth=moving?14.:5.6;
      float c=dot(beam,axis);
      // A narrow light shaft can be visible even when its source is behind us.
      float from=max(.0,along+min(-.6,c*depth)-1.9);
      float to=min(reach,along+max(.6,c*depth)+1.9);
      if(to>from){
        float falloff=0.;
        for(int j=0;j<6;j++){
          float sampleAt=mix(from,to,(float(j)+.5+jitter*.38)/6.);
          vec3 p=beam*sampleAt-l;
          float t=dot(p,axis);
          float w=.31+max(0.,t)*(moving?.176:.59);
          vec3 radial=p-axis*t;
          float mask=1.-smoothstep(.0,1.,dot(radial,radial)/(w*w));
          mask*=smoothstep(.0,.68,t)*(1.-smoothstep(.38*depth,depth,t));
          falloff+=mask*exp(-.031*sampleAt)/(1.+.24*t*t);
        }
        intensity+=falloff*swirl*(to-from)*(moving?.078:.026)/6.;
      }
      scattered+=mistHue[i]*bulb.w*intensity;
    }
    return scattered;
  }
#endif
`
export const attenuate = `
#ifdef USE_FOG
 {
  float reach=max(.01,length(airRay));
  vec3 beam=airRay/reach;
  #ifdef IN_CABIN
    reach*=haze;
  #endif
  #if defined(LAMBERT) || defined(MIST_SURFACE)
    float jitter=mistJitter();
    vec4 air=airColumn(beam,reach,fogDensity,jitter);
    vec3 scattered=lightInMist(beam,reach,jitter)*mix(1.,.25,mistInfo.w);
    float torchCone=smoothstep(.854,.997,-(mat3(viewMatrix)*beam).z);
    scattered+=mistInfo.z*vec3(.095,.083,.064)*torchCone*(1.-pow(air.a,3.3));
    gl_FragColor.rgb=gl_FragColor.rgb*air.a+air.rgb+scattered;
  #else
    gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,1.-exp(-reach*fogDensity*.81));
  #endif
 }
#endif
`
