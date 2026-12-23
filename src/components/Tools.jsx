import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, animate, motion, useInView, useReducedMotion, useSpring, useTransform } from 'framer-motion'
import { Icon, Opener, Reveal } from './ui.jsx'
import { field } from '../field/params.js'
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
      <Opener shape="database" flip kicker={c.kicker} title={c.title} sub={c.sub} />
      <div className="wrap">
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
   IFRS: NIIF 16 contrato a contrato (cálculo real)
   ========================================================= */
// Pasivo = valor actual de las cuotas (pagos a mes vencido); derecho de uso = pasivo, amortizado lineal.
function leaseCalc(l) {
  const r = l.rate / 100 / 12, n = l.months
  const L = (l.pay * (1 - Math.pow(1 + r, -n))) / r
  const liab = [L]
  let b = L
  for (let t = 1; t <= n; t++) { b = b * (1 + r) - l.pay; liab.push(Math.max(b, 0)) }
  const dep = L / n
  // Gasto anual NIIF 16 (intereses + amortización) frente al alquiler local
  const years = Array.from({ length: Math.ceil(n / 12) }, (_, y) => {
    let int = 0, m = 0
    for (let t = y * 12 + 1; t <= Math.min(n, y * 12 + 12); t++) { int += liab[t - 1] * r; m++ }
    return { ifrs: int + dep * m, rent: l.pay * m }
  })
  return { L, n, liab, interest: L * r, dep, years }
}
const IW = 420, IH = 150

