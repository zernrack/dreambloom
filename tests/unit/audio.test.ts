import { test, expect, vi, afterEach } from "vitest";
import {
  assets,
  Soundscape,
  preferences,
  defaults,
  profile,
} from "@/features/audio/engine";
import { readFileSync } from "node:fs";
afterEach(() => {
  vi.unstubAllGlobals();
});
test("each area has a distinct soundtrack and only the lit porch uses evening", () => {
  const paths = Array.from({ length: 9 }, (_, i) => assets[profile(i)]);
  expect(new Set(paths).size).toBe(9);
  expect(
    new Set(
      paths.map((path) => readFileSync("public" + path).toString("base64")),
    ).size,
  ).toBe(9);
  expect(profile(0, true)).toBe("evening");
  expect(profile(4, true)).toBe("bamboo");
});
test("preferences persist only bounded volumes, tolerate missing storage and never enable sound", () => {
  expect(preferences()).toEqual(defaults);
  let stored = '{"effects":-3,"ambience":999,"enabled":true}';
  vi.stubGlobal("localStorage", {
    getItem: () => stored,
    setItem: (_: string, s: string) => (stored = s),
  });
  expect(preferences()).toEqual(defaults);
  preferences({ ...{ id: "private" }, ambience: 0, effects: 99 });
  expect(JSON.parse(stored)).toEqual({ ambience: 0, effects: 99 });
  expect(preferences()).toEqual({ ambience: 0, effects: 99 });
});
test("only approved real MP3 files within budget", () => {
  let size = 0;
  for (const path of Object.values(assets)) {
    expect(path).toMatch(/^\/audio\/v[12]\/[a-z]+\.mp3$/);
    const f = readFileSync("public" + path);
    size += f.length;
    expect(f.toString("ascii", 0, 3)).toBe("ID3");
    expect(f.length).toBeGreaterThan(8000);
  }
  expect(size).toBeLessThan(3 * 1024 * 1024);
});
function fixture(variation = 0) {
  const sources: {
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
  }[] = [];
  const gains: number[] = [];
  class Context {
    currentTime = 1;
    state = "running";
    resume = vi.fn(async () => {});
    close = vi.fn(async () => {});
    suspend = vi.fn(async () => {});
    decodeAudioData = async () => ({});
    createGain() {
      const i = gains.length;
      gains.push(0);
      return {
        connect: vi.fn(),
        disconnect: vi.fn(),
        gain: {
          setTargetAtTime: (v: number) => (gains[i] = v),
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
          cancelScheduledValues: vi.fn(),
        },
      };
    }
    createBufferSource() {
      const node = {
        playbackRate: { value: 1 },
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      };
      sources.push(node);
      return node;
    }
  }
  const fetch = vi.fn(async (url: string) => new Response(url));
  vi.stubGlobal("fetch", fetch);
  vi.stubGlobal("document", { hidden: false });
  vi.stubGlobal("AudioContext", Context);
  const status = vi.fn(),
    engine = new Soundscape(status, variation);
  return { sources, gains, fetch, status, engine };
}
const flush = () => new Promise((resolve) => setTimeout(resolve, 10));
test("a garden varies the ambient pitch and starting point without changing the URL", async () => {
  const { engine, sources, fetch } = fixture(12345);
  await engine.start("morning", defaults);
  await flush();
  expect(sources[0].start).toHaveBeenCalledWith(0, 12.345);
  expect(sources[0]).toMatchObject({ playbackRate: { value: 0.973 } });
  expect(fetch.mock.calls[0][0]).toBe(assets.morning);
  engine.stop();
});
test("no passive starts, no duplicate loops or replayed effects, mute releases nodes", async () => {
  const { engine, fetch, gains, sources } = fixture();
  engine.opened(true);
  engine.chime();
  await engine.move("breeze");
  expect(fetch).not.toHaveBeenCalled();
  await engine.start("morning", defaults);
  await flush();
  engine.adjust({ effects: 10, ambience: 85 });
  expect(gains.slice(1, 3)).toEqual([0.85, 0.1]);
  await engine.move("morning");
  expect(sources).toHaveLength(1);
  await engine.move("breeze");
  expect(sources[0].stop).toHaveBeenCalled();
  engine.planted("replayed");
  engine.planted("occupied");
  engine.planted("closed");
  await flush();
  expect(sources).toHaveLength(2);
  engine.planted("created");
  engine.planted("created");
  engine.chime();
  engine.chime();
  await flush();
  expect(sources).toHaveLength(4);
  await engine.visibility(true);
  engine.chime();
  await flush();
  expect(sources).toHaveLength(4);
  await engine.visibility(false);
  engine.stop();
  await engine.visibility(false);
  for (const s of sources) expect(s.stop).toHaveBeenCalled();
});
test("only authorized callback requests the three reveal sounds once", async () => {
  const { engine, fetch } = fixture();
  await engine.start("morning", defaults);
  await flush();
  expect(fetch).toHaveBeenCalledTimes(1);
  engine.opened(true);
  engine.opened(true);
  await flush();
  expect(fetch.mock.calls.map((c) => (c as unknown[])[0])).toEqual([
    assets.morning,
    assets.door,
    assets.bloom,
    assets.year,
  ]);
  engine.stop();
});
test("navigation cancels pending assets and unsupported audio can fail silently", async () => {
  const { engine, sources, status } = fixture();
  await engine.start("morning", defaults);
  engine.chime();
  engine.stop();
  await flush();
  expect(sources).toHaveLength(0);
  vi.stubGlobal("AudioContext", undefined);
  await engine.start("morning", defaults);
  expect(status).toHaveBeenLastCalledWith("unavailable");
});
test("blocked playback and unavailable assets release audio", async () => {
  const { engine, fetch, status } = fixture();
  fetch.mockResolvedValueOnce(new Response(null, { status: 404 }));
  await engine.start("morning", defaults);
  await flush();
  expect(status).toHaveBeenLastCalledWith("unavailable");
  vi.stubGlobal(
    "AudioContext",
    class extends AudioContext {
      resume = async () => {
        throw new Error();
      };
    },
  );
  await engine.start("morning", defaults);
  expect(status).toHaveBeenLastCalledWith("blocked");
});
