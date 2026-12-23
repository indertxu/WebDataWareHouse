/*
  Figuras de la nube de datos. Todas usan los mismos N puntos, así que cualquiera
  puede transformarse en cualquiera. Coordenadas en [-1, 1], con la y hacia arriba.
    make(N, C)            -> { pos: Float32Array(3N), col: Float32Array(4N) }
    tick(o, t, dt, C, P)  -> opcional: recalcula la figura en cada fotograma
    rot(t)                -> [giro X, giro Y] en radianes
*/
import { AB_PATH } from '../components/marks.js'

const TAU = Math.PI * 2
const lerp = (a, b, k) => a + (b - a) * k
const clamp01 = (v) => Math.max(0, Math.min(1, v))
const smooth = (a, b, v) => { const k = clamp01((v - a) / (b - a)); return k * k * (3 - 2 * k) }

// Azar con semilla: la página sale igual en cada visita
function rng(seed) {
  let s = seed >>> 0
  return () => { s = (s + 0x6d2b79f5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296 }
}
const alloc = (N) => ({ pos: new Float32Array(N * 3), col: new Float32Array(N * 4) })
const setP = (o, i, x, y, z) => { const k = i * 3; o.pos[k] = x; o.pos[k + 1] = y; o.pos[k + 2] = z }
const setC = (o, i, c, a = 1) => { const k = i * 4; o.col[k] = c[0]; o.col[k + 1] = c[1]; o.col[k + 2] = c[2]; o.col[k + 3] = a }
const mixC = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]
// esfera de Fibonacci: reparto uniforme
function fib(i, n) { const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.399963; return [Math.cos(a) * r, y, Math.sin(a) * r] }

export function palette(dark) {
  const h = (x) => [parseInt(x.slice(0, 2), 16) / 255, parseInt(x.slice(2, 4), 16) / 255, parseInt(x.slice(4, 6), 16) / 255]
  return dark
    ? { deep: h('0F7A57'), em: h('12B98A'), mint: h('7DF3CF'), lime: h('D4F25F'), white: h('FFFFFF'), warn: h('FFB648'), bronze: h('E09A62'), silver: h('DCE8E3'), gold: h('F2CB57') }
    : { deep: h('0A3527'), em: h('0C875F'), mint: h('0E9E76'), lime: h('8CB010'), white: h('0A3527'), warn: h('D97706'), bronze: h('B96F3C'), silver: h('5E726A'), gold: h('B07F0C'), ink: h('0A3527') }
}

/* ---------- El punto lima: de aquí sale todo ---------- */
const dot = {
  size: 1.5, scatter: 0,
  make(N, C) {
    const o = alloc(N), r = rng(3)
    for (let i = 0; i < N; i++) { const p = fib(i, N), k = Math.cbrt(r()); setP(o, i, p[0] * k, p[1] * k, p[2] * k); setC(o, i, C.lime, 0.5) }
    return o
  },
}

