const profiles = [
  "morning",
  "breeze",
  "mango",
  "lily",
  "bamboo",
  "sunlit",
  "orchid",
  "fern",
  "petal",
] as const;
type Bed = (typeof profiles)[number] | "evening";
type Cue = "chime" | "plant" | "door" | "bloom" | "year";
export function profile(area: number, lanternPorch = false): Bed {
  return area === 0 && lanternPorch ? "evening" : (profiles[area] ?? "morning");
}
export const assets = {
  morning: "/audio/v2/morning.mp3",
  breeze: "/audio/v2/breeze.mp3",
  mango: "/audio/v2/mango.mp3",
  lily: "/audio/v2/lily.mp3",
  bamboo: "/audio/v2/bamboo.mp3",
  sunlit: "/audio/v2/sunlit.mp3",
  orchid: "/audio/v2/orchid.mp3",
  fern: "/audio/v2/fern.mp3",
  petal: "/audio/v2/petal.mp3",
  evening: "/audio/v2/evening.mp3",
  chime: "/audio/v1/chime.mp3",
  plant: "/audio/v1/plant.mp3",
  door: "/audio/v1/door.mp3",
  bloom: "/audio/v1/bloom.mp3",
  year: "/audio/v1/year.mp3",
} as const;
export const defaults = { ambience: 40, effects: 55 };
export type Mix = typeof defaults;
const key = "dearbloom.mix.v1";
function level(value: unknown, fallback: number) {
  return typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 100
    ? value
    : fallback;
}
export function preferences(value?: Mix): Mix {
  try {
    const raw = value ?? JSON.parse(localStorage.getItem(key) ?? "{}");
    const mix = {
      ambience: level(raw.ambience, 40),
      effects: level(raw.effects, 55),
    };
    if (value) localStorage.setItem(key, JSON.stringify(mix));
    return mix;
  } catch {
    return value ?? defaults;
  }
}
type Track = { source: AudioBufferSourceNode; gain: GainNode; name: Bed };
export type Status = "off" | "starting" | "on" | "blocked" | "unavailable";
export class Soundscape {
  private ctx?: AudioContext;
  private master?: GainNode;
  private ambience?: GainNode;
  private effects?: GainNode;
  private current?: Track;
  private outgoing?: Track;
  private desired: Bed = "morning";
  private loading?: AbortController;
  private lifetime = new AbortController();
  private buffers = new Map<Cue, Promise<AudioBuffer>>();
  private voices = new Set<AudioBufferSourceNode>();
  private pending = new Set<Cue>();
  private last = new Map<Cue, number>();
  private asleep = false;
  private welcomed = false;
  private version = 0;
  constructor(
    private status: (s: Status) => void,
    private variation = 0,
  ) {}
  private async resume(ctx: AudioContext) {
    let alarm: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        ctx.resume(),
        new Promise<never>((_, reject) => {
          alarm = setTimeout(() => reject(new Error("Playback blocked")), 4000);
        }),
      ]);
    } finally {
      clearTimeout(alarm);
    }
  }
  async start(name: Bed, mix: Mix) {
    this.stop();
    this.status("starting");
    this.lifetime = new AbortController();
    const version = this.version;
    try {
      const ctx = (this.ctx = new AudioContext());
      this.master = ctx.createGain();
      this.master.gain.value = 0.75;
      this.master.connect(ctx.destination);
      this.ambience = ctx.createGain();
      this.effects = ctx.createGain();
      this.ambience.connect(this.master);
      this.effects.connect(this.master);
      this.adjust(mix);
      this.desired = name;
      await this.resume(ctx);
      if (this.ctx !== ctx) return;
      if (ctx.state !== "running" || document.hidden)
        return this.stop("blocked");
      ctx.onstatechange = () => {
        if (ctx === this.ctx && !this.asleep && ctx.state !== "running")
          this.stop("blocked");
      };
      this.status("on");
      void this.move(this.desired);
    } catch {
      if (version === this.version)
        this.stop(this.ctx ? "blocked" : "unavailable");
    }
  }
  adjust(mix: Mix) {
    if (!this.ctx) return;
    this.ambience?.gain.setTargetAtTime(
      mix.ambience / 100,
      this.ctx.currentTime,
      0.025,
    );
    this.effects?.gain.setTargetAtTime(
      mix.effects / 100,
      this.ctx.currentTime,
      0.025,
    );
  }
  private async decode(name: Bed | Cue, signal: AbortSignal) {
    const ctx = this.ctx!;
    const response = await fetch(assets[name], {
      signal,
      credentials: "omit",
      redirect: "error",
      mode: "same-origin",
      referrerPolicy: "no-referrer",
    });
    if (!response.ok) throw new Error("Audio unavailable");
    const data = await response.arrayBuffer();
    signal.throwIfAborted();
    return ctx.decodeAudioData(data);
  }
  async move(name: Bed) {
    this.desired = name;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running" || this.asleep) return;
    this.loading?.abort();
    if (name === this.current?.name) return;
    const { signal } = (this.loading = new AbortController());
    try {
      const buffer = await this.decode(name, signal);
      if (signal.aborted || this.ctx !== ctx || this.asleep) return;
      const gain = ctx.createGain(),
        source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      // A small tuning variation affects only nature sounds, never interaction cues.
      source.playbackRate.value = !this.variation
        ? 1
        : 1 + ((this.variation % 101) - 50) * 0.001;
      source.connect(gain);
      gain.connect(this.ambience!);
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(1, now + 0.9);
      this.outgoing?.source.stop();
      const old = (this.outgoing = this.current);
      if (old) {
        const volume = old.gain.gain.value;
        old.gain.gain.cancelScheduledValues(now);
        old.gain.gain.setValueAtTime(volume, now);
        old.gain.gain.linearRampToValueAtTime(0, now + 0.9);
        old.source.stop(now + 0.91);
      }
      this.current = { source, gain, name };
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
        if (this.outgoing?.source === source) this.outgoing = undefined;
      };
      source.start(0, (this.variation % 36000) / 1000);
    } catch {
      if (!signal.aborted) this.stop("unavailable");
    }
  }
  private async play(name: Cue, delay = 0) {
    const ctx = this.ctx;
    if (
      !ctx ||
      this.asleep ||
      ctx.state !== "running" ||
      document.hidden ||
      this.pending.has(name) ||
      this.pending.size + this.voices.size >= 3
    )
      return;
    const now = ctx.currentTime,
      version = this.version;
    if (now - (this.last.get(name) ?? -10) < (name === "chime" ? 1.6 : 0.35))
      return;
    this.last.set(name, now);
    this.pending.add(name);
    try {
      const buffer =
        this.buffers.get(name) ?? this.decode(name, this.lifetime.signal);
      this.buffers.set(name, buffer);
      const decoded = await buffer;
      if (
        version !== this.version ||
        document.hidden ||
        ctx.currentTime - now > 2
      )
        return;
      const node = ctx.createBufferSource();
      node.buffer = decoded;
      node.connect(this.effects!);
      node.onended = () => {
        this.voices.delete(node);
        node.disconnect();
      };
      node.start(ctx.currentTime + delay);
      this.voices.add(node);
    } catch {
      if (version === this.version) this.buffers.delete(name);
    } finally {
      if (version === this.version) this.pending.delete(name);
    }
  }
  chime() {
    void this.play("chime");
  }
  planted(outcome: "created" | "replayed" | "occupied" | "full" | "closed") {
    if (outcome === "created") void this.play("plant");
  }
  opened(porch: boolean) {
    if (porch) void this.play("door");
    void this.play("bloom", porch ? 0.33 : 0);
    if (!this.welcomed) void this.play("year", porch ? 0.88 : 0.46);
    this.welcomed = true;
  }
  private silence() {
    this.version++;
    this.loading?.abort();
    this.pending.clear();
    for (const voice of this.voices) {
      voice.stop();
      voice.disconnect();
    }
    this.voices.clear();
  }
  async visibility(hidden: boolean) {
    const ctx = this.ctx;
    if (!ctx || hidden === this.asleep) return;
    try {
      if (hidden) {
        if (ctx.state !== "running") return this.stop("blocked");
        this.asleep = true;
        this.master!.gain.value = 0;
        this.silence();
        await ctx.suspend();
      } else {
        await this.resume(ctx);
        if (this.ctx !== ctx) return;
        if (document.hidden) {
          await ctx.suspend();
          return;
        }
        this.asleep = false;
        if (ctx.state !== "running") return this.stop("blocked");
        this.master!.gain.value = 0.75;
        void this.move(this.desired);
      }
    } catch {
      if (this.ctx === ctx) this.stop("blocked");
    }
  }
  stop(state: Status = "off") {
    const ctx = this.ctx;
    this.ctx = undefined;
    this.lifetime.abort();
    this.silence();
    this.buffers.clear();
    this.last.clear();
    this.asleep = false;
    if (ctx) {
      ctx.onstatechange = null;
      this.master?.disconnect();
      this.current?.source.stop();
      this.outgoing?.source.stop();
      void ctx.close().catch(() => {});
    }
    this.master = this.ambience = this.effects = undefined;
    this.current = this.outgoing = undefined;
    this.status(state);
  }
}
