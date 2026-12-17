export interface Drawing {
  width: number;
  height: number;
  svg: string;
}

// Sizes are true to the books, which stand 180-210px for about 20-23cm: some
// 9px to the centimeter. Shelf and hanging plants sit in pots 10-15cm wide, the
// floor plants in ones of 15-20cm; only the succulent and cacti are smaller.

// Shelf decor drawn as inline SVGs. Fills come from CSS custom properties, so
// the colors follow the site's theme. Vines are drawn past the bottom of the
// pot so they drape over the plank and down the front of the case.
function heartLeaf(x: number, y: number, angle: number, size: number, tone: string): string {
  return `<path class="${tone}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(0)}) scale(${size.toFixed(2)})" d="M0 0C-3-4-10-3-10 3-10 8-4 12 0 16 4 12 10 8 10 3 10-3 3-4 0 0z"/>`;
}

type Leaf = (x: number, y: number, angle: number, size: number, tone: string) => string;

const ivyLeaf: Leaf = (x, y, angle, size, tone) =>
  `<path class="${tone}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(0)}) scale(${size.toFixed(2)})" d="M0 0L-6-5-7 1-14 3-8 8-9 14-4 13 0 22 4 13 9 14 8 8 14 3 7 1 6-5z"/>`;

const pointedLeaf: Leaf = (x, y, angle, size, tone) =>
  `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(0)}) scale(${size.toFixed(2)})"><path class="${tone}" d="M0 0C-8 5-7 16 0 27 7 16 8 5 0 0z"/><path class="${tone === 'd-purple' ? 'd-vein-pink' : 'd-vein-purple'}" d="M0 4V21"/></g>`;

function trailingVine(x0: number, y0: number, length: number, sway: number, phase: number, drift: number, leaf: Leaf = heartLeaf, tones = ['d-leaf-light', 'd-leaf']): string {
  const points: [number, number][] = [];
  for (let distance = 0; distance <= length; distance += 6) {
    const t = distance / length;
    points.push([x0 + drift * t * 10 + Math.sin(t * 5 + phase) * sway * t, y0 + distance]);
  }
  let leaves = "";
  points.forEach(([x, y], index) => {
    if (index === 0 || index % 3 !== 0) return;
    const side = (index / 3) % 2 ? 1 : -1;
    const size = 0.95 - (index / points.length) * 0.4;
    leaves += leaf(x, y, side * 55 + Math.sin(index) * 12, size, tones[index % 2]);
  });
  const path = points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L");
  return `<path class="d-vine" d="M${path}"/>${leaves}`;
}

const POTHOS_SVG: string = (() => {
  const crown: [number, number, number, number, string][] = [
    [22, 50, 235, 0.95, "d-leaf"], [76, 50, 125, 0.95, "d-leaf"], [32, 46, 205, 1.1, "d-leaf-light"],
    [64, 46, 155, 1.1, "d-leaf-light"], [48, 44, 180, 1.3, "d-leaf"], [40, 48, 192, 0.9, "d-leaf"], [57, 48, 168, 0.9, "d-leaf"],
  ].map((leaf) => heartLeaf(...leaf)).join("");
  return `<svg viewBox="0 0 96 80">${trailingVine(13, 52, 175, 8, 0.4, -1)}${trailingVine(83, 52, 135, 7, 2.1, 1)}${crown}<path class="d-pot" d="M14 54h68l-6 26H20z"/><rect class="d-pot-rim" x="10" y="47" width="76" height="10" rx="3"/>${trailingVine(56, 55, 95, 5, 1.2, 0.4)}</svg>`;
})();

function monsteraLeaf(x: number, y: number, angle: number, size: number, tone: string): string {
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})"><path class="${tone}" d="M0 0C-14-16-44-12-46 14L-24 17-47 25C-46 35-42 43-37 49L-18 37-31 57C-22 67-10 73 0 82 10 73 22 67 31 57L18 37 37 49C42 43 46 35 47 25L24 17 46 14C44-12 14-16 0 0z"/><path class="d-rib" d="M0 2V72M0 18L-20 10M0 18L20 10M0 38L-16 30M0 38L16 30"/></g>`;
}

const MONSTERA_SVG: string = (() => {
  const leaves: [number, number, number, number, string][] = [
    [100, 92, 180, 0.95, 'd-leaf-light'], [48, 132, 128, 0.9, 'd-leaf'], [152, 138, -130, 0.92, 'd-leaf'],
    [38, 222, 88, 0.85, 'd-leaf-light'], [160, 226, -86, 0.88, 'd-leaf-light'], [84, 196, 150, 0.85, 'd-leaf'],
    [128, 252, -48, 0.72, 'd-leaf'], [66, 268, 50, 0.68, 'd-leaf'],
  ];
  const stems = leaves.map(([x, y]) => `<path class="d-stalk" d="M100 345Q${100 + (x - 100) * 0.25} ${(y + 345) / 2 - 20} ${x} ${y}"/>`).join('');
  return `<svg viewBox="0 0 200 420">${stems}${leaves.map((leaf) => monsteraLeaf(...leaf)).join('')}<path class="d-pot" d="M52 340h96l-12 80H64z"/><rect class="d-pot-rim" x="46" y="328" width="108" height="17" rx="4"/></svg>`;
})();

