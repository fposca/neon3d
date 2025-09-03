import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useTilingTexture, asset } from "../textures";

type Props = {
  onWallsReady: (root: THREE.Group) => void;
  door?: React.ReactNode;
};

export default function World({ onWallsReady, door }: Props) {
  const wallsRef = useRef<THREE.Group>(null!);

  // === Texturas ===
  const wallMap  = useTilingTexture(asset("textures/walls/brick_albedo.jpg"), [16, 2]);
  const floorMap = useTilingTexture(asset("textures/floors/concrete_albedo.jpg"), [12, 12]);

  const wallMat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: wallMap, roughness: 0.9, metalness: 0.0 }),
    [wallMap]
  );
  const floorMat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: floorMap, roughness: 1.0, metalness: 0.0 }),
    [floorMap]
  );

  useEffect(() => {
    onWallsReady(wallsRef.current);
    return () => {
      wallMat.dispose();
      floorMat.dispose();
    };
  }, [onWallsReady, wallMat, floorMat]);

  // Arena simple: anillo rectangular y algunos muros internos
  // Dimensiones base para que coincidan con tu minimapa
  const W = 60, H = 60, TH = 3; // ancho/alto piso, altura muro

  return (
    <group>
      {/* Luz mínima para que se vea el normal shading */}
      <hemisphereLight intensity={0.35} />
      <directionalLight position={[10, 20, 10]} intensity={0.9} />

      {/* Suelo */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[W, H, 1, 1]} />
        <meshStandardMaterial {...floorMat} />
      </mesh>

      {/* Paredes (borde) */}
      <group ref={wallsRef}>
        {/* Norte */}
        <mesh position={[0, TH / 2, -H / 2]} castShadow>
          <boxGeometry args={[W, TH, 0.6]} />
          <meshStandardMaterial {...wallMat} />
        </mesh>
        {/* Sur */}
        <mesh position={[0, TH / 2, H / 2]} castShadow>
          <boxGeometry args={[W, TH, 0.6]} />
          <meshStandardMaterial {...wallMat} />
        </mesh>
        {/* Este */}
        <mesh position={[W / 2, TH / 2, 0]} castShadow>
          <boxGeometry args={[0.6, TH, H]} />
          <meshStandardMaterial {...wallMat} />
        </mesh>
        {/* Oeste */}
        <mesh position={[-W / 2, TH / 2, 0]} castShadow>
          <boxGeometry args={[0.6, TH, H]} />
          <meshStandardMaterial {...wallMat} />
        </mesh>

        {/* Obstáculos internos simples */}
        <mesh position={[0, TH / 2, -10]} castShadow>
          <boxGeometry args={[10, TH, 0.6]} />
          <meshStandardMaterial {...wallMat} />
        </mesh>
        <mesh position={[-12, TH / 2, 10]} castShadow>
          <boxGeometry args={[0.6, TH, 12]} />
          <meshStandardMaterial {...wallMat} />
        </mesh>
        <mesh position={[14, TH / 2, 12]} castShadow>
          <boxGeometry args={[0.6, TH, 16]} />
          <meshStandardMaterial {...wallMat} />
        </mesh>
      </group>

      {/* Puerta (si nos pasaste el JSX) */}
      {door}
    </group>
  );
}
