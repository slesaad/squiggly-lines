import * as THREE from 'three';
import type { Point } from './frame.ts';
import MODEL from './model.json';
import { PALETTE, type Coats, type Paint } from './paint.ts';
import { ease, span, type ModelPose } from './timeline.ts';

export interface SceneView {
  pose: ModelPose;
  coats: Coats;
  /** Extra turn from the reader, in radians. */
  yaw: number;
  /** How far the camera has moved in on the face, 0 to 1. */
  face: number;
  /** Shows the dashed outline of the unpainted bandit eyes. */
  hint: boolean;
}

export interface SloraffeScene {
  resize(width: number, height: number): void;
  setTheme(theme: 'light' | 'dark'): void;
  render(view: SceneView): void;
  /** The nose and the tops of the ossicones on screen, as last rendered. */
  facePoints(): Point[];
  /** The nose, the tops of the ossicones, the top of the back and the two nearest feet, as last rendered. */
  bodyPoints(): Point[];
  /** Just above the sleeping head on screen, as last rendered. */
  aboveHead(): Point;
  hitsEyes(x: number, y: number): boolean;
  dispose(): void;
}

/** Which paint each Maya material gets. */
const PAINT_OF: Record<string, Paint> = {
  '6': 'orange',
  '13': 'brown',
  '5': 'green',
  '7': 'nose',
  '3': 'claws',
  '14': 'eyes',
};
const CLAY = 0xd3cabd;
const INK = { light: 0x1d1a18, dark: 0x0f1012 };
const FIELD_OF_VIEW = 30;
/** Positions in model.json are whole numbers, this many to a unit. */
const PRECISION = 5000;

const UP = new THREE.Vector3(0, 1, 0);
const CENTER = new THREE.Vector3(0.2, 0.1, 0.5);
const BODY = new THREE.Vector3(0.1, 0.35, -0.7);
const FACE = new THREE.Vector3(0.72, 1.55, 2.1);
/** Straight at the side, like the drawing, and a little more from the front for the face. */
const SIDE_VIEW = new THREE.Vector3(1, 0.15, 0.1).normalize();
/** Where the plain light is, from the camera. */
const OVER_SHOULDER = new THREE.Vector3(1, 7, 4);
const FACE_VIEW = new THREE.Vector3(1, 0.12, 0.28).normalize();
/** Where each part grows from. Parts not listed grow from their middle. */
const PIVOTS: Record<string, [number, number, number]> = {
  legA: [0.5, -0.05, 0.15],
  legB: [-0.3, -0.1, 0.1],
  legC: [-0.5, -0.5, -1.2],
  legD: [0.7, -0.4, -1.15],
  neck: [0.1, 0.9, 0.7],
  tail: [0.2, -0.1, -1.9],
  branch: [0, 0, 0],
  head: [0.7, 1.9, 2.1],
  ossL: [0.72, 2, 2.3],
  ossR: [0.85, 1.85, 1.85],
};
const LIMBS = ['legA', 'legB', 'legD', 'legC', 'tail'];
const OSSICONE_TOPS = [new THREE.Vector3(0.85, 2.7, 2.3), new THREE.Vector3(1.05, 2.5, 1.75)];

interface Piece {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
  /** The finished shape, relative to the part's pivot. */
  goal: Float32Array;
  paint: Paint;
}

interface Part {
  group: THREE.Group;
  pivot: THREE.Vector3;
  pieces: Piece[];
  shape?: number;
}

function decode<T>(text: string, Type: new (buffer: ArrayBuffer) => T) {
  return new Type(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer);
}

/**
 * The light while the model is being made is plain and even, so every step is easy to see.
 * Once the bandit eyes are painted it turns into a warm lamp on the face side, with
 * shadows, and a second light from behind that catches the edges.
 */
