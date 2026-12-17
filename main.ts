import fs from 'node:fs';
import zlib from 'node:zlib';

// A tiny sleepy owl barista pouring a hilariously crooked latte heart.
// Pure Node PNG encoder (zlib + CRC32), all artwork drawn into a pixel buffer.
const W = 1024, H = 1024;
const buf = new Uint8Array(W * H * 4);
type RGB = [number, number, number];
const CREAM: RGB = [255, 240, 214], BROWN: RGB = [122, 79, 46], DARKB: RGB = [84, 52, 30];
const TAN: RGB = [232, 197, 150], TEAL: RGB = [38, 128, 122], RED: RGB = [206, 66, 58];
const COFFEE: RGB = [92, 52, 28], MILK: RGB = [255, 250, 238], PINK: RGB = [244, 164, 164];
const GRAY: RGB = [178, 188, 198], ORANGE: RGB = [240, 144, 40], BLACK: RGB = [34, 24, 18];

function set(x: number, y: number, c: RGB) {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = 255;
}
function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB, rot = 0) {
  const R = Math.max(rx, ry);
  const cos = Math.cos(rot), sin = Math.sin(rot);
  for (let y = Math.floor(cy - R); y <= cy + R; y++)
    for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const dx = x - cx, dy = y - cy;
      const u = dx * cos + dy * sin, v = -dx * sin + dy * cos;
      if ((u / rx) ** 2 + (v / ry) ** 2 <= 1) set(x, y, c);
    }
}
const circle = (cx: number, cy: number, r: number, c: RGB) => ellipse(cx, cy, r, r, c);
function poly(pts: [number, number][], c: RGB) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  for (let y = Math.min(...ys); y <= Math.max(...ys); y++)
    for (let x = Math.min(...xs); x <= Math.max(...xs); x++) {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) set(x, y, c);
    }
}
function line(x0: number, y0: number, x1: number, y1: number, thick: number, c: RGB) {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) * 2;
  for (let s = 0; s <= steps; s++)
    circle(x0 + ((x1 - x0) * s) / steps, y0 + ((y1 - y0) * s) / steps, thick / 2, c);
}
function arc(cx: number, cy: number, r: number, a0: number, a1: number, thick: number, c: RGB) {
  for (let a = a0; a <= a1; a += 0.01) circle(cx + Math.cos(a) * r, cy + Math.sin(a) * r, thick / 2, c);
}

// Warm cafe background: vertical gradient, arched window, hanging lamps
for (let y = 0; y < H; y++) {
  const t = y / H;
  const c: RGB = [Math.round(252 - 40 * t), Math.round(226 - 62 * t), Math.round(188 - 78 * t)];
  for (let x = 0; x < W; x++) set(x, y, c);
}
ellipse(512, 400, 392, 372, [255, 244, 220]);
ellipse(512, 400, 356, 336, [250, 222, 178]);
for (const lx of [196, 512, 828]) {
  line(lx, 0, lx, 96, 6, DARKB);
  poly([[lx - 56, 158], [lx + 56, 158], [lx + 24, 94], [lx - 24, 94]], TEAL);
  circle(lx, 168, 20, [255, 214, 110]);
}
// counter
poly([[0, 812], [1024, 812], [1024, 1024], [0, 1024]], [140, 88, 52]);
poly([[0, 812], [1024, 812], [1024, 846], [0, 846]], [104, 62, 36]);
ellipse(512, 908, 430, 44, [120, 72, 42]);

// Owl body
ellipse(470, 560, 252, 300, BROWN);
ellipse(470, 640, 176, 208, TAN);                       // belly
for (let row = 0; row < 4; row++)                        // belly scallops
  for (let col = -2; col <= 2; col++)
    arc(470 + col * 62, 560 + row * 58, 26, 0.15 * Math.PI, 0.85 * Math.PI, 6, [206, 168, 116]);
