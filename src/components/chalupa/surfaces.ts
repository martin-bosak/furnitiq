"use client";

import * as THREE from "three";

/**
 * Photo-scanned PBR surfaces for the Chalupa model.
 *
 * The GLB has no UVs (Blender materials were procedural), so every mesh gets box-projected UVs in
 * world metres at load time; texture repeat is then 1 / real-world tile size, so a plank or a
 * brick is its true size everywhere. Textures are CC0 from Poly Haven (public/assets/LICENSE.md),
 * re-encoded: colour 2048 px, normal and ARM (AO, roughness, metalness) 1024 px.
 * Each textured material is tinted so its average colour stays the hand-tuned one.
 */

type TexSet = {
  /** File prefix under /assets/textures/. */
  file: string;
  /** Real-world size of one tile, metres. */
  size: number;
  /** Mean sRGB colour of the colour map (for tinting). */
  mean: [number, number, number];
  /** "arm" = packed AO/roughness/metalness; "rough" = plain roughness map (older sets). */
  pack: "arm" | "rough";
};

const S = (file: string, size: number, mean: [number, number, number], pack: TexSet["pack"] = "arm"): TexSet => ({ file, size, mean, pack });

const SETS = {
  logRough: S("chalupa/rough_wood", 0.5, [0.417, 0.383, 0.341]),
  logFine: S("chalupa/fine_grained_wood", 0.6, [0.258, 0.189, 0.129]),
  floorPlanks: S("chalupa/wood_floor_worn", 2.0, [0.538, 0.346, 0.183]),
  boards: S("chalupa/wood_planks", 1.5, [0.473, 0.346, 0.223]),
  deck: S("chalupa/old_wood_floor", 3.0, [0.339, 0.285, 0.243]),
  siding: S("chalupa/weathered_plank_siding", 1.57, [0.297, 0.239, 0.195]),
  slates: S("chalupa/roof_slates_03", 3.0, [0.442, 0.433, 0.407]),
  stone: S("chalupa/rustic_stone_wall", 1.52, [0.466, 0.401, 0.3]),
  brick: S("chalupa/red_brick", 1.4, [0.557, 0.403, 0.315]),
  floorTiles: S("chalupa/square_tiles", 2.4, [0.41, 0.372, 0.334]),
  wallTiles: S("chalupa/long_white_tiles", 1.27, [0.805, 0.778, 0.713]),
  pavers: S("chalupa/concrete_pavers", 1.92, [0.405, 0.369, 0.325]),
  render: S("chalupa/white_rough_plaster", 1.0, [0.716, 0.71, 0.681]),
  clay: S("chalupa/clay_plaster", 2.0, [0.448, 0.353, 0.235]),
  grass: S("chalupa/leafy_grass", 2.0, [0.592, 0.515, 0.35]),
  leather: S("chalupa/brown_leather", 0.4, [0.317, 0.178, 0.062]),
  wool: S("chalupa/wool_boucle", 0.35, [0.462, 0.427, 0.379]),
  // Older sets shared with the studio.
  plaster: S("painted_plaster_wall", 2.0, [0.942, 0.942, 0.942], "rough"),
  oak: S("oak_veneer_01", 1.83, [0.632, 0.494, 0.343], "rough"),
  cherry: S("cherry_veneer", 1.0, [0.879, 0.689, 0.517], "rough"),
  linen: S("rough_linen", 0.27, [0.843, 0.843, 0.843], "rough"),
} satisfies Record<string, TexSet>;

type SetId = keyof typeof SETS;

type Spec = {
  set: SetId;
  /** Target average colour; defaults to the material's own. */
  color?: string;
  /** Normal map strength. */
  normal?: number;
  /** Multiplies the roughness map. */
  rough?: number;
  ao?: number;
  /** Turn the texture 90° (wood grain along the logs). */
  rot?: boolean;
  /** Extra scale on the tile size. */
  scale?: number;
};

