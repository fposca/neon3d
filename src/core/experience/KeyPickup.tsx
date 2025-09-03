import React, { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

type Props = { pos: [number, number, number]; onPick: () => void };

export default function KeyPickup({ pos, onPick }: Props) {
  const { camera, scene } = useThree();
  const m = useRef<THREE.Mesh>(null!);
  const taken = useRef(false);
  const t = useRef(0);

  useEffect(() => { m.current.position.set(...pos); }, [pos]);

  useFrame((_, dt) => {
    if (taken.current) return;
    t.current += dt;

    // giro + flotación leve
    m.current.rotation.y += dt * 2.0;
    m.current.position.y = pos[1] + Math.sin(t.current * 2.2) * 0.08;

    // distancia en planta (ignora altura)
    const camXZ = new THREE.Vector2(camera.position.x, camera.position.z);
    const keyXZ = new THREE.Vector2(m.current.position.x, m.current.position.z);
    const planar = camXZ.distanceTo(keyXZ);

    if (planar < 1.1) {
      taken.current = true;
      onPick();
      scene.remove(m.current);
      (m.current.geometry as THREE.BufferGeometry).dispose();
      (m.current.material as THREE.Material).dispose();
    }
  });

  return (
    <mesh ref={m}>
      <torusGeometry args={[0.25, 0.07, 12, 20]} />
      <meshStandardMaterial color={0xffdd33} emissive={0x332200} />
    </mesh>
  );
}
