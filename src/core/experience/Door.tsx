import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

type Props = {
  /** posición centro de la puerta */
  pos: [number, number, number];
  /** ancho, alto, grosor */
  size?: [number, number, number];
  /** rotación en radianes (Y) — 0 = eje Z, Math.PI/2 = eje X */
  rotY?: number;
  /** si está desbloqueada (tenés la llave) */
  unlocked: boolean;
  /** callback al abrir por primera vez (para quitar collider fuera) */
  onOpen?: (mesh: THREE.Mesh) => void;
};

export default function Door({ pos, size=[3,3,0.6], rotY=0, unlocked, onOpen }: Props) {
  const mesh = useRef<THREE.Mesh>(null!);
  const opened = useRef(false);
  const yTarget = useRef(0); // Y inicial
  const mat = useMemo(()=>new THREE.MeshStandardMaterial({ color: unlocked?0x66ccff:0xffaa33, roughness:0.7 }), [unlocked]);

  useEffect(()=>{ if (mesh.current) yTarget.current = mesh.current.position.y; },[]);
  useEffect(()=>{
    if (unlocked && !opened.current) {
      opened.current = true;
      onOpen?.(mesh.current);
    }
  }, [unlocked, onOpen]);

  useFrame((_, dt)=>{
    if (opened.current) {
      // anim “subir”
      mesh.current.position.y = THREE.MathUtils.lerp(mesh.current.position.y, yTarget.current + 3.4, 1 - Math.pow(0.001, dt));
    }
  });

  return (
    <mesh ref={mesh} position={pos} rotation={[0, rotY, 0]}>
      <boxGeometry args={size} />
      <meshStandardMaterial {...(mat as any)} />
    </mesh>
  );
}