export function Ifrs() {
  const { t, lang } = useLang()
  const c = t.ifrs
  const [tab, setTab] = useState('16')
  const [sel, setSel] = useState(0)
  const [touched, setTouched] = useState(false)
  const box = useRef(null)
  const inView = useInView(box, { amount: 0.35 })
  useAuto(inView && !touched && tab === '16', 4200, () => setSel((k) => (k + 1) % c.leases.length))
  const l = c.leases[sel]
  const k = useMemo(() => leaseCalc(l), [l])
  const loc = lang === 'es' ? 'es-ES' : 'en-GB'
  const money = (v, sign) => new Intl.NumberFormat(loc, { style: 'currency', currency: l.cur, maximumFractionDigits: 0, useGrouping: 'always', signDisplay: sign ? 'exceptZero' : 'auto' }).format(v)
  const pct = (v) => new Intl.NumberFormat(loc, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(v) + ' %'
  const Y = k.years.length, gw = IW / Y, bw = Math.min(22, gw * 0.3)
  const top = Math.max(...k.years.map((v) => Math.max(v.ifrs, v.rent))) * 1.08
  const bh = (v) => (v / top) * IH
  const effect1 = k.years[0].rent - k.years[0].ifrs
  const entries = [k.L, k.interest, -l.pay, k.dep, -l.pay]
  const pick = (i) => { setTouched(true); setSel(i) }
  useEffect(() => { field.lease = k.years.map((_, y) => k.liab[y * 12] / k.L) }, [k])

  return (
    <section className="section ifrs" id="ifrs">
      <Opener shape="bars" kicker={c.kicker} title={c.title} sub={c.sub} />
      <div className="wrap">
        <div className="ifrs-grid tool-body">
          <Reveal tilt className="panel ifrs-panel">
            <div ref={box}>
              <div className="seg seg-dark ifrs-tabs" role="tablist">
                {c.tabs.map(([key, name, state]) => (
                  <button key={key} role="tab" aria-selected={tab === key} className={`seg-btn ${tab === key ? 'is-on' : ''}`} onClick={() => { setTouched(true); setTab(key) }}>
                    {tab === key && <motion.span layoutId="ifrs-tab" className="seg-pill is-after" transition={spring} />}
                    <span>{name} <em className={key === '16' ? 'is-live' : ''}>{state}</em></span>
                  </button>
                ))}
              </div>
              <AnimatePresence mode="wait" initial={false}>
                {tab === '16' ? (
                  <motion.div key="16" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                    <div className="ifrs-leases">
                      {c.leases.map((x2, i) => (
                        <button key={x2.key} className={`if-lease ${i === sel ? 'is-on' : ''}`} onClick={() => pick(i)}>
                          <b>{x2.name}</b><span>{x2.co}</span>
                        </button>
                      ))}
                    </div>
                    <div className="ifrs-main">
                      <div className="ifrs-figs">
                        <div className="if-terms">
                          <span><i>{c.labels.payment}</i><b>{money(l.pay)}</b></span>
                          <span><i>{c.labels.term}</i><b>{l.months} {c.labels.months}</b></span>
                          <span><i>{c.labels.rate}</i><b>{pct(l.rate)}</b></span>
                        </div>
                        <div className="if-big"><span>{c.labels.liability}</span><b>{money(k.L)}</b></div>
                        <div className="if-big"><span>{c.labels.effect}</span><b className={effect1 < 0 ? 'is-neg' : ''}>{money(effect1, true)}</b></div>
                      </div>
                      <div className="ifrs-chart">
                        <p className="if-k">{c.labels.chart}</p>
                        <div className="pf-legend"><span><i className="l-ifrs" />{c.labels.ifrsCost}</span><span><i className="l-rent" />{c.labels.rent}</span></div>
                        <svg viewBox={`0 0 ${IW} ${IH + 18}`} aria-hidden="true">
                          {[0.25, 0.5, 0.75].map((g) => <line key={g} x1="0" x2={IW} y1={IH * g} y2={IH * g} className="pf-gl" />)}
                          {k.years.map((v, i) => {
                            const cx = gw * i + gw / 2
                            return (
                              <g key={`${sel}-${i}`}>
                                <motion.rect x={cx - bw - 1.5} width={bw} y={IH - bh(v.ifrs)} height={bh(v.ifrs)} rx="3" className="if-bar-i" style={{ originY: 1, transformBox: 'fill-box' }}
                                  initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.6, delay: 0.05 + i * 0.05, ease }} />
                                <motion.rect x={cx + 1.5} width={bw} y={IH - bh(v.rent)} height={bh(v.rent)} rx="3" className="if-bar-r" style={{ originY: 1, transformBox: 'fill-box' }}
                                  initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.6, delay: 0.1 + i * 0.05, ease }} />
                                <text x={cx} y={IH + 14} textAnchor="middle" className="plan-m">{i === 0 ? `${c.labels.year} 1` : i + 1}</text>
                              </g>
                            )
                          })}
                        </svg>
                      </div>
                    </div>
                    <div className="ifrs-journal">
                      <p className="if-k">{c.labels.journal}</p>
                      {c.entries.map((e, i) => (
                        <div key={e} className="if-row">
                          <span>{e}</span>
                          <b className={entries[i] < 0 ? 'is-neg' : ''}>{money(entries[i])}</b>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                ) : (
                  <motion.div key={tab} className="ifrs-soon" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease }}>
                    <Soon>{c.tabs.find((x2) => x2[0] === tab)[2]}</Soon>
                    <h3>{c.soon[tab].title}</h3>
                    <p>{c.soon[tab].text}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            {tab === '16' && !touched && <div className="auto-bar" aria-hidden="true"><motion.span key={sel} initial={{ scaleX: 0 }} animate={{ scaleX: inView ? 1 : 0 }} transition={{ duration: 4.2, ease: 'linear' }} /></div>}
          </Reveal>
          <div className="tool-aside">
            <Checks items={c.features} />
          </div>
        </div>
      </div>
    </section>
  )
}

/* =========================================================
   Consolidación: de seis sociedades a un grupo, en cuatro pasos
   ========================================================= */
// Ventas en M € al cierre de octubre. eur = al 100 % · share = lo que entra · ic = ventas a otras sociedades del grupo
const GROUP = [
  { k: 'ibe', cur: 'EUR', rate: 1, eur: 30.1, share: 1, ic: 4.3 },
  { k: 'uk', cur: 'GBP', rate: 0.859, eur: 20.8, share: 1, ic: 2.4 },
  { k: 'mex', cur: 'MXN', rate: 21.5, eur: 23, share: 0.5, ic: 0.3 },
  { k: 'ret', cur: 'EUR', rate: 1, eur: 8.2, share: 1, ic: 0.3 },
  { k: 'inc', cur: 'USD', rate: 1.17, eur: 4.8, share: 1, ic: 0.2 },
  { k: 'log', cur: 'EUR', rate: 1, eur: 9.4, share: 0, ic: 0 }, // equivalencia: no suma ventas
]
const NET = 7.4, GOODWILL = 0.3, MINORITY = 0.4 // resultado, amortización anual del fondo de comercio y 20 % de UK
const SPOT = ['uk', 'mex', 'ibe', 'uk'] // la sociedad que mejor explica cada paso

