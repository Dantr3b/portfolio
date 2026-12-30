import { useEffect, useRef, useState } from 'react'
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronRight as Next,
  Crosshair,
  Eye,
  EyeOff,
  Hand,
  MapPin,
  Maximize,
  Minimize,
  Minus,
  Mouse,
  MoveHorizontal,
  Plus,
  RotateCcw,
  Settings2,
  X,
} from 'lucide-react'
import { currentLanguage, dictionary, type Language } from '../locales'
import { profile, projects } from '../data/profile'
import { zones } from '../config/camera-presets'
import type { Quality } from '../config/graphics-settings'
import { MapButton } from '../components/Map'
import {
  fromHash,
  indices,
  numberLabel,
  url,
  type Destination,
  type Panel,
  type Stage,
} from './navigation'

type Engine = ReturnType<typeof import('../scene/core/engine').engine>
const savedMotion = () =>
  !matchMedia('(prefers-reduced-motion: reduce)').matches && localStorage.getItem('motion') !== 'off'
const levels: Quality[] = ['auto', 'low', 'medium', 'high']
export default function App() {
  const [lang, setLang] = useState(currentLanguage)
  const [stage, setStage] = useState<Stage>('loading')
  const [dest, setDest] = useState<Destination>(fromHash)
  const [panel, setPanel] = useState<Panel | null>(null)
  const [quality, setQuality] = useState<Quality>(
    () => levels.find((q) => q === localStorage.getItem('graphics')) ?? 'auto',
  )
  const [pins, setPins] = useState(true)
  const [motion, setMotion] = useState(savedMotion)
  const [full, setFull] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const markers = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const engine = useRef<Engine | null>(null)
  const initial = useRef({ quality, dest, motion })
  useEffect(() => {
    initial.current = { quality, dest, motion }
  }, [quality, dest, motion])
  const t = dictionary[lang]
  const failed = stage === 'failed'
  const focus = typeof dest === 'number' ? dest : null
  const activate = (d: Destination) => {
    setPanel(null)
    setDest(d)
    if (d !== dest) history.pushState(null, '', url(lang, d))
    engine.current?.go(d)
    canvas.current?.focus({ preventScroll: true })
  }
  useEffect(() => {
    let live = true
    import('../scene/core/engine')
      .then(({ engine: create }) => {
        if (!live) return
        const opts = initial.current
        engine.current = create(canvas.current!, {
          destination: opts.dest,
          markers: markers.current!,
          motion: opts.motion,
          quality: opts.quality,
          stage: setStage,
          intro: !sessionStorage.getItem('entered'),
        })
        sessionStorage.setItem('entered', '1')
      })
      .catch((err) => {
        console.error(err)
        if (live) setStage('failed')
      })
    const restore = () => {
      const next = fromHash()
      setPanel(null)
      setDest(next)
      setLang(currentLanguage())
      engine.current?.go(next)
    }
    const fullscreen = () => setFull(Boolean(document.fullscreenElement))
    window.addEventListener('popstate', restore)
    document.addEventListener('fullscreenchange', fullscreen)
    return () => {
      live = false
      engine.current?.dispose()
      window.removeEventListener('popstate', restore)
      document.removeEventListener('fullscreenchange', fullscreen)
    }
  }, [])
  useEffect(() => {
    document.documentElement.lang = lang
    document.title = profile.name + ' · ' + (focus === null ? t.title : t.zones[focus][0])
    document.querySelector('meta[name=description]')?.setAttribute('content', t.meta)
    localStorage.setItem('language', lang)
    history.replaceState(null, '', url(lang, dest))
    engine.current?.refresh()
    document.fonts.ready.then(() => engine.current?.refresh())
  }, [lang, t, focus, dest])
  useEffect(() => {
    if (panel) {
      dialog.current?.showModal()
      dialog.current?.scrollTo(0, 0)
      dialog.current?.querySelector('button')?.focus()
    } else dialog.current?.close()
  }, [panel])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || panel || e.key !== 'Escape') return
      if (stage === 'intro') engine.current?.go('overview', true)
      else if (dest !== 'overview') activate('overview')
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const toggleMotion = () => {
    setMotion(!motion)
    localStorage.setItem('motion', motion ? 'off' : 'on')
    engine.current?.setMotion(!motion)
  }
  const linkCV = () =>
    profile.cv ? (
      <a href={profile.cv} download>
        {t.cv} <ArrowDownToLine size={14} />
      </a>
    ) : (
      <button onClick={() => setPanel('cv')}>{t.cv}</button>
    )
  const zoneList = (details: boolean) => (
    <div className="zone-list">
      {indices.map((i) => (
        <article key={i}>
          <button disabled={failed} onClick={() => activate(i)}>
            <span className="mono">{numberLabel(i)}</span>
            <span>
              {t.zones[i][0]}
              <small>{t.zones[i][1]}</small>
            </span>
            {!failed && <Next size={19} />}
          </button>
          {details && (
            <p>
              {t.zones[i][2]}
              {zones[i].interior && <small>{t.provisional}</small>}
            </p>
          )}
        </article>
      ))}
    </div>
  )
  const quick = (
    <>
      <button onClick={() => setPanel('projects')}>
        {t.projects}
        <ArrowUpRight size={15} />
      </button>
      {linkCV()}
      <button onClick={() => setPanel('contact')}>{t.contact}</button>
    </>
  )
  const ready = stage === 'idle' || stage === 'moving'
  const logo = (
    <>
      <img src="/mark.svg" alt="" width="62" />
      <div>
        <strong>{profile.name}</strong>
        <small>{t.tagline}</small>
      </div>
    </>
  )
  return (
    <main data-stage={stage} className={failed ? 'failed' : ''}>
      <canvas ref={canvas} aria-label={t.scene} tabIndex={failed ? -1 : 0} aria-describedby="keyboard" />
      <span className="sr" id="keyboard">
        {t.keyboard}
      </span>
      <div className="vignette" />
      <header>
        <button
          className="brand"
          onClick={() => activate('overview')}
          aria-label={profile.name + ' · ' + t.overview}
        >
          {logo}
        </button>
        <nav className="quick">{quick}</nav>
        <div className="language">
          {(['fr', 'en'] as Language[]).map((l) => (
            <button
              key={l}
              aria-label={l.toUpperCase()}
              lang={l}
              aria-pressed={lang === l}
              onClick={() => setLang(l)}
            >
              {l.toUpperCase()}
            </button>
          ))}
        </div>
        <button className="menu" aria-label={t.menu} onClick={() => setPanel('menu')}>
          <span>{t.menu}</span>
          <i />
        </button>
      </header>
      <div
        ref={markers}
        className={'markers' + (stage === 'idle' && pins && focus === null ? ' visible' : '')}
        aria-hidden={stage !== 'idle' || !pins || focus !== null}
      >
        {indices.map((i) => (
          <button
            data-id={i}
            key={i}
            className="pin"
            title={t.zones[i][1] + (zones[i].interior ? ' · ' + t.provisional : '')}
            onClick={() => activate(i)}
          >
            <i />
            <span className="tag">
              <b>{numberLabel(i)}</b>
              {t.zones[i][0]}
            </span>
          </button>
        ))}
      </div>
      {stage === 'loading' && (
        <div className="loader" role="status">
          <img src="/mark.svg" alt="" width={85} />
          <span className="mono">{t.loading}</span>
        </div>
      )}
      {stage === 'intro' && (
        <button className="skip" onClick={() => engine.current?.go('overview', true)}>
          {t.skip}
          <Next size={17} />
        </button>
      )}
      {ready && (
        <>
          {dest !== 'overview' && (
            <button className="back glass" onClick={() => activate('overview')}>
              <ArrowLeft size={17} />
              {t.back}
            </button>
          )}
          <section
            className={'caption ' + (focus !== null ? 'selected' : dest === 'map' ? 'mapped' : '')}
            aria-live="polite"
          >
            <div className="eyebrow">
              {focus !== null
                ? t.zone + ' ' + numberLabel(focus) + ' / ' + t.zones[focus][1]
                : dest === 'map'
                  ? t.map
                  : t.overview}
            </div>
            <h1>
              {focus !== null ? t.zones[focus][0] : t.title}
              <em>.</em>
            </h1>
            {focus !== null ? (
              <>
                <p>{t.zones[focus][2]}</p>
                {zones[focus].interior && <div className="notice">{t.provisional}</div>}
                <div className="zone-nav">
                  <button aria-label={t.prev} onClick={() => activate((focus + 7) % 8)}>
                    <ChevronLeft size={18} />
                  </button>
                  <button aria-label={t.next} onClick={() => activate((focus + 1) % 8)}>
                    <ChevronRight size={18} />
                  </button>
                  {[0, 2, 3, 6].includes(focus) && (
                    <button onClick={() => setPanel(focus === 2 ? 'contact' : 'projects')}>
                      {focus === 2 ? t.contact : t.projects}
                      <ArrowUpRight size={16} />
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="location">
                <MapPin size={16} />
                {t.location}
              </div>
            )}
          </section>
          <aside className="tools">
            <div className="glass">
              <button aria-label={t.zoomIn} title={t.zoomIn} onClick={() => engine.current?.zoom(0.78)}>
                <Plus />
              </button>
              <button
                aria-label={t.zoomOut}
                title={t.zoomOut}
                onClick={() => engine.current?.zoom(1.28)}
              >
                <Minus />
              </button>
            </div>
            <button
              className="glass"
              aria-label={t.reset}
              title={t.reset}
              onClick={() => engine.current?.go(dest)}
            >
              <RotateCcw />
            </button>
            {focus === null && (
              <button
                className="glass"
                aria-pressed={pins}
                aria-label={t.points}
                title={t.points}
                onClick={() => setPins(!pins)}
              >
                {pins ? <Eye /> : <EyeOff />}
              </button>
            )}
          </aside>
          {dest === 'overview' && <MapButton label={t.map} onClick={() => activate('map')} />}
          <footer>
            <div className="hints">
              <span>
                <Mouse />
                {t.rotate}
              </span>
              <span>
                <Hand />
                {t.move}
              </span>
              <span>
                <MoveHorizontal />
                {t.zoom}
              </span>
            </div>
            <div className="touch">{t.touch}</div>
            <button className="guide" onClick={() => setPanel('guide')}>
              <Crosshair />
              {t.index}
            </button>
            <button aria-label={t.settings} title={t.settings} onClick={() => setPanel('settings')}>
              <Settings2 />
            </button>
            {document.fullscreenEnabled && (
              <button
                aria-label={full ? t.exit : t.full}
                title={full ? t.exit : t.full}
                onClick={() => {
                  if (full) void document.exitFullscreen()
                  else void document.documentElement.requestFullscreen()
                }}
              >
                {full ? <Minimize /> : <Maximize />}
              </button>
            )}
          </footer>
        </>
      )}
      {failed && (
        <section className="fallback">
          <h1>{profile.name}</h1>
          <p>{t.body}</p>
          <p>{t.unavailable}</p>
          <button onClick={() => location.reload()}>{t.retry}</button>
          {zoneList(true)}
        </section>
      )}
      <dialog
        ref={dialog}
        onCancel={() => setPanel(null)}
        onClick={(e) => {
          if (e.target === dialog.current && e.clientX < dialog.current.getBoundingClientRect().left)
            setPanel(null)
        }}
        aria-labelledby="dialog-title"
      >
        <div className="panelHeader">
          <span className="eyebrow">{t.personal}</span>
          <button aria-label={t.close} onClick={() => setPanel(null)}>
            <X />
          </button>
        </div>
        <h2 id="dialog-title">
          {panel === 'guide' ? t.index : panel && t[panel]}
          <em>.</em>
        </h2>
        {(panel === 'menu' || panel === 'guide') && (
          <>
            {panel === 'guide' && (
              <>
                <h3>{profile.name}</h3>
                <p>{t.body}</p>
              </>
            )}
            <div className="links">{quick}</div>
            {panel === 'menu' && (
              <button className="more" onClick={() => setPanel('guide')}>
                {t.index}
                <ArrowUpRight size={16} />
              </button>
            )}
            {!failed && (
              <div className="links">
                <button onClick={() => activate('overview')}>{t.overview}</button>
                <button onClick={() => activate('map')}>{t.map}</button>
              </div>
            )}
            {zoneList(panel === 'guide')}
          </>
        )}
        {panel === 'settings' && (
          <>
            <h3>{t.quality}</h3>
            <div className="levels">
              {levels.map((q, i) => (
                <button
                  key={q}
                  aria-pressed={q === quality}
                  onClick={() => {
                    setQuality(q)
                    localStorage.setItem('graphics', q)
                    engine.current?.setQuality(q)
                  }}
                >
                  {t.level[i]}
                </button>
              ))}
            </div>
            <button className="toggle" aria-pressed={pins} onClick={() => setPins(!pins)}>
              {t.points}
              <i>{pins && <Check size={16} />}</i>
            </button>
            <button className="toggle" aria-pressed={motion} onClick={toggleMotion}>
              {t.motion}
              <i>{motion && <Check size={16} />}</i>
            </button>
            <p>{t.keyboard}</p>
          </>
        )}
        {panel === 'projects' && (
          <>
            <p>{t.listInfo}</p>
            <ol>
              {projects.map((p, i) => (
                <li key={p.id}>
                  <span className="mono">{numberLabel(i)}</span>
                  {p[lang]}
                </li>
              ))}
            </ol>
            {!failed && (
              <button className="more" onClick={() => activate(0)}>
                {t.zones[0][0]}
                <ArrowUpRight />
              </button>
            )}
          </>
        )}
        {panel === 'cv' && (
          <>
            <h3>{profile.name}</h3>
            <p>{t.body}</p>
            <p>{t.cvInfo}</p>
          </>
        )}
        {panel === 'contact' && (
          <>
            <h3>{profile.name}</h3>
            <p>{t.body}</p>
            {profile.email || profile.github || profile.linkedin ? (
              <div className="links">
                {profile.email && <a href={'mailto:' + profile.email}>{profile.email}</a>}
                {profile.github && <a href={profile.github}>{t.github}</a>}
                {profile.linkedin && <a href={profile.linkedin}>{t.linkedin}</a>}
              </div>
            ) : (
              <p>{t.contactInfo}</p>
            )}
          </>
        )}
      </dialog>
    </main>
  )
}
