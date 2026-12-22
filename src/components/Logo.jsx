import { useLang } from '../i18n.jsx'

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
          <path d="M10.899999999999999 29.35Q9.575 29.35 8.524999999999999 28.887500000000003Q7.475 28.425 6.862499999999999 27.5375Q6.249999999999999 26.65 6.249999999999999 25.375Q6.249999999999999 24.1 6.862499999999999 23.2375Q7.475 22.375 8.5625 21.9375Q9.649999999999999 21.5 11.049999999999999 21.5H14.45V20.799999999999997Q14.45 19.924999999999997 13.899999999999999 19.362499999999997Q13.35 18.799999999999997 12.149999999999999 18.799999999999997Q10.975 18.799999999999997 10.399999999999999 19.3375Q9.825 19.875 9.649999999999999 20.725L6.749999999999999 19.75Q7.049999999999999 18.799999999999997 7.7124999999999995 18.0125Q8.375 17.225 9.4875 16.7375Q10.6 16.25 12.2 16.25Q14.649999999999999 16.25 16.075 17.475Q17.5 18.7 17.5 21.025V25.65Q17.5 26.4 18.2 26.4H19.2V29.0H17.1Q16.174999999999997 29.0 15.575 28.55Q14.975 28.1 14.975 27.35V27.325H14.5Q14.399999999999999 27.625 14.049999999999999 28.1125Q13.7 28.6 12.95 28.975Q12.2 29.35 10.899999999999999 29.35ZM11.45 26.8Q12.774999999999999 26.8 13.612499999999999 26.0625Q14.45 25.325 14.45 24.1V23.85H11.274999999999999Q10.399999999999999 23.85 9.899999999999999 24.225Q9.399999999999999 24.6 9.399999999999999 25.275Q9.399999999999999 25.95 9.924999999999999 26.375Q10.45 26.8 11.45 26.8Z M25.950000000000003 29.35Q24.275 29.35 23.375 28.775Q22.475 28.2 22.05 27.5H21.6V29.0H18.5V11.5H21.65V18.025H22.1Q22.375 17.575 22.8375 17.174999999999997Q23.3 16.775 24.0625 16.5125Q24.825000000000003 16.25 25.950000000000003 16.25Q27.450000000000003 16.25 28.725 16.9875Q30.0 17.725 30.775 19.15Q31.55 20.575 31.55 22.6V23.0Q31.55 25.025 30.775 26.45Q30.0 27.875 28.725 28.6125Q27.450000000000003 29.35 25.950000000000003 29.35ZM25.0 26.6Q26.450000000000003 26.6 27.425 25.6625Q28.4 24.725 28.4 22.925V22.675Q28.4 20.875 27.4375 19.9375Q26.475 19.0 25.0 19.0Q23.55 19.0 22.575000000000003 19.9375Q21.6 20.875 21.6 22.675V22.925Q21.6 24.725 22.575000000000003 25.6625Q23.55 26.6 25.0 26.6Z" fill="#000000" />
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
        <b className="logo-name">ATEBIZ DATA</b>
        {tagline && <small className="logo-by">{t.brand.tagline}</small>}
      </span>
    </a>
  )
}