// ear tufts + ruffled head feathers
poly([[300, 330], [252, 196], [386, 268]], DARKB);
poly([[640, 330], [688, 196], [554, 268]], DARKB);
for (let i = 0; i < 9; i++) {
  const a = Math.PI * (0.08 + i * 0.105);
  const x = 470 + Math.cos(a) * 228, y = 470 - Math.sin(a) * 238;
  poly([[x - 26, y + 20], [x + 26, y + 20], [x, y - 44]], i % 2 ? BROWN : DARKB);
}
// face disc
ellipse(470, 428, 196, 168, CREAM);
ellipse(394, 424, 88, 92, [255, 248, 230]);
ellipse(546, 424, 88, 92, [255, 248, 230]);
// left eye: shut, sleepy curve with lashes
arc(394, 420, 52, 0.1 * Math.PI, 0.9 * Math.PI, 13, BLACK);
line(352, 452, 336, 478, 9, BLACK);
line(394, 468, 394, 496, 9, BLACK);
line(436, 452, 452, 478, 9, BLACK);
// right eye: half-open, heavy lid
circle(546, 424, 56, [255, 255, 255]);
circle(546, 436, 30, BLACK);
circle(556, 424, 11, [255, 255, 255]);
ellipse(546, 392, 60, 34, TAN);                          // drooping eyelid
arc(546, 410, 56, 1.05 * Math.PI, 1.95 * Math.PI, 10, BLACK);
// blush + beak
ellipse(330, 512, 40, 24, PINK);
ellipse(610, 512, 40, 24, PINK);
poly([[438, 492], [502, 492], [470, 540]], ORANGE);

// Apron
poly([[352, 612], [588, 612], [632, 852], [308, 852]], TEAL);
poly([[352, 612], [588, 612], [596, 664], [344, 664]], [30, 104, 99]);
line(386, 612, 420, 540, 20, TEAL);
line(554, 612, 520, 540, 20, TEAL);
poly([[412, 736], [528, 736], [516, 824], [424, 824]], [30, 104, 99]); // pocket
circle(470, 700, 17, CREAM);                             // apron button heart dot
// left wing resting, right wing reaching to the pitcher
ellipse(252, 650, 66, 168, DARKB, 0.35);
ellipse(668, 640, 62, 150, DARKB, -0.85);
// feet on the counter
ellipse(396, 868, 52, 20, ORANGE);
ellipse(548, 868, 52, 20, ORANGE);

// Milk pitcher in the right wing, tilted toward the mug
poly([[706, 560], [812, 596], [788, 716], [690, 684]], GRAY);
poly([[706, 560], [812, 596], [804, 626], [700, 592]], [140, 152, 164]);
poly([[812, 596], [862, 622], [806, 646]], GRAY);         // spout
arc(712, 640, 44, 0.6 * Math.PI, 1.5 * Math.PI, 13, [140, 152, 164]); // handle
ellipse(700, 668, 40, 30, DARKB, -0.6);                  // wing tip gripping
// milk stream: thick quadratic bezier from spout to mug, clearly a pour
for (let t = 0; t <= 1; t += 0.01) {
  const x = (1 - t) ** 2 * 852 + 2 * (1 - t) * t * 892 + t * t * 838;
  const y = (1 - t) ** 2 * 626 + 2 * (1 - t) * t * 714 + t * t * 792;
  circle(x, y, 10 - t * 3, MILK);
}

// Big ceramic mug on the counter
ellipse(806, 948, 148, 26, [104, 62, 36]);               // saucer shadow
poly([[676, 792], [936, 792], [908, 950], [704, 950]], RED);
ellipse(806, 792, 130, 42, [226, 92, 82]);
ellipse(806, 792, 114, 34, COFFEE);                      // coffee surface
arc(942, 872, 52, -0.55 * Math.PI, 0.55 * Math.PI, 20, RED); // handle
// hilariously crooked heart: implicit heart curve, rotated, off-center, big
{
  const cx = 838, cy = 790, s = 48, rot = -0.46;
  const cos = Math.cos(rot), sin = Math.sin(rot);
  for (let y = cy - 70; y <= cy + 70; y++)
    for (let x = cx - 84; x <= cx + 84; x++) {
      const dx = (x - cx) / s, dy = -(y - cy) / (s * 0.52);
      const u = dx * cos - dy * sin, v = dx * sin + dy * cos;
      const f = (u * u + v * v - 1) ** 3 - u * u * v ** 3;
      if (f <= 0) set(x, y, MILK);
    }
  circle(772, 792, 9, MILK);                             // stray milk blob
  circle(884, 812, 6, MILK);
}
// steam curls, kept left of the pour so the stream stays readable
for (const sx of [718, 766])
  for (let t = 0; t <= 1; t += 0.02)
    circle(sx + Math.sin(t * 9) * 14, 748 - t * 84, 6, [255, 252, 244]);

// PNG encode
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = crcTable[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const raw = Buffer.alloc(H * (1 + W * 4));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 4)] = 0;
  raw.set(buf.subarray(y * W * 4, (y + 1) * W * 4), y * (1 + W * 4) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 6;
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);
fs.mkdirSync('/output', { recursive: true });
fs.writeFileSync('/output/entry.png', png);
console.log(`Wrote /output/entry.png (${png.length} bytes, ${W}x${H})`);
