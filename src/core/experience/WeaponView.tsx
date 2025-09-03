// src/core/experience/WeaponView.tsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { WeaponId } from "./Weapon";
import { asset } from "../asset";

type Props = { weapon: WeaponId };

// Ruta dentro de /public (usa tu helper asset())
const MAP: Record<WeaponId, string> = {
  pistol:  "textures/weapons/pistol.png",
  shotgun: "textures/weapons/shotgun.png",
  double:  "textures/weapons/double.png",
  smg:     "textures/weapons/smg.png",
};

export default function WeaponView({ weapon }: Props) {
  const { camera } = useThree();
  const group = useRef<THREE.Group>(null);
  const mesh  = useRef<THREE.Mesh>(null);
  const [tex, setTex] = useState<THREE.Texture | null>(null);

  // Carga manual de la textura (sin Suspense)
  useEffect(() => {
    const url = asset(MAP[weapon]);
    let alive = true;
    const loader = new THREE.TextureLoader();

    loader.load(
      url,
      (t) => {
        if (!alive) return;
        (t as any).colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        setTex(t);
        // console.log("Weapon texture loaded:", url);
      },
      undefined,
      (err) => {
        console.error("No se pudo cargar la textura del arma:", url, err);
        setTex(null);
      }
    );

    return () => { alive = false; };
  }, [weapon]);

  // Geometría/material del plano 2D
  const plane = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const material = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({
      transparent: true,
      depthTest: false,   // que no quede oculto por la escena
      depthWrite: false,
      toneMapped: false,
    });
    return m;
  }, []);

  // Aplicar textura y escalar proporcional
  useEffect(() => {
    if (!mesh.current) return;
    const m = mesh.current.material as THREE.MeshBasicMaterial;
    m.map = tex ?? null;
    m.needsUpdate = true;

    if (tex && (tex.image as HTMLImageElement | undefined)?.width) {
      const img = tex.image as HTMLImageElement;
      const W = 1.6; // ancho base del sprite en unidades "de arma"
      const ratio = img.height / img.width;
      mesh.current.scale.set(W, W * ratio, 1);
    }
  }, [tex]);

  // Colocar el arma frente a la cámara en cada frame (sin re-parent)
  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpDir = useMemo(() => new THREE.Vector3(), []);
  const right  = useMemo(() => new THREE.Vector3(), []);
  const up     = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }) => {
    if (!group.current) return;

    const t = clock.getElapsedTime();
    const swayX = Math.sin(t * 3.0) * 0.02;
    const swayY = Math.cos(t * 4.0) * 0.01;

    // Base: en frente de la cámara
    camera.getWorldPosition(tmpPos);
    camera.getWorldDirection(tmpDir);

    group.current.position.copy(tmpPos).addScaledVector(tmpDir, 0.9); // distancia al frente
    group.current.quaternion.copy((camera as THREE.PerspectiveCamera).quaternion);

    // Offsets a la derecha/abajo en espacio de cámara
    right.set(1, 0, 0).applyQuaternion(group.current.quaternion);
    up.set(0, 1, 0).applyQuaternion(group.current.quaternion);

    group.current.position
      .addScaledVector(right, 0.45 + swayX)
      .addScaledVector(up, -0.30 + swayY);

    // Asegurarnos que siempre se dibuje
    group.current.renderOrder = 999;
    if (mesh.current) {
      mesh.current.renderOrder = 999;
      mesh.current.frustumCulled = false;
    }
  });

  return (
    <group ref={group}>
      <mesh ref={mesh} geometry={plane} material={material} />
    </group>
  );
}
