// The sky and mountains are painted once. The road and its pillars are
// projected in camera space, so reversing scroll retraces the same route.
const tau = Math.PI * 2;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
function smooth(x: number) {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
}

function surface(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  // These source textures are immutable, so keep their pixels independent of the display context.
  return canvas.getContext("2d", { willReadFrequently: true })!;
}

function mountain(layer: number, lite: boolean, random: () => number) {
  const g = surface(lite ? 768 : 1536, lite ? 192 : 384);
  if (lite) g.scale(.5, .5);
  const height = new Float32Array(1537);
  for (let i = 0; i <= 1536; i += 192) {
    height[i] = 46 + random() * 136 + (i === 768 ? 136 : 0);
  }
  for (let size = 192; size >= 3; size /= 2) {
    const half = Math.floor(size / 2);
    for (let x = 0; x < 1536; x += size) {
      height[x + half] = (height[x] + height[x + size]) / 2 + (random() - .5) * size * .76;
      if (size === 3) height[x + 2] = (height[x + 1] + height[x + 3]) / 2;
    }
  }
  // Cut the pass into the near ridge. Its lowest point projects to the road horizon.
  if (layer === 2) {
    for (let x = 0; x <= 1536; x++) {
      const distance = Math.abs(x - 768);
      const valley = 248 - distance * .72;
      height[x] = Math.max(height[x] * smooth(distance / 230), valley + (height[x] - 120) * .14 * smooth(distance / 72));
    }
  }
  const base = ["#263e75", "#152450", "#080f27"][layer];
  const fill = g.createLinearGradient(0, 0, 0, 380);
  fill.addColorStop(0, base);
  fill.addColorStop(1, layer === 2 ? "#020612" : "#405586");
  g.fillStyle = fill;
  g.beginPath();
  g.moveTo(0,384);
  for (let x = 0; x <= 1536; x++) g.lineTo(x, height[x]);
  g.lineTo(1536,384);
  g.fill();
  g.clip();
  const erosion = Float32Array.from({ length: 765 }, random);
  // Keep the terrain silhouette independent of the texture resolution.
  // Follow the contours downhill. Break the rock faces into smaller ledges
  // rather than stretching one smooth triangle all the way to the valley.
  let seed = 311 + layer;
  const grain = () => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const spacing = lite ? 4 : 2;
  for (let x = 0; x < 1530; x += spacing) {
    const side = x < 768 ? 1 : -1;
    const slope = (height[x + 6] - height[x]) * side;
    const exposure = clamp01(Math.abs(slope) / 8);
    const drift = side * (.38 + .23 * Math.sin(x * .04));
    let left = x;
    let top = height[x];
    const end = top + 55 + erosion[x / 2] * 160;
    while (top < end) {
      const step = 5 + grain() * 16;
      const next = left + drift * step + (grain() - .5) * 7;
      const width = spacing + grain() * 5;
      g.fillStyle = slope > 0 ? "#addcff" : "#01071d";
      g.globalAlpha = exposure * (.26 - layer * .08) * (end-top) / 200;
      g.beginPath();
      g.moveTo(left, top);
      g.lineTo(left+width, top+slope*side*.6);
      g.lineTo(next+width*.55, top+step);
      g.lineTo(next, top+step);
      g.fill();
      left = next;
      top += step;
    }
  }
  // Bake atmospheric perspective into the cached ridge, not into the frame loop.
  const haze = g.createLinearGradient(0, 64, 0, 360);
  haze.addColorStop(0, "#849dc300");
  haze.addColorStop(1, layer === 2 ? "#03091aff" : "#7083ad");
  g.globalAlpha = layer === 0 ? .63 : .35;
  g.fillStyle = haze;
  g.fillRect(0,0,1536,384);
  g.globalAlpha = .36 - layer * .09;
  g.strokeStyle = "#afdfff";
  g.lineWidth = 1.3;
  g.beginPath();
  for (let i = 0; i <= 1536; i++) g.lineTo(i, height[i] + 1);
  g.stroke();
  // Finish in the exact colour used to extend the landscape below the texture.
  const foot = g.createLinearGradient(0, 272, 0, 382);
  const floor = layer === 2 ? "#050b1b" : "#405586";
  foot.addColorStop(0, floor + "00");
  foot.addColorStop(1, floor);
  g.globalAlpha = 1;
  g.fillStyle = foot;
  g.fillRect(0, 272, 1536, 112);
  return g.canvas;
}

