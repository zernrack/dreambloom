import type { Card } from "./model";

const pixel =
  '"Pixelify Sans Variable", "Plus Jakarta Sans Variable", system-ui, sans-serif';
const ink = "#153c32";
const cache = new Map<string, Promise<HTMLImageElement>>();
function image(path: string) {
  let loaded = cache.get(path);
  if (!loaded) {
    const img = new Image();
    img.src = path;
    loaded = img
      .decode()
      .then(() => img)
      .catch((error) => {
        cache.delete(path);
        throw error;
      });
    cache.set(path, loaded);
  }
  return loaded;
}

// Balance short names at word boundaries, breaking long words only by grapheme.
function fit(
  ctx: CanvasRenderingContext2D,
  text: string,
  width: number,
  height: number,
  max: number,
  weight: number,
) {
  const glyphs = Array.from(
    new Intl.Segmenter().segment(text.trim().replace(/\s+/gu, " ")),
    (s) => s.segment,
  );
  for (let size = max; size >= 24; size -= 2) {
    ctx.font = weight + " " + size + "px " + pixel;
    const lines: string[] = [];
    let start = 0;
    while (start < glyphs.length) {
      let end = start,
        space = -1;
      while (
        end < glyphs.length &&
        ctx.measureText(glyphs.slice(start, end + 1).join("")).width <= width
      ) {
        if (glyphs[end] === " ") space = end;
        end++;
      }
      if (end === start) break;
      if (end < glyphs.length && space > start && glyphs[end] !== " ")
        end = space;
      lines.push(glyphs.slice(start, end).join("").trim());
      start = end;
      while (glyphs[start] === " ") start++;
    }
    const step = size * 1.2;
    if (start === glyphs.length && step * lines.length <= height) {
      if (lines.length === 2 && lines.join(" ") === glyphs.join("")) {
        const words = lines.join(" ").split(" ");
        let best = Math.max(
          ...lines.map((line) => ctx.measureText(line).width),
        );
        for (let i = 1; i < words.length; i++) {
          const pair = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
          const longest = Math.max(
            ...pair.map((line) => ctx.measureText(line).width),
          );
          if (longest < best) {
            lines.splice(0, 2, ...pair);
            best = longest;
          }
        }
      }
      return (x: number, y: number, color: string) => {
        ctx.fillStyle = color;
        lines.forEach((line, i) =>
          ctx.fillText(line, x, y + (i - (lines.length - 1) / 2) * step),
        );
      };
    }
  }
  throw new Error("Text does not fit");
}

async function drawCode(
  ctx: CanvasRenderingContext2D,
  url: string,
  x: number,
  y: number,
) {
  const { default: encode } = await import("qrcode-generator");
  const qr = encode(0, "M");
  qr.addData(url, "Byte");
  qr.make();
  const n = qr.getModuleCount(),
    unit = Math.floor(240 / (n + 8));
  const left = Math.round(x - (n * unit) / 2),
    top = Math.round(y - (n * unit) / 2);
  ctx.fillStyle = "white";
  ctx.fillRect(x - 120, y - 120, 240, 240);
  ctx.fillStyle = "#102720";
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      if (qr.isDark(i, j))
        ctx.fillRect(left + j * unit, top + i * unit, unit, unit);
}

