import { useEffect, useRef } from "react";
import * as THREE from "three";

type Props = {
  camera: THREE.Camera | null;         // <- ahora puede ser null
  wallsRoot: THREE.Group | null;
  enemiesRoot: THREE.Group | null;
  size?: number;
  worldHalf?: number;
};

export default function Minimap({ camera, wallsRoot, enemiesRoot, size=140, worldHalf=30 }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!camera || !ref.current) return;       // <- no dibujar hasta tener cámara
    const ctx = ref.current.getContext("2d")!;
    let raf = 0;

    const toMini = (x:number, z:number) => {
      const W = size, H = size;
      const nx = (x / (worldHalf*2)) * W + W/2;
      const nz = (z / (worldHalf*2)) * H + H/2;
      return [nx, nz] as const;
    };

    const draw = () => {
      const W = size, H = size;
      ctx.clearRect(0,0,W,H);
      ctx.fillStyle = "#0b0b0c"; ctx.fillRect(0,0,W,H);
      ctx.strokeStyle="#444"; ctx.strokeRect(0,0,W,H);

      if (wallsRoot) {
        ctx.fillStyle = "#7a5e7a";
        wallsRoot.traverse(o=>{
          const m = o as THREE.Mesh;
          if (!m.isMesh) return;
          const b = new THREE.Box3().setFromObject(m);
          const [x0,z0] = toMini(b.min.x, b.min.z);
          const [x1,z1] = toMini(b.max.x, b.max.z);
          ctx.fillRect(x0, z0, x1-x0, z1-z0);
        });
      }

      const [px,pz] = toMini((camera as any).position.x, (camera as any).position.z);
      ctx.fillStyle = "#ffdd55"; ctx.beginPath(); ctx.arc(px, pz, 4, 0, Math.PI*2); ctx.fill();

      if (enemiesRoot) {
        ctx.fillStyle = "#ff4b4b";
        enemiesRoot.children.forEach(e=>{
          const p = (e as any).position as THREE.Vector3;
          const [ex,ez] = toMini(p.x, p.z);
          ctx.beginPath(); ctx.arc(ex, ez, 3, 0, Math.PI*2); ctx.fill();
        });
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return ()=> cancelAnimationFrame(raf);
  }, [camera, wallsRoot, enemiesRoot, size, worldHalf]);

  return (
    <canvas
      ref={ref}
      width={size} height={size}
      style={{ position:"fixed", right:10, top:10, width:size, height:size, border:"1px solid #444", background:"#0b0b0c" }}
    />
  );
}
