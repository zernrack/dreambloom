import { Canvas, useThree, useFrame } from "@react-three/fiber";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useMemo,
  type RefObject,
} from "react";
import {
  BoxGeometry,
  Box3,
  Color,
  Group,
  InstancedMesh,
  MeshLambertMaterial,
  Object3D,
  Plane,
  Raycaster,
  Sphere,
  Vector2,
  Vector3,
  type OrthographicCamera,
} from "three";
import {
  beds,
  clearing,
  clearings,
  nearestBed,
  type PublicFlower,
  species,
} from "../model";
import { landscape, turf, pathLamps } from "./landscape";
import { blossom } from "./botany";
import { orbit, type Controls } from "./orbit";

import { Living } from "./living";
import {
  approach,
  house,
  keeperPath,
  type Sanctuary,
  type Visit,
} from "../sanctuary";
import type { Lighting } from "../daylight";

function palette({ dawn, dusk, dark }: Lighting) {
  const mix = (day: string, morning: string, evening: string, night: string) =>
    new Color(day)
      .multiplyScalar(Math.max(0, 1 - dawn - dusk - dark))
      .add(new Color(morning).multiplyScalar(dawn))
      .add(new Color(evening).multiplyScalar(dusk))
      .add(new Color(night).multiplyScalar(dark));
  return {
    sky: mix("#ffdba0", "#ffcfad", "#ff9565", "#17204a"),
    fog: mix("#ffe6ba", "#ffe0cc", "#f99e87", "#414481"),
    upper: mix("#fff7ed", "#ffe8cf", "#ffc2ab", "#a8bdff"),
    lower: mix("#ffc1a1", "#edb4c1", "#c7859f", "#947aba"),
    key: mix("#fff5d7", "#ffd09c", "#ff985e", "#bdceff"),
  };
}

export type SceneProps = {
  light: Lighting;
  sanctuary: Sanctuary;
  header: RefObject<HTMLElement | null>;
  nametag: RefObject<HTMLElement | null>;
  enter: (visit: Visit) => void;
  area: number;
  el: HTMLElement;
  controls: RefObject<Controls | null>;
  flowers: PublicFlower[];
  planting: boolean;
  direct?: boolean;
  latest?: string;
  highlight?: string;
  quiet: boolean;
  pick: (i: number) => void;
  fail: () => void;
  ready: () => void;
};

