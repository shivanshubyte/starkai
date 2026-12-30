// The "How an audit runs" scene, in plain WebGL2. Two draw calls:
//  1. every character of a stack of documents. Its whole life (cloud, page, fingerprint) is worked out on the graphics card.
//  2. the few hundred things that act: the two 16-digit numbers, the dials, the bars, the record.
// `draw(p)` takes how far the section has scrolled, 0 to 1, so the scene can be scrubbed both ways.
import { detect } from '../lib/detect';
import { LOG } from './log';

const PAGES = 6, W = 37, LINE = 1.24, CELL = { w: 0.674, h: 1.347 };
const CARD = '4111111111111111', ORDER = '4111111111111112';
const SOLID = 100, GLOW = 101;
type V3 = [number, number, number];
type RGB = [number, number, number];
const MINT: RGB = [0.66, 0.88, 0.76], YELLOW: RGB = [1, 0.882, 0.302], INK: RGB = [0.012, 0.055, 0.04], WHITE: RGB = [0.95, 1, 0.97], RED: RGB = [1, 0.52, 0.42];

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => { const t = clamp(x); return t * t * t * (t * (t * 6 - 15) + 10); };
const out = (x: number) => 1 - (1 - clamp(x)) ** 3;
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = <T extends V3>(a: T, b: T, t: number) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)] as T;
const worked = (d: number, i: number) => (i % 2 ? d : d * 2 > 9 ? d * 2 - 9 : d * 2);
const UNIT = 36 / 17.8;
const slot = (i: number) => -18 + (i + Math.floor(i / 4) * 0.6 + 0.5) * UNIT; // sixteen places in four groups