/** GLB material name -> surface. Colours are the hand-tuned averages the model had before. */
const SURFACES: Record<string, Spec> = {
  // Log walls, beams and fascia: grain along the logs.
  wall_log: { set: "logFine", color: "#7a5233", normal: 1.2 },
  facade_log: { set: "logRough", color: "#6e4a2e", rot: true, normal: 1.4 },
  beam: { set: "logRough", color: "#7d5636", rot: true },
  fascia: { set: "logRough", color: "#5b4330", rot: true },
  chinking: { set: "clay", color: "#b9ad97", normal: 1.5 },
  // Floors, stairs, ceilings, trim.
  floor_wood: { set: "floorPlanks", color: "#b58a5c", rough: 0.85 },
  stair: { set: "oak", color: "#bf8f5a" },
  trim_wood: { set: "oak", color: "#c39565" },
  ceil_boards_old: { set: "boards", color: "#9a7048" },
  ceil_planed: { set: "boards", color: "#c49a6a" },
  roof_lining: { set: "boards", color: "#b08a60" },
  deck: { set: "deck" },
  clad_chevron: { set: "siding" },
  clad_chevron_b: { set: "siding" },
  clad_wood: { set: "siding" },
  clad_dark: { set: "siding" },
  // Plaster and render.
  wall_plaster: { set: "plaster", color: "#ece8e0", normal: 0.35 },
  ceil_white: { set: "plaster", normal: 0.3 },
  ceil_fibre: { set: "plaster", normal: 0.3 },
  ceil_bilomodra: { set: "plaster", normal: 0.3 },
  reveal_white: { set: "plaster", normal: 0.3 },
  slab: { set: "plaster", normal: 0.3 },
  facade_plaster: { set: "plaster", color: "#e4dfd5", scale: 1.4, normal: 1.1 },
  zidka_omitka: { set: "render" },
  // Roof, stone, brick, tiles, paving.
  roof_dacora: { set: "slates", color: "#34363b", scale: 0.8 },
  shingle_wall: { set: "slates", scale: 0.6 },
  stone: { set: "stone" },
  plinth: { set: "stone" },
  granite: { set: "stone", rough: 0.8 },
  floor_stone: { set: "stone", normal: 0.6 },
  chimney: { set: "brick" },
  floor_brick: { set: "brick", normal: 0.7 },
  floor_tile: { set: "wallTiles", color: "#d9d3c8", rough: 0.6, scale: 2 },
  wall_tile: { set: "wallTiles", rough: 0.5, normal: 0.6 },
  paving: { set: "pavers" },
  // Furniture.
  f_leather: { set: "leather", scale: 1.5 },
  f_wool_grey: { set: "wool" },
  f_sofa: { set: "wool" },
  f_headb: { set: "wool" },
  f_fabric_dark: { set: "wool" },
  f_pillow2: { set: "wool" },
  f_blanket: { set: "wool", scale: 1.6 },
  f_rug: { set: "wool", scale: 1.4 },
  f_linen: { set: "linen" },
  f_canvas: { set: "linen" },
  f_rope: { set: "linen", scale: 0.6 },
  f_walnut: { set: "cherry" },
  f_ply: { set: "oak", scale: 0.7 },
};

/** Smooth, hard or metallic surfaces that need no texture, only better PBR values. */
const FINISH: Record<string, Partial<Pick<THREE.MeshStandardMaterial, "roughness" | "metalness" | "envMapIntensity">>> = {
  door_wood: { roughness: 0.38 },
  window_frame: { roughness: 0.3 },
  trim_ext: { roughness: 0.38 },
  roof_metal: { roughness: 0.42, metalness: 0.75 },
  zinc: { roughness: 0.32, metalness: 0.9 },
  steel: { roughness: 0.38, metalness: 0.9 },
  chimney_cap: { roughness: 0.45, metalness: 0.7 },
  f_chrome: { roughness: 0.06, metalness: 1, envMapIntensity: 1.4 },
  f_steel: { roughness: 0.25, metalness: 1, envMapIntensity: 1.2 },
  f_iron: { roughness: 0.55, metalness: 0.8 },
  f_mirror: { roughness: 0.02, metalness: 1, envMapIntensity: 1.5 },
  f_ceramic: { roughness: 0.08, envMapIntensity: 1.2 },
  f_kachle_zel: { roughness: 0.12, envMapIntensity: 1.2 },
  f_kachle_krem: { roughness: 0.12, envMapIntensity: 1.2 },
  f_tub: { roughness: 0.15 },
  f_screen: { roughness: 0.05, envMapIntensity: 1.3 },
};

// ---------------------------------------------------------------- textures
const loader = typeof window !== "undefined" ? new THREE.TextureLoader() : null;
const base = new Map<string, THREE.Texture>();
const clones = new Map<string, THREE.Texture>();

