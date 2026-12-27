import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { guidedHint, matchesSolution, questData, type Module, type Question } from './quest-data'
import { QuestScene } from './QuestScene'
import Nimbo, { NimboRetry, type NimboMood } from './Nimbo'
import { freshRun, maxLevelPoints, reviveRun, scoreAnswer, starsForRun, startingLives, type Run } from './quest-run'

export const primary = 'inline-flex min-h-12 items-center justify-center gap-2.5 rounded-lg bg-crimson px-5 py-2.5 text-sm font-bold text-white hover:bg-[#770c0c] disabled:cursor-not-allowed disabled:bg-[#6a2330]'
export const secondary = 'inline-flex min-h-12 items-center justify-center gap-2.5 rounded-lg border border-[var(--ui-edge)] px-5 py-2.5 text-sm font-bold hover:bg-[var(--ui-hover)]'
export const eyebrow = 'text-xs font-bold tracking-[0.16em] uppercase'
export const glassSurface = 'rounded-2xl border border-[var(--ui-glass-edge)] bg-[var(--ui-glass)] text-[color:var(--ui-text)] shadow-[0_12px_36px_-12px_#000f6e45,inset_0_1px_0_var(--ui-shine)] backdrop-blur-xl'
export const panel = `${glassSurface} p-5 sm:p-7`
export const questGlassDark = 'rounded-2xl border border-white/45 bg-sapphire/78 text-white shadow-[0_10px_32px_-12px_#000f6e80,inset_0_1px_0_#ffffff40] backdrop-blur-xl dark:border-[var(--ui-glass-edge)] dark:bg-[var(--ui-solid)]'
export const glassInset = 'border border-[var(--ui-glass-edge)] bg-[var(--ui-inset)] shadow-[inset_0_1px_0_var(--ui-shine)]'
export const glassSecondary = `${secondary} bg-[var(--ui-inset)]`

export const questNames = { literacy: 'Literacy', numeracy: 'Numeracy' }
const modules = ['literacy', 'numeracy'] as const
export const levelCount = questData.literacy.length
export type ReviewAttempt = {
  answer: number | number[]
  correct: boolean
  points: number
  bonus: number
}
export type QuestionReview = {
  questionIndex: number
  attempts: ReviewAttempt[]
  hintUsed: boolean
}
export type LevelReview = {
  completed: boolean
  points: number
  stars: number
  items: QuestionReview[]
}
type RecordEntry = { points: number; passed: boolean; stars: number; review?: LevelReview }
export type Records = Record<Module, Record<number, RecordEntry>>
export const blankRecords: Records = { literacy: {}, numeracy: {} }
export const passedCount = (records: Records, module: Module) => Object.values(records[module]).filter(entry => entry.passed).length
export const totalPoints = (records: Records) => modules.reduce((sum, module) => sum + Object.values(records[module]).reduce((subtotal, entry) => subtotal + entry.points, 0), 0)
export const unlocked = (records: Records, module: Module, level: number) => level === 1 || Boolean(records[module][level - 1]?.passed)
const badges = [
  { name: 'First Quest', detail: 'Pass your first level.', symbol: 'flag' },
  { name: 'Word Explorer', detail: `Pass all ${levelCount} Literacy levels.`, symbol: 'book' },
  { name: 'Number Solver', detail: `Pass all ${levelCount} Numeracy levels.`, symbol: 'number' },
  { name: 'Perfect Level', detail: 'Get all five answers right on the first try.', symbol: 'star' },
] as const
const earnedBadges = (records: Records) => {
  const literacy = passedCount(records, 'literacy')
  const numeracy = passedCount(records, 'numeracy')
  const conditions = [literacy + numeracy > 0, literacy === levelCount, numeracy === levelCount, modules.some(module => Object.values(records[module]).some(entry => entry.stars === startingLives))]
  return badges.filter((_, i) => conditions[i]).map(badge => badge.name)
}

export function QuestIcon({ symbol, size = 22, filled = false }: { symbol: string; size?: number; filled?: boolean }) {
  const shapes: Record<string, ReactNode> = {
    flag: <path d="M5 21V4c6-4 8 4 14 0v10c-6 4-8-4-14 0"/>,
    book: <><path d="M12 6c-2-2-5-3-9-2v15c4-1 7 0 9 2 2-2 5-3 9-2V4c-4-1-7 0-9 2Z"/><path d="M12 6v15"/></>,
    number: <path d="m10 3-4 18M18 3l-4 18M4 9h17M3 15h17"/>,
    star: <path d="m12 2.8 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.4l6.2-.9L12 2.8Z"/>,
    lock: <><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></>,
    bolt: <path d="m13 2-9 12h7l-1 8 10-12h-7l1-8Z"/>,
    check: <path d="m5 12 5 5L20 7"/>,
    close: <path d="m6 6 12 12M6 18 18 6"/>,
    heart: <path d="M12 21 4.4 13.7C-2.1 7.1 6.6.4 12 6.3c5.4-5.9 14.1.8 7.6 7.4Z"/>,
    light: <><path d="M8 16c0-3-3-3-3-7a7 7 0 0 1 14 0c0 4-3 4-3 7m-7 2h6m-5 3h4"/></>,
  }
  return <svg aria-hidden="true" className="shrink-0" width={size} height={size} viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" fill={filled ? '#e6c873' : 'none'}>{shapes[symbol]}</svg>
}

export function Progress({ value, label }: { value: number; label: string }) {
  return <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} className="h-2 w-full overflow-hidden rounded-full bg-sapphire dark:bg-[var(--game-control)] dark:ring-1 dark:ring-[var(--ui-glass-edge)]">
    <div className="h-full rounded-full bg-sand motion-safe:transition-[width]" style={{ width: `${value}%` }}/>
  </div>
}

function Stars({ count }: { count: number }) {
  return <span role="img" aria-label={`${count} of ${startingLives} stars`} className="inline-flex gap-1">{Array.from({ length: startingLives }, (_, i) => <QuestIcon key={i} symbol="star" size={20} filled={i < count}/>)}</span>
}

