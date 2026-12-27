import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Progress, QuestIcon, QuestLevel, QuestMap, QuestProgress, blankRecords, eyebrow, glassInset, glassSecondary, glassSurface, levelCount, panel, passedCount, primary, questGlassDark, type QuestDraft, type QuestDraftEntry, type QuestEvent, type Records } from './Quest'
import { questData, type Module } from './quest-data'
import Nimbo, { NimboShowcase } from './Nimbo'
import { startingLives } from './quest-run'
import { ApiError, completeLevelRemote, deleteDraftRemote, getMe, getProgress, login, logout, saveDraftRemote, signup, updateProfile, type User } from './api'

const paths = {
  literacy: {
    name: 'Literacy', icon: 'book', number: '01',
    topics: ['Word puzzles', 'Reading', 'Verbal reasoning'],
  },
  numeracy: {
    name: 'Numeracy', icon: 'calculator', number: '02',
    topics: ['Computation', 'Math reasoning', 'Real-life problems'],
  },
} as const

const nav = [['about', 'About'], ['learning-paths', 'Learning Paths'], ['how-it-works', 'How It Works']] as const
const wrap = 'mx-auto w-full max-w-[1280px] px-5 sm:px-9 lg:px-12'
const themeKey = 'litnum-theme'
type Theme = 'light' | 'dark'

function getTheme(): Theme {
  try {
    const saved = localStorage.getItem(themeKey)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Fall back to the device preference.
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}
const nameLimit = 40
const bioLimit = 140
const photoTypes = ['image/jpeg', 'image/png', 'image/webp']
const photoLimit = 10 * 1024 * 1024

async function prepareProfilePhoto(file: File) {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const { naturalWidth, naturalHeight } = image
    const side = Math.min(naturalWidth, naturalHeight)
    const canvas = document.createElement('canvas')
    const size = Math.min(side, 256)
    canvas.width = canvas.height = size
    const context = canvas.getContext('2d')
    if (!context || !side) throw new Error('Image unavailable')
    context.fillStyle = '#F5F5EB'
    context.fillRect(0, 0, size, size)
    context.drawImage(image, (naturalWidth - side) / 2, (naturalHeight - side) / 2, side, side, 0, 0, size, size)
    return canvas.toDataURL('image/jpeg', 0.88)
  } finally {
    URL.revokeObjectURL(url)
  }
}

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const icons: Record<string, ReactNode> = {
    book: <><path d="M12 6c-2-2-5-2.8-9-2v15c4-.8 7 0 9 2 2-2 5-2.8 9-2V4c-4-.8-7 0-9 2Z"/><path d="M12 6v15"/></>,
    arrow: <><path d="M4 12h15m-6-6 6 6-6 6"/></>,
    grid: <><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/></>,
    globe: <><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18Z"/></>,
    sparkle: <><path d="M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10Z"/></>,
    cap: <><path d="m2 9 10-5 10 5-10 5-10-5Zm4 2v5c3 3 9 3 12 0v-5m4-2v7"/></>,
    route: <><circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M16 6H8a3 3 0 0 0 0 6h8a3 3 0 0 1 0 6H8"/></>,
    school: <><path d="M3 21h18V9l-4 2V8l-5-4-5 4v3L3 9v12Zm7 0v-5h4v5m-2-11v2"/></>,
    calculator: <><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8m-8 4h1m6 0h1m-8 4h1m6 0h1m-8 3h1m6 0h1"/></>,
    user: <><circle cx="12" cy="8" r="3"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></>,
    lock: <><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></>,
    menu: <path d="M4 6h16M4 12h16M4 18h16"/>,
    chevron: <path d="m6 9 6 6 6-6"/>,
    logout: <><path d="M10 17l5-5-5-5m5 5H3"/><path d="M13 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></>,
    close: <path d="m6 6 12 12M18 6 6 18"/>,
    image: <><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 5-5 4 4 4-6 5 7"/></>,
    eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></>,
    eyeOff: <><path d="M10.7 5.1A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a18.2 18.2 0 0 1-3.1 4.2m-3.2 2.2A9.7 9.7 0 0 1 12 19c-6.5 0-10-7-10-7a18.5 18.5 0 0 1 4.4-5.1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18"/></>,
  }
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">{icons[name]}</svg>
}

function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  const dark = theme === 'dark'
  return <button type="button" aria-label="Dark mode" aria-pressed={dark} title={dark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={onToggle} className={`${glassSecondary} min-h-11! min-w-11 shrink-0 gap-1.5 px-2!`}>
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
      {dark ? <path d="M20.5 15.5A9 9 0 0 1 8.5 3.5 9 9 0 1 0 20.5 15.5Z"/> : <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></>}
    </svg>
    <span aria-hidden="true" className="hidden xl:inline">{dark ? 'Dark' : 'Light'}</span>
  </button>
}

function Logo({ footer = false }: { footer?: boolean }) {
  return <a href="#home" aria-label="LitNum Hub home" className={`inline-flex min-h-12 min-w-0 items-center rounded-lg ${footer ? 'gap-2.5' : 'justify-self-start gap-2 sm:gap-2.5'}`}>
    <span aria-hidden="true" className="shrink-0">
      <Nimbo mood="wave" className={`${footer ? 'h-11 w-auto' : 'h-9 w-auto sm:h-11'} drop-shadow-[0_1px_2px_rgba(245,245,235,0.35)]`}/>
    </span>
    <span className="min-w-0"><span className={`block font-serif leading-tight font-bold tracking-tight ${footer ? 'text-[22px]' : 'text-lg sm:text-[22px]'}`}>LitNum Hub</span><span className={`text-[11px] font-bold tracking-[0.12em] uppercase ${footer ? 'block' : 'hidden min-[380px]:block'}`}>Literacy + Numeracy</span></span>
  </a>
}

function LearnerAvatar({ name, photo = '', large = false }: { name: string; photo?: string; large?: boolean }) {
  const [failedPhoto, setFailedPhoto] = useState('')
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => [...part][0]).join('').toUpperCase()
  return <span aria-hidden="true" className={`grid shrink-0 place-items-center overflow-hidden rounded-full border border-[var(--ui-edge)] bg-cerulean font-bold text-sapphire ${large ? 'size-16 text-xl' : 'size-9 text-sm'}`}>
    {photo && photo !== failedPhoto ? <img src={photo} alt="" className="size-full object-cover" onError={() => setFailedPhoto(photo)}/> : initials}
  </span>
}