export async function renderCard(card: Card, signal: AbortSignal) {
  const story = card.format === "story",
    celebration = card.kind === "celebration";
  const flowers = [
    "rose",
    "daisy",
    "lavender",
    "sunflower",
    "tulip",
    "sampaguita",
    "lily",
  ];
  const [bg, petals] = await Promise.all([
    image(story ? "/art/valley-tall.png" : "/art/valley.png"),
    Promise.all(flowers.map((f) => image("/art/flowers/" + f + ".svg"))),
    ...[500, 700].map((weight) =>
      document.fonts.load(
        weight + ' 48px "Pixelify Sans Variable"',
        card.title + card.copy + "Dearbloom",
      ),
    ),
    document.fonts.load(
      '500 48px "Plus Jakarta Sans Variable"',
      card.title + "Dearbloom",
    ),
  ]);
  signal.throwIfAborted();
  const canvas = document.createElement("canvas");
  const h = (canvas.height = card.height);
  canvas.width = card.width;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  try {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#ffeac1";
    ctx.fillRect(0, 0, 1080, h);
    if (story) ctx.drawImage(bg, 0, 0, 1080, h);
    else ctx.drawImage(bg, -424, 0, 1600, h);
    if (celebration) {
      ctx.fillStyle = "#77306144";
      ctx.fillRect(0, 0, 1080, h);
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const label = (
      text: string,
      y: number,
      size: number,
      w: number,
      height: number,
      color = ink,
      x = 540,
      weight = 700,
    ) => fit(ctx, text, w, height, size, weight)(x, y, color);
    const brand = story ? 282 : 88;
    ctx.drawImage(
      petals[0],
      story ? 308 : 366,
      brand - 49,
      story ? 76 : 60,
      story ? 100 : 80,
    );
    label("Dearbloom", brand, story ? 72 : 54, 420, 100, ink, 578);
    const top = story ? 418 : 166,
      bottom = story ? 1146 : 756;
    const panel = (inset: number, offset: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(
        72 + inset,
        top + inset + offset,
        936 - 2 * inset,
        bottom - top - 2 * inset,
        14,
      );
      ctx.fill();
    };
    panel(-8, 15, ink);
    panel(-8, 0, ink);
    panel(0, 0, celebration ? ink : "#fff9ec");
    ctx.strokeStyle = "#e9ab59";
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]);
    ctx.strokeRect(91, top + 19, 898, bottom - top - 38);
    ctx.setLineDash([]);
    const main = celebration ? "#fff9ec" : ink,
      accent = celebration ? "#ffda81" : "#a33750";
    label(
      card.headline.toLocaleUpperCase(card.locale),
      top + (story ? 82 : 65),
      story ? 54 : 44,
      824,
      72,
      accent,
    );
    label(
      card.title,
      top + (story ? 261 : 207),
      story ? 112 : 94,
      804,
      story ? 268 : 216,
      main,
    );
    label(
      card.copy,
      top + (story ? 489 : 394),
      story ? 54 : 46,
      800,
      story ? 146 : 132,
      main,
      540,
      500,
    );
    label(
      card.date,
      bottom - (card.count ? (story ? 117 : 98) : 76),
      story ? 42 : 36,
      824,
      60,
      accent,
    );
    if (card.count)
      label(
        card.count,
        bottom - (story ? 62 : 54),
        story ? 42 : 34,
        774,
        52,
        main,
      );
    if (card.qr) {
      const y = story ? 1318 : 908;
      await drawCode(ctx, card.qr, 260, y);
      ctx.fillStyle = "#fff9ec";
      ctx.fillRect(380, y - 45, 408, 90);
      label(card.scan, y, 42, 370, 65, ink, 584);
    }
    for (const [x, y, r] of [
      [51, top - 40, 32],
      [956, top - 65, 42],
      ...(celebration
        ? [
            [945, bottom + 85, 40],
            [104, brand, 24],
            [861, brand - 35, 20],
          ]
        : []),
    ]) {
      ctx.fillStyle = "#fff2af";
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4,
          s = i % 2 ? r * 0.35 : r;
        ctx.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s);
      }
      ctx.fill();
    }
    const n = celebration ? 12 : 8;
    for (let i = 0; i < n; i++) {
      const size = (story ? 148 : 112) + [12, -20, 30, 0][i % 4];
      ctx.drawImage(
        petals[(i * 5 + 2) % petals.length],
        (i * 1080) / (n - 1) - size / 2,
        h - size * (card.qr && !story ? 0.35 : 1.09),
        size,
        (size * 4) / 3,
      );
    }
    signal.throwIfAborted();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png"),
    );
    if (!blob?.size || blob.type !== "image/png")
      throw new Error("PNG unavailable");
    return new File([blob], card.filename, { type: blob.type });
  } finally {
    canvas.width = canvas.height = 0;
  }
}