const HEAD = `#version 300 es
precision highp float;
uniform vec4 uView; // focal/aspect, focal, shift x, shift y
uniform float uDist,uLeft; // uLeft: where the words beside the scene end
vec4 project(vec3 w, out float near){ float d=uDist-w.z; near=smoothstep(3.,16.,d); near*=smoothstep(uLeft,uLeft+.1,(w.x*uView.x)/d+uView.z); return vec4(w.x*uView.x+uView.z*d, w.y*uView.y+uView.w*d, d-2., d); }
vec2 cell(float g, vec2 q){ return (vec2(mod(g,16.),floor(g/16.))+vec2(q.x,1.-q.y))/vec2(16.,8.); }
`;
const PAGE_VS = `${HEAD}
layout(location=0) in vec2 q; layout(location=1) in vec4 a; layout(location=2) in vec4 b;
uniform mat3 uR; uniform vec3 uG; uniform float uT,uRead,uScan,uDim,uSeal,uHash,uTop;
out vec2 uv; out vec4 col; flat out float add;
float e5(float t){ t=clamp(t,0.,1.); return t*t*t*(t*(t*6.-15.)+10.); }
void main(){
  float page=floor(a.z), leak=step(.25,fract(a.z));
  float in01=e5(uRead*2.1-(b.x*.55+(uTop-a.y)/(2.*uTop)*.35+page*.03));
  vec3 cloud=(b.xyz-.5)*vec3(150.,96.,130.); float an=uT*.09+b.w*6.283;
  cloud+=vec3(sin(an),cos(an*1.3),sin(an*.7))*4.;
  vec3 home=vec3(a.xy,-page*7.);
  float arc=sin(in01*3.14159);
  vec3 p=mix(cloud,home,in01)+arc*vec3(sin(b.y*21.),cos(b.z*21.),1.2)*vec3(9.,9.,14.);
  float beam=exp(-pow((a.y-uScan)*.62,2.))*in01, passed=step(uScan,a.y);
  p.z+=beam*2.6;
  float k=e5(uHash*2.-b.x*1.);
  float n=floor(b.y*64.); vec3 goal=vec3(-18.+(mod(n,16.)+floor(mod(n,16.)/4.)*.6+.5)*${UNIT.toFixed(5)}, 15.-floor(n/16.)*3.4, 0.);
  float sw=sin(k*3.14159), ang=b.w*6.283+k*5.+uT*.25, rad=9.+b.z*b.z*17.;
  vec3 disc=vec3(cos(ang)*rad,sin(ang)*rad*.3+(b.y-.5)*3.4,sin(ang)*rad*.95+4.); p=mix(mix(p,goal,k),disc,e5(sw*1.25));
  float spin=(1.-in01)*(b.w-.5)*9.+sw*(b.y-.5)*8.; vec2 c=q*vec2(${CELL.w},${CELL.h}); c=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*c;
  p.xy+=c*(1.+sw*.25);
  float near; gl_Position=project(uR*p+uG,near);
  float depth=page<.5?1.:.34/(1.+page*.35);
  float alpha=mix(.34+.3*b.w,depth*.86,in01)*mix(1.,.17,uDim)*near;
  vec3 c3=mix(vec3(.66,.88,.76),vec3(1.),beam);
  float hot=leak*passed*step(page,.5)*in01;
  c3=mix(c3,vec3(1.,.882,.302),hot); alpha=mix(alpha,alpha*1.15,hot);
  alpha=mix(alpha,1.,beam*.8)*(1.-hot*uSeal);
  c3=mix(c3,vec3(1.,.882,.302),smoothstep(.35,.95,k)*.95); alpha=mix(alpha,(.3+.5*b.y)*near*(1.-smoothstep(.84,1.,k)),smoothstep(0.,.2,k));
  col=vec4(c3,alpha); add=beam*.6+sw*.5; uv=cell(a.w,q+.5);
}`;
const ACTOR_VS = `${HEAD}
layout(location=0) in vec2 q; layout(location=1) in vec3 c; layout(location=2) in vec3 x; layout(location=3) in vec3 y; layout(location=4) in vec2 g; layout(location=5) in vec4 k;
out vec2 uv; out vec4 col; flat out float add;
void main(){ float near; gl_Position=project(c+x*q.x+y*q.y,near); col=vec4(k.rgb,k.a*near); add=g.y; uv=cell(g.x,mix(q,q*.5,step(99.5,g.x)*step(g.x,100.5))+.5); }`;
const FS = `#version 300 es
precision mediump float; uniform sampler2D uAtlas; in vec2 uv; in vec4 col; flat in float add; out vec4 o;
void main(){ float a=texture(uAtlas,uv).r*col.a; o=vec4(col.rgb*a,a*(1.-add)); }`;

function atlas(font: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 2048;
  const g = c.getContext('2d')!;
  g.fillRect(0, 0, 2048, 2048);
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `600 190px ${font}`;
  for (let i = 32; i < 127; i++) g.fillText(String.fromCharCode(i), ((i % 16) + 0.5) * 128, (Math.floor(i / 16) + 0.5) * 256);
  // characters are drawn 32 places early so that 100 and 101 stay free
  g.fillStyle = '#000';
  for (const i of [SOLID, GLOW]) g.fillRect((i % 16) * 128, Math.floor(i / 16) * 256, 128, 256);
  return { c, g };
}

export type Scene = { draw(p: number, seconds: number, point: [number, number]): void; resize(): void };