function AccountTrigger({ name, photo, onOpen, onSignOut, active }: {
  name: string; photo: string; onOpen: (button: HTMLButtonElement) => void; onSignOut: () => void; active: boolean
}) {
  const actionsId = useId()
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const actions = useRef<HTMLDivElement>(null)
  const [openMode, setOpenMode] = useState<'hover' | 'pinned' | null>(null)
  const expanded = openMode !== null

  useEffect(() => {
    if (!expanded) return
    const close = () => setOpenMode(null)
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) close()
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (root.current?.contains(document.activeElement)) trigger.current?.focus()
      close()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    window.addEventListener('hashchange', close)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
      window.removeEventListener('hashchange', close)
    }
  }, [expanded])

  const actionStyle = 'flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-semibold hover:bg-[var(--ui-hover)]'
  return name ? <div ref={root} className="relative shrink-0"
    onPointerEnter={event => { if (event.pointerType === 'mouse') setOpenMode(mode => mode ?? 'hover') }}
    onPointerLeave={event => {
      if (event.pointerType === 'mouse' && !actions.current?.contains(document.activeElement)) {
        setOpenMode(mode => mode === 'hover' ? null : mode)
      }
    }}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpenMode(null) }}>
    <button ref={trigger} type="button" aria-label={`Account options for ${name}`} aria-expanded={expanded} aria-controls={actionsId} onClick={() => setOpenMode(mode => mode === 'pinned' ? null : 'pinned')} className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border px-1.5 text-left hover:border-[var(--ui-edge)] hover:bg-[var(--ui-hover)] sm:gap-2 sm:px-2 ${active || expanded ? 'border-[var(--ui-edge)] bg-[var(--ui-hover)]' : 'border-transparent'}`}>
      <LearnerAvatar name={name} photo={photo}/>
      <span className="hidden min-w-0 sm:block"><span className="block max-w-24 truncate text-sm leading-tight font-bold">{name}</span><span className="block text-xs font-semibold">Grade 12 learner</span></span>
      <span className={expanded ? 'rotate-180' : ''}><Icon name="chevron" size={15}/></span>
    </button>
    <div ref={actions} id={actionsId} hidden={!expanded} className="absolute top-full right-0 z-10 w-52 max-w-[calc(100vw-2rem)] pt-1.5">
      <div className={`${glassSurface} bg-[var(--ui-solid)]! p-1.5`}>
        <a href="#profile" aria-current={active ? 'page' : undefined} className={`${actionStyle} ${active ? 'bg-[var(--ui-hover)]' : ''}`} onClick={() => { trigger.current?.focus(); setOpenMode(null) }}><Icon name="user" size={17}/>Learner profile</a>
        <button type="button" className={`${actionStyle} text-[color:var(--ui-alert)]`} onClick={() => { setOpenMode(null); onSignOut() }}><Icon name="logout" size={17}/>Sign out</button>
      </div>
    </div>
  </div> : <button type="button" aria-haspopup="dialog" onClick={e => onOpen(e.currentTarget)} className={`${glassSecondary} whitespace-nowrap [&&]:min-h-11 [&&]:px-2.5 sm:[&&]:px-3`}>
    <span className="hidden sm:block"><Icon name="user" size={16}/></span>Sign In
  </button>
}

type AccountFieldName = 'name' | 'email' | 'password' | 'confirmPassword'
function AccountField({ field, label, icon, placeholder, type = 'text', action, invalid, autoComplete = 'off', disabled }: {
  field: AccountFieldName; label: string; icon: string; placeholder: string; type?: string; action?: ReactNode; invalid?: boolean; autoComplete?: string; disabled?: boolean
}) {
  const [visible, setVisible] = useState(false)
  const isPassword = type === 'password'
  const inputType = isPassword ? (visible ? 'text' : 'password') : type
  return <div>
    <div className="flex flex-wrap items-center justify-between gap-x-2">
      <label className="text-sm font-bold" htmlFor={`account-${field}`}>{label}</label>{action}
    </div>
    <div className="relative mt-1.5">
      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center"><Icon name={icon} size={17}/></span>
      <input id={`account-${field}`} name={field} type={inputType} required disabled={disabled} placeholder={placeholder} autoComplete={autoComplete} maxLength={field === 'name' ? 40 : 254} aria-invalid={invalid || undefined} aria-describedby={invalid ? 'account-error' : undefined} className={`min-h-12 w-full rounded-xl border border-[var(--ui-edge)] bg-[var(--ui-inset)] pl-10 text-sm aria-invalid:border-[var(--ui-alert)] placeholder:text-[color:var(--game-muted)] disabled:opacity-60 ${isPassword ? 'pr-12' : 'pr-3'}`}/>
      {isPassword && <button type="button" disabled={disabled} aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`} aria-pressed={visible} title={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(v => !v)} className="absolute top-1/2 right-1 grid size-10 -translate-y-1/2 place-items-center rounded-lg text-[color:var(--game-muted)] hover:bg-[var(--ui-hover)] hover:text-[color:var(--ui-text)] disabled:opacity-50"><Icon name={visible ? 'eyeOff' : 'eye'} size={18}/></button>}
    </div>
  </div>
}

function PathCards({ records }: { records: Records }) {
  return <div className="grid gap-5 md:grid-cols-2">
    {(Object.keys(paths) as Module[]).map(key => {
      const module = paths[key]
      const cleared = passedCount(records, key)
      return <article key={key} className={`${glassSurface} flex flex-col items-start p-6 sm:p-8`}>
        <div className="flex w-full items-center justify-between"><span className="grid size-12 place-items-center rounded-xl bg-sapphire text-white"><Icon name={module.icon} size={23}/></span><span className={`${eyebrow} rounded-full bg-sand px-3 py-1.5 text-sapphire`}>Quest {module.number}</span></div>
        <h3 className="mt-5 font-serif text-4xl font-semibold">{module.name}</h3>
        <div className="mt-4 flex flex-wrap gap-2">{module.topics.map(topic => <span key={topic} className={`${glassInset} rounded-full px-3 py-1 text-sm font-medium`}>{topic}</span>)}</div>
        <div className="mt-auto w-full pt-5"><p className="mb-2 flex items-center gap-2 text-sm font-bold"><QuestIcon symbol="flag" size={16}/>{cleared} of {levelCount} levels cleared</p><Progress value={100 * cleared / levelCount} label={`${module.name} quest progress`}/></div>
        <a className={`${glassSecondary} mt-6`} href={`#${key}`} aria-label={`Browse ${module.name} games`}>Browse games <Icon name="arrow" size={17}/></a>
      </article>
    })}
  </div>
}