const PLAIN = {
  shades: [120, 190, 230, 255],
  sun: { color: new THREE.Color(0xffffff), strength: 2.3 },
  fill: { sky: new THREE.Color(0xffffff), ground: new THREE.Color(0xcbb79a), strength: 1.9 },
};
const LIT = {
  shades: [0, 60, 215, 255],
  /** Which way the lamp and the light from behind are, seen from the model. */
  lampFrom: new THREE.Vector3(5, 6, 5.5).normalize(),
  behindFrom: new THREE.Vector3(-5, 4, -5).normalize(),
  light: {
    sun: { color: new THREE.Color(0xfff0d8), strength: 3 },
    fill: { sky: new THREE.Color(0xfff1e0), ground: new THREE.Color(0xc99a86), strength: 1.45 },
    behind: { color: new THREE.Color(0xffc9a0), strength: 1.6 },
  },
  dark: {
    sun: { color: new THREE.Color(0xffe6c0), strength: 3 },
    fill: { sky: new THREE.Color(0xb9c4e6), ground: new THREE.Color(0x6a5a78), strength: 1.1 },
    behind: { color: new THREE.Color(0x9db8ff), strength: 2.6 },
  },
};
/** How far shadows reach around the middle of the model. */
const SHADOW_REACH = 5.5;
/** How blurred the edges of shadows are, and how dark shadows get, 0 to 1. */
const SHADOW = { blur: 5, strength: 0.65 };

/** Four flat shades, for a cartoon look. */
function toonRamp() {
  return new THREE.DataTexture(new Uint8Array(16).fill(255), 4, 1);
}

/**
 * Clay that gets painted: each coat runs along the animal from nose to tail behind a
 * wobbly edge. The bandit eyes get the face's coat first and their own, downwards, on top.
 */