function Steps({ id, items, step, onPick, dark }) {
  return (
    <div className={`seg cs-steps ${dark ? 'seg-dark' : ''}`} role="tablist">
      {items.map((x, i) => (
        <button key={x.name} role="tab" aria-selected={step === i} className={`seg-btn ${step === i ? 'is-on' : ''}`} onClick={() => onPick(i)}>
          {step === i && <motion.span layoutId={id} className={`seg-pill ${dark ? 'is-after' : ''}`} transition={spring} />}
          <span>{x.name}</span>
        </button>
      ))}
    </div>
  )
}

export function Consolidation() {
  const { t, lang } = useLang()
  const c = t.conso
  const [step, setStep] = useState(0)
  const [sel, setSel] = useState(null) // null = la del paso
  const [frame, setFrame] = useState(0)
  const [touched, setTouched] = useState(false)
  const sec = useRef(null)
  const inView = useInView(sec, { margin: '-30% 0px -30% 0px' })
  useAuto(inView && !touched, 3600, () => setStep((s) => (s + 1) % 4))
  useEffect(() => { field.conso = step }, [step])
  const go = (i) => { setTouched(true); setSel(null); setStep(i) }
  const pick = (k) => { setTouched(true); setSel(k) }
  const nf = (n) => new Intl.NumberFormat(lang === 'es' ? 'es-ES' : 'en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n)
  const money = (n) => (lang === 'es' ? `${nf(n)} M €` : `€${nf(n)}M`)
  const cur = sel || SPOT[step], co = c.rows[cur]
  const agg = GROUP.reduce((a, x) => a + x.eur * x.share, 0), ic = GROUP.reduce((a, x) => a + x.ic, 0)
  const net = NET - (frame === 0 ? GOODWILL : 0)
  const cell = (on) => `cs-c ${on ? 'is-in' : ''}`

  return (
    <section className="section conso" id="consolidacion" ref={sec}>
      <Opener shape="perimeter" flip kicker={c.kicker} title={c.title} sub={c.sub}>
        <Steps id="cs-a" items={c.steps} step={step} onPick={go} />
      </Opener>
      <div className="wrap">
        <Reveal tilt className="panel cs-panel">
          <div className="cs-bar">
            <Steps id="cs-b" items={c.steps} step={step} onPick={go} dark />
            <div className="seg seg-dark cs-frame" role="tablist">
              {c.frames.map((f, i) => (
                <button key={f} role="tab" aria-selected={frame === i} className={`seg-btn ${frame === i ? 'is-on' : ''}`} onClick={() => { setTouched(true); setFrame(i) }}>
                  {frame === i && <motion.span layoutId="cs-f" className="seg-pill is-after" transition={spring} />}
                  <span>{f}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="cs-grid">
            <div className="cs-table">
              <div className="cs-tr cs-th">{c.cols.map((h) => <span key={h}>{h}</span>)}</div>
              {GROUP.map((x) => {
                const [name, method] = c.rows[x.k], own = x.eur * x.rate, part = x.eur * x.share
                return (
                  <button key={x.k} className={`cs-tr ${x.k === cur ? 'is-on' : ''}`} onClick={() => pick(x.k)}>
                    <span className="cs-name"><b>{name}</b><i>{method}</i></span>
                    <span className="cs-c is-in">{nf(own)} <i>{x.cur}</i></span>
                    <span className="cs-c is-in">{step === 0 ? nf(x.eur) : x.share ? nf(part) : '—'}</span>
                    <span className={`${cell(step >= 2)} is-ic`}>{x.ic ? `−${nf(x.ic)}` : '—'}</span>
                    <span className={`${cell(step >= 2)} is-sum`}>{x.share ? nf(part - x.ic) : '—'}</span>
                  </button>
                )
              })}
              <div className="cs-tr cs-total">
                <span className="cs-name"><b>{c.total}</b></span><span />
                <span className={cell(step >= 1)}>{nf(agg)}</span>
                <span className={`${cell(step >= 2)} is-ic`}>−{nf(ic)}</span>
                <span className={`${cell(step >= 2)} is-sum`}>{money(agg - ic)}</span>
              </div>
            </div>
            <div className="cs-side">
              <div className="cs-note" key={step}>
                <b>{c.steps[step].name}</b>
                <p>{c.steps[step].text}</p>
              </div>
              <div className="cs-note is-co" key={cur}>
                <b>{co[0]}</b>
                <p>{co[2]}</p>
              </div>
              <div className={`cs-res ${step >= 3 ? 'is-in' : ''}`}>
                <span className="cs-res-t">{c.result}<b>{money(net)}</b></span>
                <span className="cs-split" aria-hidden="true"><i style={{ flexGrow: net - MINORITY }} /><i style={{ flexGrow: MINORITY }} /></span>
                <span className="cs-keys"><span>{c.split[0]} <b>{nf(net - MINORITY)}</b></span><span>{c.split[1]} <b>{nf(MINORITY)}</b></span></span>
                <p>{c.goodwill[frame]}</p>
              </div>
            </div>
          </div>
        </Reveal>
        <Checks items={c.features} cols={4} />
      </div>
    </section>
  )
}

/* =========================================================
   FP&A: escenarios y driver
   ========================================================= */
const ACT = [4.9, 5.1, 5.6, 5.4, 5.9, 6.2, 5.7, 5.3, 6.1, 6.4, 6.6, 7.4] // M € al mes (2026)
const SCEN = [
  { g: 0, m: 0.26 }, // presupuesto: usa el driver tal cual
  { g: -1.5, m: 0.255, curve: true },
  { g: 4, m: 0.28 },
  { g: -6, m: 0.22 },
]

// Gráfico de planificación con escala fija: la curva sube y baja con el driver sin que el eje salte.
const PW = 640, PH = 230, PADX = 6
const P_MAX = Math.max(...ACT) * 1.24 * 1.02 * 1.06
const P_MIN = Math.min(...ACT) * 0.94 * 0.976 * 0.86
const px = (i) => PADX + (i / 11) * (PW - PADX * 2)
const py = (v) => PH - ((v - P_MIN) / (P_MAX - P_MIN)) * PH
const planOf = (g, cv) => ACT.map((v, i) => v * (1 + g / 100) * (1 + cv * (i - 6) * 0.004))
const pLine = (arr) => arr.map((v, i) => `${i ? 'L' : 'M'}${px(i).toFixed(1)},${py(v).toFixed(1)}`).join(' ')
const pArea = (arr) => `${pLine(arr)} L${px(11)},${PH} L${px(0)},${PH} Z`
const P_SPRING = { stiffness: 170, damping: 26, mass: 0.6 }

function PlanDot({ i, g, cv }) {
  const cy = useTransform([g, cv], ([a, b]) => py(planOf(a, b)[i]))
  return <motion.circle r="3.5" className="plan-dot" cx={px(i)} cy={cy} />
}

export function Planning() {
  const { t, lang } = useLang()
  const c = t.plan
  const [sc, setSc] = useState(0)
  const [drv, setDrv] = useState(9)
  const [touched, setTouched] = useState(false)
  const reduce = useReducedMotion()
  const box = useRef(null)
  const seen = useInView(box, { once: true, amount: 0.45 })
  const inView = useInView(box, { amount: 0.3 })
  // Al entrar: el driver barre de 0 a 9 % y la curva crece en directo
  useEffect(() => {
    if (!seen || reduce) return
    setDrv(0)
    const ctl = animate(0, 9, { duration: 2, delay: 0.5, ease: [0.33, 1, 0.68, 1], onUpdate: (v) => setDrv(Math.round(v * 2) / 2) })
    return () => ctl.stop()
  }, [seen]) // eslint-disable-line
  useAuto(inView && seen && !touched, 3400, () => setSc((k) => (k + 1) % 4))
  // Valores con muelle: al mover el slider todo (cifras y curva) sigue al dedo sin saltos ni fundidos
  const g = useSpring(drv + SCEN[sc].g, P_SPRING)
  const cv = useSpring(SCEN[sc].curve ? 1 : 0, P_SPRING)
  useEffect(() => { g.set(drv + SCEN[sc].g); cv.set(SCEN[sc].curve ? 1 : 0) }, [drv, sc]) // eslint-disable-line
  useEffect(() => { field.growth = drv + SCEN[sc].g }, [drv, sc])
  const nf = (n, d = 1) => new Intl.NumberFormat(lang === 'es' ? 'es-ES' : 'en-GB', { minimumFractionDigits: d, maximumFractionDigits: d }).format(n)
  const money = (n) => (lang === 'es' ? `${nf(n)} M €` : `€${nf(n)}M`)
  const base = ACT.reduce((a, b) => a + b, 0)
  // Las cifras cambian al instante, sin animación (la curva sí se desliza)
  const sum = planOf(drv + SCEN[sc].g, SCEN[sc].curve ? 1 : 0).reduce((x, y) => x + y, 0)
  const kpis = [money(sum), money(sum * SCEN[sc].m), `${sum >= base ? '+' : ''}${nf(((sum - base) / base) * 100)} %`]
  const lineD = useTransform([g, cv], ([a, b]) => pLine(planOf(a, b)))
  const areaD = useTransform([g, cv], ([a, b]) => pArea(planOf(a, b)))

  return (
    <section className="section plan" id="fpa">
      <Opener shape="terrain" kicker={c.kicker} title={c.title} sub={c.sub} />
      <div className="wrap">
        <div className="plan-grid tool-body">
        <div className="tool-aside">
          <Checks items={c.features.slice(0, 3)} />
          <p className="plan-note"><Icon name="sparkles" size={14} /> {c.note}</p>
        </div>
        <Reveal tilt className="panel plan-panel" delay={0.1}>
          <div ref={box}>
          <div className="seg seg-dark plan-seg" role="tablist">
            {c.scenarios.map((s, i) => (
              <button key={s} role="tab" aria-selected={sc === i} className={`seg-btn ${sc === i ? 'is-on' : ''}`} onClick={() => { setTouched(true); setSc(i) }}>
                {sc === i && <motion.span layoutId="plan-sc" className="seg-pill is-after" transition={spring} />}
                <span>{s}</span>
              </button>
            ))}
          </div>
          <div className="plan-kpis">
            {c.kpis.map((k, i) => (
              <div key={k} className="plan-kpi">
                <span>{k}</span>
                <b>{kpis[i]}</b>
              </div>
            ))}
          </div>
          <svg viewBox={`0 0 ${PW} ${PH + 24}`} className="plan-chart" aria-hidden="true">
            <defs><linearGradient id="plan-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#12B98A" stopOpacity=".32" /><stop offset="1" stopColor="#12B98A" stopOpacity="0" /></linearGradient></defs>
            {[0.25, 0.5, 0.75].map((k) => <line key={k} x1="0" x2={PW} y1={PH * k} y2={PH * k} className="pf-gl" />)}
            <motion.path className="plan-area" fill="url(#plan-g)" d={areaD} />
            <path d={pLine(ACT)} className="plan-act" />
            <motion.path className="plan-line" d={lineD} />
            {ACT.map((_, i) => <PlanDot key={i} i={i} g={g} cv={cv} />)}
            {c.months.map((mo, i) => <text key={mo} x={px(i)} y={PH + 18} textAnchor="middle" className="plan-m">{mo}</text>)}
          </svg>
          <div className="plan-legend"><span><i className="l-a" />{c.actual}</span><span><i className="l-f" />{c.scenarios[sc]} 2027</span></div>
          <label className="plan-drv">
            <span>{c.driver}</span>
            <input type="range" min="0" max="20" step="0.5" value={drv} onChange={(e) => { setTouched(true); setDrv(Number(e.target.value)) }} />
            <b>{drv >= 0 ? '+' : ''}{nf(drv)} %</b>
          </label>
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
  useEffect(() => { field.level = level }, [level])
  const total = R_COMP.reduce((a, [, v]) => a + v, 0)
  let rows, title, value
  if (level === 0) { rows = R_COMP.map(([n, v]) => [n, v]); title = c.start; value = total }
  else if (level === 1) { const [n, v] = R_COMP[path[0]]; rows = R_ACC.map(([a, s]) => [a, v * s]); title = n; value = v }
  else { const v = R_COMP[path[0]][1] * R_ACC[path[1]][1]; title = R_ACC[path[1]][0]; value = v; rows = null }
  const max = rows ? Math.max(...rows.map((r) => r[1])) : 1
  const crumbs = [c.levels[0], level > 0 && R_COMP[path[0]][0], level > 1 && R_ACC[path[1]][0].split(' · ')[0]].filter(Boolean)

  return (
    <section className="section report" id="reporting">
      <Opener shape="drill" flip kicker={c.kicker} title={c.title} sub={c.sub} />
      <div className="wrap">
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
                        <span className="rp-track"><motion.span initial={{ width: '0%' }} animate={{ width: `${(v / max) * 100}%` }} transition={{ duration: 0.6, delay: 0.05 * i, ease }} /></span>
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



