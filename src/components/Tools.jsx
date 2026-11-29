import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView } from 'framer-motion'
import { Icon, Reveal, SectionHead } from './ui.jsx'
import { useLang } from '../i18n.jsx'
import { REPORTING_URL } from '../config.js'
import { GhostCursor, TypedQuery, useGhostScript } from './Fx.jsx'

/* Repite fn cada ms mientras active sea true */
function useAuto(active, ms, fn) {
  useEffect(() => {
    if (!active) return
    const id = setInterval(fn, ms)
    return () => clearInterval(id)
  }, [active, ms]) // eslint-disable-line
}

const ease = [0.16, 1, 0.3, 1]
const spring = { type: 'spring', stiffness: 380, damping: 32 }

export function Soon({ children }) {
  const { t } = useLang()
  return <span className="soon">{children || t.soon}</span>
}

function Checks({ items, cols = 1 }) {
  return (
    <ul className={`tl-checks cols-${cols}`}>
      {items.map((x, i) => (
        <Reveal as="li" key={x} delay={0.04 * i}>
          <Icon name="check" size={15} stroke={2.6} /> <span>{x}</span>
        </Reveal>
      ))}
    </ul>
  )
}


/* =========================================================
   Repositorio: quién accede a qué
   ========================================================= */
export function Repository() {
  const { t } = useLang()
  const c = t.repo
  const [aud, setAud] = useState('you')
  const [touched, setTouched] = useState(false)
  const panel = useRef(null)
  const inView = useInView(panel, { amount: 0.4 })
  const seen = useInView(panel, { once: true, amount: 0.4 })
  const keys = c.audiences.map((x) => x.key)
  useAuto(inView && !touched, 3600, () => setAud((k) => keys[(keys.indexOf(k) + 1) % keys.length]))
  const a = c.audiences.find((x) => x.key === aud)
  return (
    <section className="section repo" id="repositorio">
      <div className="wrap">
        <SectionHead num="01" kicker={c.kicker} title={c.title} sub={c.sub} />
        <div className="repo-grid tool-body">
        <div>
          <p className="repo-who">{c.who}</p>
          <div className="repo-auds" role="radiogroup" aria-label={c.who}>
            {c.audiences.map((x) => {
              const on = x.key === aud
              return (
                <button key={x.key} role="radio" aria-checked={on} className={`repo-aud ${on ? 'is-on' : ''}`} onClick={() => { setTouched(true); setAud(x.key) }}>
                  {on && <motion.span layoutId="repo-aud-bg" className="repo-aud-bg" transition={spring} />}
                  <span className="repo-aud-ico"><Icon name={x.key === 'you' ? 'user' : x.key === 'team' ? 'users' : 'link'} size={17} /></span>
                  <span className="repo-aud-txt">
                    <b>{x.name} {x.soon && <Soon />}</b>
                    <span>{x.text}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <Reveal tilt className="panel repo-panel" delay={0.1}>
          <div ref={panel}>
          <TypedQuery start={seen} />
          <div className="repo-head">
            <span className="repo-cat"><Icon name="db" size={15} /> {c.catalog}</span>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={aud} className="chip chip-ok" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
                <Icon name="link" size={12} /> {a.via}
              </motion.span>
            </AnimatePresence>
          </div>
          <div className="repo-table">
            <div className="repo-tr repo-th">{c.cols.map((h) => <span key={h}>{h}</span>)}</div>
            {c.tables.map(([name, desc, rows, who], i) => {
              const open = who.includes(aud)
              return (
                <motion.div key={name} className={`repo-tr ${open ? '' : 'is-locked'}`} layout
                  initial={{ opacity: 0, x: -12 }} animate={seen ? { opacity: open ? 1 : 0.42, x: 0 } : {}} transition={{ duration: 0.45, delay: seen ? i * 0.06 : 0 }}>
                  {open && <motion.span key={aud} className="repo-sweep" initial={{ x: '-100%' }} animate={{ x: '120%' }} transition={{ duration: 0.9, delay: i * 0.06, ease }} />}
                  <span className="repo-name">{open ? <Icon name="check" size={13} stroke={2.6} /> : <Icon name="lock" size={13} />} {name}</span>
                  <span className="repo-desc">{desc}</span>
                  <span className="repo-rows">{open ? rows : c.locked}</span>
                </motion.div>
              )
            })}
          </div>
          {a.soon && <p className="repo-soon"><Soon /> {a.via}</p>}
          </div>
        </Reveal>
        </div>
      </div>
    </section>
  )
}

/* =========================================================
   Reporting: del KPI al apunte
   ========================================================= */
const R_COMP = [['Norvia Iberia', 25.8], ['Norvia UK', 18.4], ['Norvia México', 11.2], ['Norvia Retail', 7.9], ['Norvia Inc.', 4.6]]
const R_ACC = [['7050000 · Ventas de producto', 0.58], ['7051000 · Servicios', 0.24], ['7052000 · Licencias', 0.12], ['7590000 · Otros ingresos', 0.06]]
const R_ENT = [['14/10', 'FV-26-0184223', 'Grupo Pradera SL', 12500], ['15/10', 'FV-26-0184318', 'Talleres Vega SA', 48230], ['17/10', 'FV-26-0184402', 'Distribuciones Mar', 9870], ['21/10', 'FV-26-0184577', 'Norvia UK (IC)', 124000], ['24/10', 'FV-26-0184610', 'Hotel Alba', 3415]]

export function Reporting() {
  const { t, lang } = useLang()
  const c = t.report
  const [path, setPath] = useState([]) // [companyIdx, accountIdx]
  const [touched, setTouched] = useState(false)
  const panel = useRef(null)
  const inView = useInView(panel, { amount: 0.5 })
  const [ghost, click] = useGhostScript(panel, inView && !touched, [
    ['.rp-bars li:nth-child(1) button', () => setPath([0]), 1700],
    ['.rp-bars li:nth-child(1) button', () => setPath([0, 0]), 2600],
    ['.rp-crumbs button:first-child', () => setPath([]), 1600],
    ['.rp-bars li:nth-child(2) button', () => setPath([1]), 2200],
    ['.rp-crumbs button:first-child', () => setPath([]), 1400],
  ])
  const nf = (n, d = 1) => new Intl.NumberFormat(lang === 'es' ? 'es-ES' : 'en-GB', { minimumFractionDigits: d, maximumFractionDigits: d }).format(n)
  const money = (n) => (lang === 'es' ? `${nf(n)} M €` : `€${nf(n)}M`)
  const level = path.length
  const total = R_COMP.reduce((a, [, v]) => a + v, 0)
  let rows, title, value
  if (level === 0) { rows = R_COMP.map(([n, v]) => [n, v]); title = c.start; value = total }
  else if (level === 1) { const [n, v] = R_COMP[path[0]]; rows = R_ACC.map(([a, s]) => [a, v * s]); title = n; value = v }
  else { const v = R_COMP[path[0]][1] * R_ACC[path[1]][1]; title = R_ACC[path[1]][0]; value = v; rows = null }
  const max = rows ? Math.max(...rows.map((r) => r[1])) : 1
  const crumbs = [c.levels[0], level > 0 && R_COMP[path[0]][0], level > 1 && R_ACC[path[1]][0].split(' · ')[0]].filter(Boolean)

  return (
    <section className="section report" id="reporting">
      <div className="wrap">
        <SectionHead num="02" big kicker={c.kicker} title={c.title} sub={c.sub} />
        <div className="report-grid tool-body">
        <Reveal tilt className="panel report-panel">
          <div className="rp-in" ref={panel} onPointerDown={() => setTouched(true)}>
          <div className="rp-top">
            <div className="rp-crumbs">
              {crumbs.map((x, i) => (
                <button key={x} className={i === crumbs.length - 1 ? 'is-cur' : ''} onClick={() => setPath(path.slice(0, i))} disabled={i === crumbs.length - 1}>{x}</button>
              ))}
            </div>
            <span className="chip">{c.levels[Math.min(level + 1, 3)]}</span>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={path.join('-') || 'root'} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.35, ease }}>
              <p className="rp-title">{title}</p>
              <p className="rp-value">{money(value)}</p>
              {rows ? (
                <ul className="rp-bars">
                  {rows.map(([n, v], i) => (
                    <li key={n}>
                      <button onClick={() => setPath([...path, i])}>
                        <span className="rp-n">{n}</span>
                        <span className="rp-track"><motion.span style={{ originX: 0 }} initial={{ scaleX: 0 }} animate={{ scaleX: v / max }} transition={{ duration: 0.6, delay: 0.05 * i, ease }} /></span>
                        <span className="rp-v">{money(v)}</span>
                        <Icon name="right" size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="rp-entries">
                  {R_ENT.map(([d, doc, who, amt], i) => (
                    <motion.div key={doc} className="rp-entry" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }}>
                      <span>{d}</span><span className="rp-doc">{doc}</span><span>{who}</span>
                      <b>{new Intl.NumberFormat(lang === 'es' ? 'es-ES' : 'en-GB', { minimumFractionDigits: 2 }).format(amt)}</b>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
          <p className="rp-hint">{level < 2 ? c.hint : <button onClick={() => setPath(path.slice(0, -1))}>← {c.back}</button>}</p>
          <AnimatePresence>{!touched && <GhostCursor pos={ghost} click={click} />}</AnimatePresence>
          </div>
        </Reveal>
        <div className="tool-aside">
          <Checks items={c.features.slice(0, 3)} />
          <a className="link-arrow rp-link" href={REPORTING_URL} target="_blank" rel="noreferrer">{c.link} <Icon name="arrow" size={15} /></a>
        </div>
        </div>
      </div>
    </section>
  )
}



