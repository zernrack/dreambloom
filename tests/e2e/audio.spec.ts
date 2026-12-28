import { test, expect } from "@playwright/test";
import { assets } from "../../src/features/audio/engine";
test("silent until activation, real looping PCM, garden profiles and cleanup", async ({
  page,
}) => {
  test.setTimeout(85000);
  await page.clock.setFixedTime(new Date("2026-12-28T01:00:00Z"));
  const requests: string[] = [];
  page.on("request", (r) => {
    const path = new URL(r.url()).pathname;
    if (path.startsWith("/audio/")) requests.push(path);
  });
  await page.addInitScript(() => {
    const original = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (
      ...args: Parameters<typeof original>
    ) {
      if (this.loop) {
        const ctx = this.context as AudioContext;
        const analyser = ctx.createAnalyser();
        this.connect(analyser);
        Object.assign(window, {
          probe: {
            ctx,
            analyser,
            at: ctx.currentTime,
            duration: this.buffer?.duration,
          },
        });
      }
      return original.apply(this, args);
    };
  });
  const button = (name: string | RegExp) =>
    page.getByRole("button", { name, exact: typeof name === "string" });
  await page.goto("/");
  await page.goto("/preview/garden");
  await expect(page.locator("main")).toHaveAttribute("aria-busy", "false");
  await expect(button("Enable garden sounds")).toBeVisible();
  expect(requests).toEqual([]);
  await button("Enable garden sounds").press("Enter");
  await page.waitForFunction(() => "probe" in window, undefined, {
    timeout: 8000,
  });
  expect(requests).toEqual([assets.morning]);
  if (process.env.SOUND_REVIEW) {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: ".lavish/audio/garden.png" });
    await page.setViewportSize({ width: 390, height: 844 });
  }
  await button("Garden sounds").click();
  await page
    .getByRole("slider", { name: "Garden ambience" })
    .press("ArrowRight");
  await page.getByRole("slider", { name: "Sound effects" }).press("ArrowLeft");
  if (process.env.SOUND_REVIEW) {
    await page.waitForTimeout(450);
    await page.screenshot({ path: ".lavish/audio/settings.png" });
  }
  await page.keyboard.press("Escape");
  const peaks = await page.evaluate(async () => {
    const { ctx, analyser, at, duration } = (
      window as unknown as {
        probe: {
          ctx: AudioContext;
          analyser: AnalyserNode;
          at: number;
          duration: number;
        };
      }
    ).probe;
    const data = new Float32Array(analyser.fftSize);
    const peaks: number[] = [];
    while (ctx.currentTime - at < duration + 0.45) {
      await new Promise((r) => setTimeout(r, 25));
      if (ctx.currentTime - at > duration - 0.45) {
        analyser.getFloatTimeDomainData(data);
        peaks.push(Math.max(...data));
      }
    }
    return peaks;
  });
  expect(peaks.length).toBeGreaterThan(5);
  expect(Math.min(...peaks)).toBeGreaterThan(0.001);
  expect(Math.max(...peaks)).toBeLessThan(1);
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      value: true,
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  const playback = () =>
    page.evaluate(
      () =>
        (window as unknown as { probe: { ctx: AudioContext } }).probe.ctx.state,
    );
  await expect.poll(playback).toBe("suspended");
  await page.evaluate(() => {
    Reflect.deleteProperty(document, "hidden");
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect.poll(playback).toBe("running");
  await button("Visit bahay kubo").click();
  await button("Wind chime").click();
  await expect.poll(() => requests).toContain(assets.chime);
  expect(requests).toContain(assets.evening);
  await page.keyboard.press("Escape");
  await button(/Change garden area/).click();
  await button(/Palm bend/).click();
  await expect.poll(() => requests).toContain(assets.breeze);
  await button("Mute sounds").click();
  await page.waitForFunction(
    () =>
      (window as unknown as { probe: { ctx: AudioContext } }).probe.ctx
        .state === "closed",
  );
  const total = requests.length;
  await page.reload();
  await button("Garden sounds").click();
  await expect(
    page.getByRole("slider", { name: "Garden ambience" }),
  ).toHaveValue("41");
  await expect(page.getByRole("slider", { name: "Sound effects" })).toHaveValue(
    "54",
  );
  expect(requests).toHaveLength(total);
});
test("Filipino, reduced motion and unavailable audio leave exploration usable", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "AudioContext", { value: undefined });
    Object.defineProperty(window, "WebGL2RenderingContext", {
      value: undefined,
    });
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/fil/preview/garden");
  await page
    .getByRole("button", { name: "Paganahin ang mga tunog ng hardin" })
    .click();
  await expect(page.getByText(/Hindi magamit ang tunog/)).toBeVisible();
  await page
    .getByRole("button", { name: "Mga tunog ng hardin", exact: true })
    .click();
  await expect(page.getByRole("slider")).toHaveCount(2);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Bisitahin ang bahay kubo" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
});
test("all static cues decode with bounded durations", async ({ page }) => {
  await page.goto("/preview/garden");
  const durations = await page.evaluate(async (paths) => {
    const ctx = new OfflineAudioContext(1, 1, 24000);
    return Promise.all(
      paths.map(async (path) => {
        const r = await fetch(path);
        if (!r.ok || !r.headers.get("content-type")?.startsWith("audio/mpeg"))
          return 0;
        const buffer = await ctx.decodeAudioData(await r.arrayBuffer());
        return buffer.getChannelData(0).some((v) => Math.abs(v) > 0.01)
          ? buffer.duration
          : 0;
      }),
    );
  }, Object.values(assets));
  for (const [i, d] of durations.entries()) {
    expect(d).toBeGreaterThan(
      Object.values(assets)[i].startsWith("/audio/v2/") ? 35 : 0.2,
    );
    expect(d).toBeLessThan(
      Object.values(assets)[i].startsWith("/audio/v2/") ? 37 : 2.2,
    );
  }
});