function Hearts({ lives }: { lives: number }) {
  return <span role="img" aria-label={`${lives} of ${startingLives} lives remaining`} className="inline-flex items-center gap-1">
    {Array.from({ length: startingLives }, (_, i) => <svg key={i} aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" className={`stroke-[color:var(--game-rose)] ${i < lives ? 'fill-[var(--game-rose)]' : 'fill-none'}`} strokeWidth="1.65" strokeLinejoin="round"><path d="M12 21 4.4 13.7C-2.1 7.1 6.6.4 12 6.3c5.4-5.9 14.1.8 7.6 7.4Z"/></svg>)}
  </span>
}

const dashboardPanel = 'rounded-[1.75rem] border border-[var(--ui-glass-edge)] bg-[var(--game-panel)] text-[color:var(--ui-text)] shadow-[0_14px_38px_var(--game-shadow)] backdrop-blur-xl'
const gameInset = 'border border-[var(--ui-edge)] bg-[var(--game-inset)]'
const gamePrimary = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-cerulean bg-cerulean px-4 py-2.5 text-sm font-bold text-sapphire shadow-[0_3px_0_#456ea6] hover:bg-[#c4dcff] focus-visible:outline-[var(--ui-text)] enabled:active:translate-y-px disabled:cursor-not-allowed disabled:border-[var(--ui-edge)] disabled:bg-[var(--game-control)] disabled:text-[color:var(--game-muted)] disabled:shadow-none'
const gameSecondary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--ui-edge)] px-3.5 py-2 text-sm font-bold text-[color:var(--game-accent)] hover:bg-[var(--ui-hover)]'
const gameGoldText = 'text-[color:var(--game-gold)]'
const gameAccentText = 'text-[color:var(--game-accent)]'
const heroPanel = 'grid items-center gap-4 rounded-3xl border border-[var(--ui-edge)] bg-(image:--game-hero) p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] xl:p-6'
const levelHref = (module: Module, number: number) => `#${module}-level-${number}`
const units = ['Build your foundation', 'Put your skills to work']

function StarCompanion() {
  return <div className="relative mx-auto grid w-56 max-w-full place-items-center lg:col-start-2 lg:row-start-1 lg:w-72">
    <div aria-hidden="true" className="absolute top-1/2 left-1/2 size-36 max-w-[80%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-cerulean/25 bg-cerulean/10 ring-8 ring-cerulean/5 lg:size-44"/>
    <span aria-hidden="true" className="absolute left-[8%] top-[24%] text-sand"><QuestIcon symbol="star" size={19} filled/></span>
    <span aria-hidden="true" className="absolute right-[8%] bottom-[19%] text-cerulean"><QuestIcon symbol="star" size={15}/></span>
    <Nimbo mood="wave" holdingStar className="relative w-full drop-shadow-[0_10px_12px_#080e2277]"/>
  </div>
}

function LevelCards({ module, number, records, drafts }: { module: Module; number: number; records: Records; drafts: QuestDraftEntry[] }) {
  const [expanded, setExpanded] = useState(true)
  const count = passedCount(records, module)
  const activeCard = useRef<HTMLLIElement>(null)
  const scrollRegion = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!expanded) return
    const card = activeCard.current
    const region = scrollRegion.current
    if (card && region) region.scrollTop += card.getBoundingClientRect().top - region.getBoundingClientRect().top - 8
  }, [module, number, expanded])
  return <aside className={`${dashboardPanel} min-w-0 px-3 py-4 sm:p-4 ${expanded ? '' : 'self-start'}`} aria-labelledby="quest-levels-title">
    <div className="flex flex-wrap items-center justify-between gap-2 px-2">
      <h2 id="quest-levels-title" className="text-2xl leading-tight font-bold">Quest levels</h2>
      <button type="button" className={gameSecondary} aria-expanded={expanded} aria-controls="quest-level-cards" onClick={() => setExpanded(value => !value)}>
        {expanded ? 'Hide' : 'Show'}<span className="sr-only"> quest levels</span>
        <svg aria-hidden="true" viewBox="0 0 16 16" className={`size-4 shrink-0 ${expanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="m4 6 4 4 4-4"/></svg>
      </button>
    </div>
    <p className="mt-1 px-2 text-sm text-[color:var(--game-muted)]">{count} / {levelCount} cleared{expanded ? ' · Clear a level to unlock the next' : ''}</p>
    <div id="quest-level-cards" hidden={!expanded} ref={scrollRegion} tabIndex={0} role="region" aria-label="Scrollable level cards" className="mt-3 max-h-[32rem] overflow-y-auto overscroll-contain rounded-xl px-2 py-2 lg:max-h-[min(58rem,70svh)] [scrollbar-color:var(--ui-edge)_var(--game-inset)]">
      <ol className="grid gap-3">
        {questData[module].map((level, i) => {
          const n = i + 1
          const entry = records[module][n]
          const open = unlocked(records, module, n)
          const draft = drafts.find(item => item.module === module && item.number === n)?.draft
          const current = n === number
          const action = draft ? 'Resume' : entry?.passed ? 'Replay' : 'Play'
          return <li key={n} ref={current ? activeCard : undefined} className="min-w-0">
            {(i === 0 || i === 5) && <p className="mb-3 rounded-lg bg-sand px-2.5 py-1.5 text-sm font-bold text-sapphire">Unit {i === 0 ? 1 : 2} · {units[i === 0 ? 0 : 1]}</p>}
            <div className={`rounded-2xl border p-3 ${current ? 'border-sand bg-[var(--game-selected)]' : gameInset}`}>
            <div className="flex min-w-0 items-start gap-3 md:flex-col lg:flex-row">
              <div className={`relative size-14 shrink-0 overflow-hidden rounded-full border-[3px] bg-sapphire shadow-[0_3px_0_#080e22] ${current ? 'border-sand' : open ? 'border-cerulean' : 'border-[#657795]'}`}>
                <QuestScene module={module} level={n} compact/>
                {!open && <span className="absolute inset-0 grid place-items-center bg-sapphire/75 text-white"><QuestIcon symbol="lock" size={19}/></span>}
              </div>
              <div className="min-w-0">
                <p className={`text-sm font-semibold ${current ? gameGoldText : gameAccentText}`}>Level {n}</p>
                <h3 className="font-bold leading-tight wrap-anywhere">{level.title}</h3>
                <p className="mt-1 text-sm leading-snug text-[color:var(--game-muted)] wrap-anywhere">{level.topic}</p>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <span className={`${gameGoldText} inline-flex items-center gap-1 text-sm font-semibold`}><QuestIcon symbol="star" size={17} filled/>{entry?.passed ? `${entry.stars} / ${startingLives} earned` : `Up to ${startingLives} stars`}</span>
              {current ? <span className="text-sm font-bold">{open ? 'Current level' : 'Locked'}</span>
                : open ? <a href={levelHref(module, n)} aria-label={`${action} level ${n}: ${level.title}`} className={current ? `${gamePrimary} min-h-11!` : gameSecondary}>{action}</a>
                  : <span className="text-sm font-semibold">Locked</span>}
            </div>
            </div>
          </li>
        })}
      </ol>
    </div>
  </aside>
}

function PointsMeter({ number, points, maximum }: { number: number; points: number; maximum: number }) {
  const fill = `${100 * points / maximum}%`
  return <aside className={`${dashboardPanel} grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 py-3 md:flex md:min-h-72 md:flex-col md:gap-3 md:px-2 md:py-4 md:text-center`} aria-label={`Level ${number} points`}>
    <div>
      <p className="text-sm font-bold">Level points</p>
      <p className={`${gameGoldText} text-sm font-semibold tabular-nums`}>{points} / {maximum} pts</p>
    </div>
    <div role="progressbar" aria-label={`Points earned in level ${number}`} aria-valuemin={0} aria-valuemax={maximum} aria-valuenow={points} aria-valuetext={`${points} of ${maximum} points`} className="relative order-3 col-span-2 h-3 w-full overflow-hidden rounded-full bg-sapphire ring-1 ring-[#657795] dark:bg-[var(--game-control)] md:order-0 md:h-auto md:w-3 md:flex-1">
      <div style={{ '--meter-fill': fill } as CSSProperties} className="absolute bottom-0 left-0 h-full w-[var(--meter-fill)] rounded-full bg-sand motion-safe:transition-[width,height] md:h-[var(--meter-fill)] md:w-full"/>
    </div>
    <span className="grid size-9 place-items-center rounded-full bg-sand text-sapphire"><QuestIcon symbol="star" size={19} filled/></span>
  </aside>
}

function QuestDashboard({ module, number, records, drafts, run, onMap = false, children }: { module: Module; number: number; records: Records; drafts: QuestDraftEntry[]; run: Pick<Run, 'lives' | 'points' | 'streak'>; onMap?: boolean; children: ReactNode }) {
  const cleared = modules.reduce((total, key) => total + passedCount(records, key), 0)
  const rank = cleared === 2 * levelCount ? 'LitNum Champion' : cleared >= levelCount ? 'Quest Scholar' : cleared >= 5 ? 'Pathfinder' : cleared ? 'Explorer' : 'Rookie'
  const level = questData[module][number - 1]
  const stars = Object.values(records[module]).reduce((sum, entry) => sum + entry.stars, 0)
  return <div className={onMap ? 'mx-auto w-full max-w-2xl' : 'grid min-w-0 items-stretch gap-4 md:grid-cols-[minmax(0,2fr)_5.25rem_minmax(12rem,1fr)] lg:grid-cols-[minmax(0,65fr)_5.75rem_minmax(14rem,28fr)] lg:gap-5'}>
    <section className={`${dashboardPanel} min-w-0 p-4 sm:p-6 xl:p-8`} aria-labelledby="quest-dashboard-title">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <a href={onMap ? '#learning-paths' : `#${module}`} className={`${gameAccentText} inline-flex min-h-11 items-center rounded-lg text-sm font-bold hover:underline`}>← {onMap ? 'Learning paths' : 'Quest map'}</a>
        <div className="flex flex-wrap items-center gap-2.5 text-sm font-bold">
          {onMap && <span className={`${gameGoldText} inline-flex items-center gap-1 rounded-full border border-sand/55 bg-[var(--game-gold-tint)] px-2.5 py-1.5`} aria-label={`${stars} stars earned`}><QuestIcon symbol="star" size={16} filled/> {stars}</span>}
          <span className="inline-flex items-center rounded-full border border-[var(--ui-glass-edge)] bg-[var(--game-rose-tint)] px-2.5 py-1.5"><Hearts lives={run.lives}/></span>
          <span className={`${gameGoldText} inline-flex items-center gap-1 rounded-full border border-sand/55 bg-[var(--game-gold-tint)] px-2.5 py-1.5`}><QuestIcon symbol="bolt" size={16}/> {run.streak} streak</span>
        </div>
      </div>
      <p className={`${gameAccentText} text-sm font-bold tracking-wide uppercase`}>{onMap ? 'Choose your next challenge' : `${questNames[module]} quest · Level ${number}`}</p>
      <h1 id="quest-dashboard-title" className="mt-1 text-3xl leading-[1.08] font-bold tracking-tight sm:text-4xl xl:text-5xl">{onMap ? `${questNames[module]} quest` : level.title}</h1>
      <p className={`${gameGoldText} mt-3 inline-flex items-center gap-1.5 rounded-full border border-sand/60 bg-[var(--game-gold-tint)] px-3 py-1.5 text-sm font-bold`}><QuestIcon symbol="flag" size={15}/> Rank: {rank}</p>
      <div className="mt-5 min-w-0">{children}</div>
    </section>
    {!onMap && <>
      <PointsMeter number={number} points={run.points} maximum={maxLevelPoints(level.questions.length)}/>
      <LevelCards module={module} number={number} records={records} drafts={drafts}/>
    </>}
  </div>
}

