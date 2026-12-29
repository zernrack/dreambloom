import type { Locale } from "@/lib/i18n/config";
import { translations } from "@/lib/i18n/config";
import { capacity, spritePath } from "../../garden/model";
import type { Slide } from "./model";

const pixel = '"Pixelify Sans Variable",system-ui,sans-serif';
const body = '"Plus Jakarta Sans Variable",system-ui,sans-serif';
const ink = "#153c32";
const assets = new Map<string, Promise<HTMLImageElement>>();
function image(path: string) {
  let ready = assets.get(path);
  if (!ready) {
    const img = new Image();
    img.src = path;
    ready = img
      .decode()
      .then(() => img)
      .catch(() => {
        assets.delete(path);
        throw new Error("Artwork unavailable");
      });
    assets.set(path, ready);
  }
  return ready;
}

function layout(
  ctx: CanvasRenderingContext2D,
  text: string,
  signature = false,
) {
  const chars = Array.from(
    new Intl.Segmenter().segment(text),
    (s) => s.segment,
  );
  for (const size of signature
    ? [46, 40, 34, 28, 24]
    : [64, 56, 48, 42, 38, 34, 30, 26, 23, 20]) {
    ctx.font = "500 " + size + "px " + body;
    const lines: string[] = [];
    let start = 0;
    while (start < chars.length) {
      let end = start,
        space = -1;
      while (
        end < chars.length &&
        ctx.measureText(chars.slice(start, end + 1).join("")).width <= 794
      ) {
        if (chars[end] === " ") space = end;
        end++;
      }
      if (end === start) break;
      if (end < chars.length && space > start && chars[end] !== " ")
        end = space;
      lines.push(chars.slice(start, end).join("").trim());
      start = end;
      while (chars[start] === " ") start++;
    }
    const step = size * 1.42;
    if (
      start === chars.length &&
      lines.length * step <= (signature ? 135 : 880)
    )
      return { lines, step };
  }
  throw new Error("Text cannot fit");
}

export async function draw(
  canvas: HTMLCanvasElement,
  slide: Slide,
  locale: Locale,
  year: number,
  width: 540 | 1080,
  signal: AbortSignal,
) {
  const [bg, flower] = await Promise.all([
    image("/art/valley-tall.png"),
    image(spritePath(slide.flower)),
    document.fonts.load("700 48px " + pixel),
    document.fonts.load("500 48px " + body),
  ]);
  signal.throwIfAborted();
  const { t } = translations(locale);
  canvas.width = width;
  canvas.height = (width * 16) / 9;
  const ctx = canvas.getContext("2d", { willReadFrequently: width === 540 });
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.scale(width / 1080, width / 1080);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(bg, 0, 0, 1080, 1920);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const { lines, step } = layout(ctx, slide.text);
  const byline = layout(ctx, slide.byline, true);
  const extra = byline.lines.length * byline.step + 35;
  const h = Math.max(650, lines.length * step + 430) + extra,
    top = 960 - h / 2;
  const box = (y: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(68, y, 944, h);
    ctx.fillRect(58, y + 10, 964, h - 20);
  };
  box(top + 16, ink);
  box(top, ink);
  ctx.fillStyle = "#fff8e8";
  ctx.fillRect(76, top + 8, 928, h - 16);
  ctx.fillRect(66, top + 18, 948, h - 36);
  ctx.drawImage(flower, 432, top - 164, 216, 288);
  ctx.fillStyle = "#963c50";
  ctx.font = "700 52px " + pixel;
  ctx.fillText(t[slide.flower], 540, top + 175);
  ctx.fillStyle = ink;
  ctx.font = "500 " + step / 1.42 + "px " + body;
  lines.forEach((line, i) =>
    ctx.fillText(
      line,
      540,
      984 - extra / 2 + (i - (lines.length - 1) / 2) * step,
      794,
    ),
  );
  ctx.fillStyle = "#963c50";
  ctx.font = "500 " + byline.step / 1.42 + "px " + body;
  byline.lines.forEach((line, i) =>
    ctx.fillText(
      line,
      540,
      top + h - 175 - (byline.lines.length - i - 0.5) * byline.step,
      794,
    ),
  );
  ctx.fillStyle = "#ce8651";
  for (let i = 0; i < 15; i++) ctx.fillRect(323 + i * 30, top + h - 149, 14, 5);
  ctx.font = "700 44px " + pixel;
  ctx.fillStyle = ink;
  ctx.fillText("Dearbloom  ·  " + year, 540, top + h - 85);
}

export async function encode(
  slides: Slide[],
  format: "gif" | "png",
  locale: Locale,
  year: number,
  signal: AbortSignal,
  progress: (n: number) => void,
) {
  if (
    !slides.length ||
    slides.length > capacity ||
    (format === "png" && slides.length !== 1)
  )
    throw new Error("Invalid selection");
  const canvas = document.createElement("canvas");
  try {
    if (format === "png") {
      await draw(canvas, slides[0], locale, year, 1080, signal);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png"),
      );
      signal.throwIfAborted();
      if (!blob?.size) throw new Error("PNG unavailable");
      return new File([blob], "dearbloom-flower.png", { type: "image/png" });
    }
    const { GIFEncoder, quantize, applyPalette } = await import("gifenc");
    const gif = GIFEncoder();
    for (const [i, slide] of slides.entries()) {
      signal.throwIfAborted();
      await draw(canvas, slide, locale, year, 540, signal);
      const ctx = canvas.getContext("2d")!;
      const { width, height } = canvas;
      const rgba = ctx.getImageData(0, 0, width, height).data;
      const palette = quantize(rgba, 192);
      const delay = Math.max(4500, Math.min(30000, slide.text.length * 65));
      gif.writeFrame(applyPalette(rgba, palette), width, height, {
        palette,
        delay,
      });
      // A garden with one included flower still gets a gentle twinkle.
      if (slides.length === 1) {
        ctx.fillStyle = "#ffdc71";
        for (const x of [360, 720]) {
          ctx.fillRect(x - 5, 212, 10, 58);
          ctx.fillRect(x - 24, 236, 48, 10);
        }
        const lit = ctx.getImageData(0, 0, width, height).data;
        gif.writeFrame(applyPalette(lit, palette), width, height, {
          palette,
          delay: 900,
        });
      }
      progress(i + 1);
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    signal.throwIfAborted();
    gif.finish();
    return new File([gif.bytes()], "dearbloom-flowers.gif", {
      type: "image/gif",
    });
  } finally {
    canvas.width = canvas.height = 0;
  }
}