function Home({ records }: { records: Records }) {
  const [failed, setFailed] = useState(false)
  const [flipped, setFlipped] = useState(false)
  const cleared = passedCount(records, 'literacy')
  const numeracyCleared = passedCount(records, 'numeracy')
  const questCards = [
    { key: 'literacy' as const, label: 'Literacy quest', icon: 'book', count: cleared },
    { key: 'numeracy' as const, label: 'Numeracy quest', icon: 'calculator', count: numeracyCleared },
  ]
  return <>
    <section className={`${wrap} grid items-center gap-5 pt-8 pb-12 sm:gap-7 sm:pt-12 sm:pb-16 lg:grid-cols-[1.07fr_1fr] lg:gap-10 lg:pt-14 lg:pb-16`}>
      <div className={`${glassSurface} px-5 py-7 sm:px-8 sm:py-9 lg:px-7 xl:px-9`}>
        <p className="inline-flex items-center gap-2 rounded-full bg-sand px-3.5 py-2 text-xs font-bold text-sapphire sm:text-sm"><span className="size-1.5 shrink-0 rounded-full bg-sapphire"/>Educational-interactive program • SY 2026-2027</p>
        <h1 className="mt-6 font-serif text-[clamp(2.55rem,6.5vw,4.6rem)] leading-[1.045] font-semibold tracking-[-0.045em] lg:text-[clamp(3.35rem,5.15vw,4.6rem)]">Learn with clarity.<br/>Practice with<br/><em className="font-medium text-[color:var(--ui-alert)]">confidence.</em></h1>
        <p className="mt-6 max-w-[470px] text-base leading-[1.65] sm:text-lg">Short lessons, word puzzles, and math games for Grade 12.</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <a href={cleared < levelCount ? `#literacy-level-${cleared + 1}` : '#literacy'} className={primary}>{cleared ? 'Continue Literacy' : 'Try a word puzzle'} <Icon name="arrow" size={18}/></a>
          <a href="#learning-paths" className={glassSecondary}>Explore games <Icon name="grid" size={17}/></a>
        </div>
      </div>
      <div className="grid min-w-0 gap-4">
        <figure className={`${glassSurface} relative isolate grid min-h-48 items-center gap-1 overflow-hidden bg-(image:--game-hero) px-4 py-2 min-[360px]:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] sm:px-6 lg:min-h-52`}>
          <div aria-hidden="true" className="pointer-events-none absolute top-1/2 right-[6%] -z-10 aspect-square w-[57%] max-w-60 -translate-y-1/2 rounded-full border border-white/85 ring-8 ring-white/25"/>
          <NimboShowcase/>
          <figcaption className="pb-3 text-center min-[360px]:col-start-1 min-[360px]:row-start-1 min-[360px]:py-3 min-[360px]:text-left">
            <span className={`${eyebrow} inline-flex rounded-full bg-[var(--ui-solid)] px-2.5 py-1`}>Quest buddy</span>
            <p className="mt-2 font-serif text-2xl leading-tight font-semibold sm:text-3xl">Hi, I’m Nimbo!</p>
            <p className="mt-1 text-sm leading-snug">Let’s learn at your pace.</p>
          </figcaption>
        </figure>
      <figure className={`${glassSurface} min-w-0 p-2`}>
        <div className="relative aspect-video overflow-hidden rounded-t-xl bg-cerulean text-sapphire">
          {!failed ? <img src={`${import.meta.env.BASE_URL}dlnhs-campus.webp`} alt="Colorful I ♥ DLNHS sign in the garden at Domingo Lacson National High School" className="absolute inset-0 size-full object-cover" onError={() => setFailed(true)}/> : <div className="absolute inset-0 grid place-content-center justify-items-center gap-2"><Icon name="image" size={32}/><span>Campus image unavailable</span></div>}
          <div className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-sapphire/55 to-transparent" aria-hidden="true"/>
          <span className="absolute top-4 right-4 inline-flex items-center gap-2 rounded-full bg-sand px-3.5 py-2 text-xs font-bold sm:top-5 sm:right-5 sm:text-sm"><Icon name="sparkle" size={15}/>Interactive practice</span>
        </div>
        <figcaption className="relative flex flex-wrap items-end justify-between gap-x-3 gap-y-2 rounded-b-xl border border-white/45 bg-sapphire/82 px-4 pt-3 pb-4 sm:px-5">
          <button
            type="button"
            aria-pressed={flipped}
            aria-label={flipped ? `Numeracy quest progress: ${numeracyCleared} of ${levelCount} levels cleared. Click to flip to Literacy quest.` : `Literacy quest progress: ${cleared} of ${levelCount} levels cleared. Click to flip to Numeracy quest.`}
            title={flipped ? 'Click to flip to Literacy quest' : 'Click to flip to Numeracy quest'}
            onClick={() => setFlipped(value => !value)}
            className={`group block w-full max-w-[265px] cursor-pointer rounded-2xl text-left [perspective:900px] ${failed ? '' : '-mt-8 sm:-mt-11'}`}
          >
            <span className={`relative grid w-full [transform-style:preserve-3d] motion-safe:transition-transform motion-safe:duration-500 ${flipped ? '[transform:rotateY(180deg)]' : ''}`}>
              {questCards.map((card, side) => {
                const isBack = side === 1
                const hidden = isBack ? !flipped : flipped
                return <span
                  key={card.key}
                  aria-hidden={hidden}
                  className={`${glassSurface} col-start-1 row-start-1 block bg-[var(--ui-solid)]! p-3.5 [backface-visibility:hidden] group-hover:border-[var(--ui-edge)] sm:p-4 ${isBack ? '[transform:rotateY(180deg)]' : ''}`}
                >
                  <span className="flex items-center justify-between gap-2 text-xs font-bold"><span className="flex items-center gap-1.5 uppercase tracking-wider"><Icon name={card.icon} size={15}/> {card.label}</span><span>{card.count} / {levelCount}</span></span>
                  <span className="mt-2 block text-sm font-bold sm:text-base">{card.count === levelCount ? 'Quest complete!' : `Next up: ${questData[card.key][card.count].title}`}</span>
                  <span className="mt-2 grid grid-cols-5 gap-1.5">{questData[card.key].map((level, i) => <span key={level.title} className={`grid h-7 place-items-center rounded-md border border-[var(--ui-edge)] ${i < card.count ? 'bg-sand text-sapphire' : i === card.count ? 'bg-sapphire text-white' : 'bg-[var(--ui-hover)]'}`}><QuestIcon symbol={i < card.count ? 'check' : i === card.count ? 'flag' : 'lock'} size={13}/></span>)}</span>
                  <span className="mt-2 block text-right text-[11px] font-semibold text-[color:var(--game-muted)]">{isBack ? 'Tap to flip to Literacy ↻' : 'Tap to flip to Numeracy ↻'}</span>
                </span>
              })}
            </span>
          </button>
          <span className="text-sm font-medium text-white">Domingo Lacson NHS</span>
        </figcaption>
      </figure>
      </div>
    </section>
    <section aria-label="Program details" className={wrap}>
      <div className={`${glassSurface} grid gap-y-4 px-5 py-5 sm:grid-cols-3 sm:py-6 lg:px-7`}>
        {[['cap', 'Designed for', 'Grade 12 learners'], ['route', 'Learning paths', 'Literacy + Numeracy'], ['school', 'Developed at', 'Domingo Lacson NHS']].map(([icon, label, detail], i) =>
          <div key={label} className={`flex items-center gap-3 ${i ? 'sm:pl-5 lg:pl-9' : ''} ${i === 1 ? 'sm:border-x sm:border-[var(--ui-edge)]' : ''}`}>
            <span className={`${glassInset} grid size-11 shrink-0 place-items-center rounded-xl`}><Icon name={icon} size={22}/></span><div><p className={eyebrow}>{label}</p><p className="mt-0.5 text-sm font-semibold sm:text-base">{detail}</p></div>
          </div>)}
      </div>
    </section>
    <section className={`${wrap} py-12 sm:py-16`}>
      <div className="mb-7 sm:flex sm:items-end sm:justify-between sm:gap-8">
        <div><p className={`${eyebrow} flex items-center gap-2.5`}><span className="h-0.5 w-6 bg-sand"/>Learning paths</p><h2 className="mt-2 font-serif text-4xl font-semibold sm:text-5xl">Choose a quest.</h2></div>
        <p className="mt-3 text-sm font-semibold">2 quests · {levelCount} levels each</p>
      </div>
      <PathCards records={records}/>
    </section>
  </>
}

