import * as THREE from 'three';
import { COLORS, LAMP } from './config.ts';
import { clamp, ease, type Pose } from './timeline.ts';
import type { Toy } from './toy.ts';

export interface SceneView {
  pose: Pose;
  toy: Toy;
  /** Brightness of the lamp, 0 to 1. */
  glow: number;
  /** Where the lamp hangs on screen, in pixels from the top left. */
  wall: { x: number; y: number; r: number };
  /** Time in milliseconds, for the idle motion. */
  now: number;
  /** Leaves out the idle motion. */
  still: boolean;
}

export interface LampScene {
  resize(width: number, height: number): void;
  setTheme(theme: 'light' | 'dark'): void;
  render(view: SceneView): void;
  dispose(): void;
}

const { ring: R, outer: RO, inner: RI, cut: CUT } = LAMP;
/** Slices around the lamp; sweeping it into shape reveals them one by one. */
const SEGMENTS = 120;
const LED_COUNT = 40;
const FIELD_OF_VIEW = 32;

/** Points along the tube's cross-section, from one angle to another. */
function arc(radius: number, from: number, to: number, count = 40) {
  return Array.from({ length: count + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / count;
    return new THREE.Vector2(R + radius * Math.cos(a), radius * Math.sin(a));
  });
}

/** One half of the hollow donut: outside wall, inside wall and the two flat rims of the cut. */
function halfShell(isTop: boolean) {
  const outerCut = Math.asin(CUT / RO);
  const innerCut = Math.asin(CUT / RI);
  const outer = isTop
    ? arc(RO, outerCut, Math.PI - outerCut)
    : arc(RO, Math.PI - outerCut, 2 * Math.PI + outerCut);
  const inner = isTop
    ? arc(RI, Math.PI - innerCut, innerCut)
    : arc(RI, 2 * Math.PI + innerCut, Math.PI - innerCut);
  return [outer, inner, [outer.at(-1)!, inner[0]], [inner.at(-1)!, outer[0]]].map(
    (points) => new THREE.LatheGeometry(points, SEGMENTS, Math.PI / 2, Math.PI * 2),
  );
}

/** Shows only the first part of a shape that was turned around the axis. */
function showSweep(mesh: THREE.Mesh, amount: number) {
  const perSegment = mesh.geometry.index!.count / SEGMENTS;
  const segments = Math.round(amount * SEGMENTS);
  mesh.visible = segments > 0;
  mesh.geometry.setDrawRange(0, segments * perSegment);
}