function clay(paint: Paint, ramp: THREE.Texture) {
  const colorOf = (id: Paint) =>
    new THREE.Color(PALETTE.find((p) => p.id === (id === 'eyes' ? 'brown' : id))!.color);
  const uniforms = {
    coat: { value: 0 },
    paint: { value: colorOf(paint) },
    faceCoat: { value: 0 },
    facePaint: { value: colorOf('orange') },
  };
  const material = new THREE.MeshToonMaterial({
    color: CLAY,
    gradientMap: ramp,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  (material as THREE.Material & { flatShading: boolean }).flatShading = true;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 rest;\nvarying vec3 at;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nat = rest;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 at;
        uniform float coat;
        uniform float faceCoat;
        uniform vec3 paint;
        uniform vec3 facePaint;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float wobble = .22 * sin(at.y * 7.) + .14 * sin(at.x * 11. + at.y * 3.);
        float along = 5.2 - at.z + wobble;
        float edge = ${paint === 'eyes' ? '9.3 - at.y * 3.2 + wobble' : 'along'};
        diffuseColor.rgb = mix(diffuseColor.rgb, facePaint, step(along, faceCoat * 10.6 - .4));
        diffuseColor.rgb = mix(diffuseColor.rgb, paint, step(edge, coat * 10.6 - .4));`,
      );
  };
  // The eyes have their own shader, so they can't share a compiled one with the rest.
  material.customProgramCacheKey = () => (paint === 'eyes' ? 'sloraffe-eyes' : 'sloraffe');
  return { material, uniforms };
}

/** A slightly larger, inside-out copy of a shape drawn in this reads as an ink outline. */
function inkMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { ink: { value: new THREE.Color(INK.light) } },
    vertexShader: `
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * .022, 1.);
      }`,
    fragmentShader: `
      uniform vec3 ink;
      void main() {
        gl_FragColor = vec4(ink, 1.);
        #include <colorspace_fragment>
      }`,
  });
}

/** Dashes along the open edges of a shape. */
function dashes(geometry: THREE.BufferGeometry) {
  const edges = new THREE.EdgesGeometry(geometry, 180);
  const points = edges.attributes.position;
  const stick = new THREE.CylinderGeometry(0.011, 0.011, 1, 6);
  const material = new THREE.MeshBasicMaterial({ color: PALETTE[1].color });
  const group = new THREE.Group();
  for (let i = 0; i < points.count; i += 2) {
    const start = new THREE.Vector3().fromBufferAttribute(points, i);
    const along = new THREE.Vector3().fromBufferAttribute(points, i + 1).sub(start);
    const count = Math.max(1, Math.round(along.length() / 0.1));
    for (let k = 0; k < count; k++) {
      const dash = new THREE.Mesh(stick, material);
      dash.scale.y = (along.length() / count) * 0.55;
      dash.position.copy(start).addScaledVector(along, (k + 0.5) / count);
      dash.quaternion.setFromUnitVectors(UP, along.clone().normalize());
      group.add(dash);
    }
  }
  edges.dispose();
  return group;
}

/** The sleeping eyes: how far to the side of the nose and above it, and the shape of the curve. */
const LID = {
  side: 0.43,
  above: 0.14,
  width: 0.34,
  sag: 0.062,
  thickness: 0.016,
  segments: 24,
  sides: 6,
};

/**
 * Closed eyes, one soft curve on each bandit patch, like in the drawing. They mirror each
 * other across the face, which the ossicones and the nose give the directions of.
 */
function sleepingEyes(
  patches: THREE.BufferGeometry,
  nose: THREE.Vector3,
  pivot: THREE.Vector3,
  material: THREE.Material,
) {
  const surface = new THREE.Mesh(patches, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const [left, right] = OSSICONE_TOPS;
  const across = right.clone().sub(left).normalize();
  const up = left.clone().add(right).multiplyScalar(0.5).sub(nose).projectOnPlane(across).normalize();
  const out = across.clone().cross(up);
  const ray = new THREE.Raycaster();
  return [-1, 1].map((side) => {
    const points = Array.from({ length: 13 }, (_, i) => {
      // From the inner end (-1) to the outer end (1).
      const x = i / 6 - 1;
      const point = nose
        .clone()
        .sub(pivot)
        .addScaledVector(across, side * (LID.side + (x * LID.width) / 2))
        .addScaledVector(up, LID.above + LID.sag * (x * x - 0.5));
      // The patches are faceted, so each point is dropped onto the surface below it.
      ray.set(point.clone().addScaledVector(out, 0.6), out.clone().negate());
      return (ray.intersectObject(surface)[0]?.point ?? point).clone().addScaledVector(out, 0.012);
    });
    const curve = new THREE.CatmullRomCurve3(points);
    return new THREE.Mesh(new THREE.TubeGeometry(curve, LID.segments, LID.thickness, LID.sides), material);
  });
}

export function createSloraffeScene(canvas: HTMLCanvasElement): SloraffeScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 100);
  const rig = new THREE.Group();
  const sun = new THREE.DirectionalLight();
  const behind = new THREE.DirectionalLight();
  const fill = new THREE.HemisphereLight();
  scene.add(rig, fill, sun, sun.target, behind);

  // Shadows are only drawn again while they can be seen.
  renderer.shadowMap.enabled = true;
  // The kind of shadow that can be blurred by a chosen amount.
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = SHADOW.blur;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  const reach = sun.shadow.camera;
  reach.left = reach.bottom = -SHADOW_REACH;
  reach.right = reach.top = SHADOW_REACH;
  reach.near = 1;
  reach.far = 30;

  let lit = LIT.light;
  const ramp = toonRamp();
  const ink = inkMaterial();
  const pencil = new THREE.LineBasicMaterial({ color: INK.light, transparent: true, opacity: 0.55 });
  const clays = Object.fromEntries(
    Object.values(PAINT_OF).map((paint) => [paint, clay(paint, ramp)]),
  ) as Record<Paint, ReturnType<typeof clay>>;

  const parts: Record<string, Part> = {};
  for (const name of new Set(MODEL.map((d) => d.name))) {
    const shapes = MODEL.filter((d) => d.name === name).map((d) => ({
      paint: PAINT_OF[d.mat],
      rest: Float32Array.from(decode(d.pos, Int16Array), (v) => v / PRECISION),
      index: decode(d.idx, Uint16Array),
    }));
    const box = new THREE.Box3();
    for (const { rest } of shapes) box.union(new THREE.Box3().setFromArray(rest));
    const pivot = PIVOTS[name] ? new THREE.Vector3(...PIVOTS[name]) : box.getCenter(new THREE.Vector3());
    const group = new THREE.Group();
    group.position.copy(pivot);
    rig.add(group);
    const pieces = shapes.map(({ paint, rest, index }) => {
      const goal = rest.map((v, i) => v - pivot.getComponent(i % 3));
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(goal.slice(), 3));
      geometry.setAttribute('rest', new THREE.BufferAttribute(rest, 3));
      geometry.setIndex(new THREE.BufferAttribute(index, 1));
      geometry.computeVertexNormals();
      const mesh = new THREE.Mesh(geometry, clays[paint].material);
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
      if (paint !== 'eyes') group.add(new THREE.Mesh(geometry, ink));
      return { mesh, goal, paint };
    });
    parts[name] = { group, pivot, pieces };
  }

  // Spots are pulled straight out of the body, front ones first.
  const spots = Object.entries(parts)
    .filter(([name]) => name.startsWith('spot'))
    .map(([, part]) => {
      const outline = new THREE.LineSegments(new THREE.EdgesGeometry(part.pieces[0].mesh.geometry, 30), pencil);
      const solid = [...part.group.children];
      part.group.add(outline);
      return { ...part, outline, solid, out: part.pivot.clone().sub(BODY).normalize() };
    })
    .sort((a, b) => b.pivot.z - a.pivot.z);

  const { head } = parts;
  const eyes = head.pieces.find((p) => p.paint === 'eyes')!.mesh;
  const hint = dashes(eyes.geometry);
  head.group.add(hint);
  const noseMesh = head.pieces.find((p) => p.paint === 'nose')!.mesh;
  noseMesh.geometry.computeBoundingBox();
  const nose = noseMesh.geometry.boundingBox!.getCenter(new THREE.Vector3()).add(head.pivot);
  const lids = sleepingEyes(eyes.geometry, nose, head.pivot, new THREE.MeshBasicMaterial({ color: INK.light }));
  head.group.add(...lids);

  /** The highest (1) or lowest (-1) point of a part. */
  function tip({ pieces, pivot }: Part, side: 1 | -1) {
    let best = new THREE.Vector3(0, -side * Infinity, 0);
    for (const { goal } of pieces) {
      for (let i = 0; i < goal.length; i += 3) {
        if ((goal[i + 1] - best.y) * side > 0) best = new THREE.Vector3().fromArray(goal, i);
      }
    }
    return best.add(pivot);
  }
  const silhouette = [nose, ...OSSICONE_TOPS, tip(parts.body, 1), tip(parts.legA, -1), tip(parts.legD, -1)];

  /** Pushes a part out of a plain ball: 0 is the ball, 1 the finished shape. */
  function shape(part: Part, amount: number, radius: number, middle: THREE.Vector3) {
    if (part.shape === amount) return;
    part.shape = amount;
    const v = new THREE.Vector3();
    const offset = middle.clone().sub(part.pivot);
    for (const { mesh, goal } of part.pieces) {
      const position = mesh.geometry.attributes.position;
      for (let i = 0; i < position.count; i++) {
        v.fromArray(goal, i * 3).sub(offset);
        v.multiplyScalar(THREE.MathUtils.lerp(radius / v.length(), 1, amount)).add(offset);
        position.setXYZ(i, v.x, v.y, v.z);
      }
      position.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
    }
  }

  function grow({ group }: Part, amount: number) {
    group.visible = amount > 0;
    group.scale.setScalar(Math.max(0.001, amount));
  }

  let width = 1;
  let height = 1;

  function onScreen(point: THREE.Vector3): Point {
    const p = point.clone().applyMatrix4(rig.matrixWorld).project(camera);
    return [((p.x + 1) / 2) * width, ((1 - p.y) / 2) * height];
  }

  /** From the plain light (0) to the lamp (1). Expects the camera to be in place already. */
  function light(glow: number) {
    const mix = THREE.MathUtils.lerp;
    PLAIN.shades.forEach((shade, i) => ramp.image.data.fill(mix(shade, LIT.shades[i], glow), i * 4, i * 4 + 3));
    ramp.needsUpdate = true;
    sun.color.lerpColors(PLAIN.sun.color, lit.sun.color, glow);
    sun.intensity = mix(PLAIN.sun.strength, lit.sun.strength, glow);
    fill.color.lerpColors(PLAIN.fill.sky, lit.fill.sky, glow);
    fill.groundColor.lerpColors(PLAIN.fill.ground, lit.fill.ground, glow);
    fill.intensity = mix(PLAIN.fill.strength, lit.fill.strength, glow);
    behind.color.copy(lit.behind.color);
    behind.intensity = lit.behind.strength * glow;
    behind.position.copy(LIT.behindFrom);

    from.copy(camera.position).add(OVER_SHOULDER).sub(target).normalize().lerp(LIT.lampFrom, glow).normalize();
    // Aimed at the middle of the model, so the shadows cover all of it wherever the camera looks.
    sun.target.position.set(0, 0, 0);
    sun.position.copy(from).multiplyScalar(15);
    sun.shadow.intensity = SHADOW.strength * glow;
    if (glow > 0) renderer.shadowMap.needsUpdate = true;
  }

  const from = new THREE.Vector3();
  const target = new THREE.Vector3();
  const direction = new THREE.Vector3();

  return {
    resize(w, h) {
      width = w;
      height = h;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },

    setTheme(theme) {
      ink.uniforms.ink.value.set(INK[theme]);
      lit = LIT[theme];
    },

    render({ pose, coats, yaw, face, hint: showHint }) {
      shape(parts.body, pose.body, 0.95, BODY);
      spots.forEach((spot, i) => {
        const nth = i / spots.length;
        const out = pose.pulled(nth);
        spot.group.visible = pose.drawn(nth);
        spot.group.position.copy(spot.pivot).addScaledVector(spot.out, (out - 1) * 0.09);
        // The outline stays on the surface while the spot comes up through it.
        spot.outline.position.copy(spot.out).multiplyScalar((1 - out) * 0.1 + 0.006);
        for (const mesh of spot.solid) mesh.visible = out > 0.02;
      });
      grow(parts.neck, pose.neck);
      grow(head, pose.head);
      shape(head, pose.headShape, 0.5, head.pivot);
      ['ossL', 'ossR'].forEach((name, i) => {
        const part = parts[name];
        grow(part, pose.ossicones[i]);
        part.group.position.copy(part.pivot);
        part.group.position.y -= (1 - pose.ossicones[i]) * 0.55;
      });
      LIMBS.forEach((name, i) => grow(parts[name], pose.limbs[i]));
      parts.branch.group.visible = pose.branch > 0;
      parts.branch.group.position.set(0, -5.6, -10).multiplyScalar(1 - pose.branch);

      for (const [paint, { uniforms }] of Object.entries(clays)) uniforms.coat.value = coats[paint as Paint];
      clays.eyes.uniforms.faceCoat.value = coats.orange;
      hint.visible = showHint;
      // Drawn on from one end to the other once the patches around them are painted.
      const drawn = Math.round(span(coats.eyes, 0.6, 1) * LID.segments);
      for (const lid of lids) {
        lid.visible = drawn > 0;
        lid.geometry.setDrawRange(0, drawn * LID.sides * 6);
      }

      rig.rotation.y = pose.turn + yaw;
      rig.position.copy(CENTER).negate().applyAxisAngle(UP, rig.rotation.y);

      // Fits this much of the scene, whichever way the screen is turned.
      const fit = (tall: number, wide: number) =>
        Math.max(tall, wide / camera.aspect) / 2 / Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2));
      const distance = THREE.MathUtils.lerp(fit(7.7, 6.3) * (1 - 0.32 * pose.close), fit(3.3, 2.7), face);
      target.copy(BODY).sub(CENTER).applyAxisAngle(UP, rig.rotation.y).multiplyScalar(pose.close);
      target.y -= 0.65 * (1 - face);
      target.lerp(FACE.clone().sub(CENTER), face);
      direction.copy(SIDE_VIEW).lerp(FACE_VIEW, face).normalize();
      camera.position.copy(direction).multiplyScalar(distance).add(target);
      camera.lookAt(target);
      light(ease(coats.eyes));
      renderer.render(scene, camera);
    },

    facePoints: () => [nose, ...OSSICONE_TOPS].map(onScreen),

    bodyPoints: () => silhouette.map(onScreen),

    aboveHead: () => onScreen(new THREE.Vector3(0.8, 3, 3.1)),

    hitsEyes(x, y) {
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2((x / width) * 2 - 1, 1 - (y / height) * 2), camera);
      return ray.intersectObjects(head.pieces.map((p) => p.mesh))[0]?.object === eyes;
    },

    dispose() {
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
      sun.dispose();
      ramp.dispose();
      renderer.dispose();
    },
  };
}