function UnitBanner({ unit, title }: { unit: number; title: string }) {
  return <header className="relative z-10 mb-4 flex flex-col items-center text-center">
    <svg aria-hidden="true" viewBox="0 0 82 64" className="h-14 w-[4.5rem] drop-shadow-sm" strokeLinejoin="round">
      <path d="M5 57q4-10 18-8 5-7 18-3 11-6 20 1 12-2 16 10Z" fill="#96c3ff" stroke="#000f6e" strokeWidth="2"/>
      <path d="M16 51V27h8v7h8V18h5v5h7v-5h6v16h8v-7h8v24Z" fill="#f5f5eb" stroke="#000f6e" strokeWidth="2.5"/>
      <path d="M36 51v-8a5 5 0 0 1 10 0v8m-23-13h3m29 0h3" fill="none" stroke="#000f6e" strokeWidth="2.5" strokeLinecap="round"/>
      <path d="M41 18V5l16 4-16 5" fill="#e6c873" stroke="#000f6e" strokeWidth="2"/>
      <path d="M7 43V33m-5 5h10m60-17V11m-5 5h10" stroke="#e6c873" strokeWidth="2.5" strokeLinecap="round"/>
    </svg>
    <span className="relative -mt-2 inline-flex items-center bg-sand px-7 py-1 text-sm font-bold tracking-widest text-sapphire uppercase [clip-path:polygon(0_0,100%_0,94%_50%,100%_100%,0_100%,6%_50%)]">Unit {unit}</span>
    <h2 className="mt-2 text-lg leading-tight font-bold">{title}</h2>
  </header>
}

const pathPositions = ['col-span-2 justify-self-center', 'col-span-2 justify-self-center -translate-x-5', 'justify-self-end', 'justify-self-start', 'col-span-2 justify-self-center translate-x-5']

function MapLevel({ module, number, records, draft, current, position }: { module: Module; number: number; records: Records; draft?: QuestDraft; current: boolean; position: string }) {
  const level = questData[module][number - 1]
  const entry = records[module][number]
  const open = unlocked(records, module, number)
  const action = draft ? 'Resume' : entry?.passed ? 'Replay' : 'Play'
  const label = open ? `${action} level ${number}: ${level.title}${entry?.passed ? `, ${entry.stars} of ${startingLives} stars earned` : ''}` : `Level ${number}: ${level.title}, locked. Pass level ${number - 1} to unlock.`
  const node = <>
    <span className={`relative grid size-18 shrink-0 place-items-center rounded-full border-[3px] p-[3px] sm:size-21 ${current ? 'border-sand bg-sand/20 ring-4 ring-sand/20 shadow-[0_4px_0_#8b6426]' : open ? 'border-cerulean bg-[var(--game-selected)] shadow-[0_4px_0_#406495]' : 'border-[var(--ui-edge)] bg-[var(--game-inset)] shadow-[0_4px_0_var(--game-shadow)]'}`}>
      <span className="relative size-full overflow-hidden rounded-full">
        <QuestScene module={module} level={number} compact/>
        {!open && <span className="absolute inset-0 grid place-items-center bg-[#10192b]/80 text-white"><QuestIcon symbol="lock" size={23}/></span>}
      </span>
      {entry?.passed && <span className="absolute -right-2 -bottom-1 grid size-7 place-items-center rounded-full border-2 border-sapphire bg-sand text-sapphire"><QuestIcon symbol="star" size={15} filled/></span>}
    </span>
    <span className="mt-2 max-w-full text-center text-sm leading-snug font-bold wrap-anywhere">{level.title}</span>
    <span className={`text-sm font-semibold ${current || entry?.passed ? gameGoldText : gameAccentText}`}>{!open ? 'Locked' : entry?.passed && !draft ? `${entry.stars}/${startingLives} stars` : current || draft ? action : `Level ${number}`}</span>
  </>
  const tile = 'flex w-full max-w-36 flex-col items-center gap-0.5 rounded-2xl p-1.5 text-center'
  return <li className={`w-full max-w-36 min-w-0 ${position}`}>
    {open ? <a href={levelHref(module, number)} aria-label={label} className={`${tile} motion-safe:transition-transform motion-safe:hover:-translate-y-1`}>{node}</a> : <div role="group" aria-label={label} className={tile}>{node}</div>}
  </li>
}

export function QuestMap({ module, records, drafts }: { module: Module; records: Records; drafts: QuestDraftEntry[] }) {
  const queue = drafts.filter(item => item.module === module && unlocked(records, module, item.number))
  const next = queue[queue.length - 1]
  const count = passedCount(records, module)
  const number = next?.number ?? Math.min(count + 1, levelCount)
  const run = next?.draft.run ?? freshRun
  return <QuestDashboard module={module} number={number} records={records} drafts={drafts} run={run} onMap>
    <div className="relative isolate overflow-hidden rounded-3xl border border-[var(--ui-glass-edge)] bg-[var(--game-inset)] bg-[radial-gradient(ellipse_at_50%_12%,var(--game-halo),transparent_65%)] px-2 py-5 sm:px-5 sm:py-7">
      <p className="mx-auto mb-4 w-fit rounded-full border border-[var(--ui-edge)] bg-[var(--game-control)] px-3 py-1 text-sm font-bold">{count} / {levelCount} levels cleared</p>
      {units.map((title, index) => <section key={title} aria-label={`Unit ${index + 1}: ${title}`} className="mx-auto max-w-[22rem] [&+section]:mt-8 [&+section]:border-t [&+section]:border-[var(--ui-glass-edge)] [&+section]:pt-6">
        <UnitBanner unit={index + 1} title={title}/>
        <div className="relative isolate">
          <svg aria-hidden="true" viewBox="0 0 320 480" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 -z-10 size-full text-[color:var(--ui-edge)]">
            <path d="M160 34C160 86 138 111 138 150S94 221 94 274C94 225 224 225 224 274S181 340 181 394" stroke="currentColor" strokeWidth="2.5" strokeDasharray="2 9" strokeLinecap="round" vectorEffect="non-scaling-stroke" fill="none"/>
          </svg>
          <ol start={index * 5 + 1} className="grid grid-cols-2 gap-x-3 gap-y-3 sm:gap-x-5">
            {questData[module].slice(index * 5, index * 5 + 5).map((item, i) => {
              const n = index * 5 + i + 1
              return <MapLevel key={item.title} module={module} number={n} records={records} draft={drafts.find(item => item.module === module && item.number === n)?.draft} current={n === number} position={pathPositions[i]}/>
            })}
          </ol>
        </div>
      </section>)}
    </div>
  </QuestDashboard>
}