/* ---------- El cubo de Atebiz ---------- */
function faceMask(draw) {
  const S = 160, c = document.createElement('canvas'); c.width = S; c.height = S
  const g = c.getContext('2d', { willReadFrequently: true }); g.scale(S / 38, S / 40); draw(g)
  const d = g.getImageData(0, 0, S, S).data
  return (u, v) => { const x = Math.min(S - 1, (u * S) | 0), y = Math.min(S - 1, (v * S) | 0), k = (y * S + x) * 4; return [d[k], d[k + 3]] }
}
const cube = {
  size: 1.28, scatter: 60,
  rot: (t) => [0.6 + Math.sin(t * 0.37) * 0.07, -Math.PI / 4 + Math.sin(t * 0.5) * 0.2],
  make(N, C) {
    const o = alloc(N), r = rng(11), s = 0.6, K = Math.floor(Math.sqrt(N / 3)), g = 0.955
    const ab = faceMask((x) => { x.fillStyle = '#f00'; x.fill(new Path2D(AB_PATH)) })
    const bars = faceMask((x) => { x.fillStyle = '#800000'; x.fillRect(6, 24, 6, 11); x.fillRect(16, 16, 6, 19); x.fillStyle = '#f00'; x.fillRect(26, 8, 6, 27) })
    const trend = faceMask((x) => { x.strokeStyle = '#f00'; x.lineWidth = 3.4; x.lineJoin = 'round'; x.beginPath(); x.moveTo(7, 30); x.lineTo(15, 19); x.lineTo(22, 24); x.lineTo(30.5, 11.6); x.stroke(); x.fillStyle = '#f00'; x.beginPath(); x.moveTo(36, 3.5); x.lineTo(35, 13.5); x.lineTo(26.8, 7.8); x.fill() })
    // orden barajado: los puntos no salen por filas al transformarse
    const ord = Array.from({ length: N }, (_, i) => i); for (let i = N - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [ord[i], ord[j]] = [ord[j], ord[i]] }
    for (let n = 0; n < N; n++) {
      const i = ord[n], f = n % 3, m = (n / 3) | 0
      if (m >= K * K) { const p = fib(n, N); setP(o, i, p[0] * 1.2, p[1] * 1.2, p[2] * 1.2); setC(o, i, C.em, 0.25); continue }
      const u = ((m % K) + 0.5) / K, v = (((m / K) | 0) + 0.5) / K, U = (u * 2 - 1) * s * g, V = (v * 2 - 1) * s * g
      if (f === 0) { setP(o, i, U, -V, s); const [, a] = ab(u, v); setC(o, i, a > 110 ? C.deep : C.lime, a > 110 ? 0.1 : 1) }
      else if (f === 1) { setP(o, i, s, -V, -U); const [c, a] = bars(u, v); setC(o, i, a > 110 ? (c > 200 ? C.lime : C.white) : C.em, a > 110 ? 1 : 0.62) }
      else { setP(o, i, U, s, V); const [, a] = trend(u, v); setC(o, i, a > 110 ? C.deep : C.mint, a > 110 ? 0.12 : 0.92) }
    }
    return o
  },
}

/* ---------- El río: entra revuelto por la izquierda, sale ordenado por la derecha ---------- */
const river = {
  size: 1, wide: true, scatter: 90,
  make(N) { return { ...alloc(N), r: Float32Array.from({ length: N * 2 }, rng(21)) } },
  tick(o, t, dt, C) {
    const N = o.pos.length / 3, L = 30, half = this.half || 0.36
    for (let i = 0; i < N; i++) {
      const s = (o.r[i * 2] + t * (0.018 + (i % 7) * 0.0016)) % 1, x = s * 2.2 - 1.1, k = i % L, j = o.r[i * 2 + 1]
      const ord = smooth(-0.5, 0.35, x), lane = ((k + 0.5) / L - 0.5) * 2 * half
      const wild = (Math.sin(x * 4.1 + k * 1.7 + t * 0.35) * 0.55 + Math.sin(x * 9.3 - k * 2.3 - t * 0.5) * 0.3 + (j - 0.5) * 0.5) * half * 1.25
      setP(o, i, x, lerp(wild, lane, ord), lerp((j - 0.5) * 0.8, 0, ord))
      const a = smooth(-1.1, -0.8, x) * (1 - smooth(0.8, 1.1, x)) * lerp(1, 1 - Math.pow(Math.abs(lane / half), 2.2), ord)
      setC(o, i, k % 6 === 0 ? mixC(C.warn, C.lime, ord) : mixC(C.mint, C.em, ord), a * lerp(0.55, 0.95, ord))
    }
  },
}