function tex(set: TexSet, map: "diff" | "nor" | "arm" | "rough", repeat: number, rot: boolean) {
  const key = `${set.file}_${map}|${repeat.toFixed(4)}|${rot ? 1 : 0}`;
  const hit = clones.get(key);
  if (hit) return hit;
  let b = base.get(`${set.file}_${map}`);
  if (!b) {
    b = loader!.load(`/assets/textures/${set.file}_${map}.jpg`);
    b.wrapS = b.wrapT = THREE.RepeatWrapping;
    b.anisotropy = 16;
    if (map === "diff") b.colorSpace = THREE.SRGBColorSpace;
    base.set(`${set.file}_${map}`, b);
  }
  // Clones share the image (one GPU upload); only the transform differs.
  const t = b.clone();
  t.repeat.set(repeat, repeat);
  t.rotation = rot ? Math.PI / 2 : 0;
  clones.set(key, t);
  return t;
}

/** Colour that, multiplied with a texture of the given mean, averages to `target` (both linear). */
function tint(target: THREE.Color, mean: [number, number, number]) {
  const m = new THREE.Color().setRGB(...mean, THREE.SRGBColorSpace);
  return new THREE.Color(Math.min(2, target.r / m.r), Math.min(2, target.g / m.g), Math.min(2, target.b / m.b));
}

export function isTextured(materialName: string) {
  return materialName in SURFACES;
}

/** Applies textures and finish to a GLB material in place. Returns true if it is textured (needs UVs). */
export function dressMaterial(m: THREE.MeshStandardMaterial): boolean {
  const f = FINISH[m.name];
  if (f) Object.assign(m, f);
  const spec = SURFACES[m.name];
  if (!spec) return false;
  const set = SETS[spec.set];
  const rep = 1 / (set.size * (spec.scale ?? 1));
  const rot = !!spec.rot;
  const target = spec.color ? new THREE.Color(spec.color) : m.color.clone();
  m.map = tex(set, "diff", rep, rot);
  m.color.copy(tint(target, set.mean));
  m.normalMap = tex(set, "nor", rep, rot);
  const n = spec.normal ?? 1;
  m.normalScale.set(n, n);
  if (set.pack === "arm") {
    const arm = tex(set, "arm", rep, rot);
    m.roughnessMap = arm; // green channel
    m.aoMap = arm; // red channel
    m.aoMapIntensity = spec.ao ?? 0.7;
  } else {
    m.roughnessMap = tex(set, "rough", rep, rot);
  }
  m.roughness = spec.rough ?? 1;
  m.metalness = 0;
  m.needsUpdate = true;
  return true;
}

/** Grass for the ground disc, fading out at the edge. */
export function grassMaterial(radius: number): THREE.MeshStandardMaterial {
  const set = SETS.grass;
  const rep = (radius * 2) / set.size; // circleGeometry UVs span 0..1 across the diameter
  const m = new THREE.MeshStandardMaterial({
    map: tex(set, "diff", rep, false),
    normalMap: tex(set, "nor", rep, false),
    roughnessMap: tex(set, "arm", rep, false),
    aoMap: tex(set, "arm", rep, false),
    aoMapIntensity: 0.8,
    color: tint(new THREE.Color("#3f5426"), set.mean),
    roughness: 1,
    transparent: true,
    depthWrite: true,
  });
  // Radial fade so the lawn melts into the sky instead of ending in a hard circle.
  const cv = document.createElement("canvas");
  cv.width = cv.height = 256;
  const g = cv.getContext("2d")!;
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, "#fff");
  grd.addColorStop(0.62, "#fff");
  grd.addColorStop(1, "#000");
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  m.alphaMap = new THREE.CanvasTexture(cv);
  return m;
}

// ---------------------------------------------------------------- box-projected UVs
const rebuilt = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();

/**
 * Gives a mesh UVs in world metres by box projection: each triangle is projected along the axis
 * its normal faces most. Vertices shared by triangles that project differently are split, so
 * there is no smearing at corners. Done once per geometry, before collision BVHs are built.
 */
