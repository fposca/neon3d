import { EffectComposer, Bloom, Vignette, Noise, SMAA } from "@react-three/postprocessing";

export default function PostFX() {
  return (
    <EffectComposer>
      <Bloom mipmapBlur intensity={0.85} radius={0.6} />
      <Vignette darkness={0.55} offset={0.25} />
      <Noise premultiply opacity={0.07} />
      <SMAA />
    </EffectComposer>
  );
}
