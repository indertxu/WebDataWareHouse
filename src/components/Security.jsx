import { Icon, Opener, Reveal } from './ui.jsx'
import { useLang } from '../i18n.jsx'

/* Seguridad y nube: el candado se monta con los mismos datos que protege */
export function Trust() {
  const { t } = useLang()
  const sec = t.security
  return (
    <section className="section trust" id="seguridad">
      <Opener shape="lock" title={sec.title} sub={sec.sub} />
      <div className="wrap">
        <ul className="trust-list">
          {sec.items.map((x, i) => (
            <Reveal as="li" key={x.title} delay={i * 0.08}>
              <Icon name={x.icon} size={24} stroke={1.7} />
              <b>{x.title}</b>
              <span>{x.text}</span>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}
