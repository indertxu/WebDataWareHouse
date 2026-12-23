import { useEffect, useRef, useState } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'

/*
  El corte ascendente del logo, hecho animación: el titular llega partido en dos por una
  diagonal y las mitades encajan. Al terminar queda el texto normal, sin máscaras, así que
  ninguna letra se recorta.
*/
const ease = [0.2, 0.9, 0.2, 1]
const TOP = 'polygon(-12% -60%, 112% -60%, 112% 36%, -12% 64%)'
const BOT = 'polygon(-12% 64%, 112% 36%, 112% 160%, -12% 160%)'

export default function Cut({ as = 'h2', className = '', label, children, delay = 0, now = false, shift = 9 }) {
  const Tag = as
  const ref = useRef(null)
  const seen = useInView(ref, { once: true, margin: '0px 0px -14% 0px' })
  const reduce = useReducedMotion()
  const go = now || seen
  const [done, setDone] = useState(false)
  useEffect(() => { setDone(false) }, [label])
  useEffect(() => {
    if (!go || reduce) return
    const id = setTimeout(() => setDone(true), (delay + 1.25) * 1000)
    return () => clearTimeout(id)
  }, [go, reduce, delay, label])
  const joined = reduce || done
  const half = (clip, dir) => (
    <motion.span className="cut-half" aria-hidden="true" style={{ clipPath: clip }}
      initial={{ x: `${dir * shift}%`, y: `${dir * -shift * 0.16}%`, opacity: 0 }}
      animate={go ? { x: '0%', y: '0%', opacity: 1 } : undefined}
      transition={{ x: { duration: 1.15, ease, delay }, y: { duration: 1.15, ease, delay }, opacity: { duration: 0.35, delay } }}>{children}</motion.span>
  )
  return (
    <Tag ref={ref} className={`cut ${className}`} aria-label={label}>
      <span className="cut-base" style={{ opacity: joined ? 1 : 0 }}>{children}</span>
      {!joined && (
        <>
          {half(TOP, -1)}{half(BOT, 1)}
          <svg className="cut-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <motion.line x1="-12" y1="64" vectorEffect="non-scaling-stroke"
              initial={{ x2: -12, y2: 64, opacity: 0 }} animate={go ? { x2: [-12, 112, 112], y2: [64, 36, 36], opacity: [1, 1, 0] } : undefined}
              transition={{ duration: 1.1, times: [0, 0.55, 1], delay, ease: 'easeOut' }} />
          </svg>
        </>
      )}
    </Tag>
  )
}