/* ---------- El problema: cuatro copias de la misma hoja, o un solo dato ---------- */
const copies = {
  size: 1.2, scatter: 60,
  rot: (t) => [0.18, Math.sin(t * 0.3) * 0.28],
  make(N) { return { ...alloc(N), m: 0, r: Float32Array.from({ length: N }, rng(5)) } },
  tick(o, t, dt, C, P) {
    const N = o.pos.length / 3; o.m += (P.merge - o.m) * Math.min(1, dt * 3.2)
    const K = Math.floor(Math.sqrt(N / 4)), T = [[-0.52, 0.45, 0.2, -0.35], [0.5, 0.52, -0.3, 0.42], [-0.42, -0.5, -0.15, 0.3], [0.54, -0.42, 0.35, -0.28]]
    for (let i = 0; i < N; i++) {
      const f = i % 4, m = ((i / 4) | 0) % (K * K), u = (m % K) / (K - 1) - 0.5, v = ((m / K) | 0) / (K - 1) - 0.5
      const [cx, cy, cz, a] = T[f], ph = t * 0.7 + f * 1.9, an = a + Math.sin(ph) * 0.12
      const row = Math.round((v + 0.5) * 9) % 2, X = u * 0.74, Y = v * 0.62
      const wob = Math.sin(u * 7 + ph * 1.6) * 0.045
      const x = (cx + Math.cos(an) * X - Math.sin(an) * Y) * 0.88, y = (cy + Math.sin(an) * X + Math.cos(an) * Y + Math.sin(ph * 0.8) * 0.03) * 0.86 + 0.13
      const k = smooth(o.r[i] * 0.45, o.r[i] * 0.45 + 0.55, o.m), q = fib(i, N), b = 0.66 + Math.sin(t * 1.4) * 0.012
      const w = Math.sin(k * Math.PI) * 0.35
      setP(o, i, lerp(x, q[0] * b, k) - w * q[2], lerp(y, q[1] * b + 0.13, k) + w * q[0], lerp(cz + wob, q[2] * b, k))
      const c1 = f === 0 ? C.warn : f === 1 ? C.mint : f === 2 ? C.silver : C.bronze
      setC(o, i, mixC(c1, i % 5 ? C.em : C.lime, k), lerp(row ? 0.95 : 0.42, 0.95, k))
    }
  },
}

/* ---------- Manifiesto: una órbita alrededor de la frase, con un único dato lima ---------- */
const orbit = {
  size: 1.05, wide: true, scatter: 120,
  rot: () => [0, 0],
  make(N) { return { ...alloc(N), r: Float32Array.from({ length: N * 3 }, rng(31)) } },
  tick(o, t, dt, C) {
    const N = o.pos.length / 3, head = t * 0.22
    for (let i = 0; i < N; i++) {
      const g = o.r[i * 3], h = o.r[i * 3 + 1], q = o.r[i * 3 + 2], one = i % 14 === 0
      const a = one ? head - Math.pow(g, 1.8) * 1.1 : g * TAU + t * 0.05 * (1 + (i % 3) * 0.3)
      const w = one ? 0.012 * (1 - g) + 0.004 : 0.02 + Math.pow(h, 3) * 0.2, th = q * TAU
      const R = 1 + Math.cos(th) * w, tilt = -0.09
      const x = Math.cos(a) * R * 0.97, y = Math.sin(a) * R * (this.half || 0.4) + Math.sin(th) * w * 0.35
      setP(o, i, x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt), Math.sin(a) * -0.6)
      setC(o, i, one ? C.lime : i % 4 ? C.em : C.mint, one ? 1 : 0.8 - h * 0.5)
    }
  },
}