function Page({ label, title, intro, children, scenic = false }: { label: string; title: string; intro?: string; children: ReactNode; scenic?: boolean }) {
  return <div className={`${wrap} ${scenic ? 'relative py-6 sm:py-10' : 'py-10 sm:py-14'}`}>
    <div className={scenic ? `${questGlassDark} w-fit max-w-full px-4 py-3 sm:px-6 sm:py-4` : `${panel} w-fit max-w-full`}>
      <p className={`${eyebrow} inline-block rounded-full bg-sand px-3 py-1.5 text-sapphire`}>{label}</p>
      <h1 className={`font-serif font-semibold tracking-tight ${scenic ? 'mt-2 text-2xl sm:text-4xl' : 'mt-4 text-4xl sm:text-6xl'}`}>{title}</h1>
      {intro && <p className="mt-4 max-w-2xl text-base leading-relaxed sm:text-lg">{intro}</p>}
    </div>
    <div className={scenic ? 'mt-5 sm:mt-6' : 'mt-8'}>{children}</div>
  </div>
}

const questBackdrops = [
  { name: 'sunset', position: '37% center' },
  { name: 'mountains', position: '51% center' },
  { name: 'lagoon', position: '54% center' },
  { name: 'forest', position: '57% center' },
  { name: 'moonlight', position: '50% center' },
]

function QuestBackdrop({ scene, children }: { scene: number; children: ReactNode }) {
  const { name, position } = questBackdrops[scene % questBackdrops.length]
  return <div className="relative isolate min-h-[calc(100svh-77px)] bg-[var(--game-page)]">
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      <div className="sticky top-0 h-svh bg-cover" style={{ backgroundImage: `url("${import.meta.env.BASE_URL}quest-${name}.webp")`, backgroundPosition: position }}>
        <div className="absolute inset-0 bg-(image:--game-veil)"/>
      </div>
    </div>
    {children}
  </div>
}

