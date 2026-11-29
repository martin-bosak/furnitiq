import * as THREE from "three";

/**
 * Doors and lamps of the house model. Door leaves are GLB nodes with extras { cat: "door", door,
 * door_group, kind, openAngle, slide }, their origin on the hinge axis; lamps are empty nodes { cat: "lamp", energy, item } where the
 * Blender model has a light.
 */
/** A door leaf; `t` is its opening (0 closed .. 1 open). Swing leaves rotate about their hinge
 * (the node origin) by `openAngle`; sliding leaves move by `slide`. Leaves with the same `group`
 * (double doors) open and close together. */
export type Door = {
  id: string;
  group: string;
  obj: THREE.Object3D;
  label: string;
  kind: "swing" | "slide";
  openAngle: number;
  slide: THREE.Vector3;
  base: THREE.Vector3;
  open: boolean;
  t: number;
};
export type Lamp = { obj: THREE.Object3D; energy: number; color: THREE.Color; floor: number; item?: THREE.Object3D; local?: THREE.Vector3 };

export const DOORS = new Map<string, Door>();
export const LAMPS: Lamp[] = [];

export function doorOf(o: THREE.Object3D | null): Door | null {
  for (let p = o; p; p = p.parent) if (p.userData.cat === "door") return DOORS.get(p.userData.door) ?? null;
  return null;
}

/** Open or close a door; all leaves of the same door (double doors) move together. */
export function toggleDoor(d: Door, open = !d.open) {
  for (const x of DOORS.values()) if (x.group === d.group) x.open = open;
}

/** Move leaves towards their target; returns true while any door is moving. */
export function stepDoors(dt: number) {
  let moving = false;
  for (const d of DOORS.values()) {
    const tgt = d.open ? 1 : 0;
    if (d.t === tgt) continue;
    moving = true;
    const sp = (d.kind === "slide" ? 1.6 : 2.6 / Math.max(0.5, Math.abs(d.openAngle))) * dt;
    d.t = Math.abs(tgt - d.t) <= sp ? tgt : d.t + Math.sign(tgt - d.t) * sp;
    if (d.kind === "slide") d.obj.position.copy(d.base).addScaledVector(d.slide, d.t);
    else d.obj.rotation.y = d.openAngle * d.t;
  }
  return moving;
}

export function doorsMoving() {
  for (const d of DOORS.values()) if (d.t !== (d.open ? 1 : 0)) return true;
  return false;
}

/** World position of a lamp (lamps on furniture follow the moved piece). */
export function lampPos(l: Lamp, out: THREE.Vector3) {
  if (l.item && l.local) return l.item.localToWorld(out.copy(l.local));
  return l.obj.getWorldPosition(out);
}
export function lampOn(l: Lamp) {
  if (!l.item) return true;
  for (let p: THREE.Object3D | null = l.item; p; p = p.parent) if (!p.visible) return false;
  return true;
}
