import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { vec } from './utils'
import { lunar } from './sky'

// One live oblique reflection of the street for all the irregular puddle patches.
// A horizontal plane follows the local ground. The cobblestones still retain
// their own measured slopes, colour and normals in the main pass.
export function waterPass(renderer, scene, land, quality) {
  const plane = new Reflector(new T.PlaneGeometry(1, 1), {
    textureWidth: 512,
    textureHeight: 320,
    multisample: 0,
    clipBias: 0.0001,
  })
  const rt = plane.getRenderTarget()
  plane.rotation.x = -Math.PI / 2
  if (!renderer.extensions.has('EXT_color_buffer_float')) rt.texture.type = T.UnsignedByteType
  rt.texture.generateMipmaps = true
  rt.texture.minFilter = T.LinearMipmapLinearFilter
  const vp = new T.Matrix4()
  const values = (land.material.userData.water = {
    trainAxes: { value: Array.from({ length: 14 }, () => new T.Vector2(1e5, 1e5)) },
    impact: { value: vec(0, 0, -10) },
    mirrored: { value: rt.texture },
    mirrorVP: { value: vp },
    surfaceY: { value: 0 },
    rainTime: { value: 0 },
    lunar: { value: lunar },
  })
  const forward = vec()
  let surface,
    previous = vec(1e5, 0, 0)
  const reflect = (camera, t, dt) => {
    const size = quality.value === 'fast' ? 656 : quality.value === 'high' ? 1184 : 1664
    const w = Math.round(size * Math.min(1, camera.aspect)),
      h = Math.round(w / camera.aspect)
    if (w > 0 && h > 0 && (rt.width !== w || rt.height !== h)) rt.setSize(w, h)
    const p = camera.position
    camera.getWorldDirection(forward)
    const y = land.ground(p.x, p.z),
      there = land.ground(p.x + forward.x * 3.4, p.z + forward.z * 3.4)
    const target = land.district.reflection(p.x,p.z) ?? Math.min(p.y - 0.19, 0.35 * y + 0.65 * there)
    surface =
      previous.distanceToSquared(p) > 9
        ? target
        : T.MathUtils.lerp(surface, target, 1 - Math.exp(-dt * 14))
    surface = Math.min(p.y - 0.18, surface)
    previous.copy(p)
    plane.position.set(p.x, surface, p.z)
    plane.updateMatrixWorld()
    values.surfaceY.value = surface
    values.rainTime.value = t
    if (forward.y > 0.83) return
    land.material.visible = false
    try {
      plane.onBeforeRender(renderer, scene, camera)
      vp.multiplyMatrices(plane.camera.projectionMatrix, plane.camera.matrixWorldInverse)
    } finally {
      land.material.visible = true
      renderer.setRenderTarget(null)
    }
  }
  reflect.trains = (visible) => {
    for (let side = 0; side < 2; side++) {
      const points = visible[side]?.points
      for (let j = 0; j < 7; j++) {
        const axis = values.trainAxes.value[side * 7 + j]
        if (points) axis.set(points[j].x, points[j].z)
        else axis.set(1e5, 1e5)
      }
    }
  }
  reflect.impact = (p, t) => values.impact.value.set(p.x, p.z, t)
  return reflect
}
export const wetPrelude = `
  uniform sampler2D mirrored;
  uniform mat4 mirrorVP;
  uniform float rainTime,surfaceY;
  uniform vec3 lunar,impact;
  uniform vec2 trainAxes[14];
  float hash21(vec2 p) {
    vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));
    a+=dot(a,a.yzx+19.19);
    return fract((a.x+a.y)*a.z);
  }
  float fieldNoise(vec2 uv){
    vec2 i=floor(uv),f=fract(uv);
    f=f*f*(3.-2.*f);
    return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+1.),f.x),f.y);
  }
  // Randomised impact points. Keep the expanding rings inside each cell.
  vec2 disturbance(vec2 point, float t){
    vec2 id=floor(point);
    float seed=hash21(id+2.);
    float cycle=t*(.78+.51*seed)+seed*3.;
    float age=fract(cycle);
    vec2 center=.28+.44*vec2(hash21(id+floor(cycle)),hash21(id.yx+23.+floor(cycle)));
    vec2 v=fract(point)-center;
    float d=length(v);
    float phase=d-age*.285;
    float ripple=cos(phase*189.)*exp(-abs(phase)*36.)*smoothstep(.0,.075,age)*(1.-age);
    return v/max(d,.001)*ripple*smoothstep(.19,.61,hash21(id+floor(cycle)*.753));
  }
`
export const wetGround = `
  // Puddle outlines have a low-frequency basin and a stone-scale waterline.
  vec3 pos=cameraPosition-vViewPosition*mat3(viewMatrix);
  vec3 toEye=normalize(cameraPosition-pos);
  float dist=length(vViewPosition);
  vec2 wetPos=raw*vec2(.52,.66)+vec2(35.11,8.981);
  float low=fieldNoise(wetPos*.68)*.63+fieldNoise(wetPos*1.66)*.26+fieldNoise(wetPos*4.76)*.11;
  vec2 nrm=micro;
  low+=.073*channel+.061*wallRun-.051*foot-.089*asphalt-.122*curb;
  // Recessed areas stay damp but sheltered from direct rainfall.
  vec2 bohlRoof=mat2(.9971,.0762,-.0762,.9971)*(world-vec2(18.4,-245.2));
  float covered=min(16.1-abs(bohlRoof.x),min(bohlRoof.y+3.8,3.79-.0128*bohlRoof.x*bohlRoof.x-bohlRoof.y));
  if(world.x< -350.){
    vec2 a=abs(uvStation-vec2(-2.5,-2.7));
    covered=min(94.5-a.x,19.3-a.y);
    a=abs(uvStation-vec2(-13.5,-33.8));
    covered=max(covered,min(79.5-a.x,4.1-a.y));
    a=abs(uvStation-vec2(78.1,32.45));
    covered=max(covered,min(11.3-a.x,13.15-a.y));
    a=abs(uvStation-vec2(43.4,60.45));
    covered=max(covered,min(21.4-a.x,3.916-a.y));
    a=abs(uvStation-vec2(105.,60.65));
    covered=max(covered,min(12.6-a.x,3.85-a.y));
  }
  low-=.48*smoothstep(-.45,1.05,covered);
  low-=region*(.046+.038*asphalt);
  float grit=dot(nrm,nrm);
  low+=.081*(fieldNoise(wetPos*14.)-.5)+.13*grit-.145*(paver.r-.17);
  low+=.25*(1.-smoothstep(.41,1.13,distance(world,vec2(-39.02,13.43))));
  float slope=1.-smoothstep(.067,.24,length((vNormal*mat3(viewMatrix)).xz));
  float solid=mix(max(1.-veg,impervious),pow(1.-piazza.g,4.),mask);
  float stoneMask=clamp(solid,0.,1.)*(1.-smoothstep(32.,108.,dist));
  stoneMask=max(stoneMask,pond);
  float water=smoothstep(.529,.547,low)*max(slope,.47*channel)*stoneMask*(1.-.92*curb)*(1.-paint*.94);
  water=max(water,pond);
  float damp=smoothstep(.28,.58,low);
  if(stoneMask>.004){
    vec2 rings=disturbance(world*2.02,rainTime*1.33)+disturbance(world.yx*1.47+.611,rainTime*1.15).yx;
    float age=rainTime-impact.z;
    vec2 dr=world-impact.xy;
    float radius=length(dr);
    float pulse=radius-age*.78;
    rings+=dr/max(.001,radius)*1.72*cos(pulse*153.)*exp(-abs(pulse)*27.)*(1.-smoothstep(.0,.72,age));
    rings*=1.-smoothstep(5.,17.,dist);
    vec2 flow=texture2D(stoneN,world*.238+vec2(.013,.011)*rainTime).rg*2.-1.;
    vec2 scatter=(nrm*.116+flow*.025)*(1.-.96*water)+water*(.022*rings+.008*flow);
    vec2 waves=texture2D(stoneN,world*.086+vec2(.009,-.015)*rainTime).rg*2.-1.;
    scatter=mix(scatter,waves*.012+flow*.006+rings*.033,pond);
    vec4 ref=mirrorVP*vec4(pos.x,surfaceY,pos.z,1.);
    vec2 uv=ref.xy/max(.0001,ref.w)*.5+.5;
    float visible=1.-smoothstep(.466,.51,max(abs(uv.x-.5),abs(uv.y-.5)));
    uv=clamp(uv+scatter,vec2(.002),vec2(.998));
    float blur=mix(2.6+.74*grit,.71,water);
    vec3 reflected=textureLod(mirrored,uv,blur).rgb;
    vec3 skyTint=vec3(.044,.077,.121)*(.58+.4*damp);
    reflected=mix(skyTint,reflected,visible);
    float f=1.-clamp(abs(toEye.y),.0,1.);
    float fresnel=.125+.74*pow(f,3.7);
    float reflectivity=mix(.12+.254*damp,.96,water);
    // Separate small-scale highlights on damp rounded stone from the smoother water.
    vec3 N=normalize(vec3(scatter.x*6.,1.,scatter.y*6.));
    vec3 R=reflect(-toEye,N);
    float moon=pow(max(dot(R,lunar),0.),265.);
    vec3 spec=vec3(0.);
    #if NUM_POINT_LIGHTS > 0
      for(int i=0;i<NUM_POINT_LIGHTS;i++){
        vec3 ray=pointLights[i].position+vViewPosition;
        float range=length(ray);
        vec3 dir=normalize(ray)*mat3(viewMatrix);
        float specular=pow(max(.0,dot(dir,R)),mix(46.,390.,water));
        float fade=1.-smoothstep(.65,1.,range/max(pointLights[i].distance,.1));
        spec+=specular*pointLights[i].color*fade/(1.+range*range);
      }
    #endif
    vec3 wet=outgoingLight*(.93-.269*damp-.35*water);
    wet+=paint*vec3(.145,.094,.004)*(.7+.47*weathering);
    wet+=reflected*(fresnel*reflectivity+water*.097);
    wet+=min(vec3(1.5),spec)*mix(.69,.51,water)*(.44+.56*damp);
    wet+=(1.-water)*vec3(.036,.068,.103)*pow(max(R.y,0.),2.)*(.055+.75*damp);
    wet+=moon*vec3(.16,.28,.42)*water*visible*smoothstep(.025,.27,reflected.b);
    wet+=vec3(.034,.055,.075)*length(rings)*water;
    wet=mix(wet,vec3(.009,.031,.041)+reflected*(.37+.62*fresnel)
         +min(spec,vec3(.85))*.52+vec3(.046,.083,.107)*length(rings),pond);
    outgoingLight=mix(outgoingLight,wet,stoneMask);
  }
  // Soft contact beneath each section follows the track's grade and bends.
  float railD=4.;
  for(int k=0;k<14;k+=7){
    if(distance(pos.xz,trainAxes[k+3])>30.)continue;
    for(int j=0;j<6;j++){
      vec2 a=trainAxes[k+j],delta=trainAxes[k+j+1]-a;
      vec2 v=pos.xz-a;
      vec2 nearest=v-delta*clamp(dot(v,delta)/dot(delta,delta),0.,1.);
      railD=min(railD,dot(nearest,nearest));
    }
  }
  outgoingLight*=.26+.74*smoothstep(.68,2.38,railD);
`