// Paddle leaves on long stalks, with two orange and blue crested flowers.
const BIRD_OF_PARADISE_SVG: string = (() => {
  // where the leaf joins its stalk, lean in degrees, size
  const leaves: [number, number, number, number][] = [
    [225, 300, 8, 1.15], [168, 335, -15, 1.05], [285, 400, 34, 1], [120, 425, -35, 0.86],
    [290, 565, 48, 0.8], [146, 560, -48, 0.74], [214, 520, 3, 0.78],
  ];
  const stalk = (x: number, y: number) => `<path class="d-stalk" d="M${204 + (x - 204) * 0.2} 790Q${204 + (x - 204) * 0.45} ${(y + 790) / 2} ${x} ${y}"/>`;
  // Side veins sweep up toward the tip, shorter where the blade closes.
  let ribs = '';
  for (let y = 18; y < 225; y += 20) {
    const reach = y < 190 ? 29 : 17;
    ribs += `M0-${y}q${-reach * 0.6}-3 ${-reach}-14M0-${y}q${reach * 0.6}-3 ${reach}-14`;
  }
  const leaf = ([x, y, lean, size]: [number, number, number, number], i: number) =>
    `${stalk(x, y)}<g transform="translate(${x} ${y}) rotate(${lean}) scale(${size})"><path class="${['d-deep', 'd-leaf', 'd-leaf'][i % 3]}" d="M0 0C-20-4-37-14-39-36L-41-88-24-97-41-106-42-158-29-166-41-174-39-206C-37-228-16-236 0-252 16-236 36-230 38-208L40-190 22-181 41-170 42-122 27-113 41-104 39-36C37-14 20-4 0 0z"/><path class="d-rib" d="M0 0V-240${ribs}"/></g>`;
  const flower = (x: number, y: number, flip: number) =>
    `${stalk(x, y)}<g transform="translate(${x} ${y}) scale(${flip} 1)"><path class="d-orange" d="M-8-2Q-46-34-50-78-18-52-2-4zM-4-4Q-26-50-14-96 10-58 4-4zM0-4Q4-48 30-76 32-36 8-2z"/><path class="d-blue" d="M-8-2Q-44-22-74-56-58-14-10 6z"/><path class="d-cap" d="M10-6Q-34-10-88 8-36 18 6 12 16 4 10-6z"/></g>`;
  return `<svg viewBox="0 0 420 900">${leaves.map(leaf).join('')}${flower(96, 350, 1)}${flower(318, 300, -1)}<path class="d-vase" d="M122 776h164q8 76-22 124H144q-30-48-22-124z"/><rect class="d-vase-rim" x="113" y="764" width="182" height="22" rx="7"/></svg>`;
})();

const FERN_SVG: string = (() => {
  const fronds: [number, number][] = [[-88, 0.9], [88, 0.9], [-66, 1.05], [66, 1.05], [-42, 1.15], [42, 1.15], [-18, 1.2], [18, 1.2], [0, 1.1]];
  const frond = ([angle, size]: [number, number], i: number) => {
    let d = '';
    for (let y = 8; y < 56; y += 7) d += `M0-${y}l-${(11 - y / 7).toFixed(1)}-6M0-${y}l${(11 - y / 7).toFixed(1)}-6`;
    return `<g class="${i % 2 ? 'd-frond' : 'd-frond-light'}" transform="translate(70 78) rotate(${angle}) scale(${size})"><path d="M0 0V-60${d}"/></g>`;
  };
  return `<svg viewBox="0 0 140 126">${fronds.map(frond).join('')}<path class="d-vase" d="M42 80h56l-7 46H49z"/><rect class="d-vase-rim" x="37" y="73" width="66" height="11" rx="3"/></svg>`;
})();

const IVY_SVG: string = (() => {
  const vine = (x: number, length: number, phase: number, drift: number) => trailingVine(x, 132, length, 9, phase, drift, ivyLeaf);
  const crown: [number, number, number, number, string][] = [
    [22, 124, 75, 1, 'd-leaf'], [88, 124, -75, 1, 'd-leaf-light'], [32, 112, 130, 1.1, 'd-leaf-light'], [78, 112, -130, 1.1, 'd-leaf'],
    [46, 108, 165, 1.2, 'd-leaf'], [64, 108, -165, 1.2, 'd-leaf-light'], [55, 118, 180, 1.1, 'd-leaf'],
  ];
  return `<svg viewBox="0 0 110 190"><path class="d-rope" d="M55 4L18 128M55 4L92 128"/><circle class="d-metal" cx="55" cy="5" r="4"/>${crown.map((leaf) => ivyLeaf(...leaf)).join('')}<path class="d-blue" d="M18 124h74v34q0 24-24 24H42q-24 0-24-24z"/><path class="d-dots" d="M28 140h56M28 154h56"/>${vine(24, 130, 0.6, -1)}${vine(48, 62, 1.4, 0.3)}${vine(84, 168, 2.2, 1)}</svg>`;
})();

