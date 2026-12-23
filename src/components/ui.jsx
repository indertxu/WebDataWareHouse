import { Fragment, useEffect, useRef, useState } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'

/* ---------- Icons (trazos tipo lucide, 24x24) ---------- */
const P = {
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  down: <path d="M12 5v14M6 13l6 6 6-6" />,
  check: <path d="M20 6 9 17l-5-5" />,
  alert: <><path d="M12 8v5" /><path d="M12 16.5v.01" /><circle cx="12" cy="12" r="9" /></>,
  moon: <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  globe: <><circle cx="12" cy="12" r="10" /><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20" /></>,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  x: <path d="M18 6 6 18M6 6l12 12" />,
  left: <path d="M15 18l-6-6 6-6" />,
  right: <path d="M9 18l6-6-6-6" />,
  chevron: <path d="M6 9l6 6 6-6" />,
  eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
  key: <><circle cx="7.5" cy="15.5" r="4.5" /><path d="M10.7 12.3 21 2M17 6l3 3M14 9l2.5 2.5" /></>,
  shield: <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /><path d="m9 12 2 2 4-4" /></>,
  history: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></>,
  trace: <><circle cx="6" cy="6" r="2.5" /><circle cx="18" cy="18" r="2.5" /><path d="M8.5 6H14a4 4 0 0 1 0 8h-4a4 4 0 0 0 0 8h5.5" /></>,
  cloud: <path d="M17.5 19a4.5 4.5 0 1 0-1.4-8.8A6 6 0 0 0 4.4 12.6 3.5 3.5 0 0 0 6 19h11.5Z" />,
  sparkles: <><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z" /><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z" /></>,
  send: <path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z" />,
  pause: <path d="M8 5v14M16 5v14" />,
  play: <path d="M7 4l13 8-13 8V4Z" />,
  db: <><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  doc: <><path d="M6 2.5h9l4 4V20a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V4a1.5 1.5 0 0 1 1-1.5Z" /><path d="M14.5 2.5V7H19M8.5 12h7M8.5 15.5h7M8.5 19h4" /></>,
  layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 13 9 5 9-5" /></>,
  chart: <><path d="M3 3v18h18" /><path d="m7 15 4-4 3 3 5-6" /></>,
  lock: <><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  link: <><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" /><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" /></>,
}

export function Icon({ name, size = 18, stroke = 2, className, style }) {
  return (
    <svg className={className} style={style} width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {P[name]}
    </svg>
  )
}

/* ---------- Buttons ---------- */
export function Button({ children, variant = 'primary', arrow, href, onClick, type = 'button', className = '', ...rest }) {
  const cls = `btn btn-${variant} ${className}`
  const inner = (
    <>
      <span className="btn-shine" aria-hidden="true" />
      <span className="btn-label">{children}</span>
      {arrow && <Icon name={arrow === true ? 'arrow' : arrow} size={16} className="btn-arrow" />}
    </>
  )
  if (href) return <a className={cls} href={href} onClick={onClick} {...rest}>{inner}</a>
  return <button type={type} className={cls} onClick={onClick} {...rest}>{inner}</button>
}

/* ---------- Section head: etiqueta → título → entradilla, en orden ---------- */
const ease = [0.16, 1, 0.3, 1]
export function SectionHead({ kicker, title, sub, align = 'left', dark = false, num, big = false }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '0px 0px -12% 0px' })
  const reduce = useReducedMotion()
  const v = (delay) => ({
    initial: reduce ? false : { opacity: 0, y: 22, filter: 'blur(6px)' },
    animate: inView ? { opacity: 1, y: 0, filter: 'blur(0px)' } : undefined,
    transition: { duration: 0.75, ease, delay },
  })
  const words = typeof title === 'string' ? title.split(' ') : null
  return (
    <div ref={ref} className={`shead shead-${align} ${dark ? 'on-dark' : ''} ${big && num ? 'has-num' : ''}`}>
      {big && num && (
        <motion.span className="ch-num" aria-hidden="true"
          initial={reduce ? false : { opacity: 0, x: -40 }} animate={inView ? { opacity: 1, x: 0 } : undefined}
          transition={{ duration: 1.2, ease }}>{num}</motion.span>
      )}
      {kicker && <motion.p className="kicker" {...v(0)}>{num && <span className="k-num">{num}</span>}{kicker}</motion.p>}
      {words ? (
        <h2 className="h2" aria-label={title}>
          {words.map((w, i) => (
            <Fragment key={i}>
              <span className="w" aria-hidden="true">
                <motion.span className="w-in"
                  initial={reduce ? false : { y: '108%', rotate: 4 }}
                  animate={inView ? { y: '0%', rotate: 0 } : undefined}
                  transition={{ duration: 0.9, ease, delay: 0.08 + i * 0.045 }}>{w}</motion.span>
              </span>{i < words.length - 1 ? ' ' : ''}
            </Fragment>
          ))}
        </h2>
      ) : <motion.h2 className="h2" {...v(0.09)}>{title}</motion.h2>}
      {sub && <motion.p className="lead" {...v(0.12 + (words ? words.length * 0.045 : 0.1))}>{sub}</motion.p>}
    </div>
  )
}