export function QuestProgress({ records }: { records: Records }) {
  const earned = earnedBadges(records)
  const completed = passedCount(records, 'literacy') + passedCount(records, 'numeracy')
  return <div className="grid gap-6">
    <div className="grid gap-3 sm:grid-cols-3">{[['bolt', 'Total points', totalPoints(records)], ['flag', 'Levels cleared', `${completed} / ${2 * levelCount}`], ['star', 'Badges earned', `${earned.length} / ${badges.length}`]].map(([symbol, label, value]) =>
      <div key={label} className={`${questGlassDark} flex items-center gap-4 p-4 sm:p-5`}><span className="grid size-12 shrink-0 place-items-center rounded-xl bg-sand text-sapphire"><QuestIcon symbol={String(symbol)}/></span><div><p className="text-sm">{label}</p><p className="font-serif text-3xl font-semibold">{value}</p></div></div>)}</div>
    <section className="grid gap-4 sm:grid-cols-2" aria-label="Quest progress">{modules.map(module => {
      const count = passedCount(records, module)
      const starCount = Object.values(records[module]).reduce((sum, entry) => sum + entry.stars, 0)
      return <div key={module} className={panel}><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-serif text-2xl font-semibold">{questNames[module]} quest</h2><span className="inline-flex items-center gap-1 text-sm font-bold"><QuestIcon symbol="star" size={18} filled/>{starCount} / {levelCount * startingLives} stars</span></div><p className="mt-3 mb-2 text-sm font-bold">{count} of {levelCount} levels cleared</p><Progress value={100 * count / levelCount} label={`${questNames[module]} levels cleared`}/><a href={`#${module}`} className={`${glassSecondary} mt-4`}>View quest map →</a></div>
    })}</section>
    <section className={panel}><h2 className="font-serif text-3xl font-semibold">Badge collection</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{badges.map(badge => {
      const hasBadge = earned.includes(badge.name)
      return <article key={badge.name} className={`${glassInset} rounded-xl p-4`}><span className={`mb-3 grid size-11 place-items-center rounded-xl ${hasBadge ? 'bg-sand text-sapphire' : 'bg-cerulean/40'}`}><QuestIcon symbol={badge.symbol}/></span><p className={eyebrow}>{hasBadge ? 'Earned' : 'Not yet earned'}</p><h3 className="mt-1 font-bold">{badge.name}</h3><p className="mt-1 text-sm">{badge.detail}</p></article>
    })}</div></section>
  </div>
}

const kinds = { choice: 'Multiple choice', match: 'Matching', order: 'Arrange in order', scramble: 'Word scramble' }
const directions = {
  choice: 'Pick one answer.',
  match: 'Drag a tile onto its match, or select the tile and then its match.',
  order: 'Pick the items in order. Select an item again to remove it.',
  scramble: 'Pick the letter tiles in order to make a word.',
}
type Answer = number | number[] | null
type Feedback = { correct: boolean; points: number; bonus: number; detail?: string }
export type QuestEvent = { type: 'answer'; answer: number | number[] } | { type: 'revive' }
export type QuestDraft = {
  run: Run
  answer: Answer
  pick: number | null
  hint: boolean
  showStep: boolean
  feedback: Feedback | null
  reviewing: boolean
  events?: QuestEvent[]
  history?: QuestionReview[]
  hintedQuestions?: number[]
}
export type QuestDraftEntry = { module: Module; number: number; draft: QuestDraft }
const freshDraft: QuestDraft = { run: freshRun, answer: null, pick: null, hint: false, showStep: false, feedback: null, reviewing: false, events: [], history: [], hintedQuestions: [] }
const equal = (a: number[], b: number[]) => a.length === b.length && a.every((value, index) => value === b[index])
const inputStyle = 'min-h-12 rounded-xl border border-[var(--ui-edge)] px-3 py-2 text-left text-sm font-semibold shadow-[0_2px_0_var(--game-shadow)]'
const toggleStyle = (selected: boolean) => `${inputStyle} ${selected ? 'border-[var(--game-accent)]! bg-[var(--game-selected)]' : 'bg-[var(--game-control)] hover:bg-[var(--ui-hover)]'}`

function WordScramble({ question, selected, onChange }: { question: Extract<Question, { kind: 'scramble' }>; selected: number[]; onChange: (next: number[]) => void }) {
  const word = selected.map(index => question.letters[index]).join('')
  return <div className={`${gameInset} rounded-xl p-3 sm:p-5`}>
    <div className="flex flex-wrap gap-1.5">{question.letters.map((_, index) => {
      const letter = word[index]
      return letter ? <button key={index} type="button" aria-label={`Remove ${letter} from slot ${index + 1}`} title="Click to remove letter" onClick={() => onChange(selected.filter((_, i) => i !== index))} className="grid size-8 place-items-center rounded-lg border border-dashed border-[var(--game-accent)] bg-[var(--game-selected)] text-lg font-bold hover:bg-[var(--ui-hover)] focus-visible:outline-[var(--ui-text)] sm:size-10">{letter}</button>
        : <span key={index} aria-hidden="true" className="grid size-8 place-items-center rounded-lg border border-dashed border-[var(--ui-edge)] bg-[var(--game-control)] text-lg font-bold sm:size-10"/>
    })}</div>
    <p role="status" className="sr-only">{word ? `Your word: ${[...word].join(' ')}` : 'No letters selected.'}</p>
    <div className="mt-4 flex flex-wrap gap-2">{question.letters.map((letter, index) => {
      const used = selected.includes(index)
      return <button key={index} type="button" aria-label={`${letter}, tile ${index + 1}${used ? ', used' : ''}`} aria-disabled={used} onClick={() => { if (!used) onChange([...selected, index]) }} className={`grid size-11 place-items-center rounded-xl border text-xl font-bold focus-visible:outline-[var(--ui-text)] ${used ? 'border-[var(--ui-edge)] bg-[var(--game-control)] text-[color:var(--game-muted)]' : 'border-sand bg-sand text-sapphire hover:bg-[#f8e0a0]'}`}>{letter}</button>
    })}</div>
    <div className="mt-2 flex gap-2">
      <button type="button" aria-disabled={!selected.length} onClick={() => { if (selected.length) onChange(selected.slice(0, -1)) }} className="min-h-11 rounded px-2 text-sm font-bold underline underline-offset-4 aria-disabled:no-underline">Undo letter</button>
      <button type="button" aria-disabled={!selected.length} onClick={() => { if (selected.length) onChange([]) }} className="min-h-11 rounded px-2 text-sm font-bold underline underline-offset-4 aria-disabled:no-underline">Clear</button>
    </div>
  </div>
}

function formatAnswer(question: Question, answer: number | number[]): ReactNode {
  if (question.kind === 'choice') {
    const idx = typeof answer === 'number' ? answer : -1
    return <span>{question.options[idx] ?? 'Unknown choice'}</span>
  }
  if (!Array.isArray(answer)) return <span>Unknown answer</span>
  if (question.kind === 'scramble') {
    return <span className="font-bold tracking-wider uppercase">{answer.map(index => question.letters[index] ?? '').join('')}</span>
  }
  if (question.kind === 'match') {
    return <ul className="mt-1 space-y-1">{question.terms.map((term, termIndex) => {
      const targetIndex = answer.indexOf(termIndex)
      return <li key={term}><span className="font-semibold">{term}</span> → {targetIndex >= 0 ? question.targets[targetIndex] : 'Not matched'}</li>
    })}</ul>
  }
  return <ol className="mt-1 list-decimal space-y-1 pl-5">{answer.map((optionIndex, pos) => <li key={pos}>{question.options[optionIndex] ?? ''}</li>)}</ol>
}

function formatCorrectAnswer(question: Question): ReactNode {
  if (question.kind === 'choice') return <span>{question.options[question.answer]}</span>
  if (question.kind === 'scramble') return <span className="font-bold tracking-wider uppercase">{question.word}</span>
  if (question.kind === 'match') {
    return <ul className="mt-1 space-y-1">{question.terms.map((term, termIndex) =>
      <li key={term}><span className="font-semibold">{term}</span> → {question.targets[question.targetByTerm[termIndex]]}</li>
    )}</ul>
  }
  return <ol className="mt-1 list-decimal space-y-1 pl-5">{question.solution.map((optionIndex, pos) => <li key={pos}>{question.options[optionIndex]}</li>)}</ol>
}