const TRADESCANTIA_SVG: string = (() => {
  const vine = (x: number, length: number, phase: number, drift: number) =>
    trailingVine(x, 54, length, 7, phase, drift, pointedLeaf, ['d-purple', 'd-leaf-light']);
  let crown = '';
  [-100, 100, -125, 125, -148, 148, -168, 168].forEach((angle, i) => {
    crown += pointedLeaf(50 + Math.sign(-angle) * (24 - i * 3), 46, angle, 1.15, i % 3 ? 'd-purple' : 'd-leaf-light');
  });
  return `<svg viewBox="0 0 100 92">${crown}<path class="d-yellow" d="M20 46h60q4 24-8 46H28Q16 70 20 46z"/><path class="d-ink-stroke" d="M22 60q7-6 14 0t14 0 14 0 14 0"/>${vine(24, 66, 0.5, -1)}${vine(42, 118, 2, 0.4)}${vine(76, 92, 1.1, 1)}</svg>`;
})();

const PEARLS_SVG: string = (() => {
  let beads = '';
  [[14, 12], [25, 17], [36, 9], [47, 19], [58, 13]].forEach(([x, count], s) => {
    for (let i = 0; i < count; i++) {
      beads += `<circle class="${(i + s) % 3 ? 'd-leaf' : 'd-leaf-light'}" cx="${(x + Math.sin(i * 0.7 + s) * 2.5).toFixed(1)}" cy="${18 + i * 8}" r="4"/>`;
    }
  });
  return `<svg viewBox="0 0 72 66"><path class="d-vase" d="M8 20h56l-7 46H15z"/><rect class="d-vase-rim" x="4" y="12" width="64" height="10" rx="3"/>${beads}</svg>`;
})();

const PILEA_SVG: string = (() => {
  const leaves: [number, number, number][] = [[55, 14, 12], [30, 24, 12], [80, 22, 13], [13, 46, 12], [97, 45, 12], [42, 40, 13], [68, 42, 12], [22, 70, 11], [89, 69, 11], [55, 62, 13]];
  return `<svg viewBox="0 0 110 120">${leaves.map(([x, y]) => `<path class="d-stem-green" d="M55 90Q${(55 + x) / 2} ${y + 14} ${x} ${y}"/>`).join('')}${leaves
    .map(([x, y, r], i) => `<ellipse class="${i % 3 ? 'd-leaf' : 'd-leaf-light'}" cx="${x}" cy="${y}" rx="${r}" ry="${r - 1.5}"/><circle class="d-cream" cx="${x}" cy="${y - 2}" r="1.6"/>`)
    .join('')}<path class="d-yellow" d="M30 84h50v28q0 8-8 8H38q-8 0-8-8z"/><path class="d-ink-stroke" d="M31 98l8-6 8 6 8-6 8 6 8-6 8 6"/></svg>`;
})();

const CALATHEA_SVG: string = (() => {
  const leaves: [number, number, number][] = [[-72, 0.8, 1], [70, 0.82, 0], [-46, 0.98, 0], [44, 1, 1], [-20, 1.1, 1], [20, 1.08, 0], [0, 0.86, 0]];
  return `<svg viewBox="0 0 130 150">${leaves
    .map(([angle, size, under]) => {
      const ribs = under ? '' : '<path class="d-stripe" d="M0-42l-9-8M0-42l9-8M0-54l-11-8M0-54l11-8M0-66l-10-8M0-66l10-8"/>';
      return `<g transform="translate(65 104) rotate(${angle}) scale(${size})"><path class="d-stem-green" d="M0 0V-34"/><path class="${under ? 'd-purple' : 'd-leaf'}" d="M0-30C-17-40-19-70 0-90 19-70 17-40 0-30z"/>${ribs}<path class="d-rib" d="M0-32V-84"/></g>`;
    })
    .join('')}<path class="d-blue" d="M38 102h54l4 22q-2 26-31 26t-31-26z"/><path class="d-dots" d="M46 122h40M50 134h32"/></svg>`;
})();