/* ---------- Plataforma: cinco módulos alrededor del mismo núcleo ---------- */
const modules = {
  size: 1.2, scatter: 60,
  rot: (t) => [0.46, t * 0.16],
  make(N) { return { ...alloc(N), a: new Float32Array(5), r: Float32Array.from({ length: N }, rng(41)) } },
  tick(o, t, dt, C, P) {
    const N = o.pos.length / 3, M = (N / 10) | 0, D = 0.82
    for (let k = 0; k < 5; k++) o.a[k] += ((P.module === k ? 1 : 0) - o.a[k]) * Math.min(1, dt * 4)
    const bob = (an) => Math.sin(an * 2 + t * 0.6) * 0.07
    for (let i = 0; i < N; i++) {
      const s = i % 10, n = (i / 10) | 0
      if (s < 3) { // núcleo: el gold
        const q = fib(n * 3 + s, M * 3 + 3), b = 0.3 + 0.012 * Math.sin(t * 2 + q[1] * 5)
        setP(o, i, q[0] * b, q[1] * b, q[2] * b); setC(o, i, C.gold, 0.95); continue
      }
      if (s > 7) { // enlaces: el dato sale del núcleo
        const k = n % 5, an = (k / 5) * TAU, u = (o.r[i] + t * 0.16) % 1, w = lerp(0.3, 0.64, u) / 0.82
        setP(o, i, Math.cos(an) * D * w, bob(an) * w + Math.sin(u * 9 + t) * 0.012, Math.sin(an) * D * w); setC(o, i, C.lime, 0.35 + o.a[k] * 0.65); continue
      }
      const k = s - 3, an = (k / 5) * TAU, ac = o.a[k], q = fib(n, M + 1), b = 0.155 + ac * 0.085
      setP(o, i, Math.cos(an) * D + q[0] * b, bob(an) + q[1] * b, Math.sin(an) * D + q[2] * b)
      setC(o, i, mixC(k % 2 ? C.em : C.mint, C.lime, ac), 0.6 + ac * 0.4)
    }
  },
}

/* ---------- Consolidación: seis sociedades, un perímetro ----------
   convertir: cada moneda (color) pasa a ser la misma · sumar: aparece el perímetro
   eliminar: desaparecen los hilos intercompañía · atribuir: el 20 % externo de UK se separa */
const CO = [30.1, 20.8, 11.5, 8.2, 4.8, 6].map((v) => 0.1 + 0.17 * Math.sqrt(v / 30.1))
const IC = [[0, 1], [0, 2], [1, 4], [0, 3], [2, 4]]
const perimeter = {
  size: 1.15, scatter: 60,
  rot: (t) => [0.36, t * 0.14],
  make(N) { return { ...alloc(N), s: Float32Array.from([0, 0, 0, 0]), r: Float32Array.from({ length: N * 2 }, rng(66)) } },
  tick(o, t, dt, C, P) {
    const N = o.pos.length / 3, S = o.s
    for (let k = 0; k < 4; k++) S[k] += ((P.conso >= k ? 1 : 0) - S[k]) * Math.min(1, dt * 3.4)
    const own = [C.mint, C.warn, C.bronze, C.silver, C.gold, C.white], R = lerp(0.6, 0.46, S[3])
    const at = (k) => { const a = (k / 5) * TAU + 0.4; return k === 5 ? [1.12, -0.12, 0.1] : [Math.cos(a) * R, Math.sin(k * 2.1 + t * 0.5) * 0.07 + (k % 2 ? 0.17 : -0.1), Math.sin(a) * R] }
    const pos = [0, 1, 2, 3, 4, 5].map(at), M = (N / 12) | 0
    for (let i = 0; i < N; i++) {
      const s = i % 12, n = (i / 12) | 0, r1 = o.r[i * 2], r2 = o.r[i * 2 + 1]
      if (s < 2) { // perímetro
        const q = fib(n * 2 + s, M * 2 + 2), b = 0.9 + (1 - S[1]) * 0.12
        setP(o, i, q[0] * b, q[1] * b, q[2] * b); setC(o, i, mixC(C.em, C.lime, S[3]), S[1] * (0.42 + S[3] * 0.4)); continue
      }
      if (s < 9) { // sociedades, con tamaño según sus ventas
        const m = i % 20, k = m < 6 ? 0 : m < 11 ? 1 : m < 14 ? 2 : m < 17 ? 3 : m < 19 ? 4 : 5, p = pos[k], q = fib((r1 * 900) | 0, 900), b = CO[k]
        const ext = k === 1 && q[1] > 0.6, half = k === 2 && q[0] > 0, lift = ext ? S[3] * 0.14 : 0
        setP(o, i, p[0] + q[0] * b, p[1] + q[1] * b + lift, p[2] + q[2] * b)
        const c = mixC(own[k], k === 5 ? C.silver : k % 2 ? C.mint : C.em, S[1])
        setC(o, i, ext ? mixC(c, C.white, S[3]) : c, half ? lerp(0.9, 0.16, S[1]) : k === 5 ? 0.6 : 0.92); continue
      }
      if (s < 11) { // hilos intercompañía
        const [a, b] = IC[n % IC.length], p = pos[a], q = pos[b], u = (r1 + t * 0.14) % 1, h = Math.sin(u * Math.PI) * 0.3
        setP(o, i, lerp(p[0], q[0], u) + (r2 - 0.5) * 0.012, lerp(p[1], q[1], u) + h, lerp(p[2], q[2], u)); setC(o, i, C.warn, 0.95 * (1 - S[2])); continue
      }
      const u = (r1 + t * 0.1) % 1, p = pos[5] // la asociada entra en una sola línea
      setP(o, i, p[0] * (1 - u), p[1] * (1 - u), p[2] * (1 - u)); setC(o, i, C.silver, S[1] * 0.75 * Math.sin(u * Math.PI))
    }
  },
}

