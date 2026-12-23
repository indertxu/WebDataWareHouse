import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { Icon, Reveal, SectionHead } from './ui.jsx'
import { useLang } from '../i18n.jsx'
import { useMedia } from './Hero.jsx'
import { Stage } from '../field/Field.jsx'
import { field } from '../field/params.js'
import { getLenis } from '../scroll.js'

const ease = [0.16, 1, 0.3, 1]
function Record({ step, title }) {
  return (
    <div className="panel record">
      <div className="record-head">
        <span className={`metal-dot m-${step.key}`} />
        <span className="record-title">{title}</span>
        <span className="chip">{step.name}</span>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.dl key={step.key} className="record-rows"
          initial={{ opacity: 0, y: 16, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -12, filter: 'blur(6px)' }} transition={{ duration: 0.45, ease }}>
          {step.record.map(([k, v, hi], i) => (
            <motion.div key={k} className={`rr ${hi ? 'is-hi' : ''}`}
              initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 + i * 0.045, duration: 0.4 }}>
              <dt>{k}</dt><dd>{v}</dd>
            </motion.div>
          ))}
        </motion.dl>
      </AnimatePresence>
      <div className={`record-foot m-${step.key}`}>
        <Icon name="check" size={14} stroke={2.6} /> {step.foot}
      </div>
    </div>
  )
}

export default function Layers() {
  const { t } = useLang()
  const c = t.layers
  const desktop = useMedia('(min-width: 1000px)')
  const reduce = useReducedMotion()
  const outer = useRef(null)
  const [active, setActive] = useState(0)
  const { scrollYProgress } = useScroll({ target: outer, offset: ['start start', 'end end'] })
  const bar = useTransform(scrollYProgress, [0.05, 0.95], [0, 1])
  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    setActive(Math.max(0, Math.min(2, Math.floor(v * 3))))
  })

  useEffect(() => { field.layer = desktop ? active : 2 }, [active, desktop])

  const goTo = (i) => {
    const el = outer.current
    if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY
    const span = el.offsetHeight - window.innerHeight
    const y = top + span * ((i + 0.5) / 3)
    const l = getLenis()
    if (l) l.scrollTo(y, { duration: 1.1 })
    else window.scrollTo({ top: y, behavior: 'smooth' })
  }

  if (!desktop || reduce) {
    return (
      <section className="section layers layers-flat" id="data-warehouse">
        <div className="wrap">
          <SectionHead kicker={c.kicker} title={c.title} sub={c.sub} />
          <Stage shape="layers" />
          <div className="lf-list">
            {c.steps.map((s, i) => (
              <Reveal key={s.key} className="lf-item">
                <div className="lf-text">
                  <span className={`metal-chip m-${s.key}`}>{s.name}</span>
                  <h3 className="h3">{s.title}</h3>
                  <p>{s.text}</p>
                </div>
                <Record step={s} title={c.recordTitle} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="layers" id="data-warehouse" ref={outer}>
      <div className="layers-sticky">
        <div className="wrap layers-grid">
          <div className="layers-left">
            <SectionHead kicker={c.kicker} title={c.title} sub={c.sub} />
            <ol className="ly-steps">
              <span className="ly-track" aria-hidden="true"><motion.span style={{ scaleY: bar }} /></span>
              {c.steps.map((s, i) => (
                <li key={s.key} className={active === i ? 'is-active' : ''}>
                  <button onClick={() => goTo(i)}>
                    <span className={`ly-num m-${s.key}`}>0{i + 1}</span>
                    <span className="ly-body">
                      <span className="ly-name">{s.name} <em>{s.title}</em></span>
                      <span className="ly-text">{s.text}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
          <div className="layers-right">
            <Stage shape="layers" />
            <Record step={c.steps[active]} title={c.recordTitle} />
          </div>
        </div>
      </div>
    </section>
  )
}
