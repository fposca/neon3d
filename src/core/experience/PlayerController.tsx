import { useEffect, useRef } from "react";
import { PointerLockControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { AABB, resolveMoveXZ } from "../collision";

const SPEED = 4.5;
const RADIUS = 0.35;

type Props = { colliders: React.MutableRefObject<AABB[]> };

export default function PlayerController({ colliders }: Props) {
  const { camera } = useThree();
  const keys = useRef(new Set<string>());
  const wish = useRef(new THREE.Vector3());
  const forward = useRef(new THREE.Vector3());
  const right = useRef(new THREE.Vector3());

  useEffect(() => {
    const kd = (e: KeyboardEvent) => keys.current.add(e.code);
    const ku = (e: KeyboardEvent) => keys.current.delete(e.code);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    return () => {
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
  }, []);

  useFrame((_, dt) => {
    // Dirección forward de la cámara (aplanada en Y)
    camera.getWorldDirection(forward.current);
    forward.current.y = 0;
    if (forward.current.lengthSq() === 0) forward.current.set(0, 0, -1);
    forward.current.normalize();

    // Right = forward × up
    right.current.copy(forward.current).cross(camera.up).normalize();

    const fwd = (keys.current.has("KeyW") ? 1 : 0) - (keys.current.has("KeyS") ? 1 : 0);
    const str = (keys.current.has("KeyD") ? 1 : 0) - (keys.current.has("KeyA") ? 1 : 0);

    // Vector de intención (normalizado para que diagonales no vayan más rápido)
    wish.current
      .copy(forward.current).multiplyScalar(fwd)
      .add(right.current.clone().multiplyScalar(str));

    if (wish.current.lengthSq() > 0) wish.current.normalize();
    else wish.current.set(0, 0, 0);

    const dx = wish.current.x * SPEED * dt;
    const dz = wish.current.z * SPEED * dt;

    // Colisiones con deslizamiento
    resolveMoveXZ(camera.position, RADIUS, dx, dz, colliders.current);
  });

  // Solo rota (no mueve); usamos nuestro movimiento propio arriba
  return <PointerLockControls selector="#root" />;
}
