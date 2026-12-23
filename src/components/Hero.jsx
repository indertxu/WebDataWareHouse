import { useEffect, useRef, useState } from 'react'
import { motion, useInView, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { Button, Icon } from './ui.jsx'
import FlowDiagram from './FlowDiagram.jsx'
import Cut from './Cut.jsx'
import { Stage } from '../field/Field.jsx'
import { useLang } from '../i18n.jsx'
import { onAnchor } from '../scroll.js'

const ease = [0.16, 1, 0.3, 1]

export function useMedia(q) {
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches)
  useEffect(() => {
    const mq = window.matchMedia(q)
    const on = () => setM(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [q])
  return m
}

export default function Hero() {
  const { t, lang } = useLang()
  const h = t.hero
  const p = h.panel
  const reduce = useReducedMotion()
  const mobile = useMedia('(max-width: 820px)')
  const stage = useRef(null)
  const panelRef = useRef(null)
  const inView = useInView(panelRef, { once: true, amount: 0.25 })
  const { scrollYProgress } = useScroll({ target: stage, offset: ['start end', 'start 18%'] })
  const flat = reduce || mobile
  const rotateX = useTransform(scrollYProgress, [0, 1], flat ? [0, 0] : [34, 0])
  const scale = useTransform(scrollYProgress, [0, 1], flat ? [1, 1] : [0.86, 1])

  const fade = (d) => ({
    initial: reduce ? false : { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.9, ease, delay: d },
  })
  const l2 = h.rotate[0].replace(/\.$/, '')

  return (
    <section className="hero" id="top">
      <div className="wrap hero-first">
        <Stage shape="cube" className="hero-figure" />
        <div className="hero-copy">
          <Cut as="h1" className="h1" label={`${h.title1} ${h.rotate[0]}`} now delay={0.15} shift={6}>
            <span className="hl">{h.title1}</span>
            <span className="hl">{l2}<i className="hero-dot" data-field-dot /></span>
          </Cut>
          <div className="hero-row">
            <motion.p className="hero-sub" {...fade(1.1)}>{h.sub}</motion.p>
            <motion.div className="hero-buttons" {...fade(1.25)}>
              <Button href="#demo" onClick={onAnchor} arrow>{h.primary}</Button>
              <Button href="#plataforma" onClick={onAnchor} variant="ghost" arrow="down">{h.secondary}</Button>
            </motion.div>
          </div>
        </div>
      </div>

      <div className="hero-stage" ref={stage}>
        <Stage shape="river" className="bleed" />
        <div className="wrap">
        <motion.div className="hero-panel-tilt" style={{ rotateX, scale }}>
          <div ref={panelRef} className="panel hero-panel">
            <div className="hp-top">
              <div className="hp-crumb">
                <span>{p.crumb[0]}</span><span className="sep">/</span><span>{p.crumb[1]}</span>
                <span className="hp-title">{p.title}</span>
              </div>
              <div className="hp-chips">
                <span className="chip">{p.period}</span>
                <span className="chip hide-sm">{p.companies}</span>
                <span className="chip chip-live"><i />{p.live}</span>
              </div>
            </div>
            <div className="hp-body">
              <FlowDiagram start={inView} mode={mobile ? 'v' : 'h'} p={p} lang={lang} key={mobile ? 'v' : 'h'} />
            </div>
            <div className="hp-foot">
              {p.checks.map((c, i) => (
                <motion.span className="chip chip-ok" key={c}
                  initial={reduce ? false : { opacity: 0, y: 8 }} animate={inView ? { opacity: 1, y: 0 } : {}}
                  transition={{ delay: 5.4 + i * 0.15, duration: 0.5, ease }}>
                  <Icon name="check" size={13} stroke={2.6} /> {c}
                </motion.span>
              ))}
            </div>
          </div>
        </motion.div>
        </div>
      </div>
    </section>
  )
}
