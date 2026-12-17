import { courts } from './venuePlan.js'
import {portalGrade} from './ruckhalde.js'
import { bed } from './railBed'
import { local } from './hub'
import * as T from 'three'
import { clamp, mix } from './utils'
import { paths } from '../assets/streetplan.json'

// AV land cover sampled every 25 cm. The first two channels are signed distances
// to road and sidewalk edges. The last two are finish and drainage alignment.
export function streetField(data, base) {
  const bytes = new Uint8Array(data)
  const routes = new T.DataTexture(bytes, 4096, 3072, T.RGBAFormat)
  routes.minFilter = routes.magFilter = T.LinearFilter
  routes.needsUpdate = true
  function read(x, z, k) {
    const u = (x + 704) * 4 - 0.5,
      v = (z + 384) * 4 - 0.5
    if (u < 0 || u >= 4095 || v < 0 || v >= 3071) return k === 3 ? 255 : 0
    const a = Math.floor(u),
      b = Math.floor(v),
      i = (a + b * 4096) * 4 + k
    return mix(mix(bytes[i], bytes[i + 4], u - a), mix(bytes[i + 16384], bytes[i + 16388], u - a), v - b)
  }
  const smooth = T.MathUtils.smoothstep
  const surface = (x, z) => {
    let h = base(x, z)
    if (x < -370 && x > -665) {
      const { u, v } = local(x, z)
      if (Math.abs(u) < 100 && v < 16 && v > -39) {
        const edge = Math.min(99 - Math.abs(u), v + 39, 16 - v, Math.max(65 - u, v + 29.98))
        const platform = Math.max(
          3.625 - Math.abs(v + 3.84),
          3.63 - Math.abs(v + 18.8),
          3.74 - Math.abs(v + 33.8),
          v - 7.46,
        )
        h = mix(h, 19.39 + 0.62 * smooth(platform, -0.24, 0.24) + u * 0.0005, smooth(edge, 0, 3))
      }
    }
    if (x < -704 || x >= 320 || Math.abs(z) > 383) return h
    const step = read(x, z, 1)
    if (step > 102)
      return h + smooth(step, 112, 144) * (read(x, z, 2) > 115 && read(x, z, 2) < 185 ? 0.027 : 0.083)
    const edge = read(x, z, 0)
    if (edge < 128) return h
    const d = read(x, z, 3)
    return h + 0.046 * smooth(edge, 130, 220) - 0.031 * (1 - smooth(d, 0, 32))
  }
  const entries = Object.entries(paths)
  function street(x, z) {
    let name = null,
      best = 49
    for (const [label, list] of entries) {
      for (let i = 1; i < list.length; i++) {
        const [a, b] = list[i - 1],
          dx = list[i][0] - a,
          dz = list[i][1] - b
        const s = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz), 0, 1)
        const d = (x - a - s * dx) ** 2 + (z - b - s * dz) ** 2
        if (d < best) {
          best = d
          name = label
        }
      }
    }
    return name
  }
  const ground = (x, z) => portalGrade(x,z,bed(x, z, surface(x, z)))
  return { routes, ground, base, read, street }
}
const courtGLSL = courts.map(({ x, z, c, s, halfWidth, halfDepth }) => `{
    vec2 offset = world - vec2(${x}, ${z});
    vec2 edge = abs(mat2(${c}, ${s}, ${-s}, ${c}) * offset) - vec2(${halfWidth}, ${halfDepth});
    forecourt = max(forecourt, 1. - smoothstep(-.025, .025, max(edge.x, edge.y)));
  }`).join('\n')