/** A slightly larger, inside-out copy of a shape drawn in this reads as a wobbly ink outline. */
function inkMaterial(level: { value: number }) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      level,
      seed: { value: 0 },
      width: { value: 0.022 },
      ink: { value: new THREE.Color(COLORS.ink) },
    },
    vertexShader: `
      uniform float seed;
      uniform float width;
      uniform float level;
      varying float height;
      void main() {
        vec3 p = position;
        height = position.y;
        float n = sin(p.x * 5. + seed * 7.) * .5 + sin(p.z * 6. + seed * 3. + p.y * 4.) * .5;
        // Thins out toward the print line, where the drawing ends.
        p += normal * width * (1. + .55 * n) * smoothstep(level, level + .3, height);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `
      uniform vec3 ink;
      uniform float level;
      varying float height;
      void main() {
        if (height < level) discard;
        gl_FragColor = vec4(ink, 1.);
        #include <colorspace_fragment>
      }`,
  });
}

/** Three flat shades, for a cartoon look. */
function toonRamp() {
  const shades = new Uint8Array([95, 95, 95, 255, 190, 190, 190, 255, 255, 255, 255, 255]);
  const texture = new THREE.DataTexture(shades, 3, 1);
  texture.minFilter = texture.magFilter = THREE.NearestFilter;
  texture.needsUpdate = true;
  return texture;
}

/** The fine ridges a 3D printer leaves. */
function layerLines() {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 8;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 4, 8);
  g.fillStyle = '#777';
  g.fillRect(0, 5, 4, 3);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 46);
  texture.anisotropy = 8;
  return texture;
}

/** Glow pattern sampled from photos of the lit lamp: yellow center, orange rim, uneven rays. */
const GLOW_PATTERN = `
  float facing = abs(dot(normalize(vNormal), normalize(vViewPosition)));
  float around = atan(vPoint.z, vPoint.x), away = length(vPoint.xz);
  float rays = pow(.5 + .5 * cos(around * 23.), 5.);
  float innerRim = smoothstep(.95, .5, away), outerRim = smoothstep(1.15, 1.5, away);
  float patchy = .5 + .5 * sin(around * 9. + 2. * sin(around * 4.));
  vec3 glow = mix(vec3(1., .13, .01), vec3(1., .62, .015), smoothstep(.15, .8, facing));
  glow = mix(glow, vec3(1., .95, .28), rays * (innerRim * .95 + outerRim * .6 * patchy));
  glow = mix(glow, vec3(1., .3, .02), outerRim * (1. - patchy) * .45);
  totalEmissiveRadiance *= glow;`;

/**
 * Splits the lamp at the print height: plastic shows only below it, with a hot
 * line at the edge, and the drawing only above it.
 */
function splitAtPrintHeight(
  material: THREE.Material,
  level: { value: number },
  kind: 'plastic' | 'drawing',
  emissivePattern = '',
) {
  const plastic = kind === 'plastic';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.level = level;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPoint;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPoint = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPoint;\nuniform float level;')
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>\nif (vPoint.y ${plastic ? '>' : '<'} level) discard;`,
      )
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${emissivePattern}`);
    if (plastic) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `#include <opaque_fragment>
         float hot = 1. - smoothstep(0., .022, level - vPoint.y);
         gl_FragColor = mix(gl_FragColor, vec4(.9, .07, .005, 1.), hot);`,
      );
    }
  };
  material.customProgramCacheKey = () => material.uuid;
}

/** Throws when the browser can't do WebGL. */
export function createLampScene(canvas: HTMLCanvasElement): LampScene {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.5, 400);
  let width = 1;
  let height = 1;

  // Materials get swapped while scrolling, so walking the scene at the end would miss some.
  const owned = new Set<{ dispose(): void }>();
  const own = <T extends { dispose(): void }>(thing: T): T => {
    owned.add(thing);
    return thing;
  };
  const mesh = (geometry: THREE.BufferGeometry, material: THREE.Material) =>
    new THREE.Mesh(own(geometry), own(material));

  const sky = new THREE.HemisphereLight(0xffffff, 0xd8c8b8, 1.5);
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.position.set(-2.5, 5, 3);
  const lamp = new THREE.Group();
  scene.add(sky, sun, lamp);

  // The sketch: two circles, the axis, and the face between the circles.
  const ink = new THREE.Color(COLORS.ink);
  const sketchColor = ink.clone();
  const sketchLine = own(new THREE.MeshBasicMaterial({ color: ink }));
  const seamLine = own(new THREE.MeshBasicMaterial({ color: ink }));
  const circle = (radius: number) => {
    const points = Array.from({ length: 64 }, (_, i) => {
      const a = (i / 64) * Math.PI * 2;
      const r = radius + 0.005 * (Math.sin(a * 3 + radius * 9) + Math.sin(a * 5));
      return new THREE.Vector3(R + r * Math.cos(a), r * Math.sin(a), 0);
    });
    const curve = new THREE.CatmullRomCurve3(points, true);
    return mesh(new THREE.TubeGeometry(curve, 160, 0.011, 6, true), sketchLine);
  };
  const drawCircle = (line: THREE.Mesh, amount: number) => {
    line.visible = amount > 0;
    line.geometry.setDrawRange(0, Math.round(amount * 160) * 36);
  };
  const outerCircle = circle(RO);
  const innerCircle = circle(RI);

  const axis = new THREE.Group();
  const dash = own(new THREE.BoxGeometry(0.014, 0.1, 0.014));
  const dashMaterial = own(new THREE.MeshBasicMaterial({ color: 0xc23616 }));
  for (let i = 0; i < 9; i++) {
    const piece = new THREE.Mesh(dash, dashMaterial);
    piece.position.y = -0.72 + i * 0.18;
    axis.add(piece);
  }

  const faceShape = new THREE.Shape().absarc(0, 0, RO, 0, Math.PI * 2, false);
  faceShape.holes.push(new THREE.Path().absarc(0, 0, RI, 0, Math.PI * 2, true));
  const faceGeometry = new THREE.ShapeGeometry(faceShape, 64).translate(R, 0, 0);
  const faceMaterial = new THREE.MeshBasicMaterial({
    color: COLORS.doodle,
    side: THREE.DoubleSide,
    transparent: true,
  });
  const startFace = mesh(faceGeometry, faceMaterial);
  const movingFace = mesh(faceGeometry, faceMaterial);
  lamp.add(outerCircle, innerCircle, axis, startFace, movingFace);

  // Each half exists twice, as a drawing and as plastic, split at the print height.
  const ramp = own(toonRamp());
  const ridges = own(layerLines());
  const doodle = () =>
    new THREE.MeshToonMaterial({
      color: COLORS.doodle,
      gradientMap: ramp,
      side: THREE.DoubleSide,
      emissive: 0xffc23a,
      emissiveIntensity: 0,
    });
  const topPlastic = new THREE.MeshPhysicalMaterial({
    color: COLORS.top,
    transparent: true,
    roughness: 0.28,
    clearcoat: 0.6,
    clearcoatRoughness: 0.4,
    side: THREE.DoubleSide,
    bumpMap: ridges,
    bumpScale: 0.6,
    emissive: 0xffffff,
    emissiveIntensity: 0,
  });
  const basePlastic = new THREE.MeshStandardMaterial({
    color: COLORS.base,
    roughness: 0.95,
    side: THREE.DoubleSide,
    bumpMap: ridges,
    bumpScale: 0.5,
    emissive: 0xff3a10,
    emissiveIntensity: 0,
  });

  const half = (isTop: boolean, plastic: THREE.Material) => {
    const group = new THREE.Group();
    const level = { value: -9 };
    const drawn = doodle();
    const inked = inkMaterial(level);
    splitAtPrintHeight(plastic, level, 'plastic', isTop ? GLOW_PATTERN : '');
    splitAtPrintHeight(drawn, level, 'drawing');
    const shapes = halfShell(isTop);
    const drawing = shapes.map((shape) => mesh(shape, drawn));
    const printed = shapes.map((shape) => mesh(shape.clone(), plastic));
    const outline = shapes.slice(0, 2).map((shape) => mesh(shape, inked));
    // Rings along the cut, so the slice reads clearly while it is a drawing.
    const seams = [RO, RI].flatMap((radius) => {
      const reach = Math.sqrt(radius * radius - CUT * CUT);
      return [R + reach, R - reach].map((r) => {
        const seam = mesh(new THREE.TorusGeometry(r, 0.01, 6, 120), seamLine);
        seam.rotation.x = Math.PI / 2;
        seam.position.y = CUT;
        return seam;
      });
    });
    group.add(...drawing, ...printed, ...outline, ...seams);
    lamp.add(group);
    return { group, level, drawn, inked, drawing, printed, outline, seams };
  };
  const top = half(true, topPlastic);
  const base = half(false, basePlastic);

  const showHalf = (part: typeof top, sweep: number, print: number, from: number, to: number) => {
    part.level.value = print <= 0 ? -9 : print >= 1 ? 9 : from + (to - from) * print;
    part.group.visible = sweep > 0;
    for (const m of [...part.drawing, ...part.outline]) {
      showSweep(m, sweep);
      m.visible &&= print < 1;
    }
    for (const m of part.printed) m.visible = print > 0;
  };

  // Magnets in both cut faces, the cable hole and the keyhole for the wall screw.
  const bits: THREE.Mesh[] = [];
  const postDrawn = own(new THREE.MeshToonMaterial({ color: COLORS.doodle, gradientMap: ramp }));
  const postTop = own(new THREE.MeshStandardMaterial({ color: 0xf08a48, roughness: 0.4 }));
  const postBase = own(new THREE.MeshStandardMaterial({ color: COLORS.base, roughness: 0.95 }));
  const steel = new THREE.MeshStandardMaterial({ color: 0x8d949c, metalness: 0.55, roughness: 0.3 });
  const dark = new THREE.MeshBasicMaterial({ color: 0x1b1512 });
  const cylinder = (radius: number, tall: number, material: THREE.Material) =>
    mesh(new THREE.CylinderGeometry(radius, radius, tall, 28), material);
  const posts = { top: [] as THREE.Mesh[], base: [] as THREE.Mesh[] };
  for (const [part, name, up] of [
    [base, 'base', -1],
    [top, 'top', 1],
  ] as const) {
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const x = LAMP.magnetRadius * Math.cos(a);
      const z = LAMP.magnetRadius * Math.sin(a);
      const post = cylinder(0.062, 0.06, postDrawn);
      const rim = cylinder(0.05, 0.01, dark);
      const magnet = cylinder(0.042, 0.012, steel);
      post.position.set(x, CUT + up * 0.032, z);
      rim.position.set(x, CUT - up * 0.001, z);
      magnet.position.set(x, CUT - up * 0.004, z);
      posts[name].push(post);
      part.group.add(post, rim, magnet);
      bits.push(post, rim, magnet);
    }
  }

  const holeAngle = LAMP.cableHoleAngle;
  const wall = (RO + RI) / 2;
  const alongHole = (distance: number) =>
    new THREE.Vector3(0, distance * Math.sin(holeAngle), R + distance * Math.cos(holeAngle));
  const cableHole = cylinder(0.065, 0.075, dark);
  cableHole.position.copy(alongHole(wall));
  cableHole.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0, Math.sin(holeAngle), Math.cos(holeAngle)),
  );
  // The wide end lets the screw head in; the lamp then hangs from the narrow end.
  const keyholeWide = cylinder(0.052, 0.075, dark);
  const keyholeSlot = mesh(new THREE.BoxGeometry(0.045, 0.075, 0.1), dark);
  keyholeWide.position.set(0, -wall + 0.004, -LAMP.keyholeRadius + 0.029);
  keyholeSlot.position.set(0, -wall + 0.004, -LAMP.keyholeRadius - 0.041);
  base.group.add(cableHole, keyholeWide, keyholeSlot);
  bits.push(cableHole, keyholeWide, keyholeSlot);

  // The LED strip lies on the curved floor, its cable leaving through the hole.
  const SR = LAMP.stripRadius;
  const floorAt = (x: number) => 0.022 - Math.sqrt(RI * RI - (x - R) ** 2);
  const stripProfile = [SR - 0.042, SR + 0.042].map((x) => new THREE.Vector2(x, floorAt(x)));
  const stripMaterial = new THREE.MeshStandardMaterial({
    color: COLORS.strip,
    roughness: 0.6,
    side: THREE.DoubleSide,
  });
  const strip = mesh(new THREE.LatheGeometry(stripProfile, SEGMENTS, 0, Math.PI * 2), stripMaterial);
  const ledMaterial = own(new THREE.MeshStandardMaterial({ color: COLORS.led, roughness: 0.4 }));
  const leds = own(
    new THREE.InstancedMesh(own(new THREE.BoxGeometry(0.034, 0.016, 0.034)), ledMaterial, LED_COUNT),
  );
  for (let i = 0; i < LED_COUNT; i++) {
    const a = ((i + 0.5) / LED_COUNT) * Math.PI * 2;
    const place = new THREE.Matrix4().makeRotationY(a);
    place.setPosition(SR * Math.sin(a), floorAt(SR) + 0.008, SR * Math.cos(a));
    leds.setMatrixAt(i, place);
  }
  const cablePath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, floorAt(SR) + 0.015, SR + 0.02),
    alongHole(RI - 0.06),
    alongHole(RO + 0.05),
    new THREE.Vector3(0.02, -RO - 0.02, R + 0.62),
    new THREE.Vector3(-0.03, -RO + 0.02, R + 0.95),
  ]);
  const cable = mesh(
    new THREE.TubeGeometry(cablePath, 60, 0.018, 8),
    new THREE.MeshStandardMaterial({ color: 0x2a2624, roughness: 0.6 }),
  );
  base.group.add(strip, leds, cable);

  // Prepare every material now, or scrolling stutters when each first appears.
  renderer.compile(scene, camera);

  return {
    resize(w, h) {
      width = w;
      height = h;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
    },

    setTheme(theme) {
      sketchColor.set(theme === 'dark' ? COLORS.sketchDark : COLORS.ink);
    },

    render({ pose, toy, glow, wall: spot, now, still }) {
      const { t, sweep, cut, hang, tilt } = pose;
      const gap = pose.gap + toy.pop * 0.95;

      lamp.visible = pose.size > 0;
      lamp.scale.setScalar(Math.max(0.001, pose.size));

      const sketching = sweep < 1;
      drawCircle(outerCircle, sketching ? pose.circle1 : 0);
      drawCircle(innerCircle, sketching ? pose.circle2 : 0);
      // Once the face fills in, the circles are its outline rather than lines on paper.
      sketchLine.color.copy(sketchColor).lerp(ink, pose.face);
      axis.visible = t > 0 && t < 3;
      faceMaterial.opacity = pose.face;
      startFace.visible = pose.face > 0 && sketching;
      movingFace.visible = sweep > 0 && sketching;
      // In whole slices, like the body, so no gap opens between the two.
      movingFace.rotation.y = (Math.round(sweep * SEGMENTS) / SEGMENTS) * Math.PI * 2;

      showHalf(top, sweep, pose.printTop, CUT, RO);
      showHalf(base, sweep, pose.printBase, -RO, CUT);
      for (const seam of top.seams) seam.visible = cut > 0 && pose.printTop <= 0;
      for (const seam of base.seams) seam.visible = cut > 0 && pose.printBase < 1;
      for (const post of posts.top) post.material = pose.printTop > 0.1 ? postTop : postDrawn;
      for (const post of posts.base) post.material = pose.printBase > 0.9 ? postBase : postDrawn;
      const wobble = still ? 0 : Math.floor(now / 190) % 5;
      for (const part of [top, base]) {
        part.inked.uniforms.seed.value = wobble;
        part.drawn.emissiveIntensity = 0.45 * pose.idea;
      }

      top.group.position.y = gap;
      top.group.rotation.z = gap * 0.12;
      base.group.position.y = -gap * 0.28;

      bits.forEach((bit, i) => {
        const grown = ease(pose.bits * 2 - (i % 12) / 12);
        bit.visible = grown > 0;
        bit.scale.setScalar(Math.max(0.001, grown));
      });

      const wound = clamp((pose.strip - 0.25) / 0.75);
      const cableLength = Math.round(clamp(pose.strip / 0.3) * 60) * 48;
      showSweep(strip, wound);
      leds.count = Math.max(0, Math.ceil(wound * LED_COUNT - 0.5));
      leds.visible = leds.count > 0;
      cable.geometry.setDrawRange(60 * 48 - cableLength, cableLength);
      // The loose end gives way to the curly cable of the drawn room once the lamp hangs.
      cable.visible = cableLength > 0 && hang < 0.6;
      // Translucent plastic scatters light, so the strip melts into the base once the top is on.
      const closed = (1 - clamp(gap / 0.5)) * 0.8;
      stripMaterial.color.set(COLORS.strip).lerp(basePlastic.color, closed);
      ledMaterial.color.set(COLORS.led).lerp(basePlastic.color, Math.min(1, closed * 1.15));

      topPlastic.opacity = 0.6 + 0.37 * glow;
      topPlastic.emissiveIntensity = 0.95 * glow;
      basePlastic.emissiveIntensity = 0.25 * glow;
      sky.intensity = 1.5 - pose.dim * 1.1;
      sun.intensity = 2 - pose.dim * 1.7;

      // The camera faces the sketch straight on, then swings up to look down into the lamp.
      // Hanging tips the lamp to face the reader and backs away until it fits its spot.
      const sway = still ? 0 : Math.sin(now / 2600) * 0.12 * (1 - hang);
      const elevation = 0.12 + tilt * 0.5;
      const near = (7.6 + gap * 1.5) * Math.max(1, 1.05 / camera.aspect);
      const halfView = Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2));
      const far = ((R + RO) * height) / 2 / (halfView * spot.r);
      const distance = 1 / (1 / near + (1 / far - 1 / near) * hang);
      lamp.rotation.x = hang * (Math.PI / 2 - elevation) + toy.pitch;
      lamp.rotation.y = pose.turn + toy.yaw;
      camera.setViewOffset(
        width,
        height,
        (width / 2 - spot.x) * hang,
        (height / 2 - spot.y) * hang,
        width,
        height,
      );
      camera.position.set(
        Math.sin(sway) * distance * Math.cos(elevation),
        Math.sin(elevation) * distance,
        Math.cos(sway) * distance * Math.cos(elevation),
      );
      camera.lookAt(0, (gap * 0.12 - 0.2 - toy.lift * 0.2) * (1 - hang), 0);
      renderer.render(scene, camera);
    },

    dispose() {
      for (const thing of owned) thing.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
