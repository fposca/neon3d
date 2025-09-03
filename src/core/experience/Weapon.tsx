import React, { useCallback, useEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { AudioBus } from "../audio";

export type WeaponId = "pistol" | "shotgun" | "double" | "smg";

type Props = {
  targets: React.MutableRefObject<THREE.Group | null>;
  audio: AudioBus;
  weapon: WeaponId;
  ammo: Record<WeaponId, number>;
  setAmmo: React.Dispatch<React.SetStateAction<Record<WeaponId, number>>>;
};

const RAY_FAR = 40;

const CFG: Record<WeaponId, {
  rpm: number; dmg: number; pellets: number; spread: number; consume: number; sfx: string; auto: boolean;
}> = {
  pistol:  { rpm: 240, dmg: 20, pellets: 1,  spread: 0.010, consume: 1, sfx: "shoot",   auto: false },
  shotgun: { rpm:  90, dmg: 12, pellets: 8,  spread: 0.060, consume: 1, sfx: "shotgun", auto: false },
  double:  { rpm:  70, dmg: 14, pellets:16,  spread: 0.070, consume: 2, sfx: "shotgun", auto: false },
  smg:     { rpm: 720, dmg:  8, pellets: 1,  spread: 0.018, consume: 1, sfx: "smg",     auto: true  },
};

export default function Weapon({ targets, audio, weapon, ammo, setAmmo }: Props) {
  const { camera } = useThree();
  const ray = useMemo(() => new THREE.Raycaster(undefined, undefined, 0, RAY_FAR), []);
  const lastShot = useRef(0);
  const firing   = useRef(false);

  useEffect(() => { firing.current = false; }, [weapon]);

  const shootOnce = useCallback(() => {
    const cfg = CFG[weapon];
    const now = performance.now() / 1000;
    const minInterval = 60 / cfg.rpm;
    if (now - lastShot.current < minInterval) return;

    if ((ammo[weapon] ?? 0) < cfg.consume) { audio.play("dry"); return; }
    lastShot.current = now;
    setAmmo(a => ({ ...a, [weapon]: Math.max(0, (a[weapon] ?? 0) - cfg.consume) }));
    audio.play(cfg.sfx);

    const origin  = camera.getWorldPosition(new THREE.Vector3());
    const fwdBase = camera.getWorldDirection(new THREE.Vector3()).normalize();

    for (let i = 0; i < cfg.pellets; i++) {
      const yaw   = (Math.random() - 0.5) * cfg.spread * 2;
      const pitch = (Math.random() - 0.5) * cfg.spread * 2;
      const dir   = fwdBase.clone().applyEuler(new THREE.Euler(pitch, yaw, 0, "YXZ")).normalize();

      ray.set(origin, dir);                      // alcance limitado
      const roots = targets.current?.children ?? [];
      const hits  = ray.intersectObjects(roots, true);
      if (!hits.length) continue;

      const hit = hits[0];
      if (hit.distance > RAY_FAR) continue;

      // subir hasta un objeto que implemente takeDamage
      let obj: THREE.Object3D | null = hit.object;
      while (obj && !obj.userData?.takeDamage) obj = obj.parent ?? null;
      // **Sólo** aplicamos daño/knockback si hay impacto real -> pasamos hit.point
      if (obj?.userData?.takeDamage) {
        try { obj.userData.takeDamage(cfg.dmg, hit.point); } catch {}
      }
    }
  }, [ammo, setAmmo, weapon, audio, camera, ray, targets]);

  useEffect(() => {
    const dn = () => { if (CFG[weapon].auto) firing.current = true; else shootOnce(); };
    const up = () => { firing.current = false; };
    window.addEventListener("mousedown", dn);
    window.addEventListener("mouseup",   up);
    return () => { window.removeEventListener("mousedown", dn); window.removeEventListener("mouseup", up); };
  }, [weapon, shootOnce]);

  useEffect(() => {
    let raf = 0;
    const loop = () => { if (firing.current && CFG[weapon].auto) shootOnce(); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [weapon, shootOnce]);

  return null;
}
