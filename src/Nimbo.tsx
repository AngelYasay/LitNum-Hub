import { useEffect, useState } from 'react'

export type NimboMood = 'wave' | 'thinking' | 'hint' | 'happy' | 'excited' | 'sad' | 'worried' | 'hopeful' | 'crying' | 'encouraging' | 'sleepy'
const labels: Record<NimboMood, string> = {
  wave: 'waving and smiling', thinking: 'thinking', hint: 'looking at a clue', happy: 'giving a thumbs-up', excited: 'jumping with joy',
  sad: 'looking sad', worried: 'looking concerned', hopeful: 'sparkling with hope', crying: 'shedding a gentle tear',
  encouraging: 'smiling encouragingly', sleepy: 'dozing',
}

export default function Nimbo({ mood, showcase = false, holdingStar = false, className = '' }: { mood: NimboMood; showcase?: boolean; holdingStar?: boolean; className?: string }) {
  const sleepy = mood === 'sleepy'
  const down = mood === 'sad' || mood === 'crying'
  const worried = mood === 'worried'
  const delighted = showcase && mood === 'excited'
  const sparkle = mood === 'excited' || mood === 'hopeful'
  return <svg role="img" aria-label={`Nimbo ${labels[mood]}${holdingStar ? ' and holding a star' : ''}`} viewBox="-15 -5 194 145" className={`block shrink-0 ${className}`}>
    <ellipse cx="81" cy="125" rx="36" ry="5" fill="#000F6E" opacity=".17"/>
    <g key={mood} className={mood === 'excited' ? 'motion-safe:animate-[nimbo-hop_600ms_ease-out]' : showcase ? 'motion-safe:animate-[nimbo-float_4.4s_ease-in-out]' : 'motion-safe:animate-[nimbo-bob_420ms_ease-out]'}>
      <g stroke="#000F6E" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        <path d={mood === 'excited' ? 'M65 98q-5 12-15 11l-7-4m50-7q8 14 17 10l6-5' : 'M65 99v14q0 5-10 6m39-20v14q0 5 10 6'} fill="none"/>
        <NimboArm pose={mood === 'wave' || mood === 'excited' || mood === 'encouraging' ? 'raised' : 'resting'}/>
        {!holdingStar && <NimboArm right pose={mood === 'happy' ? 'thumb' : mood === 'excited' || mood === 'hint' || mood === 'hopeful' ? 'raised' : 'resting'}/>}
        <path d="M48 101c-16 1-27-8-27-20 0-11 8-20 20-22 0-13 10-23 23-23 6 0 11 2 15 5 4-10 13-16 24-16 16 0 28 12 29 27 9 4 15 12 15 22 0 15-12 27-28 27Z" fill="#96C3FF"/>
        <path d="M42 58q6-12 17-13m31-1q8-12 19-9" fill="none" stroke="#F5F5EB" strokeWidth="4" opacity=".8"/>
        {holdingStar && <g>
          <path d="M133 85q10 9 19 2" fill="none"/>
          <path d="m151 48 6 12 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2Z" fill="#E6C873"/>
          <path d="m150 55-4 9-9 1" fill="none" stroke="#F5F5EB" strokeWidth="2.5"/>
          <path d="M146 82q-1-6 3-6l3 3q1-4 4-3 4 2 2 7-3 6-8 5-4-1-4-6Z" fill="#96C3FF" strokeWidth="2.5"/>
        </g>}
      </g>
      <g fill="#000F6E" stroke="#000F6E" strokeWidth="2.6" strokeLinecap="round">
        {delighted ? <path d="M59 73q8-11 16 0m21 0q8-11 16 0" fill="none" strokeWidth="3.5"/>
          : sleepy ? <path d="M58 70q8 8 17 0m21 0q8 8 17 0" fill="none"/>
          : <><ellipse cx="67" cy={down ? '73' : '70'} rx="7" ry={down ? '8' : '10'} transform={down ? 'rotate(-15 67 73)' : undefined}/><ellipse cx="104" cy={down ? '73' : '70'} rx="7" ry={down ? '8' : '10'} transform={down ? 'rotate(15 104 73)' : undefined}/><g fill="#F5F5EB" stroke="none"><circle cx={mood === 'thinking' ? '69' : '65'} cy="67" r="2.5"/><circle cx={mood === 'thinking' ? '106' : '102'} cy="67" r="2.5"/></g></>}
        {(down || worried) && <path d="M59 63q4-4 11-6m29 0q7 2 11 6" fill="none"/>}
        {mood === 'thinking' && <path d="M98 57q7-4 13-1" fill="none"/>}
        {mood === 'hint' && <path d="M59 56q7-4 13 0m25-2q7-5 14-1" fill="none"/>}
        {sleepy || worried || mood === 'hint' ? <ellipse cx="86" cy="86" rx="4" ry={mood === 'hint' ? 5 : 3} fill="none"/>
          : mood === 'excited' ? <path d="M75 83q11 4 22 0-4 11-11 11t-11-11Z"/>
          : <path d={down ? 'M78 90q7-6 15 0' : mood === 'thinking' ? 'M81 88q5 2 10-1' : 'M76 83q9 13 19 0'} fill="none"/>}
      </g>
      {!down && <g fill="#F5F5EB" opacity=".8"><ellipse cx="53" cy="83" rx="7" ry="3"/><ellipse cx="117" cy="83" rx="7" ry="3"/></g>}
      {down && <path d={mood === 'crying' ? 'M112 80q-10 12 0 13 10-1 0-13Zm-64 23q-10 14 0 15 10-1 0-15Z' : 'M45 104q-9 13 0 14 9-1 0-14Zm73-1q-9 13 0 14 9-1 0-14Z'} fill="#CCDFFF" stroke="#000F6E" strokeWidth="2"/>}
      {sparkle && <path d="M27 26l3 8 8 3-8 3-3 8-3-8-8-3 8-3Zm109-10 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="#E6C873" stroke="#000F6E" strokeWidth="2"/>}
      {sleepy && <path d="M117 19h15l-15 13h15m7-21h10l-10 8h10" fill="none" stroke="#000F6E" strokeWidth="2.5" strokeLinecap="round"/>}
    </g>
  </svg>
}

const armPoses = {
  raised: { arm: 'M0 0Q-20-2-26-18', hand: 'translate(-29 -23) rotate(-23)' },
  resting: { arm: 'M0 0Q-12 12-23 11', hand: 'translate(-29 12) rotate(-105)' },
  thumb: { arm: 'M0 0Q-16 10-24 5', hand: 'translate(-29 1)' },
} as const

function NimboArm({ right = false, pose }: { right?: boolean; pose: keyof typeof armPoses }) {
  const { arm, hand } = armPoses[pose]
  return <g transform={right ? 'translate(134 77) scale(-1 1)' : 'translate(33 77)'}>
    <g className={`origin-top-left ${pose === 'raised' ? 'motion-safe:animate-[nimbo-wave_1.2s_ease-in-out]' : pose === 'thumb' ? 'motion-safe:animate-[nimbo-hand-bounce_650ms_ease-out]' : 'motion-safe:animate-[nimbo-hand-bounce_1.65s_ease-in-out_2]'}`}>
      <path d={arm} fill="none"/>
      <g transform={hand} fill="#96C3FF">
        <path d={pose === 'thumb'
          ? 'M7 8H-6q-4 0-5-4l-1-6q0-4 4-4h8v-7q0-4 4-4 3 0 3 4v10q5 1 5 5 0 6-5 6Z'
          : 'M-6 7q-5-3-5-8c0-3 3-4 5-2l2 3-2-9c-1-4 4-5 5-1l2 7 2-9c1-4 6-3 5 1L6-2q3-4 6-2c2 2 0 6-2 9Q5 12-2 11Z'}
        />
        <path d="M-4 4q3-3 7-2" fill="none" stroke="#F5F5EB" strokeWidth="1.8"/>
      </g>
    </g>
  </g>
}

export function NimboShowcase() {
  const [hovered, setHovered] = useState(false)
  const [greeted, setGreeted] = useState(false)
  return <button
    type="button"
    aria-label="Greet Nimbo"
    aria-pressed={greeted}
    onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(true) }}
    onPointerLeave={() => setHovered(false)}
    onClick={() => setGreeted(value => !value)}
    className="grid min-h-11 min-w-0 cursor-pointer place-items-center justify-self-center rounded-xl focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sapphire min-[360px]:col-start-2 min-[360px]:row-start-1"
  >
    <Nimbo mood={hovered || greeted ? 'excited' : 'wave'} showcase className="pointer-events-none w-[clamp(10rem,49vw,14rem)] max-w-full drop-shadow-[0_9px_9px_#000f6e30] lg:w-56"/>
  </button>
}

export function NimboRetry() {
  const [encourage, setEncourage] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => setEncourage(true), 1300)
    return () => window.clearTimeout(timer)
  }, [])
  return <Nimbo mood={encourage ? 'encouraging' : 'crying'} className="mx-auto w-28"/>
}
