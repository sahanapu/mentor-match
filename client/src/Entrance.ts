import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Local +Z points out of the doorway, toward the campus plaza. */
export function entrance(index: number, level: number) {
  const root = new T.Group();
  const stone = new T.MeshStandardMaterial({ color: 0xf3ebdb });
  const trim = new T.MeshStandardMaterial({
    color: [0xbb8043, 0x466589, 0x368584, 0x917356][index],
    metalness: 0.35,
    roughness: 0.4,
  });
  const glass = new T.MeshStandardMaterial({ color: 0x203647, roughness: 0.2 });
  const glow = new T.MeshBasicMaterial({ color: 0xffe1a8 });
  const batches = new Map<T.Material, T.BufferGeometry[]>();
  function block(
    material: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const parts = batches.get(material) ?? [];
    parts.push(new T.BoxGeometry(w, h, d).translate(x, y, z));
    batches.set(material, parts);
  }
  // Recessed vestibule, broad landing and three shallow treads.
  block(glass, 0, 0.13, -0.12, 0.38, 0.26, 0.24);
  block(stone, 0, 0.012, 0.048, 0.47, 0.024, 0.16);
  for (let n = 0; n < 3; n++)
    block(
      stone,
      0,
      0.004 + n * 0.007,
      0.165 - n * 0.028,
      0.5 - n * 0.02,
      0.008,
      0.032,
    );
  block(trim, 0, 0.243, 0.035, 0.49, 0.018, 0.22);
  block(stone, 0, 0.26, 0.035, 0.5, 0.016, 0.225);
  block(glow, 0, 0.231, 0.119, 0.39, 0.005, 0.009);
  for (const side of [-1, 1]) {
    block(stone, side * 0.202, 0.125, -0.09, 0.034, 0.25, 0.35);
    block(trim, side * 0.18, 0.127, 0.097, 0.014, 0.218, 0.014);
    block(stone, side * 0.18, 0.034, 0.097, 0.025, 0.022, 0.024);
    block(glow, side * 0.147, 0.124, 0.007, 0.009, 0.082, 0.009);
    for (let i = 0; i < level + 2; i++)
      block(
        trim,
        side * (0.116 + i * 0.014),
        0.123,
        0.004,
        0.005,
        0.198,
        0.009,
      );
  }
  block(trim, 0, 0.195, 0.009, 0.225, 0.012, 0.018);
  for (let i = -2; i <= 2; i++)
    block(trim, i * 0.05, 0.214, 0.008, 0.004, 0.027, 0.01);
  // Each hall has its own illuminated pattern across the canopy.
  const marks = index + 1;
  for (let i = 0; i < marks; i++)
    block(
      glow,
      (i - (marks - 1) / 2) * 0.024,
      0.243,
      0.146,
      0.014,
      0.009,
      0.003,
    );
  for (const [material, parts] of batches) {
    root.add(new T.Mesh(mergeGeometries(parts), material));
    parts.forEach((part) => part.dispose());
  }
  const doors = [-1, 1].map((side) => {
    const pivot = new T.Group();
    pivot.position.set(side * 0.107, 0.024, 0.014);
    const pane = new T.Mesh(new T.BoxGeometry(0.106, 0.165, 0.006), glass);
    pane.position.set(-side * 0.053, 0.083, 0);
    const handle = new T.Mesh(new T.BoxGeometry(0.004, 0.055, 0.008), glow);
    handle.position.set(-side * 0.096, 0.078, 0.007);
    const rail = new T.Mesh(new T.BoxGeometry(0.106, 0.009, 0.008), trim);
    rail.position.set(-side * 0.053, 0.017, 0.002);
    pivot.add(pane, handle, rail);
    root.add(pivot);
    return pivot;
  });
  return { root, doors };
}