/* ---------- Data Warehouse: bronze, silver y gold ---------- */
const layers = {
  size: 1.12, scatter: 70,
  rot: (t) => [0.56, -Math.PI / 4 + Math.sin(t * 0.3) * 0.12],
  make(N) { return { ...alloc(N), a: Float32Array.from([1, 0, 0]), r: Float32Array.from({ length: N * 3 }, rng(51)) } },
  tick(o, t, dt, C, P) {
    const N = o.pos.length / 3, up = Math.floor(N * 0.05), K = Math.floor(Math.sqrt((N - up) / 3)), M = [C.bronze, C.silver, C.gold], s = 0.74
    for (let k = 0; k < 3; k++) o.a[k] += ((P.layer === k ? 1 : 0) - o.a[k]) * Math.min(1, dt * 4.5)
    for (let i = 0; i < N; i++) {
      const r1 = o.r[i * 3], r2 = o.r[i * 3 + 1], r3 = o.r[i * 3 + 2]
      if (i < up) { // apuntes que suben de capa
        const u = (r1 + t * 0.11) % 1; setP(o, i, (r2 - 0.5) * 1.2, -0.62 + u * 1.24, (r3 - 0.5) * 1.2); setC(o, i, C.lime, Math.sin(u * Math.PI)); continue
      }
      const n = i - up, k = n % 3, m = ((n / 3) | 0) % (K * K), a = o.a[k]
      let x = ((m % K) / (K - 1)) * 2 - 1, z = (((m / K) | 0) / (K - 1)) * 2 - 1
      const row = Math.floor(((z + 1) / 2) * 11.99)
      if (k === 0) { x += (r1 - 0.5) * 0.12; z += (r2 - 0.5) * 0.12 }
      const wave = k === 0 ? (r3 - 0.5) * 0.09 + Math.sin(x * 4 + t) * 0.02 : 0
      setP(o, i, x * s, (k - 1) * 0.6 + a * 0.05 + wave, z * s)
      const line = k === 0 ? r1 < 0.72 : row % 2 === 0
      setC(o, i, k === 2 && (row === 4 || row === 8) ? C.lime : M[k], (line ? 1 : 0.3) * lerp(0.4, 1, a))
    }
  },
}