function Country({
  texture,
  area,
}: {
  texture: ReturnType<typeof turf>;
  area: number;
}) {
  const parts = useMemo(() => landscape(area), [area]);

  const boxes = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const batch = boxes.current!;
    parts.forEach(({ matrix, color }, i) => {
      batch.setMatrixAt(i, matrix);
      batch.setColorAt(i, color);
    });
    batch.instanceMatrix.needsUpdate = true;
    batch.computeBoundingSphere();
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
  }, [parts]);
  return (
    <>
      <mesh receiveShadow rotation-x={-Math.PI / 2} position={[0, 0, -9]}>
        <planeGeometry args={[48, 30]} />
        <meshLambertMaterial map={texture} />
      </mesh>
      <instancedMesh
        castShadow
        receiveShadow
        ref={boxes}
        args={[undefined, undefined, parts.length]}
      >
        <boxGeometry />
        <meshLambertMaterial />
      </instancedMesh>
    </>
  );
}
function models() {
  const group = new Group();
  const material = new MeshLambertMaterial({ vertexColors: true });
  const meshes = species.map(
    (name) => new InstancedMesh(blossom(name), material, 1),
  );
  const motes = new InstancedMesh(
    new BoxGeometry(0.099, 0.099, 0.099),
    new MeshLambertMaterial({ color: "#fffca1", emissive: "#ffd033" }),
    clearing.lights,
  );
  group.add(...meshes, motes);
  const temp = new Object3D(),
    counts = species.map(() => 0);
  function reserve(flowers: PublicFlower[]) {
    // Allocate once per species and grow only when a fixture exceeds the current batch.
    for (const [i, name] of species.entries()) {
      const batch = meshes[i];
      const n = flowers.filter((f) => f.species === name).length;
      if (n > batch.instanceMatrix.count) {
        const next = new InstancedMesh(batch.geometry, batch.material, n);
        group.remove(batch);
        batch.dispose();
        meshes[i] = next;
        group.add(next);
      }
      meshes[i].frustumCulled = false;
    }
  }
  let selected: string | undefined,
    selectedAt = 0;
  function animate(
    flowers: PublicFlower[],
    t: number,
    elapsed: number,
    quiet: boolean,
    latest?: string,
    highlight?: string,
  ) {
    if (highlight !== selected) {
      selected = highlight;
      selectedAt = t;
    }
    const lift = quiet ? 1 : Math.min(1, (t - selectedAt) / 0.18);
    counts.fill(0);
    for (const f of flowers) {
      const i = species.indexOf(f.species),
        batch = meshes[i],
        index = counts[i]++;
      const phase = f.x * 2 + f.z;
      const growth = f.id === latest ? Math.min(1, elapsed / 0.85) : 1;
      const rise =
        0.09 +
        0.91 * (1 - Math.pow(1 - growth, 3)) +
        0.17 * Math.sin(Math.PI * growth);
      const scale =
        (f.state === "ghost"
          ? 0.74
          : f.id === highlight
            ? 1 + 0.13 * lift
            : 1) * rise;
      temp.position.set(f.x, 0, f.z);
      temp.rotation.set(
        0.09,
        0.48 * Math.sin(phase),
        quiet ? 0 : Math.sin(t * 1.5 + phase) * 0.033,
      );
      temp.scale.set(scale, scale, scale);
      temp.updateMatrix();
      batch.setMatrixAt(index, temp.matrix);
    }
    for (let i = 0; i < counts.length; i++) {
      const mesh = meshes[i];
      mesh.count = counts[i];
      mesh.instanceMatrix.needsUpdate = true;
    }
    const lights = motes;
    lights.frustumCulled = false;
    for (let i = 0; i < lights.count; i++) {
      temp.position.set(
        Math.sin(i * 21) * 6 + Math.sin(i + t * 0.45) * 0.5,
        1.8 + Math.cos(i * 8.1 + t * 0.54) * 1.54,
        Math.cos(i * 15) * 4 + Math.sin(i + t * 0.33) * 0.57,
      );
      const size = 0.69 + 0.53 * Math.sin(i * 7.3 + t * 1.55);
      temp.rotation.set(0, i + t * 0.43, i + t * 0.8);
      temp.scale.set(size, i % 5 === 0 ? size * 1.85 : size, size);
      temp.updateMatrix();
      lights.setMatrixAt(i, temp.matrix);
    }
    lights.instanceMatrix.needsUpdate = true;
  }

  return {
    group,
    reserve,
    illuminate(dark: number) {
      // Keep the petals readable in moonlight and brighten the existing fireflies.
      material.color.setScalar(1 + dark * 0.85);
      motes.material.emissiveIntensity = 1 + dark * 1.3;
    },
    animate,
    dispose() {
      for (const mesh of [...meshes, motes]) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      material.dispose();
      motes.material.dispose();
    },
  };
}
function bind(ref: SceneProps["controls"], controller: Controls | null) {
  ref.current = controller;
}
function setBloom(canvas: HTMLCanvasElement, status: string) {
  if (canvas.dataset.bloom !== status) canvas.dataset.bloom = status;
}
function Shadows({ flowers }: { flowers: PublicFlower[] }) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current!,
      obj = new Object3D();
    flowers.forEach(({ x, z }, i) => {
      obj.rotation.set(-Math.PI / 2, 0, 0.55);
      obj.scale.set(1.3, 0.63, 1);
      obj.position.set(x + 0.41, 0.023, z - 0.25);
      obj.updateMatrix();
      mesh.setMatrixAt(i * 2, obj.matrix);
      obj.scale.set(0.61, 0.42, 1);
      obj.position.set(x + 0.08, 0.024, z - 0.05);
      obj.updateMatrix();
      mesh.setMatrixAt(i * 2 + 1, obj.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [flowers]);
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, flowers.length * 2]}
      frustumCulled={false}
    >
      <circleGeometry args={[0.54, 12]} />
      <meshBasicMaterial
        color="#19392d"
        transparent
        depthWrite={false}
        opacity={0.29}
      />
    </instancedMesh>
  );
}
const labelHeight = 2.03;

function positionLabel(
  tag: HTMLElement,
  anchor: Vector3,
  size: { width: number; height: number },
) {
  const { width, height } = size;
  const left = Math.round(((anchor.x + 1) * width) / 2);
  const top = Math.round(((1 - anchor.y) * height) / 2);
  const visible =
    Math.abs(anchor.x) < 1 && Math.abs(anchor.y) < 1 && Math.abs(anchor.z) < 1;
  tag.style.visibility = visible ? "visible" : "hidden";
  const transform = "translate(" + left + "px, " + top + "px)";
  if (tag.style.transform !== transform) tag.style.transform = transform;
}