const ALOE_SVG: string = (() => {
  const blades: [number, number][] = [[-74, 56], [74, 54], [-54, 70], [56, 72], [-34, 82], [36, 80], [-13, 90], [14, 86]];
  return `<svg viewBox="0 0 140 130">${blades
    .map(([angle, length], i) => `<g transform="translate(70 96) rotate(${angle})"><path class="${i % 2 ? 'd-teal' : 'd-leaf-light'}" d="M-9 4Q-9-${length * 0.5} 1-${length} 10-${length * 0.5} 9 4z"/><path class="d-dots" d="M0-${length * 0.2}V-${length * 0.7}"/></g>`)
    .join('')}<path class="d-cream" d="M40 92h60l-4 38H44z"/><path class="d-band" d="M41 104h58M42 114h56"/></svg>`;
})();

const BONSAI_SVG: string =
  '<svg viewBox="0 0 160 130"><path class="d-bark" d="M78 108Q92 88 74 74T92 38M78 80Q54 72 42 60M84 62Q108 62 120 52"/><g class="d-leaf"><path d="M14 60q-4-16 12-18 6-14 22-8 18-2 18 14 8 14-10 16H26q-12 4-12-4z"/><path d="M96 56q-6-14 10-16 8-12 22-4 18 0 18 14 6 14-12 12h-28q-10 2-10-6z"/></g><path class="d-leaf-light" d="M56 34q-4-16 14-18Q80 0 96 10q20-2 18 14 4 16-16 16H70q-14 4-14-6z"/><path class="d-blue" d="M38 106h84l-8 18H46z"/><path class="d-ink-stroke" d="M50 125v4M110 125v4"/></svg>';

const SPRIGS_SVG: string =
  '<svg viewBox="0 0 120 110"><path class="d-stem-green" d="M24 88Q26 50 18 26M60 88Q56 40 64 14M96 88Q100 56 92 34"/><g class="d-leaf"><ellipse cx="11" cy="32" rx="9" ry="5" transform="rotate(30 11 32)"/><ellipse cx="29" cy="40" rx="9" ry="5" transform="rotate(-35 29 40)"/><ellipse cx="17" cy="18" rx="5" ry="10"/></g><g class="d-leaf-light"><circle cx="52" cy="38" r="6"/><circle cx="69" cy="30" r="6"/><circle cx="55" cy="20" r="5.5"/><circle cx="65" cy="9" r="6"/></g><g class="d-flower"><circle cx="92" cy="30" r="8"/><circle cx="102" cy="44" r="5.5"/><circle cx="85" cy="46" r="5"/></g><path class="d-glass" d="M18 54h12v14q10 6 8 18-2 10-14 10T10 86q-2-12 8-18zM54 46h12v50H54zM90 58h12v8q8 8 6 18-2 12-12 12t-12-12q-2-10 6-18z"/><path class="d-wood" d="M2 96h116v13H2z"/></svg>';

const ORCHID_SVG: string = (() => {
  const blooms: [number, number][] = [[24, 30], [12, 48], [40, 18], [58, 14], [76, 42], [84, 60]];
  const bloom = ([x, y]: [number, number]) =>
    `<g transform="translate(${x} ${y})"><g class="d-flower">${[0, 72, 144, 216, 288].map((angle) => `<ellipse cx="0" cy="-6.5" rx="4.6" ry="6.5" transform="rotate(${angle})"/>`).join('')}</g><circle class="d-yellow" r="2.8"/></g>`;
  return `<svg viewBox="0 0 96 190"><path class="d-stem-green" d="M46 150Q52 60 40 18 26 14 12 48M50 150Q44 70 60 14 78 20 84 60"/><path class="d-leaf" d="M48 152Q20 122 4 138 18 154 48 156zM48 152Q74 118 92 132 80 154 48 156z"/>${blooms.map(bloom).join('')}<path class="d-cream" d="M28 150h40l-5 40H33z"/><path class="d-band" d="M29 160h38"/></svg>`;
})();

const BALL_CACTUS_SVG: string =
  '<svg viewBox="0 0 68 80"><circle class="d-leaf" cx="34" cy="34" r="25"/><path class="d-ink-stroke" d="M34 9V56M34 9Q14 32 24 56M34 9Q54 32 44 56" opacity=".5"/><path class="d-flower" d="M34 12l-9-3 4-8 5 4 5-4 4 8z"/><path class="d-purple" d="M14 54h40l-3 26H17z"/><path class="d-dots" d="M20 67h30"/></svg>';