function AnswerReview({ questions, review, backLabel = 'Back to results', onBack, headingRef }: {
  questions: Question[]
  review: LevelReview
  backLabel?: string
  onBack: () => void
  headingRef: RefObject<HTMLHeadingElement | null>
}) {
  const [filter, setFilter] = useState<'all' | 'missed'>('all')
  const firstTryCount = review.items.filter(item => item.attempts.length === 1 && item.attempts[0]?.correct).length
  const retriedCount = review.items.filter(item => item.attempts.length > 1 || (item.attempts.length > 0 && !item.attempts[0]?.correct)).length
  const visibleItems = filter === 'missed'
    ? review.items.filter(item => item.attempts.length > 1 || (item.attempts.length > 0 && !item.attempts[0]?.correct))
    : review.items

  return <section className={`${gameInset} rounded-3xl p-4 sm:p-6`} aria-labelledby="review-answers-title">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 id="review-answers-title" ref={headingRef} tabIndex={-1} className="text-2xl leading-tight font-bold sm:text-3xl">Review answers</h2>
        <p className="mt-1 text-sm text-[color:var(--game-muted)]">{review.completed ? `All ${review.items.length} questions reviewed` : `Showing ${review.items.length} ${review.items.length === 1 ? 'question' : 'questions'} attempted`}</p>
      </div>
      <button type="button" className={gameSecondary} onClick={onBack}>← {backLabel}</button>
    </div>

    <dl className="mt-4 grid gap-2 sm:grid-cols-3">
      <div className="rounded-xl border border-[var(--ui-edge)] bg-[var(--game-raised)] px-3.5 py-2.5">
        <dt className="text-xs font-bold tracking-wide text-[color:var(--game-muted)] uppercase">First try</dt>
        <dd className={`${gameGoldText} mt-0.5 text-xl font-bold tabular-nums`}>{firstTryCount} / {review.items.length}</dd>
      </div>
      <div className="rounded-xl border border-[var(--ui-edge)] bg-[var(--game-raised)] px-3.5 py-2.5">
        <dt className="text-xs font-bold tracking-wide text-[color:var(--game-muted)] uppercase">Needed retries</dt>
        <dd className="mt-0.5 text-xl font-bold tabular-nums">{retriedCount}</dd>
      </div>
      <div className="rounded-xl border border-[var(--ui-edge)] bg-[var(--game-raised)] px-3.5 py-2.5">
        <dt className="text-xs font-bold tracking-wide text-[color:var(--game-muted)] uppercase">Total points</dt>
        <dd className={`${gameGoldText} mt-0.5 inline-flex items-center gap-1 text-xl font-bold tabular-nums`}><QuestIcon symbol="bolt" size={17}/>{review.points} pts</dd>
      </div>
    </dl>

    <div role="group" aria-label="Filter reviewed questions" className="mt-4 flex flex-wrap gap-2">
      <button type="button" aria-pressed={filter === 'all'} onClick={() => setFilter('all')} className={`${gameSecondary} ${filter === 'all' ? 'border-[var(--game-accent)]! bg-[var(--game-selected)]' : ''}`}>All ({review.items.length})</button>
      <button type="button" aria-pressed={filter === 'missed'} onClick={() => setFilter('missed')} className={`${gameSecondary} ${filter === 'missed' ? 'border-[var(--game-accent)]! bg-[var(--game-selected)]' : ''}`}>Missed on first try ({retriedCount})</button>
    </div>

    {visibleItems.length === 0 ? <p className="mt-4 rounded-xl border border-[var(--ui-edge)] bg-[var(--game-raised)] p-4 text-sm font-semibold">Great work! You got every attempted question right on the first try.</p> : <ol className="mt-4 grid gap-4">
      {visibleItems.map(item => {
        const q = questions[item.questionIndex]
        if (!q) return null
        const earnedPts = item.attempts.reduce((sum, attempt) => sum + attempt.points + attempt.bonus, 0)
        return <li key={item.questionIndex} className="rounded-2xl border border-[var(--ui-edge)] bg-[var(--game-panel)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ui-edge)] pb-3">
            <div>
              <p className="text-sm font-bold">Question {item.questionIndex + 1} of {questions.length}</p>
              <p className="text-xs font-semibold text-[color:var(--game-muted)]">{kinds[q.kind]}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {item.hintUsed && <span className={`${gameGoldText} inline-flex items-center gap-1 rounded-full border border-sand/60 bg-[var(--game-gold-tint)] px-2.5 py-0.5 text-xs font-bold`}><QuestIcon symbol="light" size={13}/>Hint used</span>}
              <span className={`${gameGoldText} inline-flex items-center gap-1 text-sm font-bold tabular-nums`}><QuestIcon symbol="bolt" size={14}/>+{earnedPts} pts</span>
            </div>
          </div>

          {q.context && <div className="mt-3 rounded-xl border border-[var(--ui-edge)] border-l-4 border-l-cerulean bg-[var(--game-raised)] px-3.5 py-2.5 text-sm">
            <p className={`${gameAccentText} mb-0.5 text-xs font-bold uppercase`}>Scenario</p>
            <p className="leading-relaxed">{q.context}</p>
          </div>}

          <h3 className="mt-3 text-base leading-snug font-bold sm:text-lg">{q.prompt}</h3>

          <div className="mt-3">
            <p className="text-xs font-bold tracking-wide text-[color:var(--game-muted)] uppercase">Your attempts</p>
            <ol className="mt-2 grid gap-2">
              {item.attempts.map((attempt, idx) => <li key={idx} className={`rounded-xl border px-3.5 py-2.5 text-sm ${attempt.correct ? 'border-sand/65 bg-[var(--game-gold-tint)]' : 'border-[var(--game-rose)]/75 bg-[var(--game-rose-tint)]'}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`inline-flex items-center gap-1.5 font-bold ${attempt.correct ? gameGoldText : 'text-[color:var(--game-rose)]'}`}>
                    <QuestIcon symbol={attempt.correct ? 'check' : 'close'} size={16}/>
                    Attempt {idx + 1}: {attempt.correct ? 'Correct' : 'Incorrect'}
                  </span>
                  <span className="text-xs font-bold tabular-nums">
                    +{attempt.points + attempt.bonus} pts{attempt.bonus > 0 ? ` (includes +${attempt.bonus} streak bonus)` : ''}
                  </span>
                </div>
                <div className="mt-1.5 leading-relaxed">{formatAnswer(q, attempt.answer)}</div>
              </li>)}
            </ol>
          </div>

          <div className="mt-3 rounded-xl border border-[var(--ui-edge)] bg-[var(--game-raised)] px-3.5 py-2.5 text-sm">
            <p className={`${gameAccentText} text-xs font-bold uppercase`}>Correct answer</p>
            <div className="mt-1 leading-relaxed font-semibold">{formatCorrectAnswer(q)}</div>
            <p className="mt-2 leading-relaxed"><strong>Why:</strong> {q.explanation}</p>
          </div>
        </li>
      })}
    </ol>}

    <div className="mt-5 flex justify-end">
      <button type="button" className={gameSecondary} onClick={onBack}>← {backLabel}</button>
    </div>
  </section>
}

export function QuestLevel({ module, number, records, save, onComplete, drafts, draft, saveDraft, frame }: {
  module: Module
  number: number
  records: Records
  save: (next: Records) => void
  onComplete?: (module: Module, level: number, events: QuestEvent[], hintedQuestions: number[]) => Promise<{ records: Records; added: number; stars: number; review: LevelReview } | null>
  drafts: QuestDraftEntry[]
  draft?: QuestDraft
  saveDraft: (next: QuestDraft | null) => void
  frame: (content: ReactNode, questionIndex?: number) => ReactNode
}) {
  const level = questData[module][number - 1]
  const [summary, setSummary] = useState<{ run: Run; stars: number; added: number; earned: string[]; review: LevelReview } | null>(null)
  const [reviewView, setReviewView] = useState<'results' | 'saved' | null>(null)
  const [savingCompletion, setSavingCompletion] = useState(false)
  const [completionError, setCompletionError] = useState('')
  const [answerPop, setAnswerPop] = useState<{ id: number; correct: boolean; points: number; bonus: number; lives: number; streak: number } | null>(null)
  const [reaction, setReaction] = useState<'sad' | 'hopeful' | null>(null)
  const [sleepy, setSleepy] = useState(false)
  const popId = useRef(0)
  const started = draft !== undefined
  const { answer, pick, hint, showStep, feedback, reviewing } = draft ?? freshDraft
  const run = draft?.run ?? summary?.run ?? freshRun
  const closed = Boolean(feedback?.correct)
  const heading = useRef<HTMLHeadingElement>(null)
  const moveFocus = useRef(started)
  useEffect(() => {
    if (moveFocus.current) {
      heading.current?.focus()
      moveFocus.current = false
    }
  }, [started, run.index, run.lives, reviewing, summary, reviewView])
  useEffect(() => {
    if (!answerPop) return
    const timer = window.setTimeout(() => setAnswerPop(null), 1850)
    return () => window.clearTimeout(timer)
  }, [answerPop])
  useEffect(() => {
    if (!reaction) return
    const timer = window.setTimeout(() => setReaction(null), 1500)
    return () => window.clearTimeout(timer)
  }, [reaction, feedback])
  useEffect(() => {
    if (!started || !run.lives || closed) return
    let timer: number
    function resetIdle() {
      window.clearTimeout(timer)
      setSleepy(false)
      timer = window.setTimeout(() => setSleepy(true), 45000)
    }
    resetIdle()
    window.addEventListener('pointerdown', resetIdle)
    window.addEventListener('keydown', resetIdle)
    window.addEventListener('scroll', resetIdle, { passive: true })
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('pointerdown', resetIdle)
      window.removeEventListener('keydown', resetIdle)
      window.removeEventListener('scroll', resetIdle)
    }
  }, [started, run.lives, run.index, closed])
  const question = level.questions[run.index]
  const list = Array.isArray(answer) ? answer : []
  const matches = question.kind === 'match' ? question.targets.map((_, i) => list[i] ?? -1) : []
  const ready = question.kind === 'match' ? matches.every(value => value >= 0) : question.kind === 'order' ? list.length === question.options.length : question.kind === 'scramble' ? list.length === question.letters.length : typeof answer === 'number'

  function updateDraft(patch: Partial<QuestDraft>) {
    if (draft) saveDraft({ ...draft, ...patch })
  }
  const setAnswer = (value: Answer) => updateDraft({ answer: value })
  const setPick = (value: number | null) => updateDraft({ pick: value })

  function start() {
    moveFocus.current = true
    setSummary(null)
    setReviewView(null)
    setReaction(null)
    setSleepy(false)
    setAnswerPop(null)
    saveDraft(freshDraft)
  }

  function match(term: number, target: number) {
    if (question.kind !== 'match' || closed || term < 0 || term >= question.terms.length) return
    updateDraft({ answer: matches.map((value, i) => i === target ? term : value === term ? -1 : value), pick: null })
  }

  function check() {
    if (!ready || closed || !run.lives) return
    const correct = question.kind === 'choice' ? answer === question.answer : question.kind === 'scramble' ? list.map(index => question.letters[index]).join('') === question.word : question.kind === 'match' ? matchesSolution(question, matches) : equal(list, question.solution)
    const result = scoreAnswer(run, correct)
    let detail: string | undefined
    if (!correct) {
      if (question.kind === 'choice') detail = `Correct answer: ${question.options[question.answer]}`
      else if (question.kind === 'scramble') detail = `The clue describes the word ${question.word}.`
      else if (question.kind === 'match') {
        const count = question.targetByTerm.filter((target, term) => matches[target] === term).length
        detail = `${count} of ${question.targets.length} pairs were correct.`
      } else {
        const firstMismatch = question.solution.findIndex((option, index) => list[index] !== option)
        detail = `Correct step ${firstMismatch + 1}: ${question.options[question.solution[firstMismatch]]}`
      }
    }
    const recordedAnswer: number | number[] = question.kind === 'match'
      ? [...matches]
      : Array.isArray(answer)
        ? [...answer]
        : (answer as number)
    const nextEvents: QuestEvent[] = [...(draft?.events ?? []), { type: 'answer', answer: recordedAnswer }]
    const hintedList = draft?.hintedQuestions ?? []
    const hintUsed = hint || hintedList.includes(run.index)
    const prevHistory = draft?.history ?? []
    const existingItem = prevHistory.find(item => item.questionIndex === run.index)
    const nextAttempt: ReviewAttempt = { answer: recordedAnswer, correct, points: result.points, bonus: result.bonus }
    const nextHistory: QuestionReview[] = existingItem
      ? prevHistory.map(item => item.questionIndex === run.index
        ? { ...item, hintUsed: item.hintUsed || hintUsed, attempts: [...item.attempts, nextAttempt] }
        : item)
      : [...prevHistory, { questionIndex: run.index, attempts: [nextAttempt], hintUsed }]
    const nextHinted = hintUsed && !hintedList.includes(run.index) ? [...hintedList, run.index] : hintedList
    updateDraft({
      run: result.run,
      events: nextEvents,
      history: nextHistory,
      hintedQuestions: nextHinted,
      ...(!correct ? { answer: null, pick: null } : {}),
      feedback: { correct, points: result.points, bonus: result.bonus, detail },
    })
    setReaction(correct ? null : 'sad')
    setAnswerPop({
      id: ++popId.current,
      correct,
      points: result.points,
      bonus: result.bonus,
      lives: result.run.lives,
      streak: result.run.streak,
    })
    if (!correct && !result.run.lives) moveFocus.current = true
  }

  function revive() {
    if (!reviewing || run.lives !== 0 || run.revived) return
    moveFocus.current = true
    setReaction('hopeful')
    setAnswerPop(null)
    const nextEvents: QuestEvent[] = [...(draft?.events ?? []), { type: 'revive' }]
    updateDraft({ run: reviveRun(run), events: nextEvents, reviewing: false, feedback: null, answer: null, pick: null })
  }

  async function next() {
    if (!closed || !run.lives || savingCompletion) return
    setAnswerPop(null)
    setCompletionError('')
    moveFocus.current = true
    const currentEvents = draft?.events ?? []
    const currentHistory = draft?.history ?? []
    const currentHinted = draft?.hintedQuestions ?? []
    if (run.index + 1 < level.questions.length) {
      saveDraft({ ...freshDraft, run: { ...run, index: run.index + 1, attempts: 0 }, events: currentEvents, history: currentHistory, hintedQuestions: currentHinted })
      return
    }
    const existing = earnedBadges(records)
    if (onComplete) {
      setSavingCompletion(true)
      try {
        const verified = await onComplete(module, number, currentEvents, currentHinted)
        if (verified) {
          save(verified.records)
          setSummary({
            run,
            stars: verified.stars,
            added: verified.added,
            earned: earnedBadges(verified.records).filter(badge => !existing.includes(badge)),
            review: verified.review,
          })
          saveDraft(null)
          return
        }
      } catch (err) {
        setCompletionError(err instanceof Error ? err.message : 'Could not save your score. Please try again.')
        return
      } finally {
        setSavingCompletion(false)
      }
    }
    const previous = records[module][number]
    const stars = starsForRun(run)
    const localReview: LevelReview = { completed: true, points: run.points, stars, items: currentHistory }
    const best = { points: Math.max(previous?.points ?? 0, run.points), passed: true, stars: Math.max(previous?.stars ?? 0, stars), review: localReview }
    const updated = { ...records, [module]: { ...records[module], [number]: best } }
    save(updated)
    setSummary({ run, stars, added: best.points - (previous?.points ?? 0), earned: earnedBadges(updated).filter(badge => !existing.includes(badge)), review: localReview })
    saveDraft(null)
  }

  const portalTarget = typeof document !== 'undefined' ? (document.querySelector<HTMLElement>('body [data-theme]') ?? document.body) : null
  const answerPopOverlay = answerPop && portalTarget && createPortal(
    <div key={answerPop.id} aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className={`${dashboardPanel} relative w-full max-w-[18.5rem] px-6 py-5 text-center shadow-[0_22px_54px_#080e2270] motion-safe:animate-[nimbo-pop_1.85s_cubic-bezier(0.22,1,0.36,1)_both] ${answerPop.correct ? 'border-sand/85 bg-[var(--ui-solid)]!' : 'border-[var(--game-rose)]/80 bg-[var(--ui-solid)]!'}`}>
        <div className="relative mx-auto flex w-fit items-center justify-center">
          {answerPop.correct && <>
            <span className="absolute -top-1 -left-3 text-sand motion-safe:animate-[nimbo-sparkle_900ms_ease-in-out_infinite]"><QuestIcon symbol="star" size={18} filled/></span>
            <span className="absolute top-2 -right-3 text-cerulean motion-safe:animate-[nimbo-sparkle_900ms_ease-in-out_250ms_infinite]"><QuestIcon symbol="star" size={15} filled/></span>
            <span className="absolute -bottom-1 left-0 text-sand motion-safe:animate-[nimbo-sparkle_900ms_ease-in-out_450ms_infinite]"><QuestIcon symbol="star" size={12} filled/></span>
          </>}
          <div className={!answerPop.correct ? 'motion-safe:animate-[nimbo-shake_480ms_ease-in-out_140ms]' : undefined}>
            <Nimbo
              mood={answerPop.correct ? (answerPop.bonus > 0 ? 'excited' : 'happy') : (answerPop.lives === 0 ? 'crying' : 'sad')}
              holdingStar={answerPop.correct && answerPop.bonus > 0}
              className="w-32 drop-shadow-[0_8px_12px_#080e2240]"
            />
          </div>
        </div>
        {answerPop.correct ? <>
          <p className={`mt-1 font-serif text-2xl leading-tight font-bold ${gameGoldText}`}>Correct!</p>
          <p className="mt-1 text-lg font-bold tabular-nums">+{answerPop.points + answerPop.bonus} points</p>
          {answerPop.bonus > 0 && <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-sand px-3 py-1 text-xs font-bold text-sapphire"><QuestIcon symbol="bolt" size={13}/>Streak bonus +{answerPop.bonus}</p>}
        </> : <>
          <p className="mt-1 font-serif text-2xl leading-tight font-bold text-[color:var(--game-rose)]">Not quite</p>
          <p className="mt-1 text-base font-bold tabular-nums">+0 points</p>
          <div className="mt-2 flex flex-col items-center gap-1">
            <Hearts lives={answerPop.lives}/>
            <p className="text-xs font-semibold text-[color:var(--game-muted)]">{answerPop.lives === 0 ? 'No lives left' : `${answerPop.lives} ${answerPop.lives === 1 ? 'life' : 'lives'} left`}</p>
          </div>
        </>}
      </div>
    </div>,
    portalTarget,
  )

  const display = (content: ReactNode, questionIndex?: number) => <>
    {answerPopOverlay}
    {frame(
      <QuestDashboard module={module} number={number} records={records} drafts={drafts} run={run}>{content}</QuestDashboard>,
      questionIndex,
    )}
  </>
  const mapLink = <a href={`#${module}`} className={gameSecondary}>← Quest map</a>
  if (!unlocked(records, module, number)) return display(<div className={`${gameInset} rounded-2xl p-5`}><QuestIcon symbol="lock" size={28}/><h2 className="mt-2 text-2xl font-bold">This level is locked</h2><p className="mt-2 mb-5">Pass level {number - 1} to unlock it.</p>{mapLink}</div>)
  if (started && !run.lives) {
    const attemptedHistory = draft?.history ?? []
    if (run.revived && reviewView === 'results' && attemptedHistory.length > 0) {
      return display(
        <AnswerReview
          questions={level.questions}
          review={{ completed: false, points: run.points, stars: 0, items: attemptedHistory }}
          backLabel="Back to results"
          onBack={() => { moveFocus.current = true; setReviewView(null) }}
          headingRef={heading}
        />,
        run.index,
      )
    }
    return display(<section className={`${gameInset} rounded-3xl p-5 text-center sm:p-7`}>
      {run.revived ? <NimboRetry/> : <Nimbo mood={reviewing ? 'hopeful' : 'sad'} className="mx-auto w-28"/>}
      <h2 ref={heading} tabIndex={-1} className="mt-2 text-3xl font-bold text-[color:var(--game-rose)]">{run.revived ? 'Game Over' : reviewing ? 'Review to revive' : 'Out of lives'}</h2>
      <p className="mt-2 text-sm leading-relaxed">{run.revived ? "Nimbo says: Let's try again! Your completed levels and badges are safe." : reviewing ? 'Read this explanation, then restore one life to retry the same question.' : 'Nimbo is here to help. You can revive once by reviewing the explanation.'}</p>
      {reviewing && <div className={`${gameInset} mt-4 rounded-xl p-4 text-left text-sm leading-relaxed`}>
        <h3 className="font-bold">{question.prompt}</h3><p className="mt-2">{question.explanation}</p>
        {feedback?.detail && <p className="mt-2">{feedback.detail}</p>}
      </div>}
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {run.revived ? <button type="button" className={gamePrimary} onClick={start}>Restart Level</button>
          : reviewing ? <button type="button" className={gamePrimary} onClick={revive}>Restore 1 life</button>
          : <button type="button" className={gamePrimary} onClick={() => { moveFocus.current = true; updateDraft({ reviewing: true }) }}>Revive</button>}
        {run.revived && attemptedHistory.length > 0 && <button type="button" className={gameSecondary} onClick={() => { moveFocus.current = true; setAnswerPop(null); setReviewView('results') }}>Review answers</button>}
        {mapLink}
      </div>
    </section>, run.index)
  }
  if (summary) {
    if (reviewView === 'results') {
      return display(
        <AnswerReview
          questions={level.questions}
          review={summary.review}
          backLabel="Back to results"
          onBack={() => { moveFocus.current = true; setReviewView(null) }}
          headingRef={heading}
        />,
        run.index,
      )
    }
    const canAdvance = number < levelCount && unlocked(records, module, number + 1)
    const answerPoints = run.first * 10 + (run.solved - run.first) * 5
    return display(<section className={`${gameInset} rounded-3xl bg-[radial-gradient(ellipse_at_50%_27%,var(--game-halo),transparent_55%)] p-5 text-center sm:p-8`}>
      <h2 ref={heading} tabIndex={-1} className={`${gameGoldText} text-3xl font-bold sm:text-4xl`}>Level complete!</h2>
      <Nimbo mood="excited" holdingStar className="mx-auto my-2 w-52 max-w-full drop-shadow-[0_8px_12px_#080e2266]"/>
      <p className="mt-2 text-sm leading-relaxed">{run.solved}/{level.questions.length} correct · {run.revived ? 'Revived · 1 star earned' : `${run.lives} ${run.lives === 1 ? 'life' : 'lives'} remaining`}</p>
      <dl className="mt-5 grid gap-2 text-left">
        {[['Answer points', answerPoints], ['Streak bonus', run.points - answerPoints], ['Run score', run.points], ['Added to your total', summary.added]].map(([label, value]) =>
          <div key={label} className={`${gameInset} flex justify-between gap-2 rounded-xl px-3 py-2.5 text-sm sm:px-4`}><dt className="font-semibold">{label}</dt><dd className={`${gameGoldText} inline-flex shrink-0 items-center gap-1.5 font-bold`}><QuestIcon symbol="bolt" size={15}/> {value} pts</dd></div>)}
      </dl>
      <div className={`${gameGoldText} mt-4 flex flex-wrap items-center justify-center gap-2 text-sm font-semibold`}><span>Stars earned</span><Stars count={summary.stars}/></div>
      {summary.earned.length > 0 && <ul aria-label="Badges earned" className="mt-4 flex flex-wrap justify-center gap-2">{summary.earned.map(badge => <li key={badge} className="rounded-full bg-sand px-3 py-1 text-sm font-bold text-sapphire">{badge}</li>)}</ul>}
      {number === levelCount && <p className="mt-4 font-bold">You’ve reached the end of the {questNames[module]} quest.</p>}
      <div className="mt-6 grid gap-2">
        {canAdvance ? <a href={`#${module}-level-${number + 1}`} className={gamePrimary}>Continue to level {number + 1} →</a>
          : <button className={gamePrimary} onClick={start}>Replay level</button>}
        <button type="button" className={`${gameSecondary} w-full`} onClick={() => { moveFocus.current = true; setReviewView('results') }}>Review answers</button>
        <div className="flex flex-wrap justify-center gap-3">
          {canAdvance && <button className="min-h-11 rounded-lg px-3 text-sm font-bold hover:bg-white/15" onClick={start}>Replay level</button>}
          <a href={`#${module}`} className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-bold hover:bg-white/15">Quest map</a>
        </div>
      </div>
    </section>, run.index)
  }
  if (!started) {
    const savedReview = records[module][number]?.review
    if (reviewView === 'saved' && savedReview) {
      return display(
        <AnswerReview
          questions={level.questions}
          review={savedReview}
          backLabel="Back to level"
          onBack={() => { moveFocus.current = true; setReviewView(null) }}
          headingRef={heading}
        />,
      )
    }
    return display(<>
      <div className={heroPanel}>
        <StarCompanion/>
        <div className="lg:col-start-1 lg:row-start-1">
          <h2 ref={heading} tabIndex={-1} className="text-2xl leading-tight font-bold">{level.topic}</h2>
          <p className="mt-2 text-sm leading-relaxed">Nimbo is here to help. Start with {startingLives} lives and 1 revive.</p>
          <p className="mt-2 text-sm">{level.questions.length} challenges · Free hints</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className={`${gamePrimary} w-full lg:w-auto`} onClick={start}>Play level {number} →</button>
            {savedReview && <button type="button" className={`${gameSecondary} w-full lg:w-auto`} onClick={() => { moveFocus.current = true; setReviewView('saved') }}>Review answers</button>}
          </div>
        </div>
      </div>
      <details className={`${gameInset} mt-4 rounded-2xl px-4`}>
        <summary className="min-h-11 py-3 text-sm font-bold">Quick lesson &amp; example</summary>
        <p className="mb-2 text-sm leading-relaxed">{level.lesson}</p>
        <p className="pb-4 text-sm leading-relaxed"><strong>Example:</strong> {level.example}</p>
      </details>
    </>)
  }

  const mood: NimboMood = feedback?.correct ? feedback.bonus ? 'excited' : 'happy' : reaction ?? (sleepy ? 'sleepy' : hint ? 'hint' : run.lives === 1 ? 'worried' : 'thinking')
  const message = mood === 'excited' ? `${run.streak} in a row!` : mood === 'happy' ? 'You got it!' : mood === 'sad' ? 'One life lost. Try the same question again.' : mood === 'hopeful' ? 'One life restored. Let’s try again!' : mood === 'worried' ? 'One life left. Take your time.' : mood === 'sleepy' ? 'I’ll be here when you’re ready.' : mood === 'hint' ? 'Let’s look at the clue together.' : 'Take your time. Look for a clue.'
  const answered = run.index + Number(closed)
  return display(<>
    <section>
      <div className="mb-3 grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <div className={`${gameInset} rounded-2xl px-3 py-2 text-sm leading-snug sm:px-4`}>
          <strong className={`${gameAccentText} mb-0.5 block text-sm`}>Nimbo</strong>
          <p className={mood === 'excited' ? `${gameGoldText} text-lg font-bold` : undefined}>{message}</p>
        </div>
        <Nimbo mood={mood} className="w-20 sm:w-24"/>
      </div>
      <div className={`${gameInset} rounded-3xl`}>
      <div className="grid gap-3 rounded-t-3xl border-b border-[var(--ui-edge)] bg-[var(--game-raised)] px-3 py-3 sm:px-4">
        <div role="progressbar" aria-label="Challenges answered" aria-valuemin={0} aria-valuemax={level.questions.length} aria-valuenow={answered} className="flex gap-1.5">
          {level.questions.map((_, i) => <span key={i} className={`h-2 flex-1 rounded-full ${i < answered ? 'bg-sand' : i === run.index ? 'bg-cerulean' : 'bg-[#546480]'}`}/>)}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-bold">Question {run.index + 1} of {level.questions.length}</p>
          <p className="text-sm text-[color:var(--game-muted)]">{kinds[question.kind]}</p>
        </div>
        <button type="button" className={`${gameSecondary} ${hint ? 'border-sand/75! bg-[var(--game-gold-tint)] text-[color:var(--game-gold)]!' : ''}`} aria-expanded={hint} aria-controls="quest-hint" onClick={() => {
          const nextHint = !hint
          const hintedList = draft?.hintedQuestions ?? []
          const nextHinted = nextHint && !hintedList.includes(run.index) ? [...hintedList, run.index] : hintedList
          updateDraft({ hint: nextHint, hintedQuestions: nextHinted })
        }}><QuestIcon symbol="light" size={17}/>{hint ? 'Hide hints' : 'Get a hint'}</button>
        </div>
      </div>
      <div className="p-3 sm:p-5">
      {question.context && <div id="quest-context" className="mb-4 rounded-xl border border-[var(--ui-edge)] border-l-4 border-l-cerulean bg-[var(--game-raised)] px-4 py-3"><p className={`${gameAccentText} mb-1 text-sm font-bold`}>Scenario</p><p className="text-sm leading-relaxed">{question.context}</p></div>}
      <h2 ref={heading} tabIndex={-1} id="quest-question" aria-describedby={question.context ? 'quest-context' : undefined} className="text-xl leading-snug font-bold sm:text-2xl">{question.prompt}</h2>
      <p className="mt-2 text-sm">{directions[question.kind]}</p>
      <div id="quest-hint" hidden={!hint} className="mt-3 rounded-xl border border-sand/60 bg-[var(--game-gold-tint)] px-4 py-3 text-sm">
        <p><strong className={gameGoldText}>Clue:</strong> {question.hint}</p>
        <button type="button" className="min-h-11 rounded px-1 text-sm font-bold underline underline-offset-4" aria-expanded={showStep} aria-controls="quest-hint-step" onClick={() => updateDraft({ showStep: !showStep })}>{showStep ? 'Hide next step' : 'Show me a next step'}</button>
        <p id="quest-hint-step" hidden={!showStep} role="status" className="border-t border-sand/35 pt-2 leading-relaxed">{showStep && guidedHint(question)}</p>
      </div>
      <form onSubmit={e => { e.preventDefault(); check() }}>
        <fieldset aria-labelledby="quest-question" disabled={closed} className="mt-5 grid gap-2">
          {question.kind === 'choice' && question.options.map((option, i) => <label key={option} className={`${toggleStyle(answer === i)} flex cursor-pointer items-center gap-2.5`}><input type="radio" name="choice" checked={answer === i} onChange={() => setAnswer(i)} className="size-4 shrink-0 accent-cerulean"/>{option}</label>)}
          {question.kind === 'scramble' && <WordScramble question={question} selected={list} onChange={setAnswer}/>}
          {question.kind === 'match' && <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid content-start gap-2"><p className="text-sm font-bold">Tiles</p>{question.terms.map((term, i) => <button key={term} type="button" draggable={!closed} aria-pressed={pick === i} className={`${toggleStyle(pick === i)} flex flex-wrap items-center justify-between gap-2`} onDragStart={e => e.dataTransfer.setData('text/plain', `tile-${i}`)} onClick={() => setPick(pick === i ? null : i)}>{term}{matches.includes(i) && <span className="rounded-full bg-cerulean px-2.5 py-0.5 text-xs text-sapphire">Placed</span>}</button>)}</div>
              <div className="grid content-start gap-2"><p className="text-sm font-bold">Match targets</p>{question.targets.map((target, i) => <button key={target} type="button" className={`${toggleStyle(matches[i] >= 0)} ${matches[i] < 0 ? 'border-dashed' : ''}`} onDragOver={e => { if (!closed) e.preventDefault() }} onDrop={e => { e.preventDefault(); const value = /^tile-(\d+)$/.exec(e.dataTransfer.getData('text/plain')); if (value) match(Number(value[1]), i) }} onClick={() => { if (pick !== null) match(pick, i); else setAnswer(matches.map((value, targetIndex) => targetIndex === i ? -1 : value)) }}>{target}<span className="block font-normal">{matches[i] < 0 ? 'No tile matched' : `Matched: ${question.terms[matches[i]]}`}</span></button>)}</div>
            </div>
          </>}
          {question.kind === 'order' && <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid content-start gap-2"><p className="text-sm font-bold">Available items</p>{question.options.map((option, i) => !list.includes(i) && <button key={option} type="button" className={toggleStyle(false)} onClick={() => setAnswer([...list, i])}>{option}</button>)}</div>
              <div className={`${gameInset} grid content-start gap-2 rounded-xl border-dashed p-2`}><p className="text-sm font-bold">Your order</p>{list.length === 0 && <p className="text-sm">No items added yet.</p>}{list.map((i, position) => <button key={i} type="button" className={toggleStyle(false)} onClick={() => setAnswer(list.filter(value => value !== i))}>{position + 1}. {question.options[i]}</button>)}</div>
            </div>
          </>}
        </fieldset>
        <div role="status">{feedback && <div className={`mt-5 rounded-xl border p-4 ${feedback.correct ? 'border-sand/65 bg-[var(--game-gold-tint)]' : 'border-[var(--game-rose)] bg-[var(--game-rose-tint)]'}`}>
          <p className={`flex flex-wrap items-center gap-2 font-bold ${feedback.correct ? gameGoldText : 'text-[color:var(--game-rose)]'}`}><span className={feedback.correct ? 'motion-safe:animate-[quest-pop_450ms_ease-out]' : ''}><QuestIcon symbol={feedback.correct ? 'check' : 'heart'} size={20}/></span>{feedback.correct ? `Correct! +${feedback.points} points` : `Not quite. ${run.lives} ${run.lives === 1 ? 'life' : 'lives'} left.`}{feedback.bonus > 0 && <span className="rounded-full bg-sand px-2 py-1 text-xs text-sapphire">Streak bonus +{feedback.bonus}</span>}</p>
          {feedback.detail && <p className="mt-2 text-sm leading-relaxed">{feedback.detail}</p>}
          <p className="mt-2 text-sm leading-relaxed"><strong>Why:</strong> {question.explanation}</p>
          {!feedback.correct && <p className="mt-2 text-sm font-semibold">Use the explanation to retry this question.</p>}
        </div>}</div>
        {completionError && <p role="alert" className="mt-4 text-sm font-semibold text-[color:var(--ui-alert)]">{completionError}</p>}
        <div className="mt-5 flex flex-wrap gap-2.5">{closed ? <button type="button" disabled={savingCompletion} className={`${gamePrimary} flex-1`} onClick={() => { void next() }}>{savingCompletion ? 'Saving score…' : `${run.index + 1 === level.questions.length ? 'Finish level' : 'Next question'} →`}</button> : <button type="submit" className={`${gamePrimary} flex-1`} disabled={!ready}>{run.attempts > 0 ? 'Check retry' : 'Check answer'}</button>}{mapLink}</div>
      </form>
      </div>
      </div>
    </section>
  </>, run.index)
}
