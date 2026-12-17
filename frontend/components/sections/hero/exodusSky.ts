// A single 3D point field. Each row is a strand that can be drawn as a curve
// or broken up into dust. Reuse the same points as the story changes shape.
const tau = 2 * Math.PI;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
function smooth(x: number) {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
}

const signal = [
  [-1.05, .42], [-.72, .54], [-.54, .1], [-.8, -.23], [-.42, -.61],
  [-.21, -.16], [.18, -.24], [.42, .15], [.8, -.04], [.94, -.53], [.5, -.74],
];
// Viewport centre (fractions of width and height) and radius for each stop.
const stops = [
  [.5, .5, .47], [.737, .51, .31], [.232, .51, .277],
  [.738, .52, .302], [.25, .51, .269], [.5, .32, .49],
];

function glowTexture(color: string) {
  const image = document.createElement("canvas");
  image.width = image.height = 128;
  const ctx = image.getContext("2d")!;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, a] of [[0, 1], [.06, .8], [.2, .36], [.52, .1], [1, 0]]) {
    gradient.addColorStop(r, "rgba(" + color + "," + a + ")");
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return image;
}

export function createSky(canvas: HTMLCanvasElement, lite: boolean) {
  const g = canvas.getContext("2d", { alpha: false })!;
  const blue = glowTexture("37,99,255");
  const ice = glowTexture("101,219,255");
  const rose = glowTexture("142,63,255");
  const gold = glowTexture("255,166,78");
  let seed = 237;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const rows = lite ? 20 : 46;
  const columns = lite ? 112 : 192;
  const count = rows * columns;
  const forms = stops.map(() => new Float32Array(count * 3));
  const dust = new Float32Array(count * 3);
  const stars = new Float32Array((lite ? 450 : 1350) * 3);
  for (let i = 0; i < stars.length; i++) stars[i] = random();

  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / columns);
    const u = (i % columns) / (columns - 1);
    const v = (row + .5) / rows;
    const a = tau * u;
    const b = tau * v;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const k = i * 3;
    // A folded torus with two thin, twisting edges.
    const fold = 2 * a + b;
    const radius = 1 + .24 * Math.cos(fold) + .07 * Math.sin(3 * a);
    forms[0].set([radius * c * 1.37, radius * s * .84 - .28 * c, .56 * Math.sin(fold) + .24 * s], k);

    const latitude = (v - .5) * Math.PI;
    const band = Math.cos(latitude);
    forms[1].set([band * c, Math.sin(latitude), band * s], k);

    // The same latitude lines peel away into the wake of a travelling light.
    const spin = a * 1.55 + b;
    const width = (1 - u) * .68;
    forms[2].set([2.58 * u - 1.6, .8 - 1.4 * u + width * Math.sin(spin) + .21 * Math.sin(a),
      width * Math.cos(spin) + u - .5], k);

    const h = u * (signal.length - 1);
    const segment = Math.min(signal.length - 2, Math.floor(h));
    const from = signal[segment], to = signal[segment + 1];
    const spread = Math.sin((h - segment) * Math.PI) * .13;
    forms[3].set([mix(from[0], to[0], h - segment) + spread * Math.sin(b),
      mix(from[1], to[1], h - segment) + spread * Math.cos(b), .34 * Math.sin(a) + spread * Math.sin(b)], k);

    const ring = .23 + v * 1.13;
    forms[4].set([ring * c, ring * s, .38 * Math.sin(b) + .23 * c], k);
    forms[5].set([c * (1 + v * 1.9), s * (1 + v * 1.9), v * 3 - 1], k);
    for (let j = 0; j < 3; j++) dust[k + j] = (random() - .5) * (row % 3 ? .09 : .34);
  }

  let w = 0, h = 0;
  let quality = 1;
  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio, lite ? 1 : 1.5,
      Math.sqrt((lite ? 850000 : 2400000) / Math.max(1, w * h))) * quality;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();

  function glow(texture: HTMLCanvasElement, x: number, y: number, r: number, opacity: number) {
    g.globalAlpha = opacity;
    g.drawImage(texture, x - r, y - r, 2 * r, 2 * r);
  }

  function beacon(x: number, y: number, size: number, opacity: number) {
    glow(gold, x, y, size * 1.8, opacity);
    glow(ice, x, y, size * .74, opacity);
    g.globalAlpha = opacity;
    g.fillStyle = "#fffbea";
    g.beginPath();
    g.arc(x, y, Math.max(1.5, size * .09), 0, tau);
    g.fill();
    for (let j = 0; j < 3; j++) {
      const dx = Math.cos(j * Math.PI / 3) * size;
      const dy = Math.sin(j * Math.PI / 3) * size;
      g.beginPath();
      g.moveTo(x - dx, y - dy);
      g.lineTo(x - dy * .018, y + dx * .018);
      g.lineTo(x + dx, y + dy);
      g.lineTo(x + dy * .018, y - dx * .018);
      g.fill();
    }
  }

  const palette = ["#86eaff", "#819bff", "#c2a1ff", "#ffe4b7"];
  const coords = new Float32Array(count * 3);
  function draw(p: number, time: number, mx: number, my: number) {
    if (!w || !h) return;
    const page = Math.min(stops.length - 2, Math.floor(p));
    const t = smooth((p - page - .16) / .68);
    const transition = Math.sin(Math.PI * t);
    const mobile = w < 740 && h >= w;
    const unit = Math.min(h, w * .69);
    const center = (i: number, axis: number) => {
      if (mobile) {
        if (!axis) return w / 2;
        return h * (i === 0 ? .49 : i === 5 ? .31 : .33);
      }
      return stops[i][axis] * (axis ? h : w);
    };
    const cx = mix(center(page, 0), center(page + 1, 0), t) + mx * 13;
    const cy = mix(center(page, 1), center(page + 1, 1), t) + my * 10;
    const radius = (i: number) => mobile ? (i === 0 ? w * .55 : Math.min(w * .315, h * .167) * (i === 4 ? .83 : 1)) : unit * stops[i][2];
    const r = mix(radius(page), radius(page + 1), t) * (1 + transition * .32);
    const weight = (i: number) => page === i ? 1 - t : page + 1 === i ? t : 0;
    const globe = weight(1), tail = weight(2), map = weight(3), pole = weight(4), end = weight(5);
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
    g.fillStyle = "#020512";
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "lighter";
    glow(blue, cx, cy, r * 3, .45);
    glow(rose, cx + r * .93, cy - r * .65, r * 1.7, .32);
    glow(ice, cx - r * .88, cy + r * .56, r * 1.7, .25);

    // Camera flight through a wrapped volume, with the closest stars streaking.
    g.fillStyle = "#b6dbff";
    for (let i = 0; i < stars.length; i += 3) {
      const z = .05 + ((stars[i + 2] + 12 - p * .79 - (time * .003) % 1) % 1);
      const x = (stars[i] - .5) * w / z + mx * 17 / z;
      const y = (stars[i + 1] - .5) * h / z + my * 12 / z;
      if (Math.abs(x) > w / 2 || Math.abs(y) > h / 2) continue;
      const size = Math.min(2.6, .8 / z);
      g.globalAlpha = (.92 - .64 * z) * (i % 4 ? .68 : 1);
      g.fillRect(w / 2 + x, h / 2 + y, size, size);
      if (transition > .15 || end) {
        const stretch = (.055 * transition + .08 * end) / z;
        g.strokeStyle = "#728dcc";
        g.lineWidth = .65;
        g.beginPath();
        g.moveTo(w / 2 + x, h / 2 + y);
        g.lineTo(w / 2 + x * (1 + stretch), h / 2 + y * (1 + stretch));
        g.stroke();
      }
    }

    const angle = .12 * Math.sin(time * .3) + mx * .36 + transition * .83 + globe * (1.8 + Math.sin(time * .2));
    const pitch = .12 * Math.cos(time * .24) + my * .2 + globe * .3;
    const roll = pole * Math.sin(time * .09) + .055 * Math.sin(time * .39) - globe * .32;
    const ca = Math.cos(angle), sa = Math.sin(angle), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const cr = Math.cos(roll), sr = Math.sin(roll);
    const start = forms[page], next = forms[page + 1];
    const jitter = .25 + transition * 3 + tail * .5;
    for (let k = 0; k < coords.length; k += 3) {
      const x = mix(start[k], next[k], t);
      const y = mix(start[k + 1], next[k + 1], t);
      const z = mix(start[k + 2], next[k + 2], t);
      const xx = x * ca + z * sa;
      const depth = z * ca - x * sa;
      const yy = y * cp - depth * sp;
      const near = y * sp + depth * cp;
      const scale = 3.8 / Math.max(.7, 3.8 - near);
      coords[k] = cx + (xx * cr - yy * sr + dust[k] * jitter) * r * scale;
      coords[k + 1] = cy + (yy * cr + xx * sr + dust[k + 1] * jitter) * r * scale;
      coords[k + 2] = scale;
    }

    for (let row = 0; row < rows; row++) {
      const base = row * columns * 3;
      const color = palette[row % 9 === 0 ? 3 : Math.floor(row * 3 / rows)];
      g.strokeStyle = color;
      g.lineWidth = row % 8 ? .6 : 1.3;
      g.globalAlpha = (.22 + .18 * globe - .15 * map) * (1 - .91 * transition) * (1 - end);
      g.beginPath();
      const step = row % 4 ? 2 : 1;
      const length = Math.floor(columns * (1 - pole * (.1 + .5 * (row % 5) / 5)));
      for (let j = 0; j < length; j += step) {
        const k = base + ((j + Math.floor(row * 39 * pole)) % columns) * 3;
        g.lineTo(coords[k] - dust[k] * jitter * r * coords[k + 2],
          coords[k + 1] - dust[k + 1] * jitter * r * coords[k + 2]);
      }
      g.stroke();
      g.fillStyle = color;
      g.globalAlpha = (lite ? .71 : .52) * (1 - end * .94);
      for (let j = 0; j < columns; j += quality < 1 ? 2 : 1) {
        const k = base + j * 3;
        const size = coords[k + 2] * (j % 9 ? 1 : 1.9);
        g.fillRect(coords[k], coords[k + 1], size, size);
      }
      if (row % 3 === 0) {
        const j = Math.floor(((time * .046 + row * .317 + p * .24) % 1) * columns);
        const k = base + j * 3;
        glow(row % 2 ? ice : rose, coords[k], coords[k + 1], Math.min(88, r * .26), .75 * (1 - end));
      }
    }
    // A string of lights rides the outer strands, then lifts off the globe.
    const origin = weight(0);
    if (origin + globe + tail > 0) {
      const alpha = origin + globe;
      let prevX = 0, prevY = 0;
      for (let i = 0; i < 9; i++) {
        const u = .53 + i * .05;
        const v = .48 + .21 * Math.sin(i * 1.8);
        const k = 3 * (Math.floor(v * rows) * columns + Math.floor(u * columns));
        const x = coords[k], y = coords[k + 1];
        if (i) {
          g.globalAlpha = .52 * alpha;
          g.strokeStyle = "#ffdeae";
          g.lineWidth = .85;
          g.beginPath();
          g.moveTo(prevX, prevY);
          g.lineTo(x, y);
          g.stroke();
        }
        prevX = x;
        prevY = y;
        const distance = Math.hypot(x - w * (.5 + mx), y - h * (.5 + my));
        const focus = lite ? 0 : clamp(1 - distance / 155);
        beacon(x, y, r * (.035 + .085 * focus + .025 * (i % 3)), alpha * .95);
      }
      const tip = 3 * (columns - 1);
      const headX = coords[tip] - dust[tip] * jitter * r * coords[tip + 2];
      const headY = coords[tip + 1] - dust[tip + 1] * jitter * r * coords[tip + 2];
      beacon(headX, headY, r * .2, globe * .72 + tail);
    }
    if (map) {
      for (let i = 0; i < signal.length; i++) {
        const k = 3 * Math.round((columns - 1) * i / (signal.length - 1));
        beacon(coords[k], coords[k + 1], r * (i % 3 ? .05 : .11), map);
      }
    }
    if (pole + end > 0) {
      glow(ice, cx, cy, r * 1.5, .64 * (pole + end));
      beacon(cx, cy, r * (.32 + .05 * Math.sin(time * .9)), pole + end);
    }
  }
  return { draw, resize, lowerQuality() { quality = .74; resize(); } };
}