const SPIDER_SVG: string = (() => {
  const blade = (x: number, y: number, dx: number, dy: number, i: number) =>
    `<path class="${i % 2 ? 'd-blade-light' : 'd-blade'}" d="M${x} ${y}q${dx * 0.55}-${24 + (i % 3) * 8} ${dx} ${dy}"/>`;
  const crown = [-68, -56, -44, -30, -14, 12, 28, 42, 56, 66].map((dx, i) => blade(80, 118, dx, 46 - Math.abs(i - 4.5) * 4, i)).join('');
  const pup = (x: number, y: number) => [-16, -9, 0, 9, 16].map((dx, i) => blade(x, y, dx, 14, i)).join('');
  return `<svg viewBox="0 0 160 250"><path class="d-rope" d="M80 4L48 122M80 4L112 122"/><circle class="d-metal" cx="80" cy="5" r="4"/><path class="d-runner" d="M62 130Q30 160 38 206M100 130Q134 150 126 182"/>${pup(38, 212)}${pup(126, 188)}<path class="d-cream" d="M44 118h72q0 42-36 42t-36-42z"/><path class="d-band" d="M46 130h68"/>${crown}</svg>`;
})();

const HEARTS_SVG: string = (() => {
  const strands: [number, number][] = [[24, 150], [34, 104], [46, 172], [58, 88], [68, 134]];
  return `<svg viewBox="0 0 92 280"><path class="d-rope" d="M46 4L18 84M46 4L74 84"/><circle class="d-metal" cx="46" cy="5" r="4"/><path class="d-yellow" d="M14 82h64l-8 32H22z"/>${strands
    .map(([x, length], s) => {
      let pairs = '';
      for (let y = 10; y < length; y += 15) pairs += heartLeaf(x - 1, 88 + y, 60, 0.5, 'd-leaf') + heartLeaf(x + 1, 88 + y, -60, 0.5, (y + s) % 2 ? 'd-flower' : 'd-leaf-light');
      return `<path class="d-runner" d="M${x} 86v${length}"/>${pairs}`;
    })
    .join('')}</svg>`;
})();

const TERRARIUM_SVG: string =
  '<svg viewBox="0 0 96 190"><path class="d-rope" d="M48 4V98"/><circle class="d-metal" cx="48" cy="5" r="4"/><path class="d-glass" d="M48 98C88 98 94 130 88 154 82 182 66 186 48 186S14 182 8 154C2 130 8 98 48 98z"/><path class="d-sand" d="M12 162q18-10 36-2t36 0q-8 24-36 24t-36-22z"/><path class="d-blade" d="M40 160q-4-26-18-30M42 160q2-30 4-40M46 160q8-22 20-26"/><g class="d-purple"><path d="M60 162l5-18 6 4 3 14z"/></g><circle class="d-cream" cx="30" cy="166" r="5"/></svg>';

// A floor-sized snake plant: tall banded blades with pale yellow edges.
const TALL_SNAKE_SVG: string = (() => {
  // x at the pot, lean in degrees, length, width
  const blades: [number, number, number, number][] = [
    [72, -15, 250, 24], [122, 14, 262, 24], [86, -7, 318, 25], [110, 6, 296, 25], [60, -21, 176, 22],
    [134, 21, 190, 22], [98, 1, 346, 26], [78, -11, 206, 24], [118, 10, 222, 24], [97, -2, 158, 23],
  ];
  const blade = ([x, lean, length, width]: [number, number, number, number], i: number) => {
    const outline = (w: number, l: number) =>
      `M-${w * 0.32} 0C-${w * 0.62}-${l * 0.35}-${w * 0.55}-${l * 0.72} 0-${l} ${w * 0.55}-${l * 0.72} ${w * 0.62}-${l * 0.35} ${w * 0.32} 0z`;
    let bands = '';
    for (let y = 24; y < length * 0.82; y += 17) bands += `M-${width * 0.27}-${y}q${width * 0.14}-7 ${width * 0.27} 0t${width * 0.27} 0`;
    return `<g transform="translate(${x} 352) rotate(${lean})"><path class="d-yellow" d="${outline(width, length)}"/><path class="${i % 3 ? 'd-inner' : 'd-inner-light'}" d="${outline(width * 0.68, length * 0.95)}"/><path class="d-band-green" d="${bands}"/></g>`;
  };
  return `<svg viewBox="0 0 194 430">${blades.map(blade).join('')}<path class="d-wood" d="M44 344h106l-8 74q-1 12-13 12H65q-12 0-13-12z"/><path class="d-weave" d="M46 362h102M48 380h98M50 398h94M52 416h90M68 346l5 82M97 346v84M126 346l-5 82"/></svg>`;
})();

const SAGUARO_SVG: string =
  '<svg viewBox="0 0 150 400"><path class="d-leaf" d="M54 330V60q0-26 21-26t21 26v84h10V112q0-15 13-15t13 15v42q0 24-24 24H96v152zM54 240H40q-24 0-24-24v-50q0-15 13-15t13 15v36h12z"/><path class="d-dots" d="M66 60v262M84 60v262M29 168v44M119 114v40"/><path class="d-flower" d="M75 36l-12-6 5-12 7 6 7-6 5 12z"/><path class="d-yellow" d="M32 322h86l-9 78H41z"/><path class="d-band" d="M35 342h80M36 354h78"/></svg>';

