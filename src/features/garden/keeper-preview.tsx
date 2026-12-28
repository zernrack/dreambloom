import { memo } from "react";
import { keeperModel } from "./engine/keeper-model";
import type { Appearance } from "./sanctuary";

// Orthographic front faces of the same blocks used in the garden, without WebGL.
function portraitBlocks() {
  const parts: { front: number; face: React.ReactElement }[] = [];
  function box(
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ...rotation: [rx?: number, ry?: number, rz?: number]
  ) {
    const rz = rotation[2] ?? 0;
    parts.push({
      front: z + d / 2,
      face: (
        <rect
          fill={color}
          x={-w / 2}
          y={-h / 2}
          width={w}
          height={h}
          transform={`translate(${x} ${y}) rotate(${(rz * 180) / Math.PI})`}
        />
      ),
    });
  }
  return { parts, box };
}

export const KeeperPreview = memo(function KeeperPreview({
  keeper,
  label,
}: {
  keeper: Appearance;
  label: string;
}) {
  const { parts, arm, leg } = keeperModel(keeper, portraitBlocks);
  for (const side of [-1, 1]) {
    for (const { front, face } of arm)
      parts.push({
        front,
        face: (
          <g transform={`translate(${side * 0.329} .8) rotate(${side * 6})`}>
            {face}
          </g>
        ),
      });
    for (const { front, face } of leg)
      parts.push({
        front,
        face: <g transform={`translate(${side * 0.13} .34)`}>{face}</g>,
      });
  }
  return (
    <svg role="img" aria-label={label} viewBox="-1.1 -2.08 2.2 2.2">
      <path fill="#b9e8e4" d="M-1.1-2.08h2.2v2.2h-2.2z" />
      <path
        fill="#fff9dd"
        d="M-1.1-1.55h.14v-.1h.24v.1h.13v.08h-.51zM.58-1.23h.14v-.09h.21v.09h.17v.08H.58z"
      />
      <path
        fill="#99c95e"
        d="M-1.1-.49h.27v.09h.2v.08H.64v-.1h.26v-.08h.2v.62h-2.2z"
      />
      <ellipse fill="#6c993d" rx=".49" ry=".075" />
      <g transform="scale(1 -1)">
        {parts
          .sort((a, b) => a.front - b.front)
          .map(({ face }, i) => (
            <g key={i}>{face}</g>
          ))}
      </g>
    </svg>
  );
});
