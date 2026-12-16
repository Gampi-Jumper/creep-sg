import * as T from 'three'
import { fogParameters, attenuate } from './fog'
import { vec } from './utils'

// The same direction drives the lunar disc, the light and the specular highlight.
export const lunar = vec(Math.sin(0.863), Math.tan(0.402), -Math.cos(0.863)).normalize()
export function sky(scene, panorama, moon, quality) {
  panorama.wrapS = T.RepeatWrapping
  panorama.anisotropy = 2
  moon.anisotropy = 1
  scene.background = new T.Color(0x30465b)
  scene.fog = new T.FogExp2(0x344c59, 0.044)
  // Use metric distance, including at the edges of a wide FOV. A high belfry
  // stands above the thickest part of the fog, even seen from street level.
  T.ShaderChunk.fog_pars_vertex += '\n#ifdef USE_FOG\nvarying vec3 airRay;\n#endif\n'
  T.ShaderChunk.fog_vertex += '\n#ifdef USE_FOG\nairRay=mvPosition.xyz * mat3(viewMatrix);\n#endif\n'
  T.ShaderChunk.fog_pars_fragment += '\n#ifdef USE_FOG\nvarying vec3 airRay;\n#endif\n'
  T.ShaderChunk.shadowmap_pars_fragment += fogParameters
  T.ShaderChunk.fog_fragment = attenuate
  const time = { value: 0 }
  const dome = new T.Mesh(
    new T.SphereGeometry(400, 48, 24),
    new T.ShaderMaterial({
      uniforms: { cloud: { value: panorama }, disc: { value: moon }, lunar: { value: lunar }, time },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 ray;
    void main(){
      ray=position;
      vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      gl_Position=p.xyww;
    }`,
      fragmentShader: `
    #define MIST_SURFACE
    #define MIST_SKY
    #include <packing>
    ${fogParameters}
    varying vec3 ray;
    uniform vec3 lunar;
    uniform sampler2D cloud,disc;
    uniform float time,fogDensity;
    void main(){
      vec3 d=normalize(ray);
      float h=clamp(d.y,0.,1.);
      vec2 uv=vec2(atan(d.x,d.z)*.15915494+.055+time*.00069,1.-asin(h)*.63662);
      float mist=texture2D(cloud,uv).r;
      float vapour=texture2D(cloud,uv*vec2(1.0,.74)+vec2(.482-time*.00064,.18)).r;
      float wisp=smoothstep(.249,.704,mist*.89+vapour*.20);
      vec3 right=normalize(cross(lunar,vec3(0.,1.,0.)));
      vec3 up=cross(right,lunar);
      vec2 offset=vec2(dot(d,right),dot(d,up));
      float r=length(d-lunar);
      vec3 glow=vec3(.55,.819,1.);
      float veil=texture2D(cloud,uv*vec2(1.75,.57)+vec2(.31+time*.0011,.083)).r;
      float cloudDepth=.67*wisp+.33*smoothstep(.08,.63,veil);
      // Overcast above the fog bank. Light from the city fades towards the zenith.
      float horizon=exp(-2.45*h);
      vec3 drift=vec3(.00071,0.,-.0004)*time;
      vec3 cloudPoint=d*vec3(.56,.47,.56)+drift;
      float deck=texture(mistCloud,cloudPoint).r;
      float detail=texture(mistCloud,cloudPoint*3.1+drift).r;
      float billow=smoothstep(.23,.82,.72*deck+.28*detail);
      vec3 col=vec3(.002,.005,.009)+vec3(.049,.081,.097)*horizon;
      col+=vec3(.033,.051,.066)*(.16+.84*cloudDepth)*(.13+1.48*billow);
      float halo=.199*exp(-r*4.35)+.74*exp(-r*16.)+.6*exp(-r*37.);
      float jitter=mistJitter();
      vec4 air=airColumn(d,96.,fogDensity,jitter);
      col+=glow*halo*(1.31+1.92*cloudDepth);
      float radius=.047;
      vec2 st=vec2(.497,.546)+offset*vec2(.143,-.216)/radius;
      float moonTerrain=texture2D(disc,st).r;
      float edge=1.-smoothstep(radius-.0013,radius+.00052,r);
      vec3 craters=(.264+moonTerrain*1.74)*vec3(.87,.961,1.);
      col=mix(col,(craters+glow*(.11+.15*cloudDepth))*2.36,edge);
      col*=1.-smoothstep(.35,.98,wisp)*.20*smoothstep(.025,.12,r);
      col=col*air.a+air.rgb+lightInMist(d,96.,jitter);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`,
    }),
  )
  dome.material.userData.nightSky = true
  dome.frustumCulled = false
  // Draw only uncovered sky pixels after the opaque skyline.
  dome.renderOrder = 500
  scene.add(dome)
  const key = new T.DirectionalLight(0xb2d9f3, 0.57)
  const bounce = new T.HemisphereLight(0x81a7b9, 0x424b53, 0.156)
  const skyLight = new T.DirectionalLight(0x94bfcf, 0.071)
  skyLight.position.set(-2, 5, 1)
  scene.add(key, key.target, bounce, skyLight)
  key.castShadow = true
  const skyUniforms = dome.material.uniforms
  skyUniforms.skyShadowMatrix = { value: key.shadow.matrix }
  skyUniforms.skyShadowMap = { value: null }
  skyUniforms.fogDensity = { value: scene.fog.density }
  dome.onBeforeRender = () => {
    skyUniforms.skyShadowMap.value = key.shadow.map?.texture
    skyUniforms.fogDensity.value = scene.fog.density
  }
  const shadows = () => {
    const n = quality.value === 'fast' ? 1024 : quality.value === 'ultra' ? 4096 : 2048
    if (key.shadow.mapSize.x !== n) {
      key.shadow.map?.dispose()
      key.shadow.map = null
      key.shadow.mapSize.set(n, n)
    }
  }
  shadows()
  quality.addEventListener('change', shadows)
  Object.assign(key.shadow.camera, { left: -64, right: 64, top: 64, bottom: -64, near: 2, far: 540 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias = 0.042
  key.shadow.bias = -0.00008
  const lamp = new T.SpotLight(0xffe6b9, 0, 31, 0.49, 0.68, 1.68)
  scene.add(lamp, lamp.target)
  return (player, camera, t) => {
    time.value = t
    const rotation = key.shadow.camera.quaternion
    const focus = player.p.clone().applyQuaternion(rotation.clone().invert())
    const step = 128 / key.shadow.mapSize.x
    focus
      .multiplyScalar(1 / step)
      .round()
      .multiplyScalar(step)
      .applyQuaternion(rotation)
    key.target.position.copy(focus)
    key.position.copy(focus).addScaledVector(lunar, 261)
    const axis = camera.getWorldDirection(vec())
    lamp.position
      .copy(player.p)
      .add(vec(0, 1.39, 0))
      .addScaledVector(axis, 0.38)
    lamp.target.position.copy(lamp.position).addScaledVector(axis, 10)
    lamp.intensity = player.lamp ? 47 : 0
  }
}