export const DECOR: Record<string, Drawing> = {
  pilea: { width: 175, height: 191, svg: PILEA_SVG },
  calathea: { width: 230, height: 265, svg: CALATHEA_SVG },
  aloe: { width: 205, height: 190, svg: ALOE_SVG },
  bonsai: { width: 225, height: 183, svg: BONSAI_SVG },
  sprigs: { width: 160, height: 147, svg: SPRIGS_SVG },
  orchid: { width: 165, height: 327, svg: ORCHID_SVG },
  ball: { width: 80, height: 94, svg: BALL_CACTUS_SVG },
  spider: { width: 270, height: 422, svg: SPIDER_SVG },
  hearts: { width: 130, height: 396, svg: HEARTS_SVG },
  terrarium: { width: 150, height: 297, svg: TERRARIUM_SVG },
  tallSnake: { width: 250, height: 554, svg: TALL_SNAKE_SVG },
  saguaro: { width: 225, height: 600, svg: SAGUARO_SVG },
  monstera: { width: 380, height: 798, svg: MONSTERA_SVG },
  birdOfParadise: { width: 420, height: 900, svg: BIRD_OF_PARADISE_SVG },
  fern: { width: 240, height: 216, svg: FERN_SVG },
  ivy: { width: 165, height: 285, svg: IVY_SVG },
  tradescantia: { width: 150, height: 138, svg: TRADESCANTIA_SVG },
  pearls: { width: 100, height: 92, svg: PEARLS_SVG },
  can: {
    width: 185, height: 162,
    svg: '<svg viewBox="0 0 96 84"><path class="d-can-handle" d="M64 34C96 22 98 70 66 70M30 32Q44 2 60 32"/><path class="d-cap" d="M28 60L10 26l-8 2 1-9 16-5 2 8-5 2 14 22z"/><path class="d-cap" d="M26 32h40l5 50H21z"/><rect class="d-pot-rim" x="22" y="27" width="48" height="8" rx="3"/></svg>',
  },
  pothos: { width: 132, height: 110, svg: POTHOS_SVG },
  globe: {
    width: 112, height: 188,
    svg: '<svg viewBox="0 0 90 150"><ellipse class="d-metal" cx="45" cy="145" rx="26" ry="5"/><rect class="d-metal" x="42" y="108" width="6" height="37"/><ellipse class="d-metal" cx="45" cy="110" rx="11" ry="3.5"/><g transform="rotate(-18 45 62)"><circle class="d-ocean" cx="45" cy="62" r="36"/><ellipse class="d-globe-line" cx="45" cy="62" rx="36" ry="11"/><ellipse class="d-globe-line" cx="45" cy="62" rx="14" ry="36"/><path class="d-land" d="M20 48q8-14 20-8 8 4 6 12-4 8-12 8-4 10-10 6-6-6-4-18zM54 38q10-4 16 4 2 8-4 10-6-2-8 4 4 6 0 14-6 4-8-4-2-8-4-12 0-8 8-16zM58 80q8-2 10 4-4 6-10 4zM30 82q6 0 7 5-5 3-8 0z"/><circle class="d-shine" cx="31" cy="46" r="8"/><path class="d-metal-stroke" d="M45 22A40 40 0 0 1 45 102"/><circle class="d-metal" cx="45" cy="22" r="3"/></g></svg>',
  },
  hourglass: {
    width: 50, height: 97,
    svg: '<svg viewBox="0 0 32 62"><path class="d-glass" d="M6 7h20c0 13-8 19-10 23 2 4 10 10 10 25H6c0-15 8-21 10-25C14 26 6 20 6 7z"/><path class="d-sand" d="M9 12h14c-2 8-6 12-7 15-1-3-5-7-7-15zM8 54c1-6 5-8 8-8s7 2 8 8z"/><rect class="d-frame" x="2" y="2" width="28" height="5" rx="2"/><rect class="d-frame" x="2" y="55" width="28" height="5" rx="2"/></svg>',
  },
  crystals: {
    width: 52, height: 44,
    svg: '<svg viewBox="0 0 44 38"><path class="d-crystal" d="M7 38l4-24 6-9 5 10-2 23z"/><path class="d-crystal-light" d="M17 38l6-28 7-7 4 10-4 25z"/><path class="d-crystal" d="M28 38l6-18 6-2 2 20z"/><path class="d-crystal-light" d="M11 14l6-9v33h-4z" opacity=".6"/></svg>',
  },
  frame: {
    width: 132, height: 169,
    svg: '<svg viewBox="0 0 100 128"><rect class="d-frame" x="2" y="2" width="96" height="124" rx="3"/><rect class="d-mat" x="10" y="10" width="80" height="108"/><rect class="d-paper" x="18" y="18" width="64" height="92"/><circle class="d-sun" cx="62" cy="48" r="12"/><path class="d-ink-stroke" d="M30 40q3-3 6 0 3-3 6 0M40 30q2-2 4 0 2-2 4 0"/><path class="d-hill" d="M18 110V84q16-20 32-2 14-14 32-2v30z"/><path class="d-leaf" d="M18 110V96q22-10 40 2 12-6 24-2v14z"/><path class="d-frame-edge" d="M2 2h96v124H2z"/></svg>',
  },
  mushroom: {
    width: 105, height: 170,
    svg: '<svg viewBox="0 0 80 130"><ellipse class="d-glow" cx="40" cy="66" rx="36" ry="12"/><path class="d-wax" d="M31 60q-3 40-6 62h30q-3-22-6-62z"/><ellipse class="d-wax-shade" cx="40" cy="124" rx="22" ry="5"/><ellipse class="d-sun" cx="40" cy="58" rx="33" ry="7"/><path class="d-cap" d="M5 58C5 18 75 18 75 58q-35-8-70 0z"/><g class="d-wax"><circle cx="24" cy="36" r="4"/><circle cx="45" cy="28" r="5"/><circle cx="61" cy="42" r="3.5"/><circle cx="35" cy="48" r="3"/><circle cx="14" cy="50" r="2.5"/></g></svg>',
  },
  succulent: {
    width: 92, height: 105,
    svg: '<svg viewBox="0 0 56 64"><g class="d-leaf-light"><ellipse cx="11" cy="32" rx="4.5" ry="10" transform="rotate(-62 11 32)"/><ellipse cx="45" cy="32" rx="4.5" ry="10" transform="rotate(62 45 32)"/></g><g class="d-leaf"><ellipse cx="18" cy="26" rx="5.5" ry="12" transform="rotate(-34 18 26)"/><ellipse cx="38" cy="26" rx="5.5" ry="12" transform="rotate(34 38 26)"/><ellipse cx="28" cy="21" rx="6.5" ry="14"/></g><path class="d-pot" d="M11 39h34l-4 24H15z"/><rect class="d-pot-rim" x="8" y="34" width="40" height="8" rx="3"/></svg>',
  },
  pampas: {
    width: 80, height: 206,
    svg: '<svg viewBox="0 0 70 180"><g class="d-stem"><path d="M35 132Q28 80 14 32"/><path d="M35 132Q36 70 34 10"/><path d="M35 132Q44 80 56 28"/><path d="M35 132Q30 100 22 62"/><path d="M35 132Q42 100 52 64"/></g><g class="d-plume"><ellipse cx="14" cy="34" rx="6" ry="20" transform="rotate(-20 14 34)"/><ellipse cx="34" cy="16" rx="7" ry="22"/><ellipse cx="55" cy="32" rx="6" ry="20" transform="rotate(22 55 32)"/><ellipse cx="22" cy="64" rx="4.5" ry="13" transform="rotate(-28 22 64)"/><ellipse cx="52" cy="68" rx="4.5" ry="13" transform="rotate(30 52 68)"/></g><path class="d-vase" d="M22 132h26q8 14 6 30-2 16-19 18-17-2-19-18-2-16 6-30z"/><rect class="d-vase-rim" x="23" y="126" width="24" height="8" rx="3"/><path class="d-vase-band" d="M17 152q18 6 36 0"/></svg>',
  },
  snake: {
    width: 73, height: 206,
    svg: '<svg viewBox="0 0 48 136"><path class="d-leaf-light" d="M11 104C5 84 4 64 7 46c6 18 10 38 11 58z"/><path class="d-leaf" d="M17 104C12 74 13 42 20 8c4 32 6 64 4 96z"/><path class="d-leaf-light" d="M26 104c-1-36 2-66 9-84 2 30 0 58-3 84z"/><path class="d-leaf" d="M32 104c2-22 6-40 12-50-1 20-3 36-6 50z"/><path class="d-pot" d="M8 108h32l-3 28H11z"/><rect class="d-pot-rim" x="5" y="102" width="38" height="8" rx="3"/></svg>',
  },
  cactus: {
    width: 66, height: 126,
    svg: '<svg viewBox="0 0 40 76"><g class="d-leaf"><rect x="13" y="14" width="14" height="40" rx="7"/><rect x="4" y="24" width="7" height="18" rx="3.5"/><rect x="4" y="37" width="12" height="6" rx="3"/><rect x="29" y="18" width="7" height="16" rx="3.5"/><rect x="24" y="29" width="12" height="6" rx="3"/></g><path class="d-leaf-light" d="M18 18v32" stroke-width="2"/><circle class="d-flower" cx="20" cy="12" r="5"/><circle class="d-sun" cx="20" cy="12" r="1.8"/><path class="d-pot" d="M8 55h24l-3 21H11z"/><rect class="d-pot-rim" x="5" y="51" width="30" height="7" rx="2.5"/></svg>',
  },
  cat: {
    width: 58, height: 71,
    svg: '<svg viewBox="0 0 52 64"><path class="d-cat-stroke" d="M40 58c10 1 12-9 6-13"/><ellipse class="d-cat" cx="26" cy="46" rx="16" ry="15"/><rect class="d-cat" x="10" y="46" width="32" height="18" rx="5"/><path class="d-cat" d="M15 21l1-13 8 7zM37 21l-1-13-8 7z"/><circle class="d-cat" cx="26" cy="25" r="12"/><path class="d-flower" d="M17 12l1 6 4-3zM35 12l-1 6-4-3z" opacity=".55"/><path class="d-ink-stroke" d="M19 25q2.5 2.5 5 0M28 25q2.5 2.5 5 0"/><circle class="d-flower" cx="18" cy="30" r="2.3" opacity=".5"/><circle class="d-flower" cx="34" cy="30" r="2.3" opacity=".5"/><path class="d-ink-stroke" d="M24.5 29.5l1.5 1 1.5-1"/></svg>',
  },
};