// A small backlit figure carrying a lantern, drawn at a fixed resolution.
function traveller() {
  const g = surface(128, 160);
  const halo = g.createRadialGradient(94, 63, 0, 94, 63, 31);
  halo.addColorStop(0, "#fffde8");
  halo.addColorStop(.14, "#ffdb8a");
  halo.addColorStop(.42, "#ff9d455e");
  halo.addColorStop(1, "#ff843300");
  g.fillStyle = halo;
  g.fillRect(62,31,64,64);
  g.strokeStyle = "#f6c584";
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(94,47);
  g.lineTo(89,155);
  g.stroke();
  g.fillStyle="#040819";
  g.fill(new Path2D("M51 105L61 110L55 156H46ZM67 108L75 105L80 156H71Z"));
  const cloak = new Path2D("M51 41Q52 22 63 22Q74 23 75 42L82 50L85 71L93 68L95 75L80 83L76 71L83 125Q58 135 29 123Q40 104 43 59Z");
  g.fill(cloak);
  g.stroke(cloak);
  g.fillStyle="#d97846";
  g.fill(new Path2D("M49 42Q60 50 76 41L75 49Q60 54 47 49Q30 45 12 59Q22 44 49 42"));
  return g.canvas;
}

function eclipse(lite: boolean, random: () => number) {
  const g = surface(lite ? 384 : 768, lite ? 384 : 768);
  if (lite) g.scale(.5,.5);
  g.translate(384,384);
  const halo = g.createRadialGradient(0,0,206,0,0,381);
  halo.addColorStop(0, "#dcfcff");
  halo.addColorStop(.05, "#84d9ffbd");
  halo.addColorStop(.32, "#568aff44");
  halo.addColorStop(1, "#495bff00");
  g.fillStyle = halo;
  g.fillRect(-384,-384,768,768);
  g.beginPath();
  g.arc(0,0,208,0,tau);
  const shade = g.createRadialGradient(-61,-62,47,-30,-32,252);
  shade.addColorStop(0, "#030616");
  shade.addColorStop(.61,"#081331");
  shade.addColorStop(.86,"#183772");
  shade.addColorStop(.97,"#438fcb");
  shade.addColorStop(1,"#d1f7ff");
  g.fillStyle = shade;
  g.fill();
  g.clip();
  g.rotate(-.32);
  for (let i=0;i<560;i++) {
    g.fillStyle = random() > .5 ? "#afdfff0b" : "#02071916";
    g.fillRect(random()*460-230,random()*420-210,random()*240,random()*2);
  }
  return g.canvas;
}

