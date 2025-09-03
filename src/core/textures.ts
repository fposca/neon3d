import { useLoader } from "@react-three/fiber";
import { TextureLoader } from "three/src/loaders/TextureLoader.js";
import * as THREE from "three";

export const asset = (p: string) =>
  `${import.meta.env.BASE_URL}${p.replace(/^\/+/, "")}`;

/** Carga una textura y la deja lista para tiling. */
export function useTilingTexture(url: string, repeat: [number, number]) {
  const tex = useLoader(TextureLoader, url);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  // SRGB para albedo
  tex.colorSpace = THREE.SRGBColorSpace as any;
  tex.anisotropy = 4;
  return tex;
}