export const roadGLSL = `
  vec2 surveyUV=(world+vec2(704.,384.))/vec2(1024.,768.);
  vec4 way=texture2D(routes,surveyUV)*255.;
  float zone=1.-smoothstep(.486,.499,max(abs(surveyUV.x-.5),abs(surveyUV.y-.5)));
  float lane=(way.r-128.)/24.;
  float margin=(way.g-128.)/60.;
  float foot=smoothstep(-.028,.028,margin)*zone;
  float street=smoothstep(-.032,.032,lane)*zone;
  float pedestrian=1.-smoothstep(166.,211.,way.b);
  float courtyard=zone*(1.-foot)*(1.-street)*smoothstep(30.,57.,way.b);
  float path=pedestrian*street;
  float asphalt=street*(1.-pedestrian);
  float gutter=way.a/64.;
  // Analytic centre groove in the most closely viewed part of Schmiedgasse.
  if(world.x> -52.&&world.x< -19.&&world.y> -2.&&world.y<30.){
    vec2 a=world-vec2(-42.,16.);
    vec2 b=world-vec2(-32.,8.3);
    float d=world.x< -42.?abs(dot(a,vec2(.755689,.654931))):world.x< -32.?abs(dot(a,vec2(.610079,.792341))):abs(dot(b,vec2(.524098,.851658)));
    gutter=mix(gutter,d,smoothstep(.0,1.7,min(world.x+52.,-19.-world.x)));
  }
  float nearStreet=zone*(1.-smoothstep(66.,154.,length(vViewPosition)));
  float channel=(1.-smoothstep(.145,.179,gutter))*path*nearStreet;
  float ribbon=path*nearStreet*(1.-smoothstep(.039,.062,abs(lane-1.08)));
  float curb=(1.-smoothstep(.003,.042,abs(margin-.104)-.089))*zone;
  float wallRun=(1.-smoothstep(.234,.272,lane))*street;
  float outer=zone*(1.-smoothstep(.02,.067,abs(lane-.333)));
  // The principal stone courses turn with the historic street blocks.
  vec2 streetAxis=vec2(.831,-.556);
  if(world.x < -85. && world.y>66.)streetAxis=vec2(.43,.903);
  if(world.x> -34. && world.y>20.)streetAxis=vec2(.51,-.86);
  if(world.y< -28. && world.x>0.)streetAxis=vec2(.291,.957);
  if(world.y< -52. && world.x>30.)streetAxis=vec2(.978,.207);
  vec2 course=mat2(streetAxis.x,-streetAxis.y,streetAxis.y,streetAxis.x)*world;
  float fade=1.-smoothstep(14.,45.,length(vViewPosition));
  vec2 blocks=course*vec2(6.82,8.15);
  blocks.x+=floor(blocks.y)*.5;
  vec2 id=floor(blocks);
  vec2 block=fract(blocks)-.5;
  float tint=hash21(id);
  float grain=texture2D(stone,course*.53).r;
  float rough=clamp(grain*2.6,.03,1.);
  vec2 borders=abs(block)+.033*(rough-.56)+.019*vec2(tint,fract(tint*24.));
  float joint=smoothstep(.436,.491,max(borders.x,borders.y));
  vec2 groove=smoothstep(vec2(.36),vec2(.473),borders)*sign(block)*(1.-joint*.87);
  vec2 gravelUV=world*.274;
  vec3 tar=texture2D(asphaltTex,gravelUV).rgb;
  float chip=texture2D(asphaltTex,world*.91).r;
  vec2 tarN=texture2D(asphaltN,gravelUV).xy*2.-1.;
  float rainSlot=1.-smoothstep(.011,.028,gutter);
  float weathering=fieldNoise(world*1.78);
  vec3 granite=vec3(.205,.194,.184)*(.73+.6*worn+.47*rough);
  granite*=mix(1.,(.69+.62*tint)*(.998-.67*joint),fade);
  granite*=vec3(.98,1.,1.035)+.134*(hash21(id+671.)-.5)*fade;
  vec3 roadFinish=mix(stoneColor,granite,.794);
  roadFinish*=.82+.30*weathering;
  float cut=1.-smoothstep(.008,.017,abs(fract((course.x+course.y*.19)*2.48)-.5));
  float lip=1.-smoothstep(.008,.026,abs(gutter-.14));
  vec3 gully=vec3(.26,.259,.242)*(.74+.52*rough)*(.92-.75*rainSlot-.55*lip-.45*cut);
  roadFinish=mix(roadFinish,gully,channel);
  roadFinish=mix(roadFinish,vec3(.329,.319,.302)*(.71+.64*rough)*(1.-.54*cut),.83*ribbon);
  vec3 blacktop=(vec3(.031,.034,.037)+tar*.83)*(.79+.83*chip)*(.76+.48*weathering);
  // Reconstruct zebra crossings at surveyed street junctions. Paint shares the
  // asphalt's micro-normal and can be covered by standing water.
  float paint=0.;
  if(asphalt>.002){
    float stripes=0.;
    vec2 upper=world-vec2(-180.55,21.3);
    vec2 first=mat2(.993,.117,-.117,.993)*upper;
    vec2 second=mat2(.57,-.82,.82,.57)*(world-vec2(-196.6,15.2));
    vec2 third=mat2(.961,-.277,.277,.961)*(world-vec2(-166.4,-96.));
    vec2 fourth=mat2(.88,.475,-.475,.88)*(world-vec2(-188.,-184.));
    vec2 fifth=mat2(.55,-.835,.835,.55)*(world-vec2(-222.8,40.4));
    for(int i=0;i<5;i++){
       vec2 p=i==0?first:i==1?second:i==2?third:i==3?fourth:fifth;
       float width=i==0?4.03:i==2?6.2:5.1;
       float band=1.-smoothstep(.239,.269,abs(fract(p.x)-.5));
       stripes=max(stripes,band*(1.-smoothstep(1.78,1.818,abs(p.y)))*(1.-smoothstep(width,width+.04,abs(p.x))));
    }
    vec2 bohl=mat2(.97,.243,-.243,.97)*(world-vec2(-37.15,-249.1));
    stripes=max(stripes,(1.-smoothstep(.23,.26,abs(fract(bohl.y)-.5)))*(1.-smoothstep(3.,3.07,abs(bohl.x)))*(1.-smoothstep(6.18,6.24,abs(bohl.y))));
    float dash=1.-smoothstep(.046,.081,abs(gutter-.03));
    if(world.y>25.&&world.y<173.&&abs(world.x+164.)<34.){
      float a=world.y-25.;
      float center=-179.66+.096*a+.0012*a*a;
      dash=1.-smoothstep(.068,.094,abs(world.x-center));
    }
    if(world.y<8.&&world.y> -90.&&abs(world.x+180.)<24.){
      float a=world.y-4.;
      float center=-183.-.019*a+.00199*a*a;
      dash=1.-smoothstep(.066,.088,abs(world.x-center));
    }
    dash*=smoothstep(.45,.46,fract((world.y+.113*world.x)/6.))*smoothstep(2.6,3.4,lane);
    float ageing=clamp(.59+1.42*chip-.19*weathering,.2,.96)*nearStreet;
    blacktop=mix(blacktop,vec3(.69,.686,.592),dash*ageing);
    paint=stripes*ageing*asphalt;
    blacktop=mix(blacktop,vec3(1.,.643,.036),stripes*ageing);
  }
  vec3 slab=vec3(.241,.237,.23)*(.66+.47*rough+.64*grain);
  vec2 tile=fract(course*vec2(1.37,2.74));
  float tileSeam=smoothstep(.482,.499,max(abs(tile.x-.5),abs(tile.y-.5)))*fade;
  vec3 trottoir=mix(blacktop*1.33,slab*(.93-.68*tileSeam),.44+.54*pedestrian);
  // Coarser blocks and a dark wet joint at the kerb.
  vec3 surface=mix(roadFinish,blacktop,asphalt);
  surface=mix(surface,gully*(.81-.33*outer),wallRun*.72);
  surface=mix(surface,trottoir,foot);
  surface=mix(surface,slab,curb);
  float ribbonEdge=1.-smoothstep(.008,.028,abs(margin-.214));
  surface*=1.-.31*ribbonEdge*foot;
  vec2 micro=(texture2D(stoneN,stones).xy*2.-1.);
  micro=mix(micro,micro*.6+groove*.265*fade,path*(1.-channel));
  micro=mix(micro,tarN*.49,clamp(asphalt+.6*foot,0.,1.));
  micro*=1.-.5*channel;
  float impervious=clamp(street+foot,0.,1.);
  veg=mix(veg,1.-smoothstep(26.,63.,way.b),zone*(1.-impervious));
  pavement=mix(pavement,stoneColor*.84,courtyard*.54);
  pavement=mix(pavement,grassColor,zone*veg);
  pavement=mix(pavement,surface,impervious);
  if(abs(uvStation.x)<103. && uvStation.y> -40. && uvStation.y<16.){
   float v=uvStation.y;
   float dist=min(min(abs(v+3.84)-3.62,abs(v+18.8)-3.63),min(abs(v+33.8)-3.74,7.46-v));
   float apron=(1.-smoothstep(91.,103.,abs(uvStation.x)))*smoothstep(-40.,-37.,v)*(1.-smoothstep(12.,16.,v));
   float sleeper=smoothstep(.29,.35,abs(fract(uvStation.x*1.62)-.5));
   vec3 ballast=vec3(.061,.059,.057)*(.41+1.22*chip+.88*rough);
   vec3 ties=mix(ballast,vec3(.156,.151,.147)*(.49+.72*rough),sleeper);
   vec3 stoneApron=mix(slab*.72,vec3(.464,.452,.401),smoothstep(-.41,-.32,dist));
   pavement=mix(pavement,mix(stoneApron,ties,smoothstep(.0,.11,dist)),apron);
  }
  // Outside the core, sample the moving land-cover window in world space.
  float pond=0.;
  vec2 cityUV=(world-networkOrigin)*(3./1024.)+.5;
  float region=(1.-zone)*(1.-smoothstep(.30,.49,max(abs(cityUV.x-.5),abs(cityUV.y-.5))));
  if(region>.001){
    vec2 stepUV=vec2(1.14/1024.,0.);
    vec4 net=texture2D(networkMap,cityUV);
    vec3 av=(texture2D(networkMap,cityUV+stepUV).rgb+texture2D(networkMap,cityUV-stepUV).rgb
            +texture2D(networkMap,cityUV+stepUV.yx).rgb+texture2D(networkMap,cityUV-stepUV.yx).rgb+net.rgb*1.6
            +.57*(texture2D(networkMap,cityUV+stepUV.xx).rgb+texture2D(networkMap,cityUV-stepUV.xx).rgb
            +texture2D(networkMap,cityUV+vec2(stepUV.x,-stepUV.x)).rgb
            +texture2D(networkMap,cityUV+vec2(-stepUV.x,stepUV.x)).rgb))/7.88;
    float road=smoothstep(.45,.55,av.r);
    float walk=smoothstep(.39,.61,av.g);
    float hard=smoothstep(.12,.21,av.b);
    float ballast=smoothstep(.48,.56,av.b);
    float stream=smoothstep(.80,.89,av.b);
    float edgeLine=1.-smoothstep(.048,.136,abs(av.r-.5));
    float kerb=edgeLine*smoothstep(.11,.24,av.g);
    float seam=1.-smoothstep(.018,.05,abs(av.r-.73));
    float stripes=smoothstep(.43,.66,net.a)*road*fade;
    // Repaired asphalt, water along the gutter, chipped granite and mortar.
    // Keep all patterns anchored in LV95 when the local texture recentres.
    vec2 repairUV=mat2(.917,.399,-.399,.917)*world*vec2(.32,.53);
    float patchID=hash21(floor(repairUV));
    vec2 repairEdge=abs(fract(repairUV)-.5);
    float cutEdge=max(repairEdge.x,repairEdge.y)+.035*(weathering-.5);
    float repair=step(.875,patchID)*(1.-smoothstep(.422,.45,cutEdge));
    float tarSeal=repair*smoothstep(.392,.418,cutEdge);
    float drainage=smoothstep(.54,.72,av.r)*(1.-smoothstep(.86,.99,av.r))*smoothstep(.035,.15,av.g);
    vec3 tarRoad=blacktop*(.84+chip*.35-.44*seam-.21*edgeLine-.13*repair-.3*tarSeal*fade);
    stripes*=.71+.29*smoothstep(.01,.16,chip+.07*weathering);
    tarRoad*=1.-.2*drainage;
    tarRoad=mix(tarRoad,vec3(.71,.683,.592)*(.6+.65*chip),stripes);
    vec3 walkStone=slab*(1.06-.49*tileSeam)*(.77+.4*weathering);
    vec3 hardstand=mix(stoneColor*.61,slab,.49);
    hardstand=mix(hardstand,vec3(.123,.108,.1)*(.45+2.05*chip),ballast);
    vec3 outerSurface=mix(grassColor*(.66+.54*weathering),hardstand,hard);
    outerSurface=mix(outerSurface,walkStone,walk);
    outerSurface=mix(outerSurface,tarRoad,road);
    vec2 jointUV=abs(fract(world*.91)-.5);
    float stoneCut=smoothstep(.471,.496,max(jointUV.x,jointUV.y))*fade;
    outerSurface=mix(outerSurface,slab*(1.39-.71*stoneCut)*(.89+chip*.61),kerb);
    // Alpha 1/3 marks building footprints, higher values on roads are paint.
    vec2 reach=vec2(2.7/1024.,0.);
    float shade=texture2D(networkMap,cityUV+reach).a+texture2D(networkMap,cityUV-reach).a
               +texture2D(networkMap,cityUV+reach.yx).a+texture2D(networkMap,cityUV-reach.yx).a;
    outerSurface*=1.-(1.-road)*clamp(.66*net.a+.24*shade,0.,.46);
    outerSurface=mix(outerSurface,vec3(.034,.074,.084),stream);
    pavement=mix(pavement,outerSurface,region);
    veg=mix(veg,1.-hard,region);
    impervious=mix(impervious,hard,region);
    asphalt=mix(asphalt,road,region);
    curb=mix(curb,kerb,region);
    paint=mix(paint,stripes,region);
    micro=mix(micro,tarN*.48,region*hard);
    pond=stream*region;
  }
  pavement=mix(pavement,vec3(.036,.085,.095),pond);
  float landing=smoothstep(.08,.82,vApron);
  pavement=mix(pavement,blacktop,landing*(1.-asphalt));
  asphalt=max(asphalt,landing);
  impervious=max(impervious,landing);
  pond*=1.-landing;
  veg*=1.-landing;
  float forecourt=0.;
  ${courtGLSL}
  forecourt*=1.-asphalt;
  pavement=mix(pavement,slab*(.94-.46*tileSeam)*(.71+weathering*.43),forecourt);
  veg*=1.-forecourt;
  impervious=max(impervious,forecourt);
  mask*=1.-impervious*(1.-piazza.g);
`