// Bookends: the flat face of each points toward the books on its right; the
// closing bookend is mirrored.
export const BOOKENDS: Record<string, Drawing> = {
  rainbow: {
    width: 55, height: 140,
    svg: `<svg viewBox="0 0 44 112">${([[44, 104, "d-cap"], [32, 76, "d-sun"], [20, 48, "d-ocean"], [9, 22, "d-wax"]] as [number, number, string][])
      .map(([rx, ry, tone]) => `<path class="${tone}" d="M44 112V${112 - ry}A${rx} ${ry} 0 0 0 ${44 - rx} 112Z"/>`).join("")}</svg>`,
  },
  moon: {
    width: 52, height: 140,
    svg: '<svg viewBox="0 0 40 108"><path class="d-moon" d="M40 10A40 40 0 0 0 40 90Z"/><g class="d-moon-shade"><circle cx="22" cy="36" r="5"/><circle cx="14" cy="58" r="3.5"/><circle cx="28" cy="70" r="4"/></g><path class="d-sun" d="M10 6l1.6 3.4L15 11l-3.4 1.6L10 16l-1.6-3.4L5 11l3.4-1.6z"/><rect class="d-frame" x="0" y="92" width="40" height="16" rx="2"/></svg>',
  },
  wizard: {
    width: 57, height: 144,
    svg: '<svg viewBox="0 0 46 116"><rect class="d-frame" x="0" y="78" width="46" height="38" rx="2"/><path class="d-sun" d="M26 84l-8 13h6l-4 12 11-15h-6l5-10z"/><path class="d-owl" d="M9 40l2-12 7 9zM35 40l-2-12-7 9z"/><ellipse class="d-owl" cx="22" cy="57" rx="16" ry="22"/><ellipse class="d-mat" cx="22" cy="63" rx="10" ry="13"/><path class="d-owl-stroke" d="M8 54q-2 14 7 23M36 54q2 14-7 23"/><circle class="d-mat" cx="16" cy="46" r="5.5"/><circle class="d-mat" cx="28" cy="46" r="5.5"/><circle class="d-ink" cx="16.5" cy="46.5" r="2.3"/><circle class="d-ink" cx="27.5" cy="46.5" r="2.3"/><path class="d-ink-stroke" d="M9 46a7 7 0 1 0 14 0a7 7 0 1 0-14 0M21 46a7 7 0 1 0 14 0a7 7 0 1 0-14 0"/><path class="d-sun" d="M22 51l-2.5 4h5zM15 77h5v2h-5zM24 77h5v2h-5z"/></svg>',
  },
  dune: {
    width: 62, height: 139,
    svg: '<svg viewBox="0 0 50 112"><rect class="d-dune-sky" x="0" y="4" width="50" height="108" rx="4"/><circle class="d-mat" cx="14" cy="18" r="5"/><circle class="d-mat" cx="25" cy="12" r="2.6"/><path class="d-worm" d="M42 70Q44 34 26 30 15 28 11 38"/><path class="d-worm-ring" d="M42 70Q44 34 26 30 15 28 11 38"/><circle class="d-ink" cx="10" cy="40" r="6"/><circle class="d-teeth" cx="10" cy="40" r="4.2"/><path class="d-sand" d="M0 112V70q14-12 26-4t24-6v52z"/><path class="d-dune-dark" d="M0 112V90q18-10 32-2t18-4v28z"/></svg>',
  },
  marble: {
    width: 50, height: 139,
    svg: '<svg viewBox="0 0 36 100"><path class="d-marble" d="M2 100V16Q2 4 14 4h22v96z"/><path class="d-marble-vein" d="M6 30q10 6 8 18t12 22M20 8q-4 20 10 30M8 76q8 4 6 14"/><rect class="d-metal" x="2" y="94" width="34" height="6"/></svg>',
  },
};
