import { useEffect, useRef } from 'react'
import { SHAPES, palette } from './shapes.js'
import { field } from './params.js'

/*
  La nube de datos: un único lienzo fijo detrás de toda la página.
  Cada <div data-field="figura"> marca dónde se posa la nube. Al pasar de una marca a la
  siguiente, los mismos puntos viajan y se recolocan. Como el lienzo ocupa la pantalla entera,
  ninguna figura ni ningún resplandor termina en un borde.
*/
const VS = `
attribute vec3 aPA, aPB; attribute vec4 aCA, aCB; attribute vec2 aR;
uniform mat3 uMA, uMB; uniform vec2 uCA, uCB, uRes, uPtr; uniform float uSA, uSB, uMix, uT, uScat, uDotA, uDotB, uPush, uFade, uCalm;
varying vec4 vC;
void main() {
  vec3 a = uMA * aPA, b = uMB * aPB;
  float m = clamp(uMix * 1.7 - aR.x * 0.7, 0.0, 1.0); m = m * m * (3.0 - 2.0 * m);
  vec2 pa = uCA + vec2(a.x, -a.y) * uSA / (1.0 - a.z * 0.16);
  vec2 pb = uCB + vec2(b.x, -b.y) * uSB / (1.0 - b.z * 0.16);
  vec2 p = mix(pa, pb, m);
  float w = sin(m * 3.14159);
  p += w * uScat * (0.35 + aR.y) * vec2(sin(aR.x * 43.0 + uT * 0.8 + p.y * 0.005), cos(aR.y * 39.0 + uT * 0.6 + p.x * 0.005));
  vec2 d = p - uPtr; float f = exp(-dot(d, d) / 9000.0); p += normalize(d + 0.001) * f * uPush;
  float z = mix(a.z, b.z, m);
  gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
  gl_PointSize = mix(uDotA, uDotB, m) * (0.8 + 0.4 * aR.y) * (1.0 + z * 0.3) * (1.0 + f * 0.6);
  vC = mix(aCA, aCB, m);
  vC.a *= (0.62 + 0.38 * clamp(z + 0.5, 0.0, 1.0)) * (1.0 - uCalm * w) * uFade;
}`
const FS = `
precision mediump float; varying vec4 vC;
void main() { float r = length(gl_PointCoord - 0.5); float a = vC.a * (1.0 - smoothstep(0.34, 0.5, r)); a = min(a, 1.0); gl_FragColor = vec4(vC.rgb * a, a); }`
// Resplandor bosque detrás de la figura, con tramado para que no haga bandas
const GVS = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`
const GFS = `
precision highp float; uniform vec2 uC, uRes; uniform float uR, uDpr; uniform vec4 uK;
float h(vec2 v) { return fract(sin(dot(v, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
  float d = length(p - uC) / uR, g = exp(-d * d * 2.4) * uK.a;
  g += (h(gl_FragCoord.xy) - 0.5) / 110.0 * smoothstep(0.0, 0.03, g);
  g = max(g, 0.0); gl_FragColor = vec4(uK.rgb * g, g);
}`

function program(gl, vs, fs) {
  const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s }
  const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p)
  const loc = {}
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; loc[n] = gl.getUniformLocation(p, n) }
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const n = gl.getActiveAttrib(p, i).name; loc[n] = gl.getAttribLocation(p, n) }
  return { p, loc }
}
const mat = (rx, ry) => { const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry); return [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy] }
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2)

export default function Field() {
  const ref = useRef(null)
  useEffect(() => {
    const cv = ref.current, root = document.documentElement
    const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' })
    if (!gl) { root.classList.add('no-gl'); return }
    let pts, glow
    try { pts = program(gl, VS, FS); glow = program(gl, GVS, GFS) } catch { root.classList.add('no-gl'); return }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const small = window.innerWidth < 821
    const N = small ? 4800 : 9600
    const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const rnd = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, rnd); { const a = new Float32Array(N * 2); for (let i = 0; i < a.length; i++) a[i] = Math.random(); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW) }
    gl.enable(gl.BLEND)

    let C, dark, cache = {}
    const theme = () => { dark = root.getAttribute('data-theme') === 'dark'; C = palette(dark); for (const k in cache) { gl.deleteBuffer(cache[k].bp); gl.deleteBuffer(cache[k].bc) } cache = {} }
    theme()
    const get = (name) => {
      if (cache[name]) return cache[name]
      const def = SHAPES[name], o = def.make(N, C)
      if (def.tick) def.tick(o, 0, 0.016, C, field)
      o.def = def; o.bp = gl.createBuffer(); o.bc = gl.createBuffer(); o.fresh = true
      return (cache[name] = o)
    }
    const upload = (o) => {
      const mode = o.def.tick ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW
      gl.bindBuffer(gl.ARRAY_BUFFER, o.bp); gl.bufferData(gl.ARRAY_BUFFER, o.pos, mode)
      gl.bindBuffer(gl.ARRAY_BUFFER, o.bc); gl.bufferData(gl.ARRAY_BUFFER, o.col, mode); o.fresh = false
    }

    let W = 0, H = 0, dpr = 1, marks = [], dotEl = null
    const size = () => {
      W = cv.clientWidth; H = cv.clientHeight; dpr = Math.min(small ? 2 : 1.75, window.devicePixelRatio || 1)
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr)
    }
    const scan = () => { marks = [...document.querySelectorAll('[data-field]')].filter((e) => e.offsetParent !== null); dotEl = document.querySelector('[data-field-dot]') }
    size(); scan()
    const place = (el, def) => {
      const r = el.getBoundingClientRect(), wide = def.wide
      if (wide) def.half = r.height / r.width
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, s: (wide ? r.width : Math.min(r.width, r.height)) / 2, def }
    }

    const ptr = { x: -9999, y: -9999, tx: 0, ty: 0, rx: 0, ry: 0 }
    const move = (e) => { if (e.pointerType === 'touch') return; ptr.x = e.clientX; ptr.y = e.clientY; ptr.tx = e.clientX / W - 0.5; ptr.ty = e.clientY / H - 0.5 }
    const leave = () => { ptr.x = ptr.y = -9999; ptr.tx = ptr.ty = 0 }

    let raf = 0, last = 0, t = 0, intro = reduce ? 1 : 0, push = 0, gx = null, gy = 0, gr = 0, lastScan = 0, started = 0
    const bind = (loc, buf, n) => { if (loc === undefined || loc < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0) }

    const draw = (now) => {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now
      if (!reduce) t += dt
      if (now - lastScan > 700) { scan(); lastScan = now }
      if (!marks.length || !W) return
      // ¿entre qué dos marcas estamos?
      const defs = marks.map((e) => SHAPES[e.dataset.field]), pos = marks.map((e, i) => place(e, defs[i]))
      const a0 = H * 0.2, a1 = H * 0.72
      let i = 0; while (i < marks.length - 1 && pos[i + 1].y <= a0) i++
      let mix = 0, A = i, B = Math.min(i + 1, marks.length - 1)
      if (B !== A) { const span = Math.max(H * 0.4, pos[B].y - pos[A].y - (a1 - a0)); mix = Math.max(0, Math.min(1, (a0 - pos[A].y) / span)) }
      if (reduce) mix = mix > 0.5 ? 1 : 0
      let nA = marks[A].dataset.field, nB = marks[B].dataset.field, pA = pos[A], pB = pos[B]
      // Arranque: todo sale del punto lima del titular
      if (intro < 1 && i === 0 && mix === 0 && dotEl) {
        if (!started) started = now + 650
        intro = Math.min(1, Math.max(0, (now - started) / 2400))
        const r = dotEl.getBoundingClientRect(), s = Math.max(4, r.width * 0.5)
        nB = nA; pB = pA; nA = 'dot'; pA = { x: r.left + r.width / 2, y: r.top + r.height / 2, s, def: SHAPES.dot }; mix = ease(intro)
      } else if (i > 0 || mix > 0) intro = 1

      const oA = get(nA), oB = get(nB)
      for (const o of oA === oB ? [oA] : [oA, oB]) {
        const seen = o === oA ? mix < 1 : mix > 0
        if (o.def.tick && !reduce && seen) { o.def.tick(o, t, dt, C, field); upload(o) } else if (o.def.tick && reduce) { o.def.tick(o, 1, 1, C, field); upload(o) } else if (o.fresh) upload(o)
      }
      ptr.rx += (ptr.ty * 0.22 - ptr.rx) * 0.06; ptr.ry += (ptr.tx * 0.34 - ptr.ry) * 0.06
      const rot = (def) => { const [x, y] = def.rot ? def.rot(t) : [0, 0], k = def.wide ? 0.25 : 1; return mat(x + ptr.rx * k, y + ptr.ry * k) }

      gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
      // resplandor
      const k = ease(mix), tx = pA.x + (pB.x - pA.x) * k, ty = pA.y + (pB.y - pA.y) * k, tr = Math.max(W, H) * 0.62
      if (gx === null) { gx = tx; gy = ty; gr = tr } gx += (tx - gx) * 0.12; gy += (ty - gy) * 0.35; gr += (tr - gr) * 0.1
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(glow.p); bind(glow.loc.p, quad, 2)
      gl.uniform2f(glow.loc.uC, gx, gy); gl.uniform2f(glow.loc.uRes, W, H); gl.uniform1f(glow.loc.uR, gr); gl.uniform1f(glow.loc.uDpr, dpr)
      if (dark) gl.uniform4f(glow.loc.uK, 0.043, 0.235, 0.172, 0.95); else gl.uniform4f(glow.loc.uK, 0.071, 0.725, 0.541, 0.17)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      // puntos
      push += ((ptr.x > -999 ? 30 : 0) - push) * 0.1
      const L = pts.loc, unit = Math.sqrt(9600 / N) * (small ? 1.7 : 2.35) * dpr
      const dotOf = (p) => unit * p.def.size * Math.max(0.62, Math.min(1.35, (p.def.wide ? W / 1500 : p.s / 270)))
      gl.useProgram(pts.p)
      bind(L.aPA, oA.bp, 3); bind(L.aCA, oA.bc, 4); bind(L.aPB, oB.bp, 3); bind(L.aCB, oB.bc, 4); bind(L.aR, rnd, 2)
      gl.uniformMatrix3fv(L.uMA, false, rot(oA.def)); gl.uniformMatrix3fv(L.uMB, false, rot(oB.def))
      gl.uniform2f(L.uCA, pA.x, pA.y); gl.uniform2f(L.uCB, pB.x, pB.y); gl.uniform2f(L.uRes, W, H); gl.uniform2f(L.uPtr, ptr.x, ptr.y)
      gl.uniform1f(L.uSA, pA.s); gl.uniform1f(L.uSB, pB.s); gl.uniform1f(L.uMix, mix); gl.uniform1f(L.uT, t); gl.uniform1f(L.uScat, nA === 'dot' ? 150 : (oA.def.scatter + oB.def.scatter) * (small ? 0.5 : 1))
      gl.uniform1f(L.uDotA, dotOf(pA)); gl.uniform1f(L.uDotB, dotOf(pB)); gl.uniform1f(L.uPush, push); gl.uniform1f(L.uFade, dark ? 1 : 1.25); gl.uniform1f(L.uCalm, nA === 'dot' ? 0 : 0.72)
      gl.drawArrays(gl.POINTS, 0, N)
    }
    const loop = (now) => { raf = requestAnimationFrame(loop); draw(now) }
    const once = () => { if (reduce) requestAnimationFrame(draw) }
    const start = () => { if (reduce) { requestAnimationFrame(draw); setTimeout(once, 600) } else raf = requestAnimationFrame(loop) }

    const mo = new MutationObserver(() => { theme(); once() }); mo.observe(root, { attributes: true, attributeFilter: ['data-theme'] })
    const ro = new ResizeObserver(() => { size(); once() }); ro.observe(cv)
    const lost = (e) => { e.preventDefault(); cancelAnimationFrame(raf); root.classList.add('no-gl') }
    cv.addEventListener('webglcontextlost', lost)
    window.addEventListener('pointermove', move, { passive: true }); root.addEventListener('pointerleave', leave)
    if (reduce) window.addEventListener('scroll', once, { passive: true })
    // la palabra del pie se dibuja con la tipografía de marca: hay que tenerla cargada
    let alive = true
    Promise.race([document.fonts?.load("700 62px 'Space Grotesk Variable'") ?? null, new Promise((r) => setTimeout(r, 900))]).finally(() => { if (alive) start() })
    return () => { alive = false; cancelAnimationFrame(raf); mo.disconnect(); ro.disconnect(); cv.removeEventListener('webglcontextlost', lost); window.removeEventListener('pointermove', move); root.removeEventListener('pointerleave', leave); window.removeEventListener('scroll', once) }
  }, [])
  return <canvas className="field" ref={ref} aria-hidden="true" />
}

/* Marca dónde se posa la nube */
export function Stage({ shape, className = '', children }) {
  return <div className={`stage ${className}`} data-field={shape} aria-hidden={children ? undefined : 'true'}>{children}</div>
}