export function createPassage(lite: boolean, random: () => number) {
  const ridges = [0,1,2].map(i => mountain(i,lite,random));
  const walker = traveller();
  const valley = surface(640, 176);
  valley.scale(1, .4);
  const haze = valley.createRadialGradient(320, 160, 0, 320, 160, 160);
  haze.addColorStop(0, "#859ac39e");
  haze.addColorStop(.35, "#42588170");
  haze.addColorStop(1, "#11193200");
  valley.fillStyle = haze;
  valley.fillRect(0, 0, 640, 440);
  const planet = eclipse(lite,random);
  const mist = surface(512,256);
  mist.scale(2,1);
  const fog = mist.createRadialGradient(128,128,0,128,128,128);
  fog.addColorStop(0,"#ffeed3");
  fog.addColorStop(.12,"#ffb791e6");
  fog.addColorStop(.4,"#ae77ce77");
  fog.addColorStop(1,"#4441aa00");
  mist.fillStyle=fog;
  mist.fillRect(0,0,256,256);
  let leanStart = -10;
  let steer = 0;

  function lean(time: number, x: number) {
    leanStart = time;
    steer = x;
  }

  function paint(g: CanvasRenderingContext2D, w: number, h: number, p: number,
    time: number, px: number, py: number, quality: number, star: HTMLCanvasElement) {
    const exit = smooth((p-5.32)/.82);
    const opacity = smooth((p+.59)*1.7);
    if (!opacity || exit === 1) return;
    const phone = h > w;
    const unit = Math.min(w,h);
    const look = px + steer * .6 * Math.sin(clamp01((time-leanStart)/1.55)*Math.PI);
    const climb = smooth((p-3.6)/2.4);
    const shift = smooth((p-.56)/.78);
    const leave = smooth((p-1.62)/.8);
    const turn = smooth((p-4.58)/.83);
    const center = w*(phone ? .5 : .735-.47*shift+.43*leave-.43*turn);
    const horizon = h*(phone ? .755 : .72) + exit*unit*.62 + unit*(climb*.22 + .025*Math.sin(p*2.4) - py*.026);
    const passX = center - look * unit * .053;
    const sunX = center - look*unit*.025;
    const sunY = horizon - unit*(phone ? .24 : .3) + unit*.055*Math.cos(p*2);
    const radius = unit*(phone ? .225 : .17)*(1+.2*Math.sin(p*2));
    const dawn = smooth((p-.4)/1.2)*(1-smooth((p-2.4)/1.4));
    g.save();
    g.globalAlpha = opacity * (1-smooth((p-2)/1.4));
    if (g.globalAlpha > .001) {
      const diameter = radius*3.7;
      g.drawImage(planet,sunX-diameter/2,sunY-diameter/2,diameter,diameter);
      g.strokeStyle = "#98ceff";
      g.globalAlpha *= .47;
      g.lineWidth = .8;
      g.beginPath();
      g.ellipse(sunX,sunY,radius*1.68,radius*.31,-.34,-.45,Math.PI+.46);
      g.stroke();
      const a = .42 + time*.19 + p*.88;
      const ox = radius*1.68*Math.cos(a);
      const oy = radius*.31*Math.sin(a);
      g.drawImage(star,sunX+ox*.943+oy*.333-17,sunY-ox*.333+oy*.943-17,34,34);
    }
    g.globalAlpha = opacity * (1-exit) * (.45+dawn*.54);
    g.drawImage(mist.canvas,center-w*.68,horizon-unit*.43,w*1.36,unit*.76);
    for (let i=0;i<3;i++) {
      const width = w*(1.42+i*.18);
      const height = unit*(phone ? .55 : .34);
      const x = i === 2 ? passX - width * .5 : (w-width)*.5 + w*((.055+i*.04)*Math.sin(p*(.6+i*.24)+i)-look*(.012+i*.04));
      const y = i === 2 ? horizon - height * (248 / 384) : horizon - height*(.85-i*.24) - unit*.035*Math.sin(p*1.5+i);
      g.globalAlpha = opacity;
      g.drawImage(ridges[i], x,y,width,height);
      g.fillStyle = i===2 ? "#050b1b" : "#405586";
      g.fillRect(x,y+height-1,width,Math.max(0,h-y-height+2));
      if (i===0) {
        g.globalAlpha=opacity*(.52+dawn*.44);
        g.drawImage(mist.canvas,center-unit*.74,horizon-unit*.35,unit*1.48,unit*.53);
      }
    }

    // Match the fog centre to the pass, even as the camera tilts toward the stars.
    const groundAlpha = opacity * smooth((h-horizon)/(unit*.15));
    g.globalAlpha = groundAlpha;
    g.drawImage(valley.canvas, passX - unit * .8, horizon - unit * .088, unit * 1.6, unit * .242);
    // Perspective projection onto the valley floor. Coordinates are in paving slabs.
    if (horizon >= h) { g.restore(); return; }
    const camera = p*14;
    const focus = unit*(phone ? 1.02 : .89);
    const eye = Math.max(.48, (h-horizon)/focus*5);
    const step = lite || quality > 0 ? 2 : 1;
    const first = Math.floor(camera/4)*4;
    const offset = Math.sin(camera*.19);
    let prevX = passX, prevY = horizon, prevWidth = 0;
    const count = 40;
    for (let index=count; index>=0; index -= index>28 ? 4 : index>16 ? 2 : step) {
      const z = first+index;
      const depth = z-camera;
      if (depth < 3) break;
      const k = focus/depth;
      const bend = (Math.sin(z*.19)-offset)*.95 + .64*Math.sin(z*.34);
      // Resolve the distant portion into a single point inside the pass.
      // At the near edge the same projection fills the bottom of the screen.
      const near = 1 - smooth((depth - 8) / 24);
      const offsetX = k * (bend * (phone ? .67 : .86) - look * .7) + (w*.5-passX)*4/depth;
      const x = passX + near * offsetX;
      const y = horizon + (k - focus/count) * eye * count/(count-5);
      const half = k * .91 * (1 - smooth((depth-12)/28));
      const far = smooth((depth - 6) / 23);
      const alpha = groundAlpha * (1 - smooth((depth - 18) / 19));
      g.globalAlpha = alpha;
      g.fillStyle = z % (step*2) === 0 ? "#11182c" : "#101629";
      g.beginPath();
      g.moveTo(prevX-prevWidth,prevY);
      g.lineTo(prevX+prevWidth,prevY);
      g.lineTo(x+half,y);
      g.lineTo(x-half,y);
      g.closePath();
      g.fill();
      if (far > 0) {
        g.globalAlpha = alpha * far * .72;
        g.fillStyle = "#637297";
        g.fill();
        g.globalAlpha = alpha;
      }
      // Beyond the middle distance, joints and bevels are smaller than a pixel.
      if (depth > 26) {
        prevX=x; prevY=y; prevWidth=half;
        continue;
      }
      g.globalAlpha = alpha * (1-far);
      g.strokeStyle = "#070d1c";
      g.lineWidth = Math.max(.5,k*.012);
      g.stroke();
      for (let side = -1; side <= 1; side += 2) {
        g.fillStyle = side < 0 ? "#596881" : "#364463";
        g.beginPath();
        g.moveTo(prevX+side*prevWidth,prevY);
        g.lineTo(prevX+side*prevWidth*.93,prevY);
        g.lineTo(x+side*half*.93,y);
        g.lineTo(x+side*half,y);
        g.fill();
      }
      g.globalAlpha = alpha * smooth((depth-4.8)/3) * (1-far) * smooth((26-depth)/8);
      if (z%12===0 && z<65) {
        const size = k * 1.18;
        g.fillStyle = "#030616b3";
        g.beginPath();
        g.ellipse(x-size*.22,y,size*.63,size*.1,-.04,0,tau);
        g.fill();
        g.drawImage(walker, x-size*.4, y-size*.98, size*.8, size);
        g.drawImage(walker, x-size*.79, y-size*.77, size*.62, size*.78);
      }
      if (z%16===0 && z<74) {
        // Stone pylons show the recessed side facing the road.
        for (let side = -1; side <= 1; side += 2) {
          const edge=x+side*half*1.08;
          const tall=k*(z<34 ? 2.75 : 1.54);
          const wide=k*side*.26;
          g.fillStyle="#080f23";
          g.beginPath();
          g.moveTo(edge,y+k*.08);
          g.lineTo(edge,y-tall);
          g.lineTo(edge+wide,y-tall-k*.38);
          g.lineTo(edge+wide,y+k*.08);
          g.fill();
          g.strokeStyle="#526591";
          g.lineWidth=1;
          g.stroke();
          const inner = edge + (w*.5-edge)*.07;
          g.fillStyle = side < 0 ? "#344669" : "#243654";
          g.beginPath();
          g.moveTo(edge,y-tall);
          g.lineTo(inner,y-tall+k*.13);
          g.lineTo(inner,y);
          g.lineTo(edge,y+k*.08);
          g.fill();
        }
      }
      prevX=x; prevY=y; prevWidth=half;
    }
    g.restore();
  }
  return { paint, lean };
}
