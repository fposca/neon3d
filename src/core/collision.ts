import * as THREE from "three";

export type AABB = { minX:number; maxX:number; minZ:number; maxZ:number; mesh?: THREE.Object3D };

export function aabbsFromMeshes(root: THREE.Group): AABB[] {
  const A: AABB[] = [];
  root.traverse(o => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const b = new THREE.Box3().setFromObject(m);
    A.push({ minX:b.min.x, maxX:b.max.x, minZ:b.min.z, maxZ:b.max.z, mesh:o });
  });
  return A;
}

function overlapsZ(z:number, r:number, a:AABB){ return (z + r) > a.minZ && (z - r) < a.maxZ; }
function overlapsX(x:number, r:number, a:AABB){ return (x + r) > a.minX && (x - r) < a.maxX; }

/** Resuelve movimiento con deslizamiento: primero X, luego Z. */
export function resolveMoveXZ(pos: THREE.Vector3, radius:number, dx:number, dz:number, colliders:AABB[]) {
  let nx = pos.x + dx, nz = pos.z;

  // eje X
  if (dx !== 0) {
    for (const a of colliders) {
      if (!overlapsZ(nz, radius, a)) continue;
      if (nx + radius <= a.minX || nx - radius >= a.maxX) continue;
      if (dx > 0) nx = Math.min(nx, a.minX - radius);
      else        nx = Math.max(nx, a.maxX + radius);
    }
  }

  // eje Z
  nz = pos.z + dz;
  if (dz !== 0) {
    for (const a of colliders) {
      if (!overlapsX(nx, radius, a)) continue;
      if (nz + radius <= a.minZ || nz - radius >= a.maxZ) continue;
      if (dz > 0) nz = Math.min(nz, a.minZ - radius);
      else        nz = Math.max(nz, a.maxZ + radius);
    }
  }

  pos.x = nx; pos.z = nz;
}
