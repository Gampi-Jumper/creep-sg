import * as T from 'three'
import { arena, here, shop } from './arenaPlan.js'
import { mallFloor } from './mallRooms.js'
import { makeFloor, interiorNoise } from './school.js'

// Keep glass separate so its depth never hides the displays and the floor below.
function batch(geometry, material, parts) {
  const mesh = new T.InstancedMesh(geometry, material, parts.length)
  const pose = new T.Object3D()
  parts.forEach(({ x, y, z, w, h, d, rot = 0 }, i) => {
    pose.position.set(x, y, z)
    pose.scale.set(w, h, d)
    pose.rotation.y = rot
    pose.updateMatrix()
    mesh.setMatrixAt(i, pose.matrix)
  })
  return mesh
}
function glass(grain) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { grain: { value: grain } },
    vertexShader: `
   varying vec3 p,n;
   void main(){
     vec4 pos=instanceMatrix*vec4(position,1.);
     p=pos.xyz;
     n=normalize(mat3(instanceMatrix)*normal);
     gl_Position=projectionMatrix*viewMatrix*pos;
   }`,
    fragmentShader: `
   varying vec3 p,n;
   uniform sampler2D grain;
   void main(){
    vec3 eye=normalize(cameraPosition-p);
    vec2 uv=vec2(abs(n.x)>.5?p.z:p.x,p.y);
    float grime=texture2D(grain,uv*vec2(.17,.003)).r;
    float rim=pow(1.-abs(dot(eye,n)),3.);
    vec3 r=reflect(-eye,n);
    vec2 q=p.xz+r.xz*(4.18-mod(p.y,4.65))/max(.035,r.y);
    float shine=step(.05,r.y)*exp(-length((fract(q/vec2(5.4,5.5)+.5)-.5)*vec2(5.,36.)));
    gl_FragColor=vec4(vec3(.037,.091,.109)+shine*vec3(.37,.49,.62),.115+rim*.35+grime*.09+shine*.35);
    #include <colorspace_fragment>
   }`,
  })
}
export function mallInterior() {
  const scene = new T.Scene(),
    time = { value: 0 },
    torch = { value: 0 }
  scene.background = new T.Color(0x10212a)
  // Figures keep their place in the city, the halls have the frame of the stadium.
  const stage = new T.Group(), c = Math.cos(arena.angle), s = Math.sin(arena.angle)
  stage.rotation.y = -arena.angle
  stage.position.set(s * arena.z - c * arena.x, -shop.level, -s * arena.x - c * arena.z)
  scene.add(stage)
  let levels, grain
  function load() {
    if (!levels) {
      grain = interiorNoise()
      levels = Object.fromEntries([0, -1, -2].map((n) => [n, mallFloor(n)]))
    }
    return levels
  }
  function render(renderer, camera, player, t) {
    const a = player.mall,
      local = here(camera.position.x, camera.position.z)
    time.value = t
    torch.value = player.lamp ? 1 : 0
    camera.position.set(local.u, camera.position.y - shop.level, local.v)
    camera.rotation.y -= arena.angle
    camera.updateMatrixWorld()
    for (const n of [0, -1, -2]) {
      const level = levels[n]
      const visible = Math.abs(n - a.floor) <= 1
      if (visible && !level.group) {
        const group = (level.group = new T.Group())
        group.add(makeFloor(level, n, grain, time, torch))
        group.add(batch(new T.BoxGeometry(), glass(grain), level.panes))
        group.add(
          batch(
            new T.CylinderGeometry(0.5, 0.5, 1, 18),
            new T.ShaderMaterial({
              vertexShader: `varying float shade;void main(){
          shade=.36+.42*max(0.,dot(normal,normalize(vec3(.57,0.,1.))))+.22*position.y;
          gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
          }`,
              fragmentShader: `varying float shade;void main(){
            gl_FragColor=vec4(vec3(.16,.195,.205)*shade,1.);
            #include <colorspace_fragment>
          }`,
            }),
            level.columns,
          ),
        )
        scene.add(group)
      }
      if (level.group) level.group.visible = visible
    }
    renderer.render(scene, camera)
  }
  return { load, render, scene, stage }
}
