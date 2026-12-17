import * as T from 'three'
import { matte, photo } from './utils'

// All districts share the same textures. Linear colour values are lit only after
// resolving the measured roof colour, plaster, stone, windows and indirect shade.
export async function cityMaterial() {
  const [walls, tiles, tileN, plaster, entries] = await Promise.all([
    photo('facades'),
    photo('tiles', true),
    photo('tileDetail', true, true),
    photo('render', true),
    photo('doors'),
  ])
  const mat = matte(0xffffff, { side: T.DoubleSide, vertexColors: true, map: walls })
  mat.shadowSide = T.DoubleSide
  mat.onBeforeCompile = (s) => {
    const data = {
      entries,
      tiles,
      tileN,
      plaster,
      skyMask: mat.userData.skyMask,
      ortho: mat.userData.ortho,
    }
    for (const [k, value] of Object.entries(data)) s.uniforms[k] = { value }
    const link = 'varying vec3 vTrim; varying float vStyle; varying vec3 vCoord;\n'
    s.vertexShader =
      link +
      'attribute vec3 trim; attribute float swatch;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vStyle=swatch; vCoord=position; vTrim=trim;',
      )
    s.fragmentShader =
      link +
      `
      uniform sampler2D entries,tiles,tileN,plaster,skyMask,ortho;
      float hashWindow(vec2 p) {
        vec3 a=fract(p.xyx*vec3(.123,.476,.137));
        a+=dot(a,a.yzx+19.1);
        return fract((a.x+a.y)*a.z);
      }
      float paneMask(vec2 uv,vec2 dimensions,float edge){
        vec2 field=smoothstep(-edge,edge,dimensions-abs(uv));
        return field.x*field.y;
      }
      float lumin(vec3 col){return dot(col,vec3(.25,.6,.15));}
      ` +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        float type=floor(vStyle+.5);
        vec2 local=(vCoord.xz+vec2(1000.,500.))/vec2(1600.,1200.);
        float center=1.-smoothstep(.48,.50,max(abs(local.x-.5),abs(local.y-.5)));
        vec2 uv=vec2(vMapUv.x,-vMapUv.y);
        vec2 gx=dFdx(uv),gy=dFdy(uv);
        vec3 surf;
        vec3 glow=vec3(0.);
        float glassWet=0.;
        vec3 rough=texture2D(plaster,uv*.87).rgb;
        vec2 relief=vec2(0.);
        if(type>=14.){
          // Independent material treatments for the measured school, brick
          // roundhouse and exposed concrete stage tower. No apartment atlas.
          vec2 wallUV=vec2(uv.x*6.,vCoord.y);
          vec2 form=fract(wallUV*vec2(.41,.84));
          float joint=1.-smoothstep(.004,.019,min(form.x,form.y));
          float patina=texture2D(plaster,wallUV*vec2(.59,.064)).r;
          surf=vec3(.43,.429,.407)*(.56+rough.r*.83+patina*.48)*(1.-joint*.42);
          if(type==14.){
            vec2 pane=fract(vec2(uv.x*4.,(vCoord.y-104.96)/3.12));
            float band=smoothstep(.19,.21,pane.y)*(1.-smoothstep(.83,.845,pane.y));
            float metal=1.-smoothstep(.016,.044,abs(pane.x-.5));
            surf=mix(surf,vec3(.039,.064,.076)*(.68+patina),band);
            surf=mix(surf,vec3(.13,.15,.16),metal*band);
            glassWet=band*(1.-metal);
          }else if(type==15.){
            vec2 bond=wallUV*vec2(3.55,12.);
            bond.x+=.5*mod(floor(bond.y),2.);
            vec2 f=fract(bond);
            float mortar=1.-smoothstep(.015,.086,min(f.x,f.y));
            surf=vec3(.40,.162,.085)*(.42+rough.r+.49*hashWindow(floor(bond)));
            surf=mix(surf,vec3(.254,.217,.186),mortar*.76);
          }else{
            float ties=length(abs(form-.5)-vec2(.38,.29));
            surf*=.67+.33*smoothstep(.006,.019,ties);
          }
          surf*=.55+.45*smoothstep(.03,1.9,vTrim.x);
        }else if(type>=8.){
          vec3 original=texture2D(ortho,local).rgb;
          float tone=clamp(lumin(original)*2.4+.54,.64,1.42);
          if(type==12.){
            surf=vec3(.27,.266,.248)*(.41+1.55*rough.r);
            surf=mix(surf,original,.49*center);
          }else if(type==13.){
            surf=vec3(.086,.194,.16)*(.57+2.*rough.r);
          }else{
            vec3 tile=texture2D(tiles,uv).rgb;
            float light=lumin(tile);
            surf=mix(tile,vec3(light),.08)*vec3(1.01,.584,.52);
            if(type==9.)surf=vec3(.563,.632,.694)*light;
            if(type==11.){
              vec2 row=floor(uv*24.);
              float mot=mod(abs(mod(row.x,8.)-4.)+abs(mod(row.y,8.)-4.),6.);
              surf=mot<1.?vec3(.71,.52,.185):mot<2.?vec3(.49,.59,.66):vec3(.12,.22,.24);
              surf*=.44+1.42*light;
            }
            surf*=.81+.61*rough.r;
            surf*=mix(1.,tone,center*.83);
            relief=(texture2D(tileN,uv).rg*2.-1.)*vec2(.62,-.62);
          }
        }else{
          float sky=texture2D(skyMask,local).r;
          float room=mix(1.,sky,center*max(.08,1.-max(vTrim.x,0.)*.06));
          float streaks=texture2D(plaster,vec2(uv.x*3.32,uv.y*.31)).r;
          float weather=.714+.484*rough.r+.36*streaks;
          vec2 cell=fract(uv*2.);
          float paint=type==6.?0.:type==7.?1.:type;
          vec2 quadrant=vec2(mod(paint,2.),floor(paint*.5));
          vec2 crop=fract(uv);
          if(type==0.)crop+=vec2(.0,-.012);
          crop=clamp((crop-.5)*vec2(1.05,1.057)+.5,.0,1.);
          vec2 tex=(quadrant+.009+.982*crop)*.5;
          vec3 sampleColor=textureGrad(map,tex,gx*.49,gy*.49).rgb;
          if(type==5.){
            surf=vec3(.70,.634,.553);
          }else if(type==4.){
            // Pointed windows with a masonry reveal, tracery and small panes.
            vec2 q=cell-vec2(.5,.371);
            vec2 a=q*vec2(3.75,6.99);
            float arc=length(vec2(abs(a.x)+.51,min(0.,a.y)))-1.51;
            float edge=max(arc,(cell.y-.743)*9.);
            float glass=1.-smoothstep(-.045,.0,edge);
            vec2 uvStone=vec2(uv.x*11.,vCoord.y*2.86);
            vec2 cut=abs(fract(uvStone+vec2(.5*floor(uvStone.y),0.))-.5);
            float seam=smoothstep(.46,.51,max(cut.x,cut.y));
            vec3 block=vec3(.52,.457,.381)*(.8+.51*rough.r-.19*seam);
            float trim=1.-smoothstep(.25,.30,edge);
            float depth=mix(1.,.74+.21*sin(57.*edge),trim);
            float pier=1.-smoothstep(.018,.055,min(cell.x,1.-cell.x));
            surf=block*depth*(1.+.21*pier);
            vec2 diamond=vec2(a.x+a.y,a.y-a.x)*4.95;
            float pane=hashWindow(floor(diamond));
            vec2 lead=abs(fract(diamond)-.5);
            float web=1.-smoothstep(.428,.499,max(lead.x,lead.y));
            float bars=abs(fract(a.x*1.5)-.5);
            float line=1.-smoothstep(.432,.495,bars);
            float rose=length(a-vec2(0.,-.69));
            float frame=min(line,smoothstep(.027,.056,abs(rose-.342)));
            if(a.y<-.36)frame=smoothstep(.028,.066,abs(rose-.342));
            float ribs=1.-smoothstep(.438,.49,abs(fract(a.y*1.47)-.5));
            vec3 colour=mix(vec3(.169,.228,.311),vec3(1.,.53,.20),.29+.38*pane);
            if(rose<.27)colour=vec3(.64,.24,.09);
            surf=mix(surf,mix(block*.53,vec3(.035,.061,.084),frame),glass);
            glow=colour*glass*frame*(.28+.72*ribs)*(.4+.6*web)*(.061+.137*pane);
            glow+=block*vec3(.146,.089,.04)*(1.-glass)*(.25+pier*.66)*exp(-.079*max(vCoord.y-24.,0.));
            if(vCoord.y>62.9){
               vec2 slat=vec2((cell.x-.5)*2.71,(cell.y-.32)*6.8);
               float lancet=max(length(vec2(abs(slat.x)+.46,min(0.,slat.y)))-1.46,slat.y-4.1);
               float cutout=(1.-smoothstep(-.04,.01,lancet))*smoothstep(.022,.098,abs(slat.x));
               surf=mix(block*1.31,vec3(.033,.049,.052),cutout);
               glow=vec3(.116,.077,.044)*cutout*(.13+.32*step(.88,fract(vCoord.y*1.93)));
            }
            glassWet=glass*.49;
          }else{
            surf=sampleColor;
            if(type==3.)surf=mix(surf,vec3(lumin(surf)),.48);
            if(type==6.)surf*=vec3(1.,.85,.715);
            if(type==7.)surf=mix(surf,vec3(lumin(surf)),.85);
            float plinth=1.-smoothstep(.24,.34,vTrim.x);
            surf=mix(surf,rough*vec3(1.00,.986,.96),plinth);
            float entryKind=mod(vTrim.z,4.);
            float bay=floor(vTrim.z*.25);
            float entrance=(vTrim.z>=0. && floor(2.*uv.x)==bay && uv.y>-.5 && vTrim.x>-.16) ? 1.:0.;
            vec2 offset=vec2(mod(entryKind,2.),floor(entryKind*.5));
            vec2 coords=vec2(cell.x,clamp(1.+2.*uv.y-.060,.0,1.));
            vec3 joinery=textureGrad(entries,(offset+.009+.982*coords)*.5,gx,gy).rgb;
            float lip=smoothstep(.0,.045,min(cell.x,1.-cell.x));
            surf=mix(surf,joinery,entrance*lip*smoothstep(-.502,-.48,uv.y));
            vec2 win=cell-vec2(.5,.522);
            if(type==2.)win.y-=.047;
            float frame=paneMask(win,vec2(type==0.||type==6.?.202:.169,.277),.014);
            float core=paneMask(win,vec2(.304,.364),.055);
            float middle=smoothstep(.003,.023,abs(win.x));
            float bevel=.28+.72*middle*smoothstep(.004,.02,abs(win.y+.074));
            float district=hashWindow(floor(uv*2.)+vec2(vTrim.z+.687,type*3.735));
            float lightOn=smoothstep(.859,.896,district);
            float transmission=clamp(.13+1.65*lumin(sampleColor),.055,1.);
            vec3 warmth=mix(vec3(1.,.37,.105),vec3(1.,.624,.235),fract(district*9.3));
            if(district>.956)warmth=vec3(.52,.72,.92)*.47;
            vec3 inside=warmth*lightOn*(frame*bevel*transmission*(.52+1.38*fract(district*4.))+.032*core);
            // Wood joints and the shop image modulate shelf and curtain light.
            // Trace each panel and preserve the shadow across the wooden crossbars.
            vec2 panel=coords;
            float bulbs;
            if(entryKind==1.){
              bulbs=paneMask(panel-vec2(.504,.558),vec2(.361,.215),.006);
              bulbs*=smoothstep(.006,.016,abs(panel.x-.375))*smoothstep(.006,.016,abs(panel.x-.645));
              bulbs+=.12*paneMask(panel-vec2(.504,.262),vec2(.361,.05),.009);
            }else if(entryKind==2.){
              bulbs=paneMask(panel-vec2(.649,.548),vec2(.20,.231),.007);
              float inset=paneMask(panel-vec2(.274,.554),vec2(.096,.196),.005);
              inset*=smoothstep(.002,.009,abs(panel.x-.272))*smoothstep(.002,.009,abs(panel.y-.561));
              bulbs+=.7*inset;
            }else{
              float arch=length((panel-vec2(.5,.29))*vec2(.82,1.11));
              bulbs=(1.-smoothstep(.189,.203,arch))*step(panel.y,.28)*.62;
            }
            float intensity=lumin(joinery);
            vec3 within=vec3(1.,.446,.121)*bulbs*(.017+pow(max(.001,intensity),.89)*2.33);
            within+=vec3(1.,.64,.24)*bulbs*smoothstep(.25,.61,intensity);
            glow=mix(inside*.81,within*(.09+.51*step(.74,district)),entrance);
            glassWet=mix(frame,bulbs,entrance);
            // No repeating lit rooms in exposed basement walls on slopes.
            float reveal=smoothstep(-.14,.03,vTrim.x);
            glow*=reveal;
            glassWet*=reveal;
            vec2 masonry=vec2(uv.x*6.8,vTrim.x*3.7);
            masonry.x+=.5*mod(floor(masonry.y),2.);
            vec2 bond=abs(fract(masonry)-.5);
            float mortar=smoothstep(.45,.5,max(bond.x,bond.y));
            float blocks=hashWindow(floor(masonry));
            surf*=1.-plinth*(1.-entrance)*(.12+.17*blocks+.37*mortar);
            float recess=paneMask(win,vec2(type==0.||type==6.?.224:.192,.301),.012);
            surf*=1.-.37*max(0.,recess-frame)*(1.-entrance)*(1.-plinth);
            float opening=1.-smoothstep(.29,.34,abs(cell.x-.5));
            surf*=1.-.10*opening*smoothstep(.11,.13,cell.y)*(1.-smoothstep(.13,.25,cell.y));
          }
          float cornice=1.-smoothstep(.105,.19,vTrim.y);
          if(type!=5.){
            surf*=.50+.5*smoothstep(.08,.68,vTrim.y);
            surf=mix(surf,vec3(.23,.185,.145),cornice);
          }
          float nearPaving=smoothstep(.0,1.24,vTrim.x+streaks*.16);
          surf*=room*weather*(.43+.53*nearPaving)*(.67+.33*smoothstep(0.,.65,vTrim.y));
        }
        diffuseColor.rgb*=surf;
        totalEmissiveRadiance+=glow;
        if(type<8.) {
          float distBell=distance(vCoord.xz,vec2(61.815,-41.06));
          float tower=(1.-smoothstep(6.,10.,distBell))*smoothstep(27.,54.,vCoord.y);
          totalEmissiveRadiance+=surf*vec3(.38,.228,.099)*tower;
        }
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
          vec3 view=normalize(vViewPosition);
          float rim=pow(1.-clamp(dot(normal,view),0.,1.),3.);
          outgoingLight+=glassWet*(.24+rim)*vec3(.033,.055,.085);
          if(type>=8.) outgoingLight+=rim*vec3(.009,.017,.027);
          #include <opaque_fragment>
        `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      #include <normal_fragment_maps>
      vec3 worldN=normal*mat3(viewMatrix);
      vec3 along=vec3(worldN.z,0.,-worldN.x);
      along=length(along)<.02?vec3(1.,0.,0.):normalize(along);
      normal=normalize(normal+mat3(viewMatrix)*(relief.x*along+relief.y*cross(worldN,along)));
      `,
        )
  }
  return mat
}