export function boxProjectUVs(mesh: THREE.Mesh, alignToLongAxis: boolean) {
  const old = mesh.geometry;
  const done = rebuilt.get(old);
  if (done) {
    mesh.geometry = done;
    return;
  }
  if (old.attributes.uv) return;

  const pos = old.attributes.position as THREE.BufferAttribute;
  const n = pos.count;
  const idx = old.index;
  const tris = idx ? idx.count / 3 : n / 3;
  const m = mesh.matrixWorld;

  const wp = new Float32Array(n * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(m);
    wp[i * 3] = v.x;
    wp[i * 3 + 1] = v.y;
    wp[i * 3 + 2] = v.z;
  }

  const key = new Map<number, number>();
  const src: number[] = [];
  const axis: number[] = [];
  const index = new Uint32Array(tris * 3);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < tris; t++) {
    const i0 = idx ? idx.getX(t * 3) : t * 3;
    const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
    a.fromArray(wp, i0 * 3);
    b.fromArray(wp, i1 * 3).sub(a);
    c.fromArray(wp, i2 * 3).sub(a);
    b.cross(c);
    const ax = Math.abs(b.x), ay = Math.abs(b.y), az = Math.abs(b.z);
    const k = ay >= ax && ay >= az ? 1 : ax >= az ? 0 : 2;
    const corners = [i0, i1, i2];
    for (let j = 0; j < 3; j++) {
      const vi = corners[j];
      const kk = vi * 3 + k;
      let ni = key.get(kk);
      if (ni === undefined) {
        ni = src.length;
        src.push(vi);
        axis.push(k);
        key.set(kk, ni);
      }
      index[t * 3 + j] = ni;
    }
  }

  const geo = new THREE.BufferGeometry();
  for (const [name, attr] of Object.entries(old.attributes)) {
    const s = attr.itemSize;
    const Arr = (attr.array as Float32Array).constructor as new (len: number) => Float32Array;
    const out = new Arr(src.length * s);
    const ba = attr as THREE.BufferAttribute;
    for (let i = 0; i < src.length; i++) for (let k = 0; k < s; k++) out[i * s + k] = ba.getComponent(src[i], k);
    geo.setAttribute(name, new THREE.BufferAttribute(out, s, attr.normalized));
  }
  // Structure: u follows the longer of the two in-plane extents of the piece, so wood grain runs
  // along a post, a beam or a log, and floor planks along the room.
  // Furniture and doors keep one fixed orientation instead: their parts often overlap flush (a door
  // leaf on a carcass), and if two coplanar faces got grain at 90° to each other the depth fight
  // between them would show as flickering hatching. With one world-space mapping they look the same.
  const ext = alignToLongAxis ? new THREE.Box3().setFromArray(wp).getSize(new THREE.Vector3()) : new THREE.Vector3();
  const uv = new Float32Array(src.length * 2);
  for (let i = 0; i < src.length; i++) {
    const p = src[i] * 3;
    const x = wp[p], y = wp[p + 1], z = wp[p + 2];
    let u: number, w: number;
    if (axis[i] === 0) ext.y > ext.z * 1.5 ? ((u = y), (w = z)) : ((u = z), (w = y));
    else if (axis[i] === 2) ext.y > ext.x * 1.5 ? ((u = y), (w = x)) : ((u = x), (w = y));
    else ext.z > ext.x ? ((u = z), (w = x)) : ((u = x), (w = z));
    uv[i * 2] = u;
    uv[i * 2 + 1] = w;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(src.length > 65535 ? index : Uint16Array.from(index), 1));
  for (const g of old.groups) geo.addGroup(g.start, g.count, g.materialIndex);
  geo.userData = old.userData;
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  rebuilt.set(old, geo);
  mesh.geometry = geo;
  old.dispose();
}

/**
 * For the path tracer, glass (windows, water, screen covers) becomes real thin transmissive glass:
 * the meshes get a physical twin of their material while photo mode is on.
 */
export function swapGlassForPathTracing(root: THREE.Object3D, mats: THREE.Material[], on: boolean) {
  const set = new Set(mats);
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material)) return;
    if (on && set.has(mesh.material)) {
      const m = mesh.material as THREE.MeshStandardMaterial;
      mesh.userData.rasterMaterial = m;
      m.userData.photoTwin ??= new THREE.MeshPhysicalMaterial({
        name: m.name,
        color: m.name === "f_blackglass" ? "#30343a" : "#ffffff",
        transmission: 1,
        ior: m.name === "f_water" ? 1.33 : 1.5,
        roughness: 0,
        metalness: 0,
        side: THREE.DoubleSide,
      });
      mesh.material = m.userData.photoTwin as THREE.Material;
    } else if (!on && mesh.userData.rasterMaterial) {
      mesh.material = mesh.userData.rasterMaterial as THREE.Material;
      delete mesh.userData.rasterMaterial;
    }
  });
}