function World(props: SceneProps & { texture: ReturnType<typeof turf> }) {
  const { el, controls, quiet, flowers, latest, highlight, planting } = props;
  const { camera, gl, size, invalidate } = useThree();
  const live = useRef(props);
  const garden = useMemo(() => models(), []);
  const { dark, dusk, dawn } = props.light;
  const colors = palette(props.light);
  const warmth = dark + 0.35 * dusk;
  const lowSun = dawn + dusk;
  const moving = useRef(true);
  const clock = useRef(0);
  const bloom = useRef({ id: latest, elapsed: 1 });

  useLayoutEffect(() => {
    live.current = props;
    garden.illuminate(dark);
    if (bloom.current.id !== latest) bloom.current = { id: latest, elapsed: 0 };
    if (quiet) bloom.current.elapsed = 1;
    invalidate();
  }, [props, latest, quiet, invalidate, garden, dark]);
  useEffect(() => () => garden.dispose(), [garden]);
  useLayoutEffect(() => {
    garden.reserve(flowers);
  }, [flowers, garden]);
  const anchor = useMemo(() => new Vector3(), []);
  const keeperX = useRef<number>(keeperPath.start);
  // Keep the orbit untouched while framing the visit in the space beside the dialog.
  const transition = useRef({ porch: 0, detail: 0 });
  const resize = useRef<() => void>(() => {});
  const inset = useRef({ top: 0, right: 0 });
  useLayoutEffect(() => {
    const header = props.header.current;
    const tag = props.nametag.current;
    const measure = () => {
      const panel = header?.lastElementChild;
      if (!panel || !tag) {
        inset.current = { top: 0, right: 0 };
      } else {
        const rect = panel.getBoundingClientRect();
        const bounds = el.getBoundingClientRect();
        // Short landscape screens put the invitation on the left. Frame the
        // Keeper beside it, below the toolbar, instead of pushing beds offscreen.
        const beside =
          bounds.height < 560 &&
          bounds.width >= 560 &&
          panel.matches("details");
        inset.current = {
          top:
            (beside ? rect.top : rect.bottom) -
            bounds.top +
            tag.offsetHeight +
            16,
          right: beside
            ? Math.max(
                0,
                rect.right -
                  bounds.left +
                  tag.offsetWidth / 2 +
                  12 -
                  bounds.width / 2,
              )
            : 0,
        };
      }
      resize.current();
    };
    const observer = new ResizeObserver(measure);
    if (header) observer.observe(header);
    if (tag) observer.observe(tag);
    observer.observe(el);
    measure();
    return () => observer.disconnect();
  }, [props.header, props.nametag, props.sanctuary.keeper.visible, el]);
  useLayoutEffect(() => {
    const lens = camera as OrthographicCamera;
    const ray = new Raycaster(),
      plane = new Plane(new Vector3(0, 1, 0), 0);
    const point = new Vector3(),
      target = new Sphere();
    const hut = new Box3(
      new Vector3(house.x - 2.42, 0, house.z - 2),
      new Vector3(house.x + 2.42, 4.35, house.z + 2),
    );
    const controller = orbit(
      el,
      (view, index) => {
        function place() {
          const focus =
            index === undefined || view.zoom <= 1 ? undefined : beds[index];
          const { porch, detail } = transition.current;
          const ease = (v: number) => v * v * (3 - 2 * v);
          const mix = (a: number, b: number, w = ease(porch)) =>
            a + (b - a) * w;
          const close = ease(detail);
          const width = el.clientWidth,
            height = el.clientHeight;
          const wide = width >= 560 && width >= height;
          const freeW = wide ? width - Math.min(390, width * 0.46) - 12 : width;
          const freeH = wide
            ? height
            : height - Math.min(440, height * 0.56) - 8;
          // Fit the highest projected point of the entire walk, including the
          // celebration hop. Keep the camera stationary as the Keeper moves.
          const base = Math.min(
            width / 12,
            height / 14.5,
            Math.max(23, (height / 2 - 152) / 5.1),
          );
          const along = Math.sin(view.yaw);
          const depth =
            -keeperPath.z * Math.cos(view.yaw) -
            Math.min(keeperPath.start * along, keeperPath.end * along);
          const rise =
            depth * Math.sin(view.pitch) +
            (labelHeight + 0.3 - 0.55) * Math.cos(view.pitch);
          const overlap = Math.max(
            0,
            inset.current.top + rise * base - height / 2,
          );
          // Split the correction between scale and framing to keep beds reachable.
          const pullBack = Math.min(base * 0.18, overlap / (2 * rise));
          const drop = Math.min(height * 0.18, overlap - pullBack * rise);
          const scale = mix(
            view.zoom * (base - pullBack),
            Math.min(
              freeW / mix(7.7, 3.4, close),
              freeH / mix(6.8, 3.3, close),
            ),
          );
          const yaw = mix(view.yaw, mix(0.16, -0.52, close)),
            pitch = mix(view.pitch, mix(0.46, 0.21, close));
          const shiftX =
              mix(focus ? 0 : -inset.current.right, (width - freeW) / 2) /
              scale,
            shiftY = mix(focus ? 0 : -drop, (height - freeH) / 2) / scale;
          const x =
              mix(focus?.x ?? 0, mix(house.x, keeperPath.start, close)) +
              shiftX * Math.cos(yaw) +
              shiftY * Math.sin(pitch) * Math.sin(yaw),
            y = mix(0.55, mix(2.29, 0.95, close)) - shiftY * Math.cos(pitch),
            z =
              mix(focus?.z ?? 0, mix(house.z + 1.3, keeperPath.z, close)) -
              shiftX * Math.sin(yaw) +
              shiftY * Math.sin(pitch) * Math.cos(yaw);
          const d = 24 * Math.cos(pitch);
          lens.position.set(
            x + Math.sin(yaw) * d,
            y + 24 * Math.sin(pitch),
            z + d * Math.cos(yaw),
          );
          lens.lookAt(x, y, z);
          lens.zoom = scale;
          // Clip foreground branches only during the Keeper portrait.
          lens.near = mix(0.1, 18, close);
          lens.updateProjectionMatrix();
          lens.updateMatrixWorld();
          invalidate();
        }
        resize.current = place;
        place();
      },
      (x, y) => {
        ray.setFromCamera(new Vector2(x, y), lens);
        let first = Infinity,
          id = -1;
        for (const flower of live.current.flowers) {
          target.center.set(flower.x, 0.96, flower.z);
          target.radius = 0.66;
          if (ray.ray.intersectSphere(target, point)) {
            const d = point.distanceTo(ray.ray.origin);
            if (d < first) {
              first = d;
              id = Number(flower.id);
            }
          }
        }
        if (transition.current.porch > 0) return;
        if (id < 0 && !live.current.area && !live.current.planting) {
          target.center.set(keeperX.current, 1, keeperPath.z);
          if (
            live.current.sanctuary.keeper.visible &&
            ray.ray.intersectsSphere(target)
          )
            return live.current.enter("keeper");
          if (ray.ray.intersectsBox(hut)) return live.current.enter("house");
        }
        if (id < 0 && ray.ray.intersectPlane(plane, point)) {
          const index = nearestBed(point, live.current.area);
          if (
            live.current.planting ||
            live.current.direct ||
            live.current.flowers.some(
              (f) =>
                Number(f.id) === index &&
                Math.hypot(f.x - point.x, f.z - point.z) < 0.57,
            )
          )
            id = index;
        }
        live.current.pick(id);
      },
    );
    bind(controls, controller);
    const lost = () => live.current.fail();
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", lost);
    live.current.ready();
    return () => {
      canvas.removeEventListener("webglcontextlost", lost);
      controller.dispose();
      bind(controls, null);
    };
  }, [camera, controls, el, gl, invalidate]);
  useLayoutEffect(() => {
    resize.current();
  }, [size]);
  useEffect(() => {
    let visible = true;
    function update() {
      moving.current = visible && !document.hidden;
      if (moving.current) invalidate();
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(el);
    document.addEventListener("visibilitychange", update);
    update();
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [el, invalidate]);
  useFrame(({ gl }, delta) => {
    const dt = Math.min(delta, 0.05);
    const focus = transition.current;
    const porch = approach(focus.porch, !!props.sanctuary.visit, quiet, dt);
    const detail = approach(
      focus.detail,
      props.sanctuary.visit === "keeper",
      quiet,
      dt,
    );
    if (porch !== focus.porch || detail !== focus.detail) {
      focus.porch = porch;
      focus.detail = detail;
      resize.current();
    }
    const destination = props.sanctuary.visit;
    const phase =
      porch === 0
        ? "garden"
        : porch === 1 &&
            destination &&
            detail === Number(destination === "keeper")
          ? destination
          : "moving";
    if (gl.domElement.dataset.focus !== phase)
      gl.domElement.dataset.focus = phase;
    const b = bloom.current;
    if (moving.current && !quiet) {
      clock.current += dt;
      b.elapsed += dt;
    }
    const t = clock.current;
    const status =
      latest !== undefined && b.elapsed < 0.85 ? "opening" : "resting";
    setBloom(gl.domElement, status);
    garden.animate(flowers, t, b.elapsed, quiet, latest, highlight);
    if (moving.current && !quiet) invalidate();
  });
  return (
    <>
      <color attach="background" args={[colors.sky]} />
      <fog attach="fog" args={[colors.fog, 28 - dark * 8, 46 - dark * 4]} />
      <hemisphereLight
        color={colors.upper}
        groundColor={colors.lower}
        intensity={1.58 + dark * 0.1 - lowSun * 0.25}
      />
      {/* Only the static country batch casts into this map, once per clearing. */}
      <directionalLight
        key={props.area}
        castShadow
        shadow-autoUpdate={false}
        shadow-needsUpdate={true}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-bottom={-14}
        shadow-camera-top={14}
        shadow-camera-near={0.1}
        shadow-camera-far={48}
        shadow-normalBias={0.047}
        shadow-bias={-0.0004}
        shadow-intensity={0.78 - dark * 0.36}
        position={[-10, 13, 5]}
        color={colors.key}
        intensity={2 - dark * 0.58}
      />
      {warmth > 0 && (
        <>
          {props.area === 0 && (
            <pointLight
              color="#ffab46"
              position={[house.x, 2.45, house.z + 2.45]}
              intensity={warmth * (props.sanctuary.lit ? 15 : 5)}
              distance={6}
              decay={1.6}
            />
          )}
          {pathLamps.map(({ x, z }) => (
            <pointLight
              key={x}
              position={[x, 1.28, z + 0.4]}
              color="#ffce87"
              intensity={warmth * 9}
              distance={4.7}
              decay={1.6}
            />
          ))}
          {[-1, 1].map((side) => (
            <pointLight
              key={side}
              position={[side * 3.4, 1.25, 6.12]}
              color="#ffaf45"
              intensity={warmth * 5}
              distance={3.7}
              decay={1.6}
            />
          ))}
        </>
      )}
      <Country area={props.area} texture={props.texture} />
      <Living
        dark={dark}
        night={props.light.phase === "night"}
        state={props.sanctuary}
        area={props.area}
        clock={clock}
        quiet={quiet}
        latest={latest}
        flowers={flowers}
        track={(x, y) => {
          keeperX.current = x;
          const tag = props.nametag.current;
          if (!tag) return;
          anchor.set(x, y + labelHeight, keeperPath.z).project(camera);
          positionLabel(tag, anchor, size);
        }}
      />
      <group visible={props.sanctuary.visit !== "keeper"}>
        <primitive object={garden.group} />
        <Shadows flowers={flowers} />
      </group>
      {!props.sanctuary.visit &&
        flowers
          .filter((f) => f.state === "ghost" || f.id === highlight)
          .map((f) => (
            <group
              key={f.id}
              position={[f.x, 0.025, f.z]}
              rotation-x={-Math.PI / 2}
            >
              <mesh>
                <ringGeometry args={[0.61, 0.69, 24]} />
                <meshBasicMaterial color="#fff5a0" />
              </mesh>
            </group>
          ))}
      {planting &&
        beds.map(({ x, z }, i) =>
          !clearings[props.area].slots.includes(i) ||
          flowers.some((f) => f.id === String(i)) ? null : (
            <mesh key={i} rotation-x={-Math.PI / 2} position={[x, 0.035, z]}>
              <ringGeometry args={[0.42, 0.51, 12]} />
              <meshBasicMaterial color="#fff6ac" />
            </mesh>
          ),
        )}
    </>
  );
}
export default function Scene(props: SceneProps) {
  const texture = useMemo(() => {
    try {
      return turf();
    } catch {
      return null;
    }
  }, []);
  const { fail } = props;
  useEffect(() => {
    if (!texture) {
      fail();
      return;
    }
    return () => texture.dispose();
  }, [texture, fail]);
  if (!texture) return null;
  return (
    <Canvas
      shadows="percentage"
      orthographic
      frameloop="demand"
      dpr={0.82}
      gl={{ antialias: false, alpha: false, powerPreference: "low-power" }}
      camera={{ near: 0.1, far: 80 }}
    >
      <World {...props} texture={texture} />
    </Canvas>
  );
}
