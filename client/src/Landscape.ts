import { places } from "./places";
import { surface, slopeTexture } from "./Ripples";
import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const pads = [
  [0, -43, 16],
  [-42, 0, 15.6],
  [42, 0, 15.5],
  [0, 43, 15.8],
];
/** Local +Z faces the plaza for both the entrance and its inscription. */
export function entranceYaw(index: number) {
  const [x, z] = pads[index];
  return Math.atan2(-x, -z);
}

const tau = Math.PI * 2;

/** Lets the browser draw and answer clicks before the next piece of work. */
export const breathe = () => new Promise((resolve) => setTimeout(resolve));

// Use one reduced-resolution planar reflection for all canals and pools.
function lake() {
  const water = new Reflector(new T.PlaneGeometry(600, 600), {
    textureWidth: innerWidth < 760 ? 384 : 768,
    textureHeight: 432,
    multisample: 0,
    shader: {
      name: "Canal",
      uniforms: {
        slopes: { value: null },
        cacheMask: { value: 1 },
        seconds: { value: 0 },
        color: { value: null },
        textureMatrix: { value: null },
        tDiffuse: { value: null },
      },
      vertexShader: `
 uniform mat4 textureMatrix;
 varying vec4 uvMirror;
 varying vec3 pos;
 void main(){
 pos=(modelMatrix*vec4(position,1.)).xyz;
 uvMirror=textureMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
      fragmentShader: `
 uniform float cacheMask;
 varying vec4 uvMirror;
 varying vec3 pos;
 ${surface}
 void main(){
 gl_FragColor=vec4(lakeColor(pos,cameraPosition,uvMirror.xy/uvMirror.w),cacheMask);
 #include <colorspace_fragment>
 }`,
    },
  });
  (water.material as T.ShaderMaterial).uniforms.slopes.value = slopeTexture();
  water.rotation.x = -Math.PI / 2;
  return water;
}

export type Land = Awaited<ReturnType<typeof landscape>>;

/** Everything on the campus except the buildings. It pauses often so the page never freezes. */
export async function landscape(
  scene: T.Scene,
  photo: ImageBitmap,
  clouds: ImageBitmap,
  trees: ImageBitmap,
) {
  let seed = 77131;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const water = lake();
  scene.add(water);
  scene.background = new T.Color(0xafbfe4);
  scene.fog = new T.FogExp2(0xeadde2, 0.00189);
  // The panorama only occupies the distant horizon above the waterline.
  const map = new T.Texture(photo);
  // These photos arrive already flipped. See Buildings.tsx.
  map.flipY = false;
  map.colorSpace = T.SRGBColorSpace;
  map.needsUpdate = true;
  // Tone-mapped photographic panorama, keeping just the lower city strip.
  const panorama = new T.Texture(clouds);
  panorama.flipY = false;
  panorama.colorSpace = T.SRGBColorSpace;
  panorama.wrapS = T.RepeatWrapping;
  panorama.needsUpdate = true;
  const sky = new T.Mesh(
    new T.CylinderGeometry(260, 260, 310, 160, 1, true),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: { panorama: { value: panorama }, skyline: { value: map } },
      vertexShader: `
 varying vec3 local;
 void main(){local=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
 varying vec3 local;
 uniform sampler2D skyline,panorama;
 void main(){
 float angle=atan(local.x,-local.z);
 float u=.54+angle*.63662;
 float height=(local.y+155.)/82.;
 float t=clamp(height*1.24,0.,1.);
 vec3 photo=texture2D(skyline,vec2(u,.65+.35*t)).rgb;
 float arc=sin(angle*3.0+.21);
 float h=height*(1.39+.25*sin(angle*5.));
 vec3 distant=texture2D(skyline,vec2(.641+.28*arc,.65+.346*clamp(h,0.,.8))).rgb;
 vec3 sky=texture2D(panorama,vec2(.435+angle/6.283185,.514+atan(height*.49)*.31831)).rgb;
 float west=exp(-pow(abs(angle+.58)*3.,2.));
 sky=mix(sky,vec3(1.,.76,.59),(.31+.42*west)*exp(-height*1.7));
 float mainArc=smoothstep(.0,.061,u)*(1.-smoothstep(.938,1.,u));
 vec3 city=mix(distant,photo,mainArc);
 float weight=1.-smoothstep(.06,.315,height);
 float silhouette=1.-smoothstep(.24,.44,dot(city,vec3(.21,.72,.07)));
 weight=max(weight,silhouette*(1.-smoothstep(.39,.69,height)));
 // Bring the photographic cloud banks into the lower part of the sky
 // so they stay visible at the campus camera's default angle.
 vec2 cloudUV=vec2(.79+angle/6.283185,.66+height*.26);
 vec3 cloudBank=texture2D(panorama,cloudUV).rgb;
 float cloudsMask=smoothstep(.24,.68,min(cloudBank.r,cloudBank.g));
 cloudsMask*=smoothstep(.14,.27,height)*(1.-smoothstep(.75,1.21,height));
 sky=mix(sky,mix(cloudBank,vec3(1.,.91,.83),.26),cloudsMask*.82);

 vec3 col=mix(sky,city,weight*.92);
 col+=vec3(1.,.64,.29)*west*.27*exp(-height*2.);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  sky.position.y = 154;
  scene.add(sky);
  const sun = new T.DirectionalLight(0xffdfb2, 2.65);
  sun.position.set(-80, 52, -63);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -86,
    right: 86,
    top: 86,
    bottom: -86,
    near: 1,
    far: 245,
  });
  sun.shadow.mapSize.setScalar(innerWidth < 760 ? 1024 : 2048);
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.035;
  scene.add(sun, new T.HemisphereLight(0xfff5ff, 0x9a95bd, 1.64));
  const stone = new T.MeshStandardMaterial({ roughness: 0.82 });
  const glow = new T.MeshBasicMaterial();
  const batches = new Map<
    T.BufferGeometry,
    { mat: T.Material; matrices: T.Matrix4[]; colors: T.Color[] }
  >();
  const box = new T.BoxGeometry(),
    trunk = new T.CylinderGeometry(0.65, 1, 1, 6),
    disk = new T.CylinderGeometry(1, 1, 1, 96);
  const foliage = new T.Texture(trees);
  foliage.flipY = false;
  foliage.colorSpace = T.SRGBColorSpace;
  foliage.needsUpdate = true;
  const crowns = new Set<T.BufferGeometry>();
  // Three intersecting canopy sections and a horizontal crown for high angles.
  function canopy(species: number, low: boolean, hedge = false) {
    const planes = [];
    const count = low ? 2 : 3;
    for (let k = 0; k <= count; k++) {
      const top = k === count;
      const plane = new T.PlaneGeometry(top ? 0.87 : 1, top ? 0.78 : 1);
      const uv = plane.attributes.uv;
      for (let j = 0; j < uv.count; j++) {
        const u = uv.getX(j),
          v = uv.getY(j);
        uv.setXY(
          j,
          ((species % 2) + 0.028 + u * 0.944) * 0.5,
          (1 -
            Math.floor(species / 2) +
            (top || hedge ? 0.307 : 0.006) +
            v * (top || hedge ? 0.654 : 0.978)) *
            0.5,
        );
      }
      if (top) plane.rotateX(-Math.PI / 2).translate(0, hedge ? 0.54 : 0.69, 0);
      else plane.translate(0, 0.5, 0).rotateY((k * Math.PI) / count);
      planes.push(plane);
    }
    const geo = mergeGeometries(planes);
    crowns.add(geo);
    return geo;
  }
  await breathe();
  const close = [0, 1, 2, 3].map((i) => canopy(i, false));
  const distant = [0, 1, 2, 3].map((i) => canopy(i, true));
  const bush = canopy(2, false, true),
    flower = canopy(3, true, true);
  const lawn = disk.clone();
  const bulb = new T.BoxGeometry();
  const dummy = new T.Object3D();
  function place(
    g: T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
    light = false,
  ) {
    if (!batches.has(g))
      batches.set(g, { mat: light ? glow : stone, matrices: [], colors: [] });
    const batch = batches.get(g)!;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    batch.matrices.push(dummy.matrix.clone());
    batch.colors.push(new T.Color(color));
  }
  const paths: T.BufferGeometry[] = [],
    lit: T.BufferGeometry[] = [];
  function ring(
    x: number,
    z: number,
    r: number,
    width: number,
    y: number,
    color: number,
    bright = false,
  ) {
    const geo = new T.RingGeometry(r - width, r, 128)
      .rotateX(-Math.PI / 2)
      .translate(x, y, z);
    tint(geo, color);
    (bright ? lit : paths).push(geo);
  }
  function tint(g: T.BufferGeometry, color: number) {
    g.deleteAttribute("uv");
    const c = new T.Color(color),
      data = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < data.length; i += 3) c.toArray(data, i);
    g.setAttribute("color", new T.BufferAttribute(data, 3));
  }
  const greens = [0x344d28, 0x5e732e, 0x627942, 0x275738, 0x506531, 0x839244];
  function tree(x: number, z: number, h: number, base = 1.14, far = false) {
    const species = rand() < 0.068 ? 3 : Math.floor(rand() * 3);
    const width = h * (0.83 + rand() * 0.33);
    const tone = [0xacbea9, 0xe6ecdd, 0xa1b796, 0xd4d9da][
      Math.floor(rand() * 4)
    ];
    place(
      (far ? distant : close)[species],
      tone,
      x,
      base - 0.09,
      z,
      width,
      h,
      width,
      rand() * tau,
    );
    if (!far)
      place(
        trunk,
        0x584637,
        x,
        base + h * 0.16,
        z,
        h * 0.022,
        h * 0.33,
        h * 0.022,
      );
  }
  function lamp(x: number, z: number, y: number) {
    place(trunk, 0x4d4952, x, y + 0.62, z, 0.058, 1.24, 0.058);
    place(bulb, 0xffedc1, x, y + 1.32, z, 0.135, 0.38, 0.135, 0, true);
  }
  const concrete = 0xcfc4bd,
    edge = 0xeee5dc;
  for (const [x, z, r] of pads) {
    await breathe();
    place(disk, 0x897f87, x, 0.3, z, 25, 0.95, 25);
    place(disk, concrete, x, 0.84, z, 25.15, 0.32, 25.15);
    place(lawn, 0x819342, x, 1, z, 23.75, 0.21, 23.75);
    place(disk, 0xdbd2ca, x, 1.09, z, r + 2.5, 0.32, r + 2.5);
    ring(x, z, 25.1, 0.2, 1.02, edge);
    ring(x, z, 24.78, 0.055, 1.03, 0xffdaa0, true);
    ring(x, z, 22, 2.12, 1.13, 0xc7bfc1);
    ring(x, z, 22.1, 0.14, 1.14, edge);
    ring(x, z, 19.97, 0.13, 1.14, edge);
    ring(x, z, r + 2.28, 0.12, 1.26, 0x998e92);
    ring(x, z, r + 0.62, 0.12, 1.27, 0xffdeac, true);
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8;
      place(
        box,
        concrete,
        x + 21 * Math.sin(a),
        1.09,
        z + 21 * Math.cos(a),
        3.35,
        0.29,
        6.96,
        a,
      );
      for (let j = 0; j < 2; j++) {
        const b = a + 0.128 + j * 0.533;
        lamp(x + 24 * Math.sin(b), z + 24 * Math.cos(b), 1);
      }
      for (let j = 0; j < 3; j++) {
        const b = a + 0.158 + j * 0.218 + rand() * 0.045;
        tree(
          x + 22.9 * Math.sin(b),
          z + 22.9 * Math.cos(b),
          3.15 + rand() * 3.35,
        );
      }
      for (let j = 0; j < 60; j++) {
        const b = a + 0.11 + rand() * 0.55,
          d = (j % 2 ? 18.92 : 22.8) + rand() * 0.58,
          s = 0.35 + rand() * 0.67;
        place(
          rand() < 0.12 ? flower : bush,
          [0xedffcc, 0xbbc995, 0xffffda, 0xafc995][j % 4],
          x + d * Math.sin(b),
          1.09,
          z + d * Math.cos(b),
          s * 1.6,
          s * 0.84,
          s * 1.7,
          b,
        );
      }
    }
  }
  await breathe();
  // Each inscription lies on a stone tablet set into the entrance apron.
  pads.forEach(([x, z], index) => {
    const art = document.createElement("canvas");
    art.width = 1024;
    art.height = 180;
    const ctx = art.getContext("2d")!;
    ctx.fillStyle = "#d4c8b9";
    ctx.fillRect(0, 0, art.width, art.height);
    ctx.strokeStyle = "#9d8e7c";
    ctx.lineWidth = 4;
    ctx.strokeRect(15, 15, 994, 150);
    ctx.font = "600 64px Georgia";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const name = places[index].toUpperCase();
    ctx.fillStyle = "#fff2d9";
    ctx.fillText(name, 512, 98, 938);
    ctx.fillStyle = "#574b43";
    ctx.fillText(name, 512, 94, 938);
    const map = new T.CanvasTexture(art);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    const tablet = new T.Mesh(
      new T.BoxGeometry(12.8, 0.09, 2.25),
      new T.MeshStandardMaterial({ map, roughness: 0.92 }),
    );
    tablet.receiveShadow = true;
    tablet.rotation.y = entranceYaw(index);
    tablet.position.set(x, 1.205, z);
    tablet.translateZ(21.35);
    scene.add(tablet);
  });
  // Curved walkable spans built from parallel strips with raised rails.
  function bridge(
    x: number,
    z: number,
    X: number,
    Z: number,
    start: number,
    end: number,
    bend: number,
  ) {
    const length = Math.hypot(X - x, Z - z),
      dx = (X - x) / length,
      dz = (Z - z) / length;
    function at(t: number, offset: number, height: number) {
      const d = start + (length - start - end) * t,
        s = Math.sin(Math.PI * t),
        side = offset + bend * s * s;
      return new T.Vector3(
        x + dx * d + dz * side,
        1 + 1.05 * s * s + height,
        z + dz * d - dx * side,
      );
    }
    function strip(
      a: number,
      b: number,
      h: number,
      k: number,
      color: number,
      light = false,
    ) {
      const coords = [],
        indices = [];
      for (let j = 0; j <= 32; j++) {
        coords.push(
          ...at(j / 32, a, h).toArray(),
          ...at(j / 32, b, k).toArray(),
        );
        const v = j * 2;
        if (j) indices.push(v - 2, v, v - 1, v - 1, v, v + 1);
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      tint(geo, color);
      (light ? lit : paths).push(geo);
    }
    strip(-1.64, 1.64, 0.03, 0.03, 0xd6ccd1);
    for (const sign of [-1, 1]) {
      const s = sign * 1.64;
      strip(s, s, 0.19, -0.63, edge);
      strip(s, s - sign * 0.19, 0.2, 0.2, edge);
      strip(s + sign * 0.016, s + sign * 0.016, 0.12, 0.02, 0xffe6b1, true);
      strip(s, s - sign * 0.085, 0.88, 0.88, 0x534f5e);
      for (let n = 0; n <= 10; n++) {
        const p = at(n / 10, s, 0.51);
        place(trunk, 0x625b68, p.x, p.y, p.z, 0.045, 0.8, 0.045);
        if (n % 3 === 0)
          place(bulb, 0xffedca, p.x, p.y + 0.4, p.z, 0.14, 0.14, 0.14, 0, true);
      }
    }
  }
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      bridge(a * 42, 0, 0, b * 43, 24.8, 24.8, a * b * 0.7);
  place(disk, 0xb0a6a7, 0, 0.45, 0, 7, 1.12, 7);
  ring(0, 0, 6.94, 0.47, 1.03, edge);
  ring(0, 0, 4, 0.15, 1.04, 0xffddaa, true);
  place(disk, 0x758aa9, 0, 1, 0, 3.65, 0.24, 3.65);
  for (const [x, z] of pads) {
    bridge(x, z, 0, 0, 24.85, 6.85, 1.16);
    bridge(x, z, x * 2, z * 2, 24.82, Math.hypot(x, z) * 2 - 78, -1.2);
  }
  await breathe();
  // Outer park and the curved waterfront promenade.
  ring(0, 0, 145, 67, 0.98, 0x566935);
  ring(0, 0, 82, 4, 1.01, concrete);
  ring(0, 0, 90, 5, 1.02, 0x74747b);
  ring(0, 0, 87.6, 0.09, 1.03, edge);
  const wall = new T.CylinderGeometry(78, 78, 1.5, 192, 1, true).translate(
    0,
    0.24,
    0,
  );
  tint(wall, 0xbcb3b1);
  paths.push(wall);
  for (let j = 0; j < 1080; j++) {
    const a = rand() * tau,
      d = 91 + rand() * 48;
    tree(d * Math.sin(a), d * Math.cos(a), 4 + rand() * 6.8, 1, true);
    if (j < 124 && j % 31 !== 0) {
      const b = (j * tau) / 124;
      tree(83.4 * Math.sin(b), 83.4 * Math.cos(b), 4 + rand() * 4);
      lamp(78.4 * Math.sin(b), 78.4 * Math.cos(b), 1);
    }
  }
  await breathe();
  // Tapered grass clumps share one small mesh and one draw call.
  const tuft = new T.BufferGeometry();
  const blades = [];
  for (let blade = 0; blade < 7; blade++) {
    const a = blade * 2.39996,
      x = Math.sin(a) * 0.12,
      z = Math.cos(a) * 0.12;
    blades.push(
      x - z * 0.21,
      0,
      z + x * 0.21,
      x + z * 0.21,
      0,
      z - x * 0.21,
      x * 1.5,
      0.11 + rand() * 0.16,
      z * 1.5,
    );
  }
  tuft.setAttribute("position", new T.Float32BufferAttribute(blades, 3));
  tuft.computeVertexNormals();
  for (const [x, z] of pads) {
    for (let i = 0; i < 1350; i++) {
      const a = tau * rand(),
        sector = a % (tau / 8);
      if (sector < 0.093 || sector > tau / 8 - 0.093) continue;
      const r = i % 2 ? 22.15 + rand() * 1.49 : 18.65 + rand() * 1.16;
      place(
        tuft,
        greens[i % 6],
        x + r * Math.sin(a),
        1.1,
        z + r * Math.cos(a),
        1,
        0.62 + rand() * 0.66,
        1,
        a,
      );
    }
  }
  await breathe();
  // Fine stone joints and warm recessed lighting around the paths.
  for (const [x, z] of pads) {
    for (let j = 0; j < 96; j++) {
      const a = (tau * j) / 96;
      if (j % 12 === 0 || j % 12 === 1 || j % 12 === 11) continue;
      place(
        box,
        0x9e928a,
        x + 20.96 * Math.sin(a),
        1.136,
        z + 20.96 * Math.cos(a),
        0.027,
        0.01,
        1.92,
        a,
      );
    }
  }
  // Seats are oriented tangentially to the garden paths.
  for (const [x, z] of pads)
    for (let j = 0; j < 8; j++) {
      const a = ((j + 0.5) * tau) / 8,
        dx = Math.sin(a),
        dz = Math.cos(a);
      for (const offset of [-0.66, 0.66]) {
        place(
          box,
          0x46414d,
          x + dx * 19.65 + dz * offset,
          1.35,
          z + dz * 19.65 - dx * offset,
          0.08,
          0.47,
          0.52,
          a,
        );
      }
      for (let slat = 0; slat < 3; slat++) {
        const d = 19.46 + slat * 0.18;
        place(box, 0x9d6241, x + d * dx, 1.61, z + d * dz, 1.7, 0.08, 0.158, a);
      }
    }
  await breathe();
  // Repeated ornamental grasses and small flowering drifts along the walkways.
  const flowers = new T.IcosahedronGeometry(1, 0);
  for (const [cx, cz] of pads)
    for (let j = 0; j < 48; j++) {
      const a = (tau * (Math.floor(j / 6) + 0.18 + 0.64 * rand())) / 8;
      const r = j % 2 ? 22.38 : 19.48;
      const color = [0xf5b53e, 0xdbadca, 0xfff0da, 0xae90d4][j % 4];
      for (let k = 0; k < 12; k++) {
        const b = a + 0.058 * (rand() - 0.5),
          d = r + rand() * 0.39 - 0.19;
        const x = cx + Math.sin(b) * d,
          z = cz + Math.cos(b) * d;
        const h = 0.28 + rand() * 0.31;
        place(tuft, 0x82963c, x, 1.1, z, 1.24, h * 2.2, 1.24, b);
        place(flowers, color, x, 1.1 + h * 0.82, z, 0.072, 0.075, 0.08, b);
      }
    }
  const lights = batches.get(bulb)!;
  const points = new T.BufferGeometry().setFromPoints(
    lights.matrices.map((m) => new T.Vector3().setFromMatrixPosition(m)),
  );
  const halo = new T.Points(
    points,
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `void main(){vec4 p=modelViewMatrix*vec4(position,1.);p.z+=.13;gl_Position=projectionMatrix*p;gl_PointSize=clamp(2600./-p.z,4.,44.);}`,
      fragmentShader: `void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.58,.23, .86*pow(max(0.,1.-2.*d),3.));}`,
    }),
  );
  scene.add(halo);
  for (const [g, b] of batches) {
    await breathe();
    const mesh = new T.InstancedMesh(g, b.mat, b.colors.length);
    b.matrices.forEach((m, i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, b.colors[i]);
    });
    mesh.castShadow = b.mat === stone && g !== tuft && g !== flowers;
    mesh.receiveShadow = b.mat === stone;
    if (g === tuft) {
      mesh.material = new T.MeshLambertMaterial({ side: T.DoubleSide });
    }
    if (crowns.has(g)) {
      // Alpha testing preserves depth and cutout shadows without sorting.
      mesh.material = new T.MeshBasicMaterial({
        map: foliage,
        side: T.DoubleSide,
        alphaTest: 0.48,
      });
      mesh.castShadow = !distant.includes(g);
    }
    if (g === lawn) {
      const c = document.createElement("canvas");
      c.width = c.height = 512;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#e5e5cc";
      ctx.fillRect(0, 0, 512, 512);
      for (let j = 0; j < 46000; j++) {
        ctx.fillStyle = ["#faffbe88", "#5c7129a0", "#abc36182", "#34463b77"][
          j % 4
        ];
        ctx.fillRect(rand() * 512, rand() * 512, rand() * 1.8, rand() * 4);
      }
      const grass = new T.CanvasTexture(c);
      grass.wrapS = grass.wrapT = T.RepeatWrapping;
      grass.repeat.set(9, 9);
      grass.anisotropy = 4;
      mesh.material = new T.MeshLambertMaterial({ map: grass });
    }
    scene.add(mesh);
  }
  for (const batch of [paths, lit]) {
    await breathe();
    const mat = (batch === lit ? glow : stone).clone();
    mat.side = T.DoubleSide;
    mat.vertexColors = true;
    const mesh = new T.Mesh(mergeGeometries(batch), mat);
    mesh.receiveShadow = mesh.castShadow = batch === paths;
    scene.add(mesh);
    batch.forEach((g) => g.dispose());
  }
  return {
    skyline: map,
    panorama,
    foliage,
    bush,
    oak: close[0],
    water,
    lake: water.material as T.ShaderMaterial,
    /** What the water reflects is drawn here first. */
    mirror: water.getRenderTarget(),
    waterFrame(time: number, cache: boolean) {
      const u = (water.material as T.ShaderMaterial).uniforms;
      u.cacheMask.value = cache ? 0 : 1;
      u.seconds.value = time;
    },
    dispose() {
      foliage.dispose();
      (water.material as T.ShaderMaterial).uniforms.slopes.value.dispose();
      water.dispose();
      sun.shadow.dispose();
      map.dispose();
      panorama.dispose();
    },
  };
}
