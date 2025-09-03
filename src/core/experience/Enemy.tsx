import React, { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { AABB, resolveMoveXZ } from "../collision";
import { asset } from "../asset";

type Dir = "front" | "back" | "right" | "left";
type State = "walk" | "hurt" | "die" | "dead";

export default function Enemy({
  start,
  colliders,
  onPlayerHit,
  speed = 2.0,
  maxHp = 60,
}: {
  start: [number, number, number];
  colliders: React.MutableRefObject<AABB[]>;
  onPlayerHit: (dmg: number) => void;
  speed?: number;
  maxHp?: number;
}) {
  const { camera } = useThree();

  // --- render
  const mesh = useRef<THREE.Mesh>(null);
  const plane = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const material = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: true,
      toneMapped: false,
    });
    return m;
  }, []);

  // --- vida / estados
  const hp = useRef(maxHp);
  const [state, setState] = useState<State>("walk");
  const [dir, setDir] = useState<Dir>("front");
  const animTime = useRef(0); // acumulador de tiempo de animación
  const frameIdx = useRef(0);
  const deadTimer = useRef(0);
  const touchCd = useRef(0);

  // --- texturas precargadas
  type StripMap = Record<string, THREE.Texture[]>;
  const [tex, setTex] = useState<{
    walk_front: THREE.Texture[];
    walk_back: THREE.Texture[];
    walk_right: THREE.Texture[];
    hurt_front: THREE.Texture[];
    die_front: THREE.Texture[];
  } | null>(null);

  // helper para cargar tiras: prefix_01..NN
  function loadStrip(prefix: string, count: number) {
    const loader = new THREE.TextureLoader();
    const arr: THREE.Texture[] = [];
    for (let i = 1; i <= count; i++) {
      const idx = String(i).padStart(2, "0");
      const url = asset(`textures/enemies/grunt/${prefix}_${idx}.png`);
      const t = loader.load(url);
      (t as any).colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      arr.push(t);
    }
    return arr;
  }

  // carga una vez
  useEffect(() => {
    try {
      setTex({
        walk_front: loadStrip("walk_front", 6),
        walk_back:  loadStrip("walk_back",  6),
        walk_right: loadStrip("walk_right", 6),
        hurt_front: loadStrip("hurt_front", 2),
        die_front:  loadStrip("die_front",  6),
      });
    } catch (e) {
      console.error("No se pudieron cargar tiras de enemigo:", e);
      setTex(null);
    }
  }, []);

  // set inicial
  useEffect(() => {
    if (!mesh.current) return;
    mesh.current.position.set(...start);
    // tamaño base del sprite
    const H = 1.6; // ~altura humanoide
    mesh.current.scale.set(H * 0.75, H, 1);
    // habilitar como objetivo de raycast y setear API de daño
    (mesh.current as any).userData.takeDamage = (dmg: number) => {
      if (state === "dead") return;
      hp.current -= dmg;
      // al recibir golpe: forzamos anim de hurt breve
      setState((s) => (s === "die" || s === "dead" ? s : "hurt"));
      animTime.current = 0;
      frameIdx.current = 0;

      if (hp.current <= 0 && state !== "die" && state !== "dead") {
        setState("die");
        animTime.current = 0;
        frameIdx.current = 0;
      }
    };
  }, [start, state]);

  // actualizar material según frame/estado/dir
  const setFrameTexture = (s: State, d: Dir, i: number) => {
    if (!mesh.current || !tex) return;
    const m = mesh.current.material as THREE.MeshBasicMaterial;

    let strip: THREE.Texture[] | undefined;

    if (s === "walk") {
      if (d === "left") {
        // espejamos derecha
        strip = tex.walk_right;
        mesh.current.scale.x = -Math.abs(mesh.current.scale.x);
      } else {
        mesh.current.scale.x = Math.abs(mesh.current.scale.x);
        strip = tex[`walk_${d}` as keyof StripMap] as THREE.Texture[];
      }
    } else if (s === "hurt") {
      strip = tex.hurt_front;
    } else if (s === "die") {
      strip = tex.die_front;
    } else {
      strip = undefined;
    }

    if (strip && strip.length) {
      const f = strip[i % strip.length];
      m.map = f;
      m.needsUpdate = true;

      // escalar plano para respetar relación de aspecto del sprite
      const img = f.image as HTMLImageElement | undefined;
      if (img && img.width && img.height) {
        const baseH = Math.abs(mesh.current.scale.y);
        const ratio = img.height / img.width;
        mesh.current.scale.y = baseH;
        mesh.current.scale.x = Math.sign(mesh.current.scale.x) * (baseH / ratio);
      }
    }
  };

  // IA + animación
  const tmp = useMemo(() => ({
    toCam: new THREE.Vector2(),
    fwd: new THREE.Vector2(),
    pos3: new THREE.Vector3(),
  }), []);

  useFrame((_, dt) => {
    if (!mesh.current || !tex) return;

    // ---- si está muerto, dejamos el cuerpo un rato y deshabilitamos daño
    if (state === "dead") {
      deadTimer.current += dt;
      // hundimiento opcional
      if (deadTimer.current > 6) {
        // opcional: quitar el cuerpo de la escena
        // mesh.current.parent?.remove(mesh.current);
      }
      return;
    }

    // Billboarding Y: mirar a cámara sólo en yaw
    const pos = mesh.current.position;
    const cam = camera.position;
    const yaw = Math.atan2(cam.x - pos.x, cam.z - pos.z);
    mesh.current.rotation.set(0, yaw, 0);

    // perseguir al jugador mientras no esté muriendo
    if (state !== "die") {
      tmp.toCam.set(cam.x - pos.x, cam.z - pos.z);
      const dist = tmp.toCam.length();
      if (dist > 0.0001) tmp.toCam.multiplyScalar(1 / dist);

      const vx = tmp.toCam.x * speed;
      const vz = tmp.toCam.y * speed;
      resolveMoveXZ(pos, 0.35, vx * dt, vz * dt, colliders.current);

      // daño por contacto (con cooldown)
      touchCd.current = Math.max(0, touchCd.current - dt);
      if (dist < 1.0 && touchCd.current === 0) {
        onPlayerHit(12);
        touchCd.current = 0.5;
      }

      // elegir “dir” según el ángulo relativo a cámara
      // (qué cara ve el jugador)
      const ang = ((yaw + Math.PI) % (Math.PI * 2)) - Math.PI; // [-π, π]
      let newDir: Dir = "front";
      const slice = Math.PI / 4; // 45°
      if (ang > -slice && ang <= slice) newDir = "front";
      else if (ang > slice && ang <= 3 * slice) newDir = "left";
      else if (ang <= -slice && ang > -3 * slice) newDir = "right";
      else newDir = "back";
      if (dir !== newDir) setDir(newDir);
    }

    // --- animación por estado
    const fpsWalk = 10, fpsHurt = 12, fpsDie = 12;
    animTime.current += dt;

    if (state === "walk") {
      const stripLen =
        dir === "left" ? tex.walk_right.length : (tex as any)[`walk_${dir}`].length;
      const idx = Math.floor(animTime.current * fpsWalk) % stripLen;
      if (idx !== frameIdx.current) {
        frameIdx.current = idx;
        setFrameTexture("walk", dir, idx);
      }
    } else if (state === "hurt") {
      const len = tex.hurt_front.length;
      const idx = Math.min(len - 1, Math.floor(animTime.current * fpsHurt));
      if (idx !== frameIdx.current) {
        frameIdx.current = idx;
        setFrameTexture("hurt", "front", idx);
      }
      // terminar hurt → volver a walk
      if (animTime.current > len / fpsHurt) {
        setState("walk");
        animTime.current = 0;
        frameIdx.current = 0;
      }
    } else if (state === "die") {
      const len = tex.die_front.length;
      const idx = Math.min(len - 1, Math.floor(animTime.current * fpsDie));
      if (idx !== frameIdx.current) {
        frameIdx.current = idx;
        setFrameTexture("die", "front", idx);
      }
      // al terminar, acostar el cuerpo y bloquear daño
      if (animTime.current > len / fpsDie) {
        setState("dead");
        (mesh.current as any).userData.takeDamage = undefined; // ya no recibe daño
        // “acostar” el sprite
        mesh.current.rotation.set(-Math.PI / 2, 0, 0);
        // bajarlo un pelín para que apoye en el suelo
        mesh.current.position.y = 0.01;
      }
    }
  });

  // aplica primer frame visible cuando estén listas las texturas
  useEffect(() => {
    if (tex && mesh.current) {
      setFrameTexture("walk", "front", 0);
    }
  }, [tex]);

  return (
    <mesh ref={mesh} geometry={plane} material={material} />
  );
}