export async function createScene(canvas: HTMLCanvasElement, hash: string): Promise<Scene | null> {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const font = getComputedStyle(canvas).fontFamily;
  await document.fonts.load(`600 60px ${font}`).catch(() => {});

  const program = (vs: string) => {
    const p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, FS]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    return p;
  };
  const pageProgram = program(PAGE_VS), actorProgram = program(ACTOR_VS);
  const at = (p: WebGLProgram) => new Proxy({} as Record<string, WebGLUniformLocation | null>, { get: (o, k: string) => (o[k] ??= gl.getUniformLocation(p, k)) });
  const pu = at(pageProgram), au = at(actorProgram);

  // The letters. Codes 100 and 101 are 'd' and 'e', so those two are kept in spare cells.
  const { c: sheet, g: pen } = atlas(font);
  const code = (ch: string) => { const n = ch.charCodeAt(0); return n === SOLID ? 1 : n === GLOW ? 2 : n > 31 && n < 127 ? n : 32; };
  pen.fillStyle = '#fff';
  pen.fillText('d', 1.5 * 128, 128);
  pen.fillText('e', 2.5 * 128, 128);
  pen.fillRect((SOLID % 16) * 128, Math.floor(SOLID / 16) * 256, 128, 256);
  pen.save();
  pen.translate((GLOW % 16 + 0.5) * 128, (Math.floor(GLOW / 16) + 0.5) * 256);
  pen.scale(1, 2);
  const halo = pen.createRadialGradient(0, 0, 0, 0, 0, 62);
  for (let i = 0; i <= 8; i++) halo.addColorStop(i / 8, `rgba(255,255,255,${(1 - i / 8) ** 2.2})`);
  pen.fillStyle = halo;
  pen.fillRect(-64, -64, 128, 128);
  pen.restore();
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, sheet);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

  // The documents. The real detector marks the leaks on the front page.
  const lines = LOG.split('\n'), top = (lines.length / 2) * LINE;
  const found = detect(LOG);
  const where = (i: number): V3 => {
    const before = LOG.slice(0, i), row = before.split('\n').length - 1, col = i - (before.lastIndexOf('\n') + 1);
    return [-W / 2 + 0.6 + col * 0.6, top - (row + 0.5) * LINE, 0];
  };
  const places = (digits: string) => {
    const text = digits.match(/.{4}/g)!.join(' '), from = LOG.indexOf(text);
    return [...text].flatMap((c, i) => (c === ' ' ? [] : [{ i: from + i, home: where(from + i) }]));
  };
  const rows = [{ digits: CARD, y: 15.5, valid: true, place: places(CARD) }, { digits: ORDER, y: -5, valid: false, place: places(ORDER) }];
  const own = new Set(rows.flatMap(r => r.place.map(p => p.i)));
  const other = found.filter(f => f.what !== 'Card number').map(f => ({ ...f, from: where(f.start), n: f.end - f.start }));
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const glyphs: number[] = [];
  for (let page = PAGES - 1; page >= 0; page--) [...LOG].forEach((ch, i) => {
    if (ch === ' ' || ch === '\n' || (!page && own.has(i))) return;
    const [x, y] = where(i), row = Math.round((top - y) / LINE - 0.5);
    const from = page ? where(LOG.indexOf(lines[(row * 7 + page * 5) % lines.length]))[1] : y; // back pages: same lines, shuffled
    const leak = !page && found.some(f => i >= f.start && i < f.end);
    glyphs.push(x, page ? from : y, page + (leak ? 0.5 : 0), code(ch), rand(), rand(), rand(), rand());
  });

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
  const array = (data: Float32Array | number, sizes: number[]) => {
    const vao = gl.createVertexArray(), buffer = gl.createBuffer(), stride = sizes.reduce((a, b) => a + b) * 4;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    if (typeof data === 'number') gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); else gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    let offset = 0;
    sizes.forEach((n, i) => {
      gl.enableVertexAttribArray(i + 1);
      gl.vertexAttribPointer(i + 1, n, gl.FLOAT, false, stride, offset);
      gl.vertexAttribDivisor(i + 1, 1);
      offset += n * 4;
    });
    return { vao, buffer };
  };
  const pages = array(new Float32Array(glyphs), [4, 4]);
  const SIZE = 15, MAX = 1600, data = new Float32Array(MAX * SIZE);
  const actors = array(data.byteLength, [3, 3, 3, 2, 4]);
  let count = 0;
  const put = (c: V3, x: V3, y: V3, glyph: number, k: RGB, alpha: number, add = 0) => {
    if (alpha < 0.004 || count === MAX) return;
    data.set([...c, ...x, ...y, glyph, add, ...k, alpha], count++ * SIZE);
  };
  const flat = (x: number, y: number, w: number, h: number, glyph: number, k: RGB, alpha: number, add = 0, turn = 0, z = 0) => {
    const c = Math.cos(turn), s = Math.sin(turn);
    put([x, y, z], [c * w, s * w, 0], [-s * h, c * h, 0], glyph, k, alpha, add);
  };
  const write = (text: string, x: number, y: number, em: number, k: RGB, alpha: number) => {
    for (let i = 0; i < text.length; i++) if (text[i] !== ' ') flat(x + (i + 0.5) * em * 0.6, y, em * CELL.w, em * CELL.h, code(text[i]), k, alpha);
  };

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const FOCAL = 1 / Math.tan((18 * Math.PI) / 180);
  let aspect = 1, dist = 70, shiftX = 0, shiftY = 0, left = -9;

  return {
    resize() {
      const ratio = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * ratio), h = Math.round(canvas.clientHeight * ratio);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      aspect = w / h;
      const wide = canvas.clientWidth > 960;
      dist = Math.max(wide ? 72 : 110, (42 * FOCAL) / (2 * aspect * (wide ? 0.62 : 0.94)));
      shiftX = wide ? 0.36 : 0;
      shiftY = wide ? 0 : -0.26;
      left = wide ? -0.255 : -9;
    },
    draw(p, seconds, point) {
      const read = span(p, -0.12, 0.15), find = span(p, 0.2, 0.36), prove = span(p, 0.4, 0.6), seal = span(p, 0.61, 0.79), record = span(p, 0.8, 0.97);
      const scan = mix(top + 3, -top - 3, find), dim = ease(prove / 0.25) * (1 - ease(span(seal, 0.4, 0.8)));
      const face = ease(record / 0.3);
      const ry = mix(mix(mix(-0.75, -0.42, ease(read)), -0.3, find), 0.35, dim) * (1 - face) + point[0] * 0.07;
      const rx = mix(0.2, 0.1, find) * (1 - face) - point[1] * 0.05;
      const G: V3 = [mix(-1.5, 0, face), 0, mix(mix(-30, -13, ease(read)), -38, dim) * (1 - face)];
      const [cy, sy, cx, sx] = [Math.cos(ry), Math.sin(ry), Math.cos(rx), Math.sin(rx)];
      const R = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]; // columns
      const turn = ([x, y, z]: V3): V3 => [R[0] * x + R[3] * y + R[6] * z, R[1] * x + R[4] * y + R[7] * z, R[2] * x + R[5] * y + R[8] * z];
      const world = (v: V3): V3 => { const t = turn(v); return [t[0] + G[0], t[1] + G[1], t[2] + G[2]]; };
      const X = turn([1, 0, 0]), Y = turn([0, 1, 0]), Z = turn([0, 0, 1]);
      const by = (v: V3, n: number): V3 => [v[0] * n, v[1] * n, v[2] * n];
      const gone = 1 - ease(record / 0.35);
      count = 0;

      // Sheets behind the text
      for (let i = PAGES - 1; i >= 0; i--) {
        const a = ease(read * 2 - 0.9 - i * 0.05) * gone * mix(1, 0.35, dim), z = -i * 7 - 0.3, h = top * 2 + 3;
        put(world([0, 0, z]), by(X, W + 3), by(Y, h), SOLID, i ? [0.1, 0.35, 0.26] : [0.07, 0.29, 0.21], (i ? 0.13 : 0.6) * a);
        for (const s of [-1, 1]) {
          put(world([0, (s * h) / 2, z]), by(X, W + 3), by(Y, 0.07), SOLID, MINT, 0.42 * a / (1 + i * 0.6));
          put(world([(s * (W + 3)) / 2, 0, z]), by(X, 0.07), by(Y, h), SOLID, MINT, 0.42 * a / (1 + i * 0.6));
        }
      }
      const behind = count;

      // The laser plane, cutting every page at once
      const lit = clamp(find * 14) * clamp((1 - find) * 14);
      if (lit > 0) {
        put(world([0, scan, -PAGES * 3.5 + 6]), by(X, W + 12), by(Z, PAGES * 7 + 12), SOLID, [0.35, 1, 0.68], 0.13 * lit, 0.8);
        for (let i = 0; i < PAGES; i++) put(world([0, scan, -i * 7]), by(X, W + 6), by(Y, 0.16), SOLID, [0.6, 1, 0.8], (0.95 * lit) / (1 + i * 0.7), 0.7);
        put(world([0, scan, 0.2]), by(X, W + 16), by(Y, 5), GLOW, [0.35, 1, 0.68], 0.4 * lit, 1);
      }

      // Bars over the other leaks
      for (const [i, f] of other.entries()) {
        const n = ease(span(seal, 0.55 + i * 0.05, 0.75 + i * 0.05)), w = f.n * 0.6 * n;
        if (!n) continue;
        const c: V3 = [f.from[0] - 0.3 + w / 2, f.from[1], 0.15];
        put(world(c), by(X, w + 0.18), by(Y, 1.2), SOLID, YELLOW, gone);
        put(world([c[0], c[1], 0.17]), by(X, w), by(Y, 1.02), SOLID, INK, gone);
      }

      rows.forEach((row, r) => {
        let sum = 0;
        const result = ease(span(prove, 0.86, 0.94)), leave = row.valid ? 0.42 : 0.02;
        row.place.forEach(({ home }, i) => {
          const d = +row.digits[i], v = worked(d, i);
          const arrive = ease(read * 2.1 - 0.4 - ((i * 37) % 16) / 40);
          const hit = ease(span(find, 0, 1) * (top * 2 + 6) - (top + 3 - home[1])) ;
          const front = ease((prove - i * 0.004 - r * 0.02) / 0.2) * (1 - ease(span(seal, leave + i * 0.008, leave + 0.32 + i * 0.008)));
          const turnAt = 0.24 + i * 0.036, busy = Math.max(0, 1 - Math.abs(prove - turnAt - 0.03) / 0.045);
          const cloud: V3 = [Math.sin(i * 12.9 + r) * 60, Math.cos(i * 7.7 + r) * 38, Math.sin(i * 3.3) * 50];
          const away = world([home[0], home[1], hit * 0.4]);
          const base = mix3(cloud, away, arrive);
          const goal: V3 = [slot(i), row.y + busy * 0.7, busy * 3];
          const lift = Math.sin(front * Math.PI);
          const c = mix3(base, goal, front);
          c[2] += lift * (10 + i * 0.6);
          c[1] += lift * Math.sin(i * 1.7) * 3;
          const em = mix(1, 3.2, front), x = by(mix3(X, [1, 0, 0], front), em), y = by(mix3(Y, [0, 1, 0], front), em);
          const lost = !row.valid ? ease(span(prove, 0.88, 0.98)) : 0;
          const hot = hit * (1 - lost), k = mix3(MINT, busy > 0 ? mix3(YELLOW, WHITE, busy) : YELLOW, hot);
          const alpha = mix(0.9, 1, front) * gone * arrive * mix(1, 0.6, lost * front);
          put(c, by(x, 1.9), by(y, 2.4), GLOW, YELLOW, (0.12 + busy * 0.5) * hot * alpha * mix(0.6, 1, front), 1);
          put(c, by(x, CELL.w), by(y, CELL.h), code(row.digits[i]), k, alpha);

          // The number each digit is worth flies to the dial
          const fly = span(prove, turnAt, turnAt + 0.09);
          sum += v * ease(span(prove, turnAt + 0.05, turnAt + 0.09));
          const shown = front * clamp(fly * 8) * (seal > 0 ? 1 - ease(seal * 6) : 1);
          if (shown > 0) {
            const t = ease(span(fly, 0.35, 1)), stay: V3 = [slot(i), row.y - 3.1, 0];
            const path = mix3(stay, [-13, row.y - 9.6, 0], t);
            path[2] += Math.sin(t * Math.PI) * 9;
            path[1] += Math.sin(t * Math.PI) * 2.5;
            const own = i % 2 ? MINT : YELLOW;
            put(stay, [1.7 * CELL.w, 0, 0], [0, 1.7 * CELL.h, 0], code(String(v)), own, shown * mix(1, 0.4, t));
            if (t > 0 && t < 1) for (let n = 0; n < 5; n++) {
              const u = ease(span(fly, 0.35, 1) - n * 0.05), q = mix3(stay, [-13, row.y - 9.6, 0], u);
              q[2] += Math.sin(u * Math.PI) * 9;
              q[1] += Math.sin(u * Math.PI) * 2.5;
              put(q, [3 - n * 0.4, 0, 0], [0, 3 - n * 0.4, 0], GLOW, own, 0.8 - n * 0.15, 1);
            }
          }

          // Sealed: a black block drops onto the first twelve digits of the card
          if (row.valid && i < 12) {
            const b = span(seal, 0.03 + i * 0.022, 0.15 + i * 0.022), s = out(b);
            if (b > 0) {
              const q: V3 = [c[0], c[1], c[2] + (1 - s) * 44 + 0.2], g = 1 + (1 - s) * 0.8, slam = Math.max(0, 1 - Math.abs(b - 1) * 5) * (b < 1 ? 1 : 0);
              const wide = mix(0.62, 0.66, front) * g, tall = 1.16 * g;
              put(q, by(x, wide + 0.05), by(y, tall + 0.05), SOLID, YELLOW, clamp(b * 4) * gone);
              put([q[0], q[1], q[2] + 0.05], by(x, wide - 0.03), by(y, tall - 0.03), SOLID, INK, clamp(b * 4) * gone);
              put(q, by(x, 3), by(y, 3), GLOW, YELLOW, slam * 0.7, 1);
            }
          }
        });

        // The dial: ten marks, and a pointer that turns one mark for every one added
        const open = ease(span(prove, 0.12, 0.26)) * (1 - ease(seal * 5));
        if (open > 0) {
          const cx0 = -13, cy0 = row.y - 9.6, rad = 4.5 * open, tone = result > 0 ? mix3(MINT, row.valid ? YELLOW : RED, result) : MINT;
          const angle = -(sum / 10) * Math.PI * 2;
          for (let i = 0; i < 60; i++) {
            const t = (i / 60) * Math.PI * 2, long = i % 6 ? 0.35 : 0.8, rr = rad - long / 2;
            flat(cx0 + Math.sin(t) * rr, cy0 + Math.cos(t) * rr, 0.08, long, SOLID, tone, (i % 6 ? 0.4 : 0.95) * open, 0, -t);
            const o = t + seconds * 0.12;
            if (i % 5 < 3) flat(cx0 + Math.sin(o) * (rad + 0.7), cy0 + Math.cos(o) * (rad + 0.7), 0.4, 0.07, SOLID, tone, 0.4 * open, 0, -o);
          }
          for (let i = 0; i < 10; i++) {
            const t = (i / 10) * Math.PI * 2, off = Math.abs(((sum % 10) - i + 15) % 10 - 5), on = Math.max(0, 1 - off * 1.4);
            flat(cx0 + Math.sin(t) * rad * 0.69, cy0 + Math.cos(t) * rad * 0.69, 1.15 * CELL.w, 1.15 * CELL.h, 48 + i, mix3(MINT, WHITE, on), (0.45 + on * 0.55) * open);
          }
          flat(cx0 - Math.sin(angle) * rad * 0.5, cy0 + Math.cos(angle) * rad * 0.5, 0.14, rad, SOLID, tone, open, 0, angle);
          flat(cx0 - Math.sin(angle) * rad, cy0 + Math.cos(angle) * rad, 3, 3, GLOW, tone, open, 1);
          flat(cx0, cy0, 3.3, 3.3, GLOW, tone, 0.5 * open, 1);
          flat(cx0, cy0, 0.6, 0.6, SOLID, tone, open, 0, angle);
          write(`Adds up to ${Math.round(sum)}`, -6.6, cy0 + 1.7, 1.9, WHITE, open);
          write(row.valid ? 'Pointer is back on 0.' : 'Pointer stops on 1.', -6.6, cy0 - 0.9, 1.45, tone, result * open);
          write(row.valid ? 'A valid card number' : 'Not a card number', -6.6, cy0 - 3.1, 1.45, tone, result * open);
        }
        const tag = ease(span(prove, 0.1, 0.2)) * (1 - ease(seal * 3));
        write(row.valid ? 'From "Card"' : 'From "Order"', -18, row.y + 3.1, 1.15, MINT, tag * 0.85);
      });

      // The fingerprint, then the record
      if (record > 0.2) {
        const show = ease(span(record, 0.2, 0.32));
        write('Fingerprint of the text (SHA-256)', -18, 18.6, 1.15, MINT, show * 0.9);
        for (let i = 0; i < 64; i++) {
          const done = span(record, 0.3 + (((i * 29) % 64) / 64) * 0.36, 0.36 + (((i * 29) % 64) / 64) * 0.36);
          if (!done) continue;
          const spin = Math.floor(seconds * 24 + i * 7) % 16, x = slot(i % 16), y = 15 - Math.floor(i / 16) * 3.4;
          flat(x, y, 4, 4, GLOW, YELLOW, (1 - done) * 0.8 + 0.06, 1);
          flat(x, y, 2.7 * CELL.w, 2.7 * CELL.h, code(done < 1 ? spin.toString(16) : hash[i]), mix3(WHITE, YELLOW, done), clamp(done * 3));
        }
        found.forEach((f, i) => {
          const a = span(record, 0.66 + i * 0.045, 0.78 + i * 0.045), y = -1.6 - i * 2.75;
          if (!a) return;
          const w = 36 * out(a);
          flat(-18 + w / 2, y - 1.35, w, 0.07, SOLID, MINT, 0.5);
          const line = `${i + 1}  ${f.what.padEnd(20)}${f.masked}`;
          write(line.slice(0, Math.ceil(line.length * ease(a * 1.1))), -18, y, 1.22, WHITE, 1);
        });
      }

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const view = [FOCAL / aspect, FOCAL, shiftX, shiftY] as const;
      gl.bindBuffer(gl.ARRAY_BUFFER, actors.buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, count * SIZE);
      const act = (from: number, to: number) => {
        if (to <= from) return;
        gl.useProgram(actorProgram);
        gl.uniform4f(au.uView, ...view);
        gl.uniform1f(au.uDist, dist);
        gl.uniform1f(au.uLeft, left);
        gl.bindVertexArray(actors.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, actors.buffer);
        [3, 3, 3, 2, 4].reduce((offset, n, i) => { gl.vertexAttribPointer(i + 1, n, gl.FLOAT, false, SIZE * 4, (from * SIZE + offset) * 4); return offset + n; }, 0);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, to - from);
      };
      act(0, behind);
      gl.useProgram(pageProgram);
      gl.uniform4f(pu.uView, ...view);
      gl.uniform1f(pu.uDist, dist);
      gl.uniform1f(pu.uLeft, left);
      gl.uniformMatrix3fv(pu.uR, false, R);
      gl.uniform3f(pu.uG, ...G);
      for (const [name, value] of [['uT', seconds], ['uRead', read], ['uScan', scan], ['uDim', dim], ['uSeal', ease(span(seal, 0.55, 0.85))], ['uHash', span(record, 0, 0.72)], ['uTop', top]] as const) gl.uniform1f(pu[name], value);
      gl.bindVertexArray(pages.vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, glyphs.length / 8);
      act(behind, count);
    },
  };
}