/* ---------- Repositorio: la base de datos ---------- */
const database = {
  size: 1.2, scatter: 60,
  rot: (t) => [0.42, t * 0.22],
  make(N, C) {
    const o = alloc(N), D = 4, r = rng(61)
    for (let i = 0; i < N; i++) {
      const d = i % D, y0 = (d - (D - 1) / 2) * 0.44, h = 0.15, n = (i / D) | 0, M = N / D, top = n % 5 < 2
      if (top) { const R = Math.sqrt((n + 0.5) / M) * 0.68, a = n * 2.399963; setP(o, i, Math.cos(a) * R, y0 + h, Math.sin(a) * R); setC(o, i, d === D - 1 ? C.lime : C.mint, d === D - 1 ? 0.95 : 0.35) }
      else { const a = r() * TAU, v = ((r() * 5) | 0) / 4; setP(o, i, Math.cos(a) * 0.68, y0 - h + v * h * 2, Math.sin(a) * 0.68); setC(o, i, d === D - 1 ? C.lime : d % 2 ? C.em : C.mint, 0.85) }
    }
    return o
  },
}

/* ---------- IFRS: el pasivo que baja año a año ---------- */
const bars = {
  size: 1.2, scatter: 60,
  rot: (t) => [0.34, -0.52 + Math.sin(t * 0.35) * 0.12],
  make(N) { return { ...alloc(N), h: new Float32Array(10), n: 5, r: Float32Array.from({ length: N * 3 }, rng(71)) } },
  tick(o, t, dt, C, P) {
    const N = o.pos.length / 3, B = 10, L = P.lease; o.n += (L.length - o.n) * Math.min(1, dt * 4)
    for (let k = 0; k < B; k++) o.h[k] += ((L[k] || 0) - o.h[k]) * Math.min(1, dt * 4)
    const gap = 1.9 / o.n, w = Math.min(0.3, gap * 0.62) / 2
    for (let i = 0; i < N; i++) {
      const k = (i % Math.max(1, Math.round(o.n))), f = ((i / 10) | 0) % 10, u = o.r[i * 3] * 2 - 1, v = o.r[i * 3 + 1], h = Math.max(0.015, o.h[k]) * 1.35
      const cx = (k + 0.5) * gap - 0.95, vs = Math.round(v * 26) / 26
      const e = o.r[i * 3 + 2] < 0.5 ? -1 : 1
      if (f < 4) setP(o, i, cx + u * w, -0.68 + vs * h, w)
      else if (f < 7) setP(o, i, cx + w * e, -0.68 + vs * h, u * w)
      else setP(o, i, cx + u * w, -0.68 + h, (v * 2 - 1) * w)
      setC(o, i, f >= 7 ? C.lime : mixC(C.deep, C.mint, vs), f >= 7 ? 1 : 0.85)
    }
  },
}

/* ---------- FP&A: el año como relieve; crece con el driver ---------- */
const terrain = {
  size: 1.2, scatter: 70,
  rot: (t) => [0.5, -0.42 + Math.sin(t * 0.22) * 0.14],
  make(N) { return { ...alloc(N), g: 9 } },
  tick(o, t, dt, C, P) {
    const N = o.pos.length / 3, W = Math.round(Math.sqrt(N * 1.9)), H = Math.floor(N / W); o.g += (P.growth - o.g) * Math.min(1, dt * 5)
    const g = o.g / 14
    for (let i = 0; i < N; i++) {
      const u = (i % W) / (W - 1), v = Math.min(H - 1, (i / W) | 0) / (H - 1)
      const season = Math.sin(u * 9 + v * 2.2 + t * 0.55) * 0.1 + Math.sin(u * 4 - v * 5 - t * 0.35) * 0.09
      const y = season + (u * u * 1.15 - 0.22) * g * (0.5 + v * 0.5) - 0.16
      setP(o, i, (u - 0.5) * 2.05, y, (v - 0.5) * 1.35)
      const k = clamp01((y + 0.32) / 0.95)
      const edge = Math.min(1, Math.min(u, 1 - u) * 14, Math.min(v, 1 - v) * 10)
      setC(o, i, k < 0.5 ? mixC(C.deep, C.em, k * 2) : mixC(C.em, C.lime, k * 2 - 1), (0.4 + k * 0.6) * (0.25 + edge * 0.75))
    }
  },
}

