import React, { useCallback, useEffect, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import * as THREE from "three";

import World from "../experience/World";
import PlayerController from "../experience/PlayerController";
import PostFX from "../experience/PostFX";
import Weapon, { WeaponId } from "../experience/Weapon";
import Enemy from "../experience/Enemy";
import Door from "../experience/Door";
import KeyPickup from "../experience/KeyPickup";
import Minimap from "./Minimap";
import HUD from "./HUD";

import { AudioBus } from "../audio";
import { AABB, aabbsFromMeshes } from "../collision";
import WeaponView from "../experience/WeaponView";

// Capturamos la cámara del Canvas para poder pasársela al Minimap (DOM)
function CaptureCamera({ onReady }: { onReady: (c: THREE.Camera) => void }) {
  const { camera } = useThree();
  useEffect(() => { onReady(camera); }, [camera, onReady]);
  return null;
}

export default function App() {
  // refs / colisiones
  const targetsRef = useRef<THREE.Group>(null);     // <-- SOLO para raycast (no mover/rotar)
  const enemiesRef = useRef<THREE.Group>(null);
  const wallsRoot  = useRef<THREE.Group | null>(null);
  const colliders  = useRef<AABB[]>([]);

  // audio
  const audio = useRef(new AudioBus(0.9));

  // cámara para el minimapa
  const [cameraForUI, setCameraForUI] = useState<THREE.Camera | null>(null);

  // estado de jugador
  const [weapon, setWeapon] = useState<WeaponId>("pistol");
  const [hasKey, setHasKey] = useState(false);
  const [hp, setHp] = useState(100);
  const [armor, setArmor] = useState(50); // inicia en 50 (máx 50)
  const [ammo, setAmmo] = useState<Record<WeaponId, number>>({
    pistol: 60, shotgun: 16, double: 10, smg: 200,
  });

  // teclas para cambiar de arma
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Digit1") setWeapon("pistol");
      if (e.code === "Digit2") setWeapon("shotgun");
      if (e.code === "Digit3") setWeapon("double");
      if (e.code === "Digit4") setWeapon("smg");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // paredes listas -> generar colliders
  const onWallsReady = useCallback((root: THREE.Group) => {
    wallsRoot.current = root;
    colliders.current  = aabbsFromMeshes(root);
  }, []);

  // puerta abierta -> sacar su collider
  const handleDoorOpen = useCallback((mesh: THREE.Mesh) => {
    colliders.current = colliders.current.filter(a => a.mesh !== mesh);
  }, []);

  // daño por contacto
  const onPlayerHit = useCallback((dmg: number) => {
    setArmor(a => {
      const absorb = Math.min(a, dmg);
      const rest   = dmg - absorb;
      if (rest > 0) setHp(h => Math.max(0, h - rest));
      return a - absorb;
    });
  }, []);

  // spawns de enemigos
  const enemySpawns: [number, number, number][] = [
    [0,0,-10],[8,0,-6],[-8,0,-6],
    [12,0,-14],[-12,0,-15],[15,0,-8],[-16,0,-7],
    [5,0,-18],[-6,0,-17],[2,0,-12],[-3,0,-13],
  ];

  // puerta + hueco
  const doorPos:  [number, number, number] = [0, 1.5, 10];
  const doorSize: [number, number, number] = [3.6, 3, 0.6];
  const doorElem = (
    <Door pos={doorPos} rotY={Math.PI/2} size={doorSize} unlocked={hasKey} onOpen={handleDoorOpen} />
  );

  // llave lejos de la puerta
  const keyPos: [number, number, number] = [-8, 0.35, -8];

  return (
    <>
      <Canvas
        gl={{ antialias: false }}
        camera={{ fov: 75, near: 0.05, far: 300, position: [0, 1.7, 3] }}
        onCreated={({ gl }) => gl.setPixelRatio(Math.min(window.devicePixelRatio, 2))}
      >
        <color attach="background" args={["#000"]} />

        <World
          onWallsReady={onWallsReady}
          door={doorElem}
          doorGap={{ pos: doorPos, size: doorSize, rotY: Math.PI / 2 }}
          withEnemyArena   // <-- paredes extra en zona de enemigos
        />

        <KeyPickup pos={keyPos} onPick={() => setHasKey(true)} />

        <PlayerController colliders={colliders} />

        {/* Grupo de objetos "disparables" (sólo raycast) */}
        <group ref={targetsRef}>
          <group ref={enemiesRef}>
            {enemySpawns.map((p, i) => (
              <Enemy key={i} start={p} colliders={colliders} onPlayerHit={onPlayerHit} />
            ))}
          </group>
        </group>

        <Weapon
          targets={targetsRef}
          audio={audio.current}
          weapon={weapon}
          ammo={ammo}
          setAmmo={setAmmo}
        />
<WeaponView weapon={weapon} />
        <PostFX />
        <CaptureCamera onReady={setCameraForUI} />
      </Canvas>

      {/* Minimap */}
      <Minimap
        camera={cameraForUI}
        wallsRoot={wallsRoot.current}
        enemiesRoot={enemiesRef.current}
        size={150}
        worldHalf={30}
      />

      {/* Mira */}
      <div style={{
        position:"fixed", left:"50%", top:"50%", transform:"translate(-50%,-50%)",
        width:22, height:22, pointerEvents:"none"
      }}>
        <div style={{position:"absolute", left:10, top:0, width:2, height:22, background:"#fffa"}}/>
        <div style={{position:"absolute", left:0, top:10, width:22, height:2, background:"#fffa"}}/>
      </div>

      {/* HUD */}
      <HUD hp={hp} armor={armor} weapon={weapon} ammo={ammo} hasKey={hasKey} />
    </>
  );
}
