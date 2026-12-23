import { useId } from 'react'
import { useLang } from '../i18n.jsx'
import { AB_PATH, WORDMARK } from './marks.js'

// «ATEBIZ DATA» con el corte ascendente del logo (misma pendiente y grosor que el original)
export function Wordmark({ className = '' }) {
  const w = WORDMARK.w
  const id = `wm-${useId().replace(/[^a-z0-9]/gi, '')}`
  return (
    <svg className={`wordmark ${className}`} viewBox={`-16 24 ${w + 4} 48`} aria-hidden="true">
      <mask id={id} maskUnits="userSpaceOnUse" x="-60" y="0" width={w + 120} height="110">
        <rect x="-60" width={w + 120} height="110" fill="#fff" />
        <path d={`M-60 ${52 + 0.045 * (w / 2 + 60)} L${w + 60} ${52 - 0.045 * (w / 2 + 60)}`} stroke="#000" strokeWidth="4" />
      </mask>
      <path d={WORDMARK.d} fill="currentColor" mask={`url(#${id})`} />
    </svg>
  )
}

// Cubo de Atebiz Data: arriba la tendencia, a la izquierda la versión corta «ab» sobre lima,
// a la derecha las barras. Mismas animaciones que el cubo anterior.
export function Cube({ size = 36 }) {
  return (
    <svg className="nd-cube" width={size} height={size} viewBox="10 10 100 100" aria-hidden="true">
      <g className="f f-top">
        <g transform="matrix(1,0.5,-1,0.5,60,17)">
          <rect width="38" height="38" rx="2" fill="#7DF3CF" />
          <polyline className="trend" points="7,30 15,19 22,24 31.7,10.1" pathLength="1" fill="none" stroke="#0A3527" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <polygon className="tip" points="36,4 35.1,12.5 28.2,7.7" fill="#0A3527" />
        </g>
      </g>
      <g className="f f-left">
        <g transform="translate(16,47) skewY(26.565)">
          <rect width="38" height="40" rx="2" fill="#D4F25F" />
          <path d={AB_PATH} fill="#000000" />
          <circle cx="19" cy="23.6" r="2.3" fill="#D4F25F" />
          <circle cx="19" cy="23.6" r="1.6" fill="#0C875F" />
        </g>
      </g>
      <g className="f f-right">
        <g transform="translate(66,66) skewY(-26.565)">
          <rect width="38" height="40" rx="2" fill="#0B6B4C" />
          <rect className="bar b1" x="6" y="24" width="6" height="11" rx="1.5" fill="#FFFFFF" />
          <rect className="bar b2" x="16" y="16" width="6" height="19" rx="1.5" fill="#FFFFFF" />
          <rect className="bar b3" x="26" y="8" width="6" height="27" rx="1.5" fill="#D4F25F" />
        </g>
      </g>
    </svg>
  )
}

// Logo: cubo + ATEBIZ DATA en cursiva con el corte ascendente de la marca + lema
export default function Logo({ href = '#top', onClick, tagline = false }) {
  const { t } = useLang()
  return (
    <a className="logo" href={href} onClick={onClick} aria-label="Atebiz Data">
      <Cube />
      <span className="logo-words">
        <Wordmark />
        {tagline && <small className="logo-by">{t.brand.tagline}</small>}
      </span>
    </a>
  )
}