/* ---------- Reveal: para bloques que entran después del título ---------- */
export function Reveal({ children, delay = 0, y = 26, tilt = false, className, as = 'div', ...rest }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '0px 0px -10% 0px' })
  const reduce = useReducedMotion()
  const M = motion[as]
  const from = tilt ? { opacity: 0, y: 70, rotateX: 16, scale: 0.96, transformPerspective: 1400 } : { opacity: 0, y }
  const to = tilt ? { opacity: 1, y: 0, rotateX: 0, scale: 1, transformPerspective: 1400 } : { opacity: 1, y: 0 }
  return (
    <M ref={ref} className={className}
      initial={reduce ? false : from}
      animate={inView ? to : undefined}
      transition={{ duration: tilt ? 1.1 : 0.8, ease, delay }} {...rest}>
      {children}
    </M>
  )
}

/* ---------- Texto que se escribe solo ---------- */
export function useTyped(text, start, { speed = 18, step = 2, delay = 0 } = {}) {
  const reduce = useReducedMotion()
  const [n, setN] = useState(reduce ? text.length : 0)
  useEffect(() => {
    if (!start) return
    if (reduce) { setN(text.length); return }
    setN(0)
    let id
    const t0 = setTimeout(() => {
      id = setInterval(() => setN((x) => { if (x >= text.length) { clearInterval(id); return x } return Math.min(text.length, x + step) }), speed)
    }, delay)
    return () => { clearTimeout(t0); clearInterval(id) }
  }, [start, text, speed, step, delay, reduce])
  return [text.slice(0, n), n >= text.length]
}

/* ---------- Brillo que sigue al ratón sobre los paneles oscuros ---------- */
export function usePanelGlow() {
  useEffect(() => {
    if (window.matchMedia('(hover: none)').matches) return
    let last = null
    const onMove = (e) => {
      const el = e.target.closest && e.target.closest('.panel')
      if (last && last !== el) last.classList.remove('is-glow')
      last = el
      if (!el) return
      const r = el.getBoundingClientRect()
      const z = r.width / (el.offsetWidth || r.width) // zoom del bloque, si lo hay
      el.style.setProperty('--mx', `${(e.clientX - r.left) / z}px`)
      el.style.setProperty('--my', `${(e.clientY - r.top) / z}px`)
      el.classList.add('is-glow')
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])
}

/* ---------- Contador con desaceleración cuártica ---------- */
export function useCountUp(target, { start = false, duration = 1800, delay = 0, decimals = 0 } = {}) {
  const reduce = useReducedMotion()
  const [val, setVal] = useState(reduce ? target : 0)
  useEffect(() => {
    if (!start) return
    if (reduce) { setVal(target); return }
    let raf, t0
    const timer = setTimeout(() => {
      const tick = (t) => {
        if (!t0) t0 = t
        const p = Math.min(1, (t - t0) / duration)
        const e = 1 - Math.pow(1 - p, 4)
        setVal(target * e)
        if (p < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }, delay)
    return () => { clearTimeout(timer); cancelAnimationFrame(raf) }
  }, [start, target, duration, delay, reduce])
  return decimals ? Number(val.toFixed(decimals)) : Math.round(val)
}

export function fmt(n, lang, decimals = 0) {
  return new Intl.NumberFormat(lang === 'es' ? 'es-ES' : 'en-GB', {
    minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: true,
  }).format(n)
}
