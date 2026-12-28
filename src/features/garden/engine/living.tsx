import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { InstancedMesh, Matrix4, Object3D } from "three";
import { blocks } from "./botany";
import {
  behavior,
  house,
  keeperPath,
  pathOffset,
  type Sanctuary,
} from "../sanctuary";
import type { PublicFlower } from "../model";

import { character } from "./keeper";

function scenery(area: number, lit: boolean, newYear = false) {
  const { box, parts } = blocks();
  if (area === 0) {
    const { x, z } = house;
    if (newYear) {
      // Warm light through the entrance and a small eight-point parol.
      box("#ffbf54", x, 2, z + 1.36, 0.78, 1.86, 0.07);
      box("#ffea99", x, 2, z + 1.41, 0.59, 1.73, 0.04);
      for (const angle of [0, Math.PI / 4])
        box("#ff9632", x, 2.55, z + 1.49, 0.42, 0.42, 0.04, 0, 0, angle);
      box("#fffbd6", x, 2.55, z + 1.54, 0.29, 0.29, 0.05, 0, 0, Math.PI / 4);
    }
    const post = x - 1.9;
    box("#513131", post, 2.66, z + 2, 0.05, 0.68, 0.05);
    box("#652828", post, 2.42, z + 2, 0.52, 0.12, 0.5);
    box(lit ? "#ff9323" : "#704940", post, 2.1, z + 2, 0.46, 0.55, 0.44);
    box(lit ? "#fff594" : "#bd7d52", post, 2.1, z + 2, 0.28, 0.57, 0.47);
    box("#642b25", post, 1.8, z + 2, 0.44, 0.1, 0.42);
    box("#f14637", post, 1.65, z + 2, 0.07, 0.24, 0.07);
    // Crimson calendar, tear-off page and a brass latch
    box("#a92739", x + 0.79, 2.08, z + 1.82, 0.57, 0.7, 0.08);
    box("#fff4ce", x + 0.79, 2.01, z + 1.88, 0.52, 0.5, 0.05);
    box("#743131", x + 0.75, 2.14, z + 1.92, 0.1, 0.069, 0.04);
    box("#743131", x + 0.79, 1.86, z + 1.92, 0.2, 0.055, 0.04);
    box("#743131", x + 0.79, 2.01, z + 1.92, 0.09, 0.31, 0.04);
    box("#f9bf4d", x, 1.94, z + 1.36, 0.23, 0.21, 0.09);
    box("#f9bf4d", x, 2.09, z + 1.36, 0.14, 0.12, 0.05);
    for (const s of [-1, 1]) {
      const u = x + 1.25 * s;
      box("#a5432f", u, 1.26, z + 1.95, 0.5, 0.45, 0.43);
      box("#ff8746", u, 1.43, z + 1.95, 0.57, 0.12, 0.47);
      for (let i = -1; i <= 1; i++) {
        box(
          "#429344",
          u + i * 0.18,
          1.59,
          z + 2,
          0.21,
          0.32,
          0.22,
          0,
          0,
          -i * 0.6,
        );
        box(
          i ? "#ff6685" : "#ffdbc4",
          u + i * 0.22,
          1.77 - Math.abs(i) * 0.07,
          z + 2,
          0.18,
          0.18,
          0.19,
        );
      }
    }
  }
  return parts;
}
function windChime() {
  const { box, parts } = blocks();
  box("#79392a", 0, -0.12, 0, 0.54, 0.1, 0.23);
  for (let i = -1; i <= 1; i++) {
    box("#ffe270", 0.16 * i, -0.39, 0, 0.069, 0.45 + i * 0.09, 0.07);
  }
  box("#c73748", 0, -0.77, 0, 0.13, 0.24, 0.05);
  return parts;
}
function wing(color: string) {
  const { box, parts } = blocks();
  box("#473042", 0.12, 0, 0, 0.23, 0.044, 0.26);
  box(color, 0.12, 0, 0, 0.17, 0.06, 0.2);
  box("#fff8ce", 0.08, 0, 0.14, 0.12, 0.05, 0.11);
  return parts;
}
// Local forward is +X. Mirror the wings at their roots rather than scaling the body.
function wildlife() {
  const bee = blocks(),
    wing = blocks();
  bee.box("#ffb821", 0, 0, 0, 0.25, 0.16, 0.17);
  bee.box("#49302b", -0.05, 0, 0, 0.053, 0.175, 0.178);
  bee.box("#3b292c", 0.115, 0.015, 0, 0.1, 0.135, 0.15);
  bee.box("#ffe378", 0.035, 0.06, 0, 0.07, 0.07, 0.16);
  wing.box("#e1ffff", -0.035, 0.024, 0.09, 0.115, 0.028, 0.18);
  const birds = ["#446c81", "#9a5131", "#547456"].map((color) => {
    const bird = blocks(),
      feather = blocks();
    bird.box(color, 0, 0, 0, 0.43, 0.26, 0.25);
    bird.box("#ffe5ac", 0.055, -0.072, 0, 0.31, 0.18, 0.26);
    bird.box(color, 0.175, 0.117, 0, 0.24, 0.225, 0.235);
    bird.box("#f6a43a", 0.32, 0.095, 0, 0.13, 0.078, 0.098);
    bird.box("#222033", 0.227, 0.141, 0, 0.052, 0.053, 0.25);
    bird.box("#473936", -0.28, 0.04, 0, 0.26, 0.06, 0.165, 0, 0, -0.2);
    feather.box(color, -0.035, 0, 0.185, 0.26, 0.064, 0.38);
    feather.box("#443841", -0.122, 0, 0.428, 0.205, 0.05, 0.16);
    feather.box("#ffe8a8", -0.043, 0.029, 0.32, 0.24, 0.025, 0.062);
    return { body: bird.parts, wing: feather.parts };
  });
  return { birds, bee: { body: bee.parts, wing: wing.parts } };
}
export function Living({
  night,
  dark,
  state,
  area,
  clock,
  quiet,
  latest,
  flowers,
  track,
}: {
  state: Sanctuary;
  night: boolean;
  dark: number;
  area: number;
  clock: RefObject<number>;
  quiet: boolean;
  latest?: string;
  flowers: PublicFlower[];
  track: (x: number, y: number) => void;
}) {
  const { keeper, visit, lit, chime } = state;
  const model = useMemo(() => {
    const figure = character(keeper);
    // Lift the moving Keeper under the hat brim without another dynamic light.
    for (const parts of [figure.parts, figure.arm, figure.leg])
      for (const part of parts) part.color.multiplyScalar(1 + dark * 0.85);
    return figure;
  }, [keeper, dark]);
  const porch = useMemo(
    () => scenery(area, lit, state.newYear),
    [area, lit, state.newYear],
  );
  const decor = useMemo(() => {
    const grass = blocks();
    for (let i = 0; i < 5; i++)
      grass.box(
        i % 2 ? "#8ec349" : "#5da64e",
        0.11 * i,
        0.18,
        0,
        0.09,
        0.41,
        0.09,
        0,
        0,
        0.24 * (2 - i),
      );
    return {
      ...wildlife(),
      bell: windChime(),
      leaf: grass.parts,
      wings: wing(
        [
          "#ff9c31",
          "#ffe675",
          "#ff95ab",
          "#83deef",
          "#f6fa93",
          "#fff3ba",
          "#cc93ff",
          "#7fe3ab",
          "#fd80ac",
        ][area],
      ),
    };
  }, [area]);
  const mesh = useRef<InstancedMesh>(null);
  const times = useRef({
    plant: state.newYear && !area && !quiet ? 0 : -Infinity,
    chime: -Infinity,
    last: latest,
    ring: chime,
    walk: 0,
  });
  useLayoutEffect(() => {
    const s = times.current;
    if (latest !== s.last) {
      s.plant = latest !== undefined && !quiet ? clock.current : -Infinity;
      s.last = latest;
    }
    if (s.ring !== chime) {
      s.ring = chime;
      s.chime = chime ? clock.current : -Infinity;
    }
    if (quiet) {
      s.plant = s.chime = -Infinity;
    }
  }, [latest, chime, clock, quiet]);
  const tools = useMemo(
    () => ({ root: new Object3D(), joint: new Object3D(), m: new Matrix4() }),
    [],
  );
  useFrame(({ gl }, delta) => {
    const t = clock.current,
      s = times.current,
      elapsed = t - s.plant;
    const batch = mesh.current!,
      { root, joint, m } = tools;
    let n = 0;
    function draw(parts: ReturnType<typeof blocks>["parts"], parent?: Matrix4) {
      for (const part of parts) {
        batch.setMatrixAt(
          n,
          parent ? m.multiplyMatrices(parent, part.matrix) : part.matrix,
        );
        batch.setColorAt(n++, part.color);
      }
    }
    function place(x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
      joint.position.set(x, y, z);
      joint.rotation.set(rx, ry, rz, "YXZ");
      joint.updateMatrix();
      return joint.matrix;
    }
    draw(porch);
    if (!area)
      draw(
        decor.bell,
        place(
          house.x + 1.82,
          2.95,
          house.z + 2,
          0,
          0,
          t - s.chime < 1.6
            ? Math.sin((t - s.chime) * 14) * (1 - (t - s.chime) / 1.6) * 0.62
            : 0,
        ),
      );
    const action = behavior(t, elapsed, quiet, !!visit, s.walk);
    if (visit) s.walk = 0;
    else if (!quiet && action !== "celebrate") s.walk += Math.min(0.05, delta);
    const walking = action === "walk";
    const x = keeperPath.start + (visit ? 0 : pathOffset(s.walk));
    const visible = keeper.visible;
    const status = visible ? action : "hidden";
    if (gl.domElement.dataset.keeper !== status)
      gl.domElement.dataset.keeper = status;
    if (visible) {
      const stride = walking ? Math.sin(s.walk * 10) : 0;
      const joy =
        action === "celebrate"
          ? Math.abs(Math.sin((elapsed * Math.PI * 3) / 1.65))
          : 0;
      root.position.set(
        x,
        0.018 +
          joy * 0.24 +
          Math.abs(stride) * 0.064 +
          (quiet ? 0 : 0.018 * (1 + Math.sin(t * 2))),
        keeperPath.z,
      );
      track(x, root.position.y);
      root.rotation.set(
        0,
        visit === "keeper"
          ? -0.45
          : walking
            ? 1.15 * Math.sin((((s.walk % 26) - 18) * Math.PI) / 4)
            : 0.12,
        0,
      );
      root.updateMatrix();
      draw(model.shadow, place(x, 0, keeperPath.z));
      draw(model.parts, root.matrix);
      for (let side = -1; side <= 1; side += 2) {
        const wave =
          action === "welcome" && side === 1
            ? 2.24 + Math.sin(t * 11) * 0.44
            : 0;
        draw(
          model.arm,
          place(
            0.329 * side,
            0.8,
            0,
            stride * side,
            0,
            side * (0.1 + wave + joy * 2.25),
          ).premultiply(root.matrix),
        );
        draw(
          model.leg,
          place(0.13 * side, 0.34, 0, -stride * side * 0.55).premultiply(
            root.matrix,
          ),
        );
      }
    }
    const flower =
      elapsed < 2.4 ? flowers.find((f) => f.id === latest) : undefined;
    for (let i = 0; i < 2; i++) {
      const a = t * 0.65 + i * 3;
      const bx = flower ? flower.x + Math.cos(a) * 0.8 : Math.cos(a) * 3.9;
      const bz = flower
        ? flower.z + Math.sin(a) * 0.55
        : Math.sin(a * 1.3) * 2.8;
      if (!visit)
        for (let side = -1; side <= 1; side += 2)
          draw(
            decor.wings,
            place(
              bx,
              2.25 + 0.34 * Math.cos(3 * a),
              bz,
              0,
              a + (side < 0 ? Math.PI : 0),
              -0.65 - 0.53 * Math.sin(t * 13),
            ),
          );
      draw(
        decor.leaf,
        place(i ? 4.83 : -5.1, 0.02, 2, 0, 0, Math.sin(a * 2) * 0.2),
      );
    }
    if (!visit && !night) {
      function fly(
        animal: typeof decor.bee,
        x: number,
        y: number,
        z: number,
        yaw: number,
        flap: number,
      ) {
        root.position.set(x, y, z);
        root.rotation.set(0, yaw, 0);
        root.updateMatrix();
        draw(animal.body, root.matrix);
        for (let side = -1; side <= 1; side += 2)
          draw(
            animal.wing,
            place(0, 0.065, 0, -flap, side < 0 ? Math.PI : 0).premultiply(
              root.matrix,
            ),
          );
      }
      for (let i = 0; i < 5; i++) {
        const phase = area + i * 2.4,
          a = phase + t * (0.84 + i * 0.06);
        const target = flowers[i];
        const x = target?.x ?? Math.cos(phase) * 3.7,
          z = target?.z ?? Math.sin(phase) * 3;
        const r = 0.72 + 0.44 * Math.sin(phase + t * 0.54);
        fly(
          decor.bee,
          x + r * Math.cos(a),
          (target?.species === "Sunflower" ? 2 : 1.54) + 0.18 * Math.cos(3 * a),
          z + r * 0.76 * Math.sin(a),
          -a - Math.PI / 2,
          0.52 + 0.49 * Math.sin(phase + t * 24),
        );
      }
      for (let i = 0; i < decor.birds.length; i++) {
        const a = t * (0.24 + i * 0.036) + area * 0.7 + i * 2.09;
        const x = (4.5 + i * 0.42) * Math.cos(a),
          z = 3.6 * Math.sin(a);
        const gliding = 0.5 + 0.5 * Math.cos(a * 5);
        fly(
          decor.birds[i],
          x,
          2.65 + 0.42 * i + 0.35 * Math.sin(a * 3),
          z,
          Math.atan2(-3.6 * Math.cos(a), -(4.5 + i * 0.42) * Math.sin(a)),
          0.22 + gliding * 0.87 * Math.sin(t * 14 + i),
        );
      }
    }
    batch.count = n;
    batch.instanceMatrix.needsUpdate = true;
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, 288]}
      frustumCulled={false}
    >
      <boxGeometry />
      <meshLambertMaterial />
    </instancedMesh>
  );
}