/* ---------- Reporting: del grupo a la sociedad, a la cuenta, al apunte ---------- */
const drill = {
  size: 1.15, scatter: 60,
  rot: (t) => [0.3, t * 0.17],
  make(N) { return { ...alloc(N), a: Float32Array.from([1, 0, 0]), r: Float32Array.from({ length: N * 3 }, rng(81)) } },
  tick(o, t, dt, C, P) {
    const N = o.pos.length / 3, Y = [0.82, 0.24, -0.3, -0.8]
    for (let k = 0; k < 3; k++) o.a[k] += ((P.level === k ? 1 : 0) - o.a[k]) * Math.min(1, dt * 4)
    const comp = (k) => { const a = (k / 5) * TAU; return [Math.cos(a) * 0.52, Math.sin(a) * 0.52] }
    const acc = (k, j) => { const c = comp(k), a = (k / 5) * TAU + ((j - 1.5) / 4) * 1.5; return [c[0] + Math.cos(a) * 0.34, c[1] + Math.sin(a) * 0.34] }
    for (let i = 0; i < N; i++) {
      const s = i % 12, n = (i / 12) | 0, r1 = o.r[i * 3], r2 = o.r[i * 3 + 1], r3 = o.r[i * 3 + 2], k = n % 5, j = ((n / 5) | 0) % 4
      const q = fib((r1 * 400) | 0, 400)
      if (s < 1) { const b = 0.13; setP(o, i, q[0] * b, Y[0] + q[1] * b, q[2] * b); setC(o, i, C.lime, 0.7 + o.a[0] * 0.3) }
      else if (s < 3) { const c = comp(k), b = 0.085 + o.a[1] * 0.02; setP(o, i, c[0] + q[0] * b, Y[1] + q[1] * b, c[1] + q[2] * b); setC(o, i, mixC(C.mint, C.lime, o.a[1]), 0.85) }
      else if (s < 5) { const c = acc(k, j), b = 0.045 + o.a[2] * 0.014; setP(o, i, c[0] + q[0] * b, Y[2] + q[1] * b, c[1] + q[2] * b); setC(o, i, mixC(C.em, C.lime, o.a[2]), 0.85) }
      else if (s < 7) { const c = comp(k), u = (r2 + t * 0.12) % 1; setP(o, i, c[0] * u, lerp(Y[0], Y[1], u), c[1] * u); setC(o, i, C.mint, 0.45 + o.a[0] * 0.4) }
      else if (s < 9) { const c = comp(k), d = acc(k, j), u = (r2 + t * 0.12) % 1; setP(o, i, lerp(c[0], d[0], u), lerp(Y[1], Y[2], u), lerp(c[1], d[1], u)); setC(o, i, C.em, 0.4 + o.a[1] * 0.5) }
      else { const d = acc(k, j), u = Math.pow(r2, 0.7), a = r1 * TAU, w = u * 0.13; setP(o, i, d[0] + Math.cos(a) * w, lerp(Y[2], Y[3], u) - r3 * 0.06, d[1] + Math.sin(a) * w); setC(o, i, C.em, 0.3 + o.a[2] * 0.6) }
    }
  },
}

