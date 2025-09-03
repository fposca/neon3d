import { asset } from "./asset";

export class AudioBus {
  private ctx?: AudioContext;
  private gain?: GainNode;
  private unlocked = false;
  private buffers = new Map<string, AudioBuffer>();

  constructor(master = 0.9) {
    try {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.gain = this.ctx.createGain();
      this.gain.gain.value = master;
      this.gain.connect(this.ctx.destination);
      const unlock = async () => {
        try { await this.ctx!.resume(); this.unlocked = true; } catch {}
        window.removeEventListener("pointerdown", unlock);
        window.removeEventListener("keydown", unlock);
      };
      window.addEventListener("pointerdown", unlock, { once: true });
      window.addEventListener("keydown", unlock, { once: true });
    } catch {
      // Sin WebAudio, igual podremos usar <audio> si querés
    }
  }

  async load(name: string, path: string) {
    if (!this.ctx) return;
    const url = asset(path);
    const arr = await fetch(url).then(r => r.arrayBuffer());
    const buf = await this.ctx.decodeAudioData(arr);
    this.buffers.set(name, buf);
  }

  play(name: string, vol = 0.7, rate = 1.0) {
    if (this.ctx && this.unlocked && this.buffers.has(name) && this.gain) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffers.get(name)!;
      src.playbackRate.value = rate;
      const g = this.ctx.createGain(); g.gain.value = vol;
      src.connect(g); g.connect(this.gain);
      src.start(0);
      return;
    }
    // Fallback HTMLAudio
    const a = new Audio(asset(`audio/${name}.wav`));
    a.volume = vol; a.play().catch(()=>{});
  }
}