function LearnerProfile({ name, bio, photo, records, loading = false, onSignIn, onSignOut, onSave }: {
  name: string; bio: string; photo: string; records: Records; loading?: boolean; onSignIn: (button: HTMLButtonElement) => void; onSignOut: () => void
  onSave: (name: string, bio: string, photo: string) => Promise<void>
}) {
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [draftPhoto, setDraftPhoto] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [preparingPhoto, setPreparingPhoto] = useState(false)
  const editButton = useRef<HTMLButtonElement>(null)
  const nameInput = useRef<HTMLInputElement>(null)
  const photoInput = useRef<HTMLInputElement>(null)
  const choosePhotoButton = useRef<HTMLButtonElement>(null)
  const photoRequest = useRef(0)
  const fieldStyle = 'min-h-12 w-full rounded-xl border border-[var(--ui-edge)] bg-[var(--ui-solid)] px-3 py-2.5 text-sm aria-invalid:border-[var(--ui-alert)]'

  useEffect(() => {
    if (editing) nameInput.current?.focus()
  }, [editing])

  function closeEditor() {
    photoRequest.current += 1
    setEditing(false)
    setError('')
    setPhotoError('')
    setPreparingPhoto(false)
    editButton.current?.focus()
  }

  async function choosePhoto(file: File) {
    const request = ++photoRequest.current
    setPhotoError('')
    if (!photoTypes.includes(file.type) || file.size > photoLimit) {
      setPreparingPhoto(false)
      setPhotoError('Choose a JPG, PNG, or WebP image up to 10 MB.')
      return
    }
    setPreparingPhoto(true)
    try {
      const nextPhoto = await prepareProfilePhoto(file)
      if (request === photoRequest.current) setDraftPhoto(nextPhoto)
    } catch {
      if (request === photoRequest.current) setPhotoError('This picture couldn’t be opened. Try another image.')
    } finally {
      if (request === photoRequest.current) setPreparingPhoto(false)
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (preparingPhoto || saving) return
    const values = new FormData(event.currentTarget)
    const nextName = String(values.get('displayName') ?? '').trim().slice(0, nameLimit)
    if (!nextName) {
      setError('Enter a display name.')
      nameInput.current?.focus()
      return
    }
    setSaving(true)
    setError('')
    try {
      await onSave(nextName, String(values.get('bio') ?? '').trim().slice(0, bioLimit), draftPhoto)
      closeEditor()
      setNotice('Profile updated.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your profile. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return <Page label="My LitNum Hub" title="Learner profile">
    {loading ? <section className={`${panel} max-w-xl`} aria-busy="true">
      <p className="text-sm font-semibold">Loading your learner profile…</p>
    </section> : name ? <div className="grid gap-7">
      <section aria-labelledby="learner-name" className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <LearnerAvatar name={name} photo={photo} large/>
            <div className="min-w-0"><p className={eyebrow}>Learner details</p><h2 id="learner-name" className="mt-1 font-serif text-3xl font-semibold wrap-anywhere sm:text-4xl">{name}</h2></div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button ref={editButton} type="button" aria-expanded={editing} aria-controls="profile-editor" className={primary} onClick={() => {
              setNotice('')
              if (editing) closeEditor()
              else {
                setDraftPhoto(photo)
                setEditing(true)
              }
            }}>Edit profile</button>
            <button type="button" className={glassSecondary} onClick={onSignOut}>Sign Out</button>
          </div>
        </div>
        {bio && !editing && <p className="mt-4 max-w-2xl text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap">{bio}</p>}
        <p role="status" className={notice ? 'mt-4 text-sm font-semibold' : 'sr-only'}>{notice}</p>
        <div id="profile-editor" hidden={!editing} className={`${glassInset} mt-5 rounded-xl p-4 sm:p-5`}>
          {editing && <form aria-labelledby="profile-edit-title" aria-describedby="profile-edit-note" className="max-w-xl" onSubmit={saveProfile}>
            <h3 id="profile-edit-title" className="font-serif text-xl font-semibold">Edit learner details</h3>
            <p id="profile-edit-note" className="mt-1 text-sm">Changes are saved to your learner account.</p>
            <div className="mt-4 flex flex-wrap items-center gap-3 border-b border-[var(--ui-edge)] pb-4">
              <LearnerAvatar name={name} photo={draftPhoto} large/>
              <div className="min-w-0">
                <p className="text-sm font-bold">Profile picture <span className="font-normal">(optional)</span></p>
                <p id="profile-photo-hint" className="mt-1 text-sm">JPG, PNG, or WebP, up to 10 MB.</p>
                <input ref={photoInput} type="file" accept={photoTypes.join(',')} hidden onChange={event => {
                  const file = event.currentTarget.files?.[0]
                  event.currentTarget.value = ''
                  if (file) void choosePhoto(file)
                }}/>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button ref={choosePhotoButton} type="button" aria-describedby="profile-photo-hint" className={`${glassSecondary} [&&]:min-h-11 [&&]:px-3`} onClick={() => photoInput.current?.click()}><Icon name="image" size={17}/>{draftPhoto ? 'Change picture' : 'Add picture'}</button>
                  {draftPhoto && <button type="button" className="min-h-11 rounded-lg px-3 text-sm font-bold text-[color:var(--ui-alert)] hover:bg-[var(--ui-hover)]" onClick={() => {
                    photoRequest.current += 1
                    setPreparingPhoto(false)
                    setDraftPhoto('')
                    setPhotoError('')
                    choosePhotoButton.current?.focus()
                  }}>Remove picture</button>}
                </div>
                <p role="status" className={preparingPhoto ? 'mt-2 text-sm' : 'sr-only'}>{preparingPhoto ? 'Preparing picture…' : ''}</p>
                {photoError && <p role="alert" className="mt-2 text-sm font-semibold text-[color:var(--ui-alert)]">{photoError}</p>}
              </div>
            </div>
            <div className="mt-4 grid gap-4">
              <div className="grid gap-1.5">
                <label htmlFor="profile-display-name" className="text-sm font-bold">Display name</label>
                <input id="profile-display-name" ref={nameInput} name="displayName" type="text" required maxLength={nameLimit} autoComplete="nickname" defaultValue={name} aria-invalid={Boolean(error)} aria-describedby={error ? 'profile-name-error' : undefined} className={fieldStyle} onChange={() => { if (error) setError('') }}/>
                {error && <p id="profile-name-error" role="alert" className="text-sm font-semibold text-[color:var(--ui-alert)]">{error}</p>}
              </div>
              <div className="grid gap-1.5">
                <label htmlFor="profile-bio" className="text-sm font-bold">Short bio <span className="font-normal">(optional)</span></label>
                <textarea id="profile-bio" name="bio" rows={3} maxLength={bioLimit} defaultValue={bio} aria-describedby="profile-bio-hint" className={`${fieldStyle} resize-y`}/>
                <p id="profile-bio-hint" className="text-sm">Up to {bioLimit} characters.</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="submit" disabled={preparingPhoto || saving} className={primary}>{saving ? 'Saving…' : 'Save changes'}</button>
              <button type="button" disabled={saving} className={glassSecondary} onClick={closeEditor}>Cancel</button>
            </div>
          </form>}
        </div>
        <dl className="mt-5 grid gap-3 border-t border-[var(--ui-edge)] pt-4 sm:grid-cols-3">
          <div><dt className="text-sm">Grade level</dt><dd className="mt-1 font-bold">Grade 12</dd></div>
          <div><dt className="text-sm">Learning program</dt><dd className="mt-1 font-bold">Literacy + Numeracy</dd></div>
          <div><dt className="text-sm">School year</dt><dd className="mt-1 font-bold">2026–2027</dd></div>
        </dl>
      </section>
      <section aria-labelledby="profile-progress">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <h2 id="profile-progress" className="font-serif text-3xl font-semibold">Your quest progress</h2>
          <p className="text-sm">Progress is saved to your account.</p>
        </div>
        <QuestProgress records={records}/>
      </section>
    </div> : <section className={`${panel} max-w-xl`}>
      <span className="grid size-12 place-items-center rounded-full bg-cerulean text-sapphire"><Icon name="user" size={23}/></span>
      <h2 className="mt-3 font-serif text-2xl font-semibold">Sign in to see your profile</h2>
      <p className="mt-2 text-sm leading-relaxed">Sign in to save your learner details and quest progress across devices.</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" aria-haspopup="dialog" className={primary} onClick={e => onSignIn(e.currentTarget)}>Sign In</button>
        <a href="#learning-paths" className={glassSecondary}>Browse games</a>
      </div>
    </section>}
  </Page>
}

const steps = [
  ['Open the site', 'Use an updated browser.'],
  ['Read the instructions', 'Check the game directions or open the quick lesson.'],
  ['Choose a quest', 'Pick Literacy or Numeracy.'],
  ['Play to unlock levels', `Start with ${startingLives} lives and one revive. Finish the level to unlock the next.`],
]
const troubleshooting = [
  ['The site is not loading', 'Check your connection, verify the address, and reload the page.'],
  ['The page looks wrong', 'Update your browser and reset zoom to 100%.'],
  ['An activity is not responding', 'Select an answer before checking it. If the page is frozen, reload it. If you are signed in, your saved progress will stay intact.'],
  ['The site feels slow', 'Close unused tabs and try a more stable connection.'],
  ['I cannot find a page', 'Use the top navigation or the menu on a small screen. The LitNum Hub logo returns you to the homepage.'],
]

export default function App() {
  const [theme, setTheme] = useState(getTheme)
  const [route, setRoute] = useState(() => window.location.hash.slice(1) || 'home')
  const [records, setRecords] = useState<Records>(blankRecords)
  const [drafts, setDrafts] = useState<QuestDraftEntry[]>([])
  const [user, setUser] = useState<User | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [authBusy, setAuthBusy] = useState(false)
  const [syncError, setSyncError] = useState('')
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && !navigator.onLine)
  const [accountError, setAccountError] = useState<{ field?: AccountFieldName; message: string } | null>(null)
  const [forgotPassword, setForgotPassword] = useState(false)
  const [accountMode, setAccountMode] = useState<'sign-in' | 'create'>('sign-in')
  const [menu, setMenu] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const main = useRef<HTMLElement>(null)
  const signButton = useRef<HTMLButtonElement | null>(null)
  const accountForm = useRef<HTMLFormElement>(null)

  const name = user?.name ?? ''
  const bio = user?.bio ?? ''
  const photo = user?.photo ?? ''

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    function onOnline() { setOffline(false) }
    function onOffline() { setOffline(true) }
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    async function hydrate() {
      try {
        const meRes = await getMe()
        if (cancelled) return
        if (meRes.user) {
          setUser(meRes.user)
          try {
            const progress = await getProgress()
            if (!cancelled) {
              setRecords(progress.records)
              setDrafts(progress.drafts)
            }
          } catch (err) {
            if (!cancelled) setSyncError(err instanceof Error ? err.message : 'Could not load your saved progress.')
          }
        }
      } catch (err) {
        if (!cancelled && !(err instanceof ApiError && err.status === 401)) {
          setSyncError(err instanceof Error ? err.message : 'Could not connect to the server.')
        }
      } finally {
        if (!cancelled) setAuthLoading(false)
      }
    }
    void hydrate()
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    function onHash() {
      setRoute(window.location.hash.slice(1) || 'home')
      setMenu(false)
      window.scrollTo(0, 0)
      main.current?.focus({ preventScroll: true })
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    if (!dialog.current?.open || name) return
    accountForm.current?.querySelector('input')?.focus()
  }, [accountMode, name])

  const questRoute = /^(literacy|numeracy)(?:-level-([1-9]\d*)|(-practice))?$/.exec(route)
  const level = Number(questRoute?.[2] ?? (questRoute?.[3] ? 1 : 0))
  const module = questRoute && level <= levelCount ? questRoute[1] as Module : null
  const draft = drafts.find(item => item.module === module && item.number === level)?.draft
  const pending = (!module || (level > 0 && !draft)) ? drafts[0] : undefined

  function saveDraft(next: QuestDraft | null) {
    if (!module || !level) return
    setDrafts(previous => {
      const others = previous.filter(item => item.module !== module || item.number !== level)
      return next ? [{ module, number: level, draft: next }, ...others] : others
    })
    if (user) {
      const req = next ? saveDraftRemote(module, level, next) : deleteDraftRemote(module, level)
      req.then(() => setSyncError('')).catch(err => {
        setSyncError(err instanceof Error ? err.message : 'Could not sync your unfinished quest.')
      })
    }
  }

  async function handleLevelComplete(completedModule: Module, completedLevel: number, events: QuestEvent[], hintedQuestions: number[]) {
    if (!user) return null
    const res = await completeLevelRemote(completedModule, completedLevel, events, hintedQuestions)
    setSyncError('')
    return { records: res.records, added: res.computed.added, stars: res.computed.stars, review: res.computed.review }
  }

  async function saveProfile(nextName: string, nextBio: string, nextPhoto: string) {
    const res = await updateProfile({ name: nextName, bio: nextBio, photo: nextPhoto })
    setUser(res.user)
    setSyncError('')
  }

  async function signOut() {
    try {
      await logout()
    } catch {
      // Clear local session state even if offline.
    }
    setUser(null)
    setRecords(blankRecords)
    setDrafts([])
    setSyncError('')
    main.current?.focus({ preventScroll: true })
  }

  function openAccount(button: HTMLButtonElement) {
    signButton.current = button
    accountForm.current?.reset()
    setAccountError(null)
    setForgotPassword(false)
    setAccountMode('sign-in')
    if (!dialog.current?.open) dialog.current?.showModal()
    if (!name) accountForm.current?.querySelector('input')?.focus()
  }

  async function signIn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (authBusy) return
    const form = e.currentTarget
    const creating = accountMode === 'create'
    const learnerName = creating ? (form.elements.namedItem('name') as HTMLInputElement).value.trim() : ''
    const email = (form.elements.namedItem('email') as HTMLInputElement).value.trim()
    const password = (form.elements.namedItem('password') as HTMLInputElement).value
    const confirmPassword = creating ? (form.elements.namedItem('confirmPassword') as HTMLInputElement).value : ''

    let error: typeof accountError = null
    if (creating && !learnerName) error = { field: 'name', message: 'Enter a learner name.' }
    else if (!email) error = { field: 'email', message: 'Enter your email address.' }
    else if (creating && password.length < 8) error = { field: 'password', message: 'Use a password with at least 8 characters.' }
    else if (creating && password !== confirmPassword) error = { field: 'confirmPassword', message: 'Passwords don’t match. Try entering the same password.' }

    if (error) {
      const input = error.field ? form.elements.namedItem(error.field) as HTMLInputElement | null : null
      setAccountError(error)
      input?.focus()
      return
    }

    setAuthBusy(true)
    setAccountError(null)
    try {
      const res = creating
        ? await signup({ name: learnerName, email, password })
        : await login({ email, password })
      setUser(res.user)
      setSyncError('')
      form.reset()
      dialog.current?.close()
      try {
        const progress = await getProgress()
        setRecords(progress.records)
        setDrafts(progress.drafts)
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : 'Signed in, but could not load saved progress.')
      }
    } catch (err) {
      const field = err instanceof ApiError ? err.field as AccountFieldName | undefined : undefined
      const message = err instanceof Error ? err.message : 'Sign-in failed. Please try again.'
      setAccountError({ field, message })
      if (field) (form.elements.namedItem(field) as HTMLInputElement | null)?.focus()
    } finally {
      setAuthBusy(false)
    }
  }

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    try { localStorage.setItem(themeKey, next) } catch { /* Keep the choice in memory. */ }
  }

  const questSignInNotice = !name && !authLoading && <section aria-label="Learner sign-in" className={`${glassSurface} mb-4 flex flex-wrap items-center justify-between gap-3 px-4 py-3`}>
    <div className="flex min-w-0 items-start gap-2.5">
      <Icon name="user" size={20}/>
      <div><p className="text-sm font-bold">Sign in to save your progress</p><p className="mt-1 text-sm">You can play as a guest right now. Sign in to keep your quest progress across reloads and devices.</p></div>
    </div>
    <button type="button" aria-haspopup="dialog" className={glassSecondary} onClick={event => openAccount(event.currentTarget)}>Sign In</button>
  </section>

  return <div data-theme={theme} className="relative isolate flex min-h-screen flex-col bg-[var(--ui-page)] text-[color:var(--ui-text)]">
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_8%_22%,#e6c873b3,transparent_48%),radial-gradient(ellipse_at_92%_14%,#96c3ff,transparent_55%),radial-gradient(ellipse_at_78%_88%,#d9b0c4,transparent_52%),linear-gradient(150deg,#f5f5eb_15%,#dce8fb_75%)] dark:bg-[radial-gradient(ellipse_at_8%_22%,#372a32,transparent_48%),radial-gradient(ellipse_at_92%_14%,#203961,transparent_55%)]"/>
    <a href="#main" onClick={e => { e.preventDefault(); main.current?.focus() }} className="sr-only z-20 rounded-lg bg-sapphire px-4 py-3 text-white focus:not-sr-only focus:absolute focus:m-2">Skip to content</a>
    <header className={`${glassSurface} relative z-10 [&&]:rounded-none [&&]:border-x-0 [&&]:border-t-0`}>
      <div className={`${wrap} grid min-h-[77px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 pt-[max(1.75rem,env(safe-area-inset-top))] pb-3 max-sm:[&&]:px-3 sm:gap-x-5 sm:pt-3`}>
        <Logo/>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2 lg:hidden">
          <ThemeToggle theme={theme} onToggle={toggleTheme}/>
          <AccountTrigger name={name} photo={photo} onOpen={openAccount} onSignOut={signOut} active={route === 'profile'}/>
          <button type="button" className={`${glassSecondary} [&&]:size-11 [&&]:min-h-11 [&&]:px-0`} aria-label={menu ? 'Close navigation' : 'Open navigation'} aria-expanded={menu} aria-controls="main-navigation" onClick={() => setMenu(!menu)}><Icon name={menu ? 'close' : 'menu'}/></button>
        </div>
        <div id="main-navigation" className={`${menu ? 'flex' : 'hidden'} col-span-2 min-w-0 flex-col gap-3 pb-2 lg:col-span-1 lg:flex lg:flex-row lg:items-center lg:gap-5 lg:pb-0`}>
          <nav aria-label="Main navigation" className="flex flex-col lg:flex-row lg:items-center lg:gap-4 xl:gap-6">{nav.map(([id, label]) => {
            const active = route === id || (id === 'learning-paths' && Boolean(module))
            return <a key={id} href={`#${id}`} onClick={() => setMenu(false)} aria-current={active ? 'page' : undefined} className={`inline-flex min-h-11 items-center rounded-sm text-sm font-semibold hover:text-[color:var(--ui-alert)] ${active ? 'text-[color:var(--ui-alert)] underline decoration-2 underline-offset-8' : ''}`}>{label}</a>
          })}</nav>
          <div className="hidden items-center gap-2 border-l border-[var(--ui-glass-edge)] pl-3 lg:flex">
            <ThemeToggle theme={theme} onToggle={toggleTheme}/>
            <AccountTrigger name={name} photo={photo} onOpen={openAccount} onSignOut={signOut} active={route === 'profile'}/>
          </div>
        </div>
      </div>
    </header>
    <main id="main" tabIndex={-1} ref={main} className="flex-1">
      {(offline || syncError) && <div className={`${wrap} pt-4`}>
        <div role="alert" className={`${glassSurface} flex flex-wrap items-center justify-between gap-3 border-[var(--ui-alert)]! px-4 py-3 sm:px-6`}>
          <p className="text-sm font-semibold text-[color:var(--ui-alert)]">{offline ? 'You are offline. Changes may not be saved until your connection returns.' : syncError}</p>
          {!offline && syncError && <button type="button" className={`${glassSecondary} min-h-11! px-3!`} onClick={() => setSyncError('')}>Dismiss</button>}
        </div>
      </div>}
      {pending && !module && <div className={`${wrap} pt-4`}>
        <section aria-label="Unfinished quest" className={`${glassSurface} flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6`}>
          <div><p className="text-sm font-bold">{paths[pending.module].name} · Level {pending.number} in progress</p><p className="mt-1 text-sm">{questData[pending.module][pending.number - 1].title} · Question {pending.draft.run.index + 1} of {questData[pending.module][pending.number - 1].questions.length}</p></div>
          <a href={`#${pending.module}-level-${pending.number}`} className={primary}>Resume <Icon name="arrow" size={17}/></a>
        </section>
      </div>}
      {module ? level ? <QuestLevel key={route} module={module} number={level} records={records} save={setRecords} onComplete={user ? handleLevelComplete : undefined} drafts={drafts} draft={draft} saveDraft={saveDraft} frame={(content, questionIndex) =>
        <QuestBackdrop scene={questionIndex === undefined ? 0 : level + (module === 'numeracy' ? 2 : 0) + questionIndex}>
          <div className={`${wrap} py-5 sm:py-8 lg:py-10`}>{questSignInNotice}{content}</div>
        </QuestBackdrop>
      }/> :
        <div className="min-h-[80svh] bg-[var(--game-page)] bg-[radial-gradient(ellipse_at_38%_0%,var(--game-halo),transparent_42rem)]">
          <div className={`${wrap} py-5 sm:py-8 lg:py-10`}>
            <div className="mx-auto max-w-2xl">{questSignInNotice}</div>
            <QuestMap module={module} records={records} drafts={drafts}/>
          </div>
        </div> :
        route === 'profile' ? <LearnerProfile key={name ? 'signed-in' : 'signed-out'} name={name} bio={bio} photo={photo} records={records} loading={authLoading} onSignIn={openAccount} onSignOut={signOut} onSave={saveProfile}/> :
        route === 'learning-paths' ? <Page label={`2 quests · ${levelCount} levels each`} title="Learning paths"><PathCards records={records}/></Page> :
        route === 'how-it-works' ? <Page label="Learner guide" title="How it works"><ol className="grid max-w-3xl gap-3 sm:grid-cols-2">{steps.map(([title, detail], i) => <li key={title} className={`${panel} flex items-start gap-4`}><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-sand font-bold text-sapphire">{String(i + 1).padStart(2, '0')}</span><div><h2 className="text-base font-bold">{title}</h2><p className="mt-1 text-sm leading-relaxed">{detail}</p></div></li>)}</ol><a href="#learning-paths" className={`${primary} mt-6`}>Choose a quest <Icon name="arrow" size={18}/></a></Page> :
        route === 'about' ? <Page label="Domingo Lacson National High School · Bacolod City" title="About LitNum Hub" intro="Developed for Grade 12 learners at Domingo Lacson National High School, Bacolod City, for SY 2026-2027.">
          <div className="grid max-w-3xl gap-5">
            <section className={panel}><h2 className="font-serif text-2xl font-semibold">Purpose of the program</h2><p className="mt-3 leading-relaxed">LitNum Hub helps Grade 12 students practice literacy and numeracy. It supplements classroom instruction; it does not replace it.</p></section>
            <section className={panel}><h2 className="font-serif text-2xl font-semibold">What you need</h2><ul className="mt-3 list-disc space-y-1 pl-5"><li>A smartphone, tablet, laptop, or desktop</li><li>An updated web browser</li><li>A stable internet connection</li><li>Basic digital literacy, such as opening links and filling out forms</li></ul></section>
            <section className={panel}><h2 className="font-serif text-2xl font-semibold">Troubleshooting</h2><div className="mt-3 divide-y divide-[var(--ui-edge)]">{troubleshooting.map(([title, tip]) => <details key={title}><summary className="min-h-11 py-3 text-sm font-bold">{title}</summary><p className="pb-4 text-sm leading-relaxed">{tip}</p></details>)}</div></section>
          </div>
        </Page> : <Home records={records}/>}
    </main>
    <footer className={`${questGlassDark} [&&]:rounded-none [&&]:border-x-0 [&&]:border-b-0`}><div className={`${wrap} flex flex-col gap-6 py-8 sm:flex-row sm:items-center sm:justify-between`}>
      <Logo footer/>
      <p className="text-sm leading-relaxed sm:text-right">Domingo Lacson National High School · Bacolod City<br/>SY 2026-2027 · Supplementary learning resource</p>
    </div></footer>
    <div role="status" className="sr-only">{name ? `Signed in as ${name}.` : 'Not signed in.'}</div>
    <dialog ref={dialog} aria-labelledby="account-title" onClose={() => { accountForm.current?.reset(); setAccountError(null); (signButton.current?.isConnected ? signButton.current : main.current)?.focus() }} className={`${glassSurface} fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto bg-[var(--ui-solid)]! p-5 backdrop:bg-sapphire/45 sm:p-6`}>
      <div className="-mb-5 flex items-center justify-end gap-3">
        <button type="button" className="relative z-10 grid size-11 shrink-0 place-items-center rounded-lg hover:bg-[var(--ui-hover)]" aria-label="Close account panel" onClick={() => dialog.current?.close()}><Icon name="close"/></button>
      </div>
      <div>
        <div className="text-center">
          <div className="relative isolate mx-auto grid w-fit place-items-center">
            <span aria-hidden="true" className="absolute -z-10 size-14 rounded-full bg-cerulean/25 ring-1 ring-cerulean/45"/>
            <Nimbo mood="wave" className="h-16 w-auto drop-shadow-[0_4px_6px_#000f6e26]"/>
          </div>
          <h2 id="account-title" className="mt-2 font-serif text-3xl font-semibold">{accountMode === 'sign-in' ? 'Log In' : 'Sign Up'}</h2>
          <p className="mt-2 text-sm">{accountMode === 'sign-in' ? 'Sign in to save your progress across devices.' : 'Create a learner account to save your progress.'}</p>
        </div>
        <form key={accountMode} ref={accountForm} className="mt-4 space-y-3.5" onSubmit={signIn} onChange={() => { if (accountError) setAccountError(null) }}>
          {accountMode === 'create' && <AccountField field="name" label="Name" icon="user" placeholder="Enter your name" autoComplete="name" disabled={authBusy} invalid={accountError?.field === 'name'}/>}
          <AccountField field="email" label="Email" icon="mail" type="email" placeholder="you@example.com" autoComplete="email" disabled={authBusy} invalid={accountError?.field === 'email'}/>
          <AccountField field="password" label="Password" icon="lock" type="password" placeholder={accountMode === 'sign-in' ? 'Enter your password' : 'At least 8 characters'} autoComplete={accountMode === 'sign-in' ? 'current-password' : 'new-password'} disabled={authBusy} invalid={accountError?.field === 'password'}/>
          {accountMode === 'create' && <AccountField field="confirmPassword" label="Confirm Password" icon="lock" type="password" placeholder="Re-enter your password" autoComplete="new-password" disabled={authBusy} invalid={accountError?.field === 'confirmPassword'}/>}
          {accountError && <p id="account-error" role="alert" className="text-sm font-semibold text-[color:var(--ui-alert)]">{accountError.message}</p>}
          <button type="submit" disabled={authBusy} className={`${primary} w-full`}>{authBusy ? (accountMode === 'sign-in' ? 'Logging in…' : 'Signing up…') : (accountMode === 'sign-in' ? 'Log In' : 'Sign Up')}</button>
        </form>
        {accountMode === 'sign-in' && <div className="mt-2 text-center">
          <button type="button" aria-expanded={forgotPassword} aria-controls="forgot-password-note" className="min-h-11 rounded-sm text-sm font-bold text-[color:var(--ui-alert)] underline underline-offset-2" onClick={() => setForgotPassword(value => !value)}>Forgot password?</button>
          <p id="forgot-password-note" hidden={!forgotPassword} className="mt-1 rounded-lg bg-[var(--ui-hover)] p-2.5 text-left text-sm">Ask your teacher to reset your password.</p>
        </div>}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-1.5 border-t border-[var(--ui-edge)] pt-3 text-sm">
          <span>{accountMode === 'sign-in' ? 'New to LitNum Hub?' : 'Already registered?'}</span>
          <button type="button" className="min-h-11 rounded-sm font-bold text-[color:var(--ui-alert)] underline underline-offset-2" onClick={() => { setAccountMode(accountMode === 'sign-in' ? 'create' : 'sign-in'); setAccountError(null); setForgotPassword(false) }}>{accountMode === 'sign-in' ? 'Sign Up' : 'Log In'}</button>
        </div>
      </div>
    </dialog>
  </div>
}