/* ---------- Seguridad: el candado ---------- */
const lock = {
  size: 1.2, scatter: 60,
  rot: (t) => [0.12, Math.sin(t * 0.45) * 0.5],
  make(N, C) {
    const o = alloc(N), r = rng(91), W = 0.56, H = 0.44, D = 0.2
    for (let i = 0; i < N; i++) {
      const s = i % 10
      if (s < 3) { // arco
        const u = r(), a = r() * TAU, tube = 0.075, R = 0.36
        const legs = 0.24, arc = Math.PI * R, T = arc + legs * 2, d = u * T
        let x, y, nx, ny
        if (d < legs) { x = -R; y = d; nx = -1; ny = 0 } else if (d > legs + arc) { x = R; y = T - d; nx = 1; ny = 0 } else { const th = Math.PI - (d - legs) / R; x = Math.cos(th) * R; y = legs + Math.sin(th) * R; nx = Math.cos(th); ny = Math.sin(th) }
        setP(o, i, x + nx * Math.cos(a) * tube, 0.16 + y + ny * Math.cos(a) * tube, Math.sin(a) * tube); setC(o, i, C.mint, 0.9)
      } else { // cuerpo en trama, con la cerradura abierta en lima
        const q = 0.036, sn = (v) => Math.round(v / q) * q, f = s % 7
        const u = sn((r() * 2 - 1) * W), v = sn((r() * 2 - 1) * H), front = f < 5
        let x = u, y = v - 0.3, z = f < 4 ? D : -D
        if (!front) { const side = r() < 0.5 ? -1 : 1; if (f === 5) { x = side * W; z = sn((r() * 2 - 1) * D) } else { y = side * H - 0.3; z = sn((r() * 2 - 1) * D) } }
        const key = z === D && (Math.hypot(u, v - 0.08) < 0.115 || (Math.abs(u) < 0.045 && v < 0.08 && v > -0.2))
        setP(o, i, x, y, key ? z + 0.02 : z); setC(o, i, key ? C.lime : C.em, key ? 1 : z < 0 ? 0.3 : 0.75)
      }
    }
    return o
  },
}

/* ---------- Pie: los datos acaban escribiendo el nombre ---------- */
const word = {
  size: 1.05, wide: true, scatter: 110, flat: true,
  rot: (t) => [Math.sin(t * 0.4) * 0.05, Math.sin(t * 0.31) * 0.09],
  make(N, C) {
    // mismo dibujo que el logo oficial: Space Grotesk 700, cursiva a 12° y corte ascendente
    const o = alloc(N), S = 5, c = document.createElement('canvas'); c.width = 300 * S; c.height = 100 * S
    const g = c.getContext('2d', { willReadFrequently: true }); g.scale(S, S); g.save(); g.transform(1, 0, Math.tan(-12 * Math.PI / 180), 1, 0, 0)
    g.font = "700 62px 'Space Grotesk Variable', 'Space Grotesk', sans-serif"; try { g.letterSpacing = '-0.6px' } catch { /* navegadores antiguos */ }
    g.textAlign = 'center'; g.fillText('ATEBIZ', 150, 70)
    g.globalCompositeOperation = 'destination-out'; g.lineWidth = 5.4; g.beginPath(); g.moveTo(0, 60); g.lineTo(300, 36); g.stroke(); g.restore()
    const d = g.getImageData(0, 0, c.width, c.height).data, cand = []
    let step = 9; const grab = () => { cand.length = 0; for (let y = 0; y < c.height; y += step) for (let x = 0; x < c.width; x += step) if (d[((y | 0) * c.width + (x | 0)) * 4 + 3] > 120) cand.push(x, y) }
    grab(); while (cand.length / 2 < N * 0.92 && step > 1.5) { step *= 0.94; grab() }
    let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0; for (let k = 0; k < cand.length; k += 2) { x0 = Math.min(x0, cand[k]); x1 = Math.max(x1, cand[k]); y0 = Math.min(y0, cand[k + 1]); y1 = Math.max(y1, cand[k + 1]) }
    const M = cand.length / 2, r = rng(99), w = (x1 - x0) / 2, ord = Array.from({ length: M }, (_, i) => i); for (let i = M - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [ord[i], ord[j]] = [ord[j], ord[i]] }
    for (let i = 0; i < N; i++) {
      const k = ord[i % M] * 2, x = (cand[k] - (x0 + x1) / 2) / w, y = -(cand[k + 1] - (y0 + y1) / 2) / w
      setP(o, i, x * 0.9, y * 0.9, 0); setC(o, i, i % 9 === 0 ? C.lime : mixC(C.ink || C.em, C.mint, clamp01(x * 0.5 + 0.5)), i < M ? 0.95 : 0)
    }
    return o
  },
}

export const SHAPES = { dot, cube, river, copies, orbit, modules, layers, database, bars, perimeter, terrain, drill, lock, word }
