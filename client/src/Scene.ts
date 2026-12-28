import { entrance } from "./Entrance";
import { ripples } from "./Ripples";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { breathe, entranceYaw, landscape, pads, type Land } from "./Landscape";
const models = import.meta.glob("./models/*.glb", {
  query: "?url",
  import: "default",
});
function skylight(i: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 768;
  const g = c.getContext("2d")!;
  g.translate(384, 384);
  const sky = g.createLinearGradient(-360, -100, 380, 80);
  ["#ffe9c5", "#d3bdb5", "#8993bb", "#555979", "#a0a1bd", "#6d7091"].forEach(
    (color, j) => sky.addColorStop(j / 5, color),
  );
  g.fillStyle = sky;
  g.fillRect(-384, -384, 768, 768);
  const bloom = g.createRadialGradient(0, 0, 0, 0, 0, 384);
  bloom.addColorStop(0, i === 1 ? "#b4b4b4" : "#3b4363");
  bloom.addColorStop(0.72, i === 1 ? "#8e8e8eaa" : "#55558233");
  bloom.addColorStop(1, "#fff8ec55");
  g.fillStyle = bloom;
  g.fillRect(-384, -384, 768, 768);
  for (let j = 0; j < 48; j++) {
    g.rotate(Math.PI / 24);
    g.fillStyle = "#f9eeff77";
    g.fillRect(92, 0, 300, 2);
  }
  for (const r of [90, 190, 310, 376]) {
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.strokeStyle = "#fffaffaa";
    g.lineWidth = 4;
    g.stroke();
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return new T.MeshBasicMaterial({ map });
}
function facade(i: number, photo: HTMLImageElement) {
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 256;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, 256);
  ["#252538", "#8593ac", "#d7c8be", "#655e68", "#393849"].forEach((v, k) =>
    grad.addColorStop(k / 4, v),
  );
  g.fillStyle = grad;
  g.fillRect(0, 0, 2048, 256);
  for (let j = 0; j < 128; j++) {
    const x = j * 16;
    g.fillStyle =
      "rgba(34,30,54," + (0.15 + 0.36 * Math.sin(j * 234) ** 2) + ")";
    g.fillRect(x, 0, 16, 256);
    for (let y = 0; y < 3; y++) {
      g.fillStyle = Math.sin(j * 325 + y * 134) > 0 ? "#ffcf9088" : "#2d263955";
      g.fillRect(x, y * 85 + 24, 16, 56);
      g.fillStyle = "#ffe2ad";
      g.fillRect(x, y * 85 + 23, 14, 3);
      g.fillStyle = "#222437";
      g.fillRect(x, y * 85 + 78, 16, 7);
    }
    g.fillStyle = "#efe0d6aa";
    g.fillRect(x, 0, 2, 256);
  }
  g.globalAlpha = 0.36;
  g.drawImage(
    photo,
    0,
    photo.height * 0.16,
    photo.width,
    photo.height * 0.3,
    0,
    0,
    2048,
    256,
  );
  g.globalAlpha = 1;
  for (let j = 0; j < 450; j++) {
    const x = (j * 373) % 2048,
      y = 35 + ((j * 167) % 215);
    g.fillStyle = j % 3 ? "#241e3359" : "#fff4bca6";
    g.fillRect(x, y, 1 + (j % 6), 4 + (j % 9));
  }
  for (const [x, color, w] of [
    [735, "#ffdaaa", 135],
    [1060, ["#dedede", "#cecece", "#8ccfff", "#ffcdad"][i], 126],
    [1290, "#e2e7ff", 65],
  ] as const) {
    const glow = g.createLinearGradient(x - w, 0, x + w, 0);
    glow.addColorStop(0, color + "00");
    glow.addColorStop(0.5, color + "bd");
    glow.addColorStop(1, color + "00");
    g.fillStyle = glow;
    g.fillRect(x - w, 0, w * 2, 256);
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.wrapS = T.RepeatWrapping;
  tex.offset.x = 0.5;
  return new T.MeshBasicMaterial({ map: tex });
}
function pavilion(
  i: number,
  level: number,
  photo: HTMLImageElement,
  land: Land,
) {
  const { panorama } = land;
  const group = new T.Group();
  const windows = facade(i, photo);
  // Reflect the shared sky without rendering a cube map for every building.
  windows.onBeforeCompile = (shader) => {
    shader.uniforms.skyPhoto = { value: panorama };
    shader.vertexShader =
      "varying vec3 reflected;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `
 #include <project_vertex>
 vec3 dir=normalize((modelMatrix*vec4(position,1.)).xyz-cameraPosition);
 reflected=reflect(dir,normalize(mat3(modelMatrix)*normal));`,
      );
    shader.fragmentShader =
      "varying vec3 reflected; uniform sampler2D skyPhoto;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
 #include <map_fragment>
 vec3 ray=normalize(reflected);
 vec2 coord=vec2(.435+atan(ray.x,-ray.z)/6.283185,.53+.29*abs(ray.y));
 vec3 skySample=texture2D(skyPhoto,coord).rgb;
 diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.83,.94,1.),skySample,.28);`,
      );
  };

  const metal = (color: number) =>
    new T.MeshStandardMaterial({ color, roughness: 0.44, side: T.DoubleSide });
  const ivory = metal(0xfff5e6),
    bronze = metal(0xb77e50),
    slate = metal(0x4a576d),
    green = metal(0x688044);
  const light = new T.MeshBasicMaterial({
    color: [0xffde9d, 0xe6e6e6, 0xa5edff, 0xffedc0][i],
    side: T.DoubleSide,
  });
  windows.side = T.DoubleSide;

  const batches = new Map<T.Material, T.BufferGeometry[]>();
  const leaves = new T.MeshBasicMaterial({
    map: land.foliage,
    color: 0xc4d3a4,
    alphaTest: 0.46,
    side: T.DoubleSide,
  });
  function plant(p: T.Vector3, r: number, k: number, tree = false) {
    add(
      (tree ? land.oak : land.bush)
        .clone()
        .scale(r * (tree ? 1 : 1.85), r, r * (tree ? 1 : 1.85))
        .rotateY(k * 2.4)
        .translate(p.x, p.y, p.z),
      leaves,
    );
  }
  const tau = Math.PI * 2;
  function add(geo: T.BufferGeometry, m: T.Material) {
    const parts = batches.get(m) ?? [];
    parts.push(geo.index ? geo.toNonIndexed() : geo);
    batches.set(m, parts);
  }
  function disk(
    x: number,
    z: number,
    r: number,
    y: number,
    h: number,
    m: T.Material,
  ) {
    add(new T.CylinderGeometry(r, r, h, 64).translate(x, y + h / 2, z), m);
  }
  function beam(from: T.Vector3, to: T.Vector3, r: number, m: T.Material) {
    const dir = to.clone().sub(from),
      mid = to.clone().lerp(from, 0.5);
    add(
      new T.CylinderGeometry(r, r, dir.length(), 5)
        .applyQuaternion(
          new T.Quaternion().setFromUnitVectors(
            new T.Vector3(0, 1, 0),
            dir.normalize(),
          ),
        )
        .translate(mid.x, mid.y, mid.z),
      m,
    );
  }
  // Sweep a cross section between two closed outlines, keeping the glass UV seam at the rear.
  type Edge = (a: number) => T.Vector3;
  function strip(low: Edge, high: Edge, m: T.Material) {
    const pos: number[] = [],
      uv: number[] = [];
    for (let j = 0; j < 80; j++) {
      const a = (j * tau) / 80,
        b = ((j + 1) * tau) / 80;
      for (const [angle, t] of [
        [a, 0],
        [b, 0],
        [a, 1],
        [a, 1],
        [b, 0],
        [b, 1],
      ]) {
        pos.push(...(t ? high : low)(angle).toArray());
        uv.push(angle / tau, i === 0 && m === windows ? t / 3 : t);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    add(g, m);
  }
  const point = (a: number, r: number, y: number, x = 0, z = 0) =>
    new T.Vector3(x + r * Math.sin(a), y, z + r * Math.cos(a));
  disk(0, 0, 1, 0, 0.028, slate);
  disk(0, 0, 0.99, 0.028, 0.027, ivory);
  if (i === 0) {
    // Twin tapered mentoring towers growing from a shared lobby.
    disk(0, 0, 0.8, 0.055, 0.14, windows);
    disk(0, 0, 0.88, 0.195, 0.045, ivory);
    disk(0, 0, 0.81, 0.24, 0.012, green);
    for (let k = 0; k < 52; k++)
      plant(
        point((k * tau) / 52, 0.748, 0.249),
        0.047 + 0.017 * Math.sin(k * 15),
        k,
      );
    const tower = (
      x: number,
      z: number,
      r: number,
      height: number,
      phase: number,
    ) => {
      const edge =
        (t: number, extra = 0, dy = 0): Edge =>
        (a) => {
          const twist = phase + t * 0.52;
          const radius =
            r *
              (0.99 - 0.17 * Math.sin(Math.PI * t) + 0.086 * Math.cos(4 * a)) +
            extra;
          return point(
            a + twist,
            radius,
            0.24 + t * (height + 0.072 * Math.sin(a + twist)) + dy,
            x,
            z,
          );
        };
      for (let n = 0; n < 6; n++)
        strip(edge(n / 6), edge((n + 1) / 6), windows);
      for (let k = 0; k < 32; k++)
        for (let j = 0; j < 3; j++) {
          const a = (k * tau) / 32;
          beam(
            edge(j / 3, 0.007)(a),
            edge((j + 1) / 3, 0.007)(a),
            0.005,
            k % 4 === 0 ? ivory : slate,
          );
        }
      strip(edge(1, 0.013), edge(1, 0.013, 0.032), ivory);
      strip(
        edge(1, 0.013, 0.032),
        () => new T.Vector3(x, 0.24 + height + 0.032, z),
        slate,
      );
      strip(edge(1, 0.014, 0.005), edge(1, 0.014, 0.013), light);
      if (level === 3)
        strip(edge(0.72, 0.016), edge(0.72, 0.016, 0.028), bronze);
    };
    tower(-0.31, -0.1, 0.358, [0, 0.31, 0.74, 1.16][level], 0.05);
    if (level >= 2) tower(0.375, 0.09, 0.287, level === 3 ? 0.99 : 0.49, 0.72);
    else disk(0.4, 0.1, 0.26, 0.25, 0.05, green);
    if (level === 3) {
      // The third tower and suspended observation deck complete the skyline.
      tower(-0.015, 0.432, 0.225, 0.57, 0.47);
      for (const x of [-0.31, 0.375]) {
        const z = x < 0 ? -0.1 : 0.09,
          top = x < 0 ? 1.43 : 1.26;
        disk(x, z, 0.171, top, 0.05, ivory);
        disk(x, z, 0.136, top + 0.05, 0.046, windows);
        disk(x, z, 0.14, top + 0.096, 0.012, light);
        beam(
          new T.Vector3(x, top + 0.09, z),
          new T.Vector3(x, top + 0.24, z),
          0.009,
          ivory,
        );
      }
      for (const [y, m, h] of [
        [0.85, windows, 0.114],
        [0.964, ivory, 0.025],
        [0.83, light, 0.02],
      ] as const)
        add(
          new T.BoxGeometry(0.7, h, 0.2)
            .rotateY(-0.27)
            .translate(0.035, y + h / 2, 0),
          m,
        );
    }
  } else if (i === 1) {
    // A triangular arena shell with a recessed luminous oculus.
    const edge =
      (r: number, y: number, w = 0): Edge =>
      (a) =>
        point(
          a,
          r * (1 + 0.086 * Math.cos(3 * a + 0.52)),
          y + w * Math.sin(2 * a - 0.45),
        );
    strip(edge(0.76, 0.055), edge(0.85, 0.26), windows);
    const h = [0, 0.283, 0.41, 0.535][level];
    strip(edge(0.915, 0.25), edge(0.915, 0.285), ivory);
    strip(edge(0.915, 0.285), edge(0.71, h, 0.043), slate);
    strip(edge(0.71, h, 0.043), edge(0.672, h, 0.043), light);
    strip(edge(0.672, h, 0.043), edge(0.49, h + 0.033, 0.022), ivory);
    strip(edge(0.49, h + 0.033, 0.022), edge(0.49, 0.28), windows);
    disk(0, 0, 0.46, 0.26, 0.025, skylight(i));
    if (level > 1) {
      for (let k = 0; k < 36; k++) {
        const a = (k * tau) / 36;
        beam(
          edge(0.905, 0.29)(a),
          edge(0.72, h + 0.006, 0.043)(a),
          0.006,
          ivory,
        );
      }
      strip(edge(0.44, 0.3), edge(0.44, h + 0.098, 0.038), windows);
      strip(edge(0.46, h + 0.098, 0.038), edge(0.46, h + 0.127, 0.038), light);
      strip(
        edge(0.46, h + 0.127, 0.038),
        () => new T.Vector3(0, h + 0.19, 0),
        slate,
      );
    }
    if (level === 3) {
      for (let k = 0; k < 24; k++) {
        const a = (k * tau) / 24;
        beam(edge(0.916, 0.25)(a), point(a + 0.32, 0.725, 0.704), 0.012, ivory);
      }
      for (const y of [0.679, 0.708])
        add(
          new T.TorusGeometry(0.73, 0.013, 6, 80)
            .rotateX(Math.PI / 2)
            .translate(0, y, 0),
          y > 0.7 ? light : ivory,
        );
      for (const angle of [-0.68, 0.68]) {
        add(
          new T.TorusGeometry(0.745, 0.021, 6, 72)
            .rotateX(Math.PI * 0.5 + angle)
            .translate(0, 0.758, 0),
          light,
        );
      }
    }
  } else if (i === 2) {
    // Concert hall with a rising saddle canopy and exposed timber soffit.
    const edge =
      (r: number, y: number, w: number): Edge =>
      (a) => {
        const v = point(
          a,
          r * (1 + 0.062 * Math.cos(3 * a)),
          y + w * (0.74 * Math.cos(2 * a + 0.6) + 0.26 * Math.sin(3 * a)),
        );
        v.z *= 0.79;
        return v;
      };
    const h = [0, 0.31, 0.535, 0.765][level],
      w = [0, 0.056, 0.207, 0.367][level];
    strip(edge(0.795, 0.055, 0), edge(0.838, h, w), windows);
    for (let k = 0; k < 48; k++) {
      const a = (tau * k) / 48;
      beam(
        edge(0.798, 0.055, 0)(a),
        edge(0.844, h, w)(a),
        0.006,
        k % 4 ? slate : ivory,
      );
    }
    strip(edge(0.82, h, w), edge(0.973, h + 0.028, w), bronze);
    strip(edge(0.973, h + 0.028, w), edge(0.973, h + 0.082, w), ivory);
    strip(edge(0.973, h + 0.082, w), edge(0.48, h + 0.099, w * 0.31), ivory);
    strip(
      edge(0.48, h + 0.099, w * 0.31),
      () => new T.Vector3(0, h + 0.12, 0),
      slate,
    );
    if (level >= 2) {
      strip(edge(0.81, 0.248, 0.032), edge(0.933, 0.248, 0.032), bronze);
      strip(edge(0.933, 0.248, 0.032), edge(0.933, 0.278, 0.032), ivory);
      strip(edge(0.933, 0.278, 0.032), edge(0.81, 0.278, 0.032), green);
      for (let k = 0; k < 60; k++)
        plant(
          edge(0.886, 0.275, 0.032)((k * tau) / 60),
          0.058 + 0.012 * Math.sin(k * 50),
          k,
        );
    }
    if (level === 3) {
      // Cantilevered second balcony and a crown of translucent clerestory windows.
      strip(edge(0.825, 0.417, 0.077), edge(0.99, 0.422, 0.077), bronze);
      strip(edge(0.99, 0.422, 0.077), edge(0.99, 0.46, 0.077), ivory);
      strip(edge(0.99, 0.46, 0.077), edge(0.83, 0.46, 0.077), green);
      strip(
        edge(0.438, h + 0.076, w * 0.31),
        edge(0.438, h + 0.245, -w * 0.27),
        windows,
      );
      strip(
        edge(0.46, h + 0.245, -w * 0.27),
        edge(0.46, h + 0.278, -w * 0.27),
        ivory,
      );
      strip(
        edge(0.46, h + 0.278, -w * 0.27),
        () => new T.Vector3(0, h + 0.32, 0),
        slate,
      );
    }
    if (level === 3)
      for (let j = 0; j < 4; j++) {
        const r = 0.5 + j * 0.099;
        strip(
          edge(r, h + 0.114, w * (r - 0.17)),
          edge(r + 0.016, h + 0.114, w * (r - 0.17)),
          light,
        );
      }
  } else {
    // Planted courtyard with overlapping leaf-shaped terrace floors.
    for (let j = 0; j < (level === 3 ? 4 : level); j++) {
      const y = 0.055 + j * 0.177,
        phase = j * 1.59;
      const edge =
        (r: number, dy: number): Edge =>
        (a) => {
          const v = point(
            a,
            r * (1 + 0.109 * Math.cos(3 * a + phase) + 0.046 * Math.sin(2 * a)),
            y + dy,
            0.07 * Math.sin(phase),
            0.065 * Math.cos(phase),
          );
          v.z *= 0.86;
          return v;
        };
      const r = 0.795 - j * 0.061;
      strip(edge(r, 0), edge(r, 0.14), windows);
      strip(edge(0.274, 0), edge(0.274, 0.14), windows);
      strip(edge(r, 0.132), edge(r + 0.09, 0.14), bronze);
      strip(edge(r + 0.09, 0.14), edge(r + 0.09, 0.177), ivory);
      strip(edge(r + 0.09, 0.177), edge(0.24, 0.177), ivory);
      strip(edge(0.24, 0.14), edge(0.24, 0.177), bronze);
      strip(edge(r + 0.03, 0.181), edge(r - 0.017, 0.181), green);
      for (let k = 0; k < 32; k++) {
        const p = edge(r + 0.006, 0.19)((k * tau) / 32);
        plant(p, 0.064 + 0.018 * Math.cos(k * 17), k);
      }
    }
    if (level === 3) {
      for (let k = 0; k < 16; k++) {
        const a = (tau * k) / 16;
        beam(point(a, 0.324, 0.76), new T.Vector3(0, 1.025, 0), 0.006, ivory);
      }
      const dome = new T.MeshStandardMaterial({
        color: 0x88cdd2,
        roughness: 0.19,
        transparent: true,
        opacity: 0.56,
      });
      add(
        new T.SphereGeometry(0.324, 32, 12, 0, tau, 0, Math.PI / 2)
          .scale(1, 0.82, 1)
          .translate(0, 0.76, 0),
        dome,
      );
      add(
        new T.TorusGeometry(0.324, 0.016, 6, 64)
          .rotateX(Math.PI / 2)
          .translate(0, 0.76, 0),
        light,
      );
      for (let k = 0; k < 14; k++) {
        const a = k * 0.065 + 2.87;
        const p = point(a, 0.437, 0.846, 0.012, -0.065);
        add(
          new T.BoxGeometry(0.012, 0.017, 0.224)
            .rotateY(a)
            .translate(p.x, p.y, p.z * 0.86),
          bronze,
        );
        if (k % 3 === 0) beam(p.clone().setY(0.762), p, 0.009, ivory);
      }
    }
    disk(0, 0, 0.195, 0.055, 0.016, green);
    for (let k = 0; k < 3; k++)
      plant(
        point(k * 2.1, 0.07, 0.068),
        0.29 + 0.122 * level + 0.055 * Math.sin(k * 4),
        k,
        true,
      );
  }
  if (level === 1) group.scale.set(0.84, 0.87, 0.84);
  for (const [material, parts] of batches) {
    group.add(new T.Mesh(mergeGeometries(parts), material));
    parts.forEach((g) => g.dispose());
  }

  return group;
}
/** Builds the campus in small steps, then returns the function that takes it down. */
export async function mount(
  canvas: HTMLCanvasElement,
  sky: ImageBitmap,
  skyline: ImageBitmap,
  /** The same skyline the right way up, for the windows. */
  photo: HTMLImageElement,
  trees: ImageBitmap,
  view: () => {
    levels: string;
    yaw: number;
    pitch: number;
    zoom: number;
    focus: number;
    interacting: boolean;
    still: boolean;
  },
  wanted: () => boolean,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  // Asking the driver about shader mistakes stops the page, so only do it while developing.
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(34, 1, 0.45, 700);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  await breathe();
  const land = await landscape(scene, skyline, sky, trees);
  const water = ripples(renderer, camera, land.lake);
  const plots = Array.from(
    canvas.parentElement!.querySelectorAll<HTMLElement>(".plot"),
  );
  const bases: T.Group[] = [];
  let closed = false;
  function shadows(root: T.Object3D) {
    root.traverse((o) => {
      if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true;
    });
  }
  function dispose(root: T.Object3D) {
    root.traverse((o) => {
      if (o instanceof T.Mesh || o instanceof T.Points) {
        o.geometry.dispose();
        for (const m of [o.material].flat()) {
          if (m.map !== land.foliage) m.map?.dispose();
          m.dispose();
        }
        if (o instanceof T.InstancedMesh) o.dispose();
      }
    });
  }
  const portals: ReturnType<typeof entrance>[] = [];
  const levels = [0, 0, 0, 0];
  const anchors = pads.map(() => new T.Vector3());
  function roof(i: number) {
    const base = bases[i],
      r = pads[i][2];
    base.updateMatrixWorld(true);
    const probe = new T.Raycaster(
      new T.Vector3(base.position.x, 100, base.position.z),
      new T.Vector3(0, -1, 0),
    );
    if (i === 0) {
      probe.ray.origin.x -= 0.31 * r;
      probe.ray.origin.z -= 0.1 * r;
    }
    if (i === 3 && levels[i] < 3) probe.ray.origin.x += 0.49 * r;
    const hit = probe.intersectObject(base, true)[0];
    anchors[i].copy(hit?.point ?? base.position);
  }
  function replace(i: number, level: number) {
    const [x, z, r] = pads[i];
    if (bases[i]) {
      scene.remove(bases[i]);
      dispose(bases[i]);
    }
    levels[i] = level;
    renderer.shadowMap.needsUpdate = true;
    const base = new T.Group();
    bases[i] = base;
    base.position.set(x, 1.25, z);

    base.scale.setScalar(r);
    const temp = pavilion(i, levels[i], photo, land);

    shadows(temp);
    base.add(temp);
    // Probe the inward facade at door height, including curved and stepped walls.
    const portal = entrance(i, level);
    portals[i] = portal;
    portal.root.rotation.y = entranceYaw(i);
    function fitPortal(building: T.Object3D) {
      base.updateMatrixWorld(true);
      const outward = new T.Vector3(-x, 0, -z).normalize();
      // Outreach has a wide plinth and planted overhangs. Only the middle
      // of the ground-floor glazing measures its actual wall.
      const courtyard = i === 3 && building === temp;
      let depth = courtyard ? 0 : 0.55;
      for (const height of courtyard ? [0.12] : [0.05, 0.12, 0.19, 0.23]) {
        const origin = base.position.clone().addScaledVector(outward, 2 * r);
        origin.y += height * r;
        const hit = new T.Raycaster(
          origin,
          outward.clone().negate(),
        ).intersectObject(building, true)[0];
        if (hit) depth = Math.max(depth, 2 - hit.distance / r);
      }
      portal.root.position
        .copy(outward)
        .multiplyScalar(depth + (courtyard ? 0.1 : 0.025));
      portal.root.position.y = courtyard ? 0.055 * building.scale.y : 0;
    }
    fitPortal(temp);
    shadows(portal.root);
    base.add(portal.root);
    scene.add(base);
    roof(i);
    const file =
      models[
        "./models/" +
          ["hall", "competition", "conference", "commons"][i] +
          "-" +
          levels[i] +
          ".glb"
      ];
    if (file)
      Promise.all([
        file(),
        import("three/examples/jsm/loaders/GLTFLoader.js"),
      ]).then(([url, { GLTFLoader }]) =>
        new GLTFLoader().load(String(url), ({ scene: model }) => {
          if (closed || bases[i] !== base) {
            dispose(model);
            return;
          }
          const box = new T.Box3().setFromObject(model),
            size = box.getSize(new T.Vector3()),
            center = box.getCenter(new T.Vector3());
          const scale = 2 / Math.max(size.x, size.z, size.y * 2);
          model.scale.multiplyScalar(scale);
          model.position
            .set(-center.x, -box.min.y, -center.z)
            .multiplyScalar(scale);
          base.remove(temp);
          dispose(temp);
          shadows(model);
          base.add(model);
          fitPortal(model);
          roof(i);
          renderer.shadowMap.needsUpdate = true;
          schedule();
        }),
      );
  }
  let frame = 0,
    last = 0;
  const idleDelay = 900;
  let idleSince = performance.now();
  let idleTimer: number | undefined;
  const start = view();
  let yaw = start.yaw,
    pitch = start.pitch,
    zoom = start.zoom,
    x = 0,
    z = 0,
    offsetX = 0,
    offsetY = 0;
  const point = new T.Vector3();

  const ray = new T.Raycaster();
  function pick(e: MouseEvent) {
    if (e.target !== canvas) return;
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - rect.left) * 2) / rect.width - 1,
        1 - ((e.clientY - rect.top) * 2) / rect.height,
      ),
      camera,
    );
    const hit = ray.intersectObjects(bases, true)[0];
    if (!hit) return;
    let node: T.Object3D = hit.object;
    while (node.parent && node.parent !== scene) node = node.parent;
    plots[bases.indexOf(node as T.Group)]?.querySelector("button")?.click();
  }
  let atThreshold = false;
  let journey:
    | { index: number; start: number; reverse: boolean; done: () => void }
    | undefined;
  function travel(event: Event) {
    const { index, reverse, done } = (event as CustomEvent).detail;
    journey = { index, reverse, done, start: performance.now() };
    schedule();
  }
  canvas.addEventListener("travel", travel);
  function draw(now: number) {
    frame = 0;
    if (document.hidden || atThreshold) return;
    const target = view(),
      active = target.focus < 4,
      w = canvas.clientWidth,
      h = canvas.clientHeight;
    levels.forEach((n, i) => {
      if (n !== +target.levels[i]) replace(i, +target.levels[i]);
    });
    const small = w <= 940 || w / h <= 13 / 11;
    const factor =
      target.still || journey?.reverse
        ? 1
        : 1 - Math.exp(-Math.min(100, now - last) / (active ? 165 : 80));
    last = now;
    let moving = false;
    function approach(value: number, goal: number) {
      if (Math.abs(value - goal) < 0.0007) return goal;
      moving = true;
      return value + (goal - value) * factor;
    }
    const [tx, tz] = pads[target.focus] || [0, 0];
    const canPan = target.focus <= 4 && !target.still && !target.interacting;
    const idleTime = Math.max(0, (now - idleSince - idleDelay) / 1000);
    const autoPan = canPan && idleTime > 0;
    const drift = autoPan
      ? (active ? 0.1 : 0.14) * Math.sin(idleTime * 0.22)
      : 0;
    const front = active ? portals[target.focus].root.rotation.y : 0;
    const goal = (active ? front : target.yaw) + drift;
    yaw = approach(
      yaw,
      yaw + Math.atan2(Math.sin(goal - yaw), Math.cos(goal - yaw)),
    );
    pitch = approach(pitch, active ? 0.29 : target.pitch);
    zoom = approach(
      zoom,
      active ? (target.focus === 0 ? 1.87 : 2.16) : target.zoom,
    );
    x = approach(x, tx);
    z = approach(z, tz);
    offsetX = approach(offsetX, small ? 0 : active ? -0.18 : 0.062);
    offsetY = approach(offsetY, active ? (small ? -0.212 : 0.047) : 0.082);
    const radius =
      (small
        ? Math.min(202, 152 * Math.max(1, (1.32 * h) / w))
        : 153 * Math.max(1, (1.55 * h) / w)) / zoom;
    const dist = radius * Math.cos(pitch);
    camera.position.set(
      x + Math.sin(yaw) * dist,
      Math.sin(pitch) * radius + 1.25,
      z + Math.cos(yaw) * dist,
    );

    const aim = new T.Vector3(x, 1.25, z);
    let blend = 0;
    if (journey) {
      const { index, start, reverse, done } = journey;
      const portal = portals[index];
      const elapsed = T.MathUtils.clamp((now - start) / 1250, 0, 1);
      const progress = reverse ? 1 - elapsed : elapsed;
      blend = T.MathUtils.smootherstep(progress, 0, 1);
      const open = T.MathUtils.smoothstep(progress, 0.48, 0.83);
      portal.doors[0].rotation.y = open * 1.46;
      portal.doors[1].rotation.y = -open * 1.46;
      const door = portal.root.localToWorld(new T.Vector3(0, 0.11, 0.014));
      const outward = portal.root.getWorldDirection(new T.Vector3());
      // Approach along the facade normal. Stop inside the open door frame.
      const outside = door
        .clone()
        .addScaledVector(outward, pads[index][2] * 1.5);
      outside.y += 3;
      const eye = outside.lerp(
        door.clone().addScaledVector(outward, 0.18),
        T.MathUtils.smootherstep(progress, 0.27, 1),
      );
      camera.position.lerp(eye, T.MathUtils.smootherstep(progress, 0, 0.58));
      aim.lerp(door.clone().addScaledVector(outward, -2), blend);
      // Start the page crossfade while the open doorway still frames the shot.
      if (elapsed >= (reverse ? 1 : 0.82)) {
        if (reverse) portal.doors.forEach((door) => (door.rotation.y = 0));
        journey = undefined;
        done();
        if (!reverse) atThreshold = true;
      }
    }
    camera.lookAt(aim);
    camera.setViewOffset(
      w,
      h,
      -w * offsetX * (1 - blend),
      -h * offsetY * (1 - blend),
      w,
      h,
    );
    camera.updateMatrixWorld();
    water.stop();
    const cache =
      !journey && !autoPan && !moving && !target.still && !document.hidden;
    land.waterFrame(target.still ? 0 : now * 0.001, cache);
    renderer.render(scene, camera);
    if (cache) water.cache(now);
    const occupied: { x: number; y: number }[] = [];
    const projected = anchors
      .map((roof, i) => {
        point.copy(roof).project(camera);
        return {
          i,
          left: ((1 + point.x) * w) / 2,
          top: ((1 - point.y) * h) / 2,
          depth: point.z,
        };
      })
      .sort((a, b) => a.depth - b.depth);
    const half = small ? 76 : Math.max(94, w * 0.062);
    for (const { i, left, top, depth } of projected) {
      const plot = plots[i];
      const minX = small ? 0 : Math.max(156, w * 0.15);
      const visible =
        depth < 1 &&
        depth > 0 &&
        left >= minX &&
        left <= w &&
        top > 12 &&
        top < h;
      plot.style.visibility = visible ? "visible" : "hidden";
      if (!visible) continue;
      const x = T.MathUtils.clamp(left, minX + half, w - half);
      let y = top - 12;
      if (y < 56) y = top + 54;
      for (const other of occupied) {
        if (Math.abs(x - other.x) < half * 2 && Math.abs(y - other.y) < 49)
          y = other.y > 115 ? other.y - 53 : other.y + 53;
      }
      occupied.push({ x, y });
      plot.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      plot.style.setProperty(
        "--tip-offset",
        T.MathUtils.clamp(left - x, -52, 52) + "px",
      );
      plot.dataset.pointer = top < y ? "up" : "down";
    }
    if (atThreshold) return;
    if (journey || moving || autoPan) schedule();
    else if (canPan && idleTimer === undefined) {
      idleTimer = window.setTimeout(
        () => {
          idleTimer = undefined;
          schedule();
        },
        Math.max(1, idleSince + idleDelay - now + 1),
      );
    }
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, 1.65, Math.sqrt(2250000 / (w * h))),
    );
    renderer.setSize(w, h, false);
    schedule();
  }
  /**
   * Everything slow about the first picture, a step at a time: the buildings, the photos, the
   * shaders (which the graphics driver prepares in the background), and then a practice
   * picture of a few objects at a time that nobody sees.
   */
  async function prepare() {
    for (let i = 0; i < pads.length && wanted(); i++) {
      replace(i, +start.levels[i]);
      await breathe();
    }
    for (const texture of [land.panorama, land.skyline, land.foliage]) {
      if (!wanted()) return;
      renderer.initTexture(texture);
      await breathe();
    }
    if (!wanted()) return;
    camera.position.set(0, 90, 150);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const parts = scene.children.filter(
      (part) => !(part instanceof T.Light) && part !== land.water,
    );
    const shaders: Promise<unknown>[] = [
      renderer.compileAsync(land.water, camera, scene),
    ];
    for (const part of parts) {
      if (!wanted()) return;
      // The reflection in the water uses its own version of every shader.
      renderer.setRenderTarget(land.mirror);
      shaders.push(renderer.compileAsync(part, camera, scene));
      renderer.setRenderTarget(null);
      shaders.push(renderer.compileAsync(part, camera, scene));
      await breathe();
    }
    await Promise.all(shaders);
    for (const part of parts) part.visible = false;
    for (let i = 0; i < parts.length && wanted(); i += 3) {
      const few = parts.slice(i, i + 3);
      for (const part of few) part.visible = true;
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      for (const part of few) part.visible = false;
      await breathe();
    }
    for (const part of parts) part.visible = true;
    renderer.shadowMap.needsUpdate = true;
  }
  await prepare();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  canvas.addEventListener("click", pick);
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function restartIdle() {
    clearTimeout(idleTimer);
    idleTimer = undefined;
    idleSince = performance.now();
    schedule();
  }
  function visibility() {
    if (document.hidden) water.stop();
    else restartIdle();
  }
  document.addEventListener("visibilitychange", visibility);
  function lost(event: Event) {
    water.stop();
    event.preventDefault();
    canvas.dataset.ready = "fallback";
  }
  function restored() {
    renderer.shadowMap.needsUpdate = true;
    schedule();
    canvas.dataset.ready = "yes";
  }
  canvas.addEventListener("viewchange", restartIdle);
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restored);
  cancelAnimationFrame(frame);
  draw(performance.now());
  canvas.dataset.ready = "yes";
  return () => {
    closed = true;
    clearTimeout(idleTimer);
    cancelAnimationFrame(frame);
    canvas.removeEventListener("viewchange", restartIdle);
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", restored);
    observer.disconnect();
    document.removeEventListener("visibilitychange", visibility);
    water.dispose();
    land.dispose();
    canvas.removeEventListener("travel", travel);
    canvas.removeEventListener("click", pick);
    dispose(scene);
    renderer.dispose();
  };
}
