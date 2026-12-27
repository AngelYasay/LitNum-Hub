import type { ReactNode } from 'react'
import type { Module } from './quest-data'

const ink = '#000F6E'
const paper = '#F5F5EB'
const gold = '#E6C873'
const sky = '#96C3FF'
const red = '#960F0F'
const mist = '#CCDFFF'
const dusk = '#24398A'

type Scene = { name: string; mood: 'day' | 'night' | 'room'; art: ReactNode }

function Tree({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <path d="M0 3v55m0-19-11-11m11 7 13-14" fill="none" stroke={ink} strokeWidth="2.5" strokeLinecap="round"/>
    <path d="M-18 29c-12-1-14-17-3-22-1-12 9-20 20-17C8-16 20-9 20 2c14 3 16 22 2 27-8 4-14 2-22-2-6 5-12 5-18 2Z" fill={gold} stroke={ink} strokeWidth="1.75"/>
    <path d="M-14 12c4 0 8 3 9 7m11-9c4-3 7-3 10-2" stroke={ink} strokeWidth="1.5" fill="none" strokeLinecap="round"/>
  </g>
}

function Owl({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`} stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
    <ellipse cx="0" cy="37" rx="29" ry="6" fill={ink} stroke="none" opacity=".14"/>
    <path d="M-21-17-23-32l15 7a32 32 0 0 1 16 0l15-7-2 15c8 10 7 35-2 44C8 38-9 38-20 27c-9-9-9-34-1-44Z" fill={gold}/>
    <path d="M-23 2c-10 7-11 20-4 22 5 0 7-8 8-13m42-9c10 7 11 20 4 22-5 0-7-8-8-13" fill={sky}/>
    <path d="M-14 31v5m6-4v5m16-5v5m6-6v5" />
    <path d="M-15 18q15-10 30 0v9q-15 11-30 0Z" fill={paper} stroke="none"/>
    <path d="M0-11c-10-15-27-1-17 11 5 5 11 4 17 0 6 4 12 5 17 0C27-12 10-26 0-11Z" fill={paper}/>
    <circle cx="-8" cy="-6" r="2.5" fill={ink}/><circle cx="8" cy="-6" r="2.5" fill={ink}/>
    <path d="m-4 2 4 5 4-5Z" fill={red}/>
    <path d="m-13 16 8 5 5-5 5 5 8-5" fill="none" stroke={red}/>
  </g>
}

function Robot({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`} stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
    <ellipse cy="39" rx="31" ry="6" fill={ink} stroke="none" opacity=".16"/>
    <path d="M-10 26v11h-7m27-11v11h7M0-24v-10m-19 47-9 5-3-7m50 2 9 5 3-7" fill="none" strokeWidth="3"/>
    <circle cy="-36" r="4" fill={red}/>
    <rect x="-24" y="-25" width="48" height="31" rx="9" fill={paper}/>
    <rect x="-19" y="-19" width="38" height="18" rx="5" fill={ink}/>
    <circle cx="-8" cy="-10" r="2.5" fill={sky} stroke="none"/><circle cx="8" cy="-10" r="2.5" fill={sky} stroke="none"/>
    <rect x="-17" y="6" width="34" height="23" rx="6" fill={sky}/>
    <path d="m-5 17 4 4 8-9" fill="none" stroke={red} strokeWidth="2.5"/>
  </g>
}

function Book({ x, y, color, height }: { x: number; y: number; color: string; height: number }) {
  return <g transform={`translate(${x} ${y - height})`} stroke={ink} strokeWidth="1.5">
    <rect width="15" height={height} rx="2" fill={color}/><path d={`M3 8h9m-9 5h9m-9 ${height - 20}h9`} fill="none"/>
  </g>
}

function challengeScene(module: Module, name: string, mood: Scene['mood'], symbol: string): Scene {
  const literacy = module === 'literacy'
  return {
    name,
    mood,
    art: <>
      <g stroke={ink} strokeWidth="2" strokeLinejoin="round">
        <path d="M63 194h174l-8 24H70Z" fill={gold}/>
        <path d="M76 218v14m147-14v14" fill="none"/>
        <rect x="75" y="77" width="145" height="106" rx="12" fill={dusk}/>
        <rect x="85" y="87" width="125" height="86" rx="7" fill={literacy ? paper : mist}/>
        <circle cx="148" cy="130" r="31" fill={literacy ? gold : sky} stroke="none"/>
        <path d={symbol} transform="translate(124 106)" strokeWidth="2.75" strokeLinecap="round" fill="none"/>
        <path d="M134 183v11m28-11v11" fill="none"/>
        <path d="M246 96h35m-35 10h24" stroke={mood === 'night' ? paper : ink} strokeLinecap="round" opacity=".55"/>
      </g>
      {literacy ? <Owl x={246} y={181} scale={0.86}/> : <Robot x={246} y={181} scale={0.86}/>}
    </>,
  }
}

const scenes: Record<Module, Scene[]> = {
  literacy: [
    { name: 'The Storybook Library', mood: 'room', art: <>
      <g stroke={ink} strokeWidth="2" strokeLinejoin="round">
        <rect x="43" y="57" width="132" height="136" rx="5" fill={dusk}/>
        {[116, 174].map((y, i) => <g key={y}>
          {[32, 41, 36, 29, 39, 34].map((height, j) => <Book key={j} x={53 + j * 18} y={y} height={height - i * (j % 3)} color={[sky, gold, paper, red][(i + j) % 4]}/>)}
          <rect x="41" y={y} width="136" height="7" rx="2" fill={gold}/>
        </g>)}
        <path d="M210 116c0-17 13-32 31-32s31 15 31 32v48h-62Z" fill={sky}/><path d="M241 85v79m-31-34h62" fill="none"/><path d="M218 155l14-14 12 10 12-18 13 20" stroke={paper} strokeWidth="4" fill="none"/>
        <path d="M129 206q26-18 51-2 26-17 52 1v30q-26-11-52 3-27-14-51-3Z" fill={paper}/><path d="M180 204v34m-40-23q17-5 30 1m20 0q13-6 30-1" fill="none"/>
        <path d="m286 186 11 20h-22Zm0 20v19m-12 0h24" fill={red} strokeLinecap="round"/>
      </g>
      <Owl x={231} y={186} scale={0.82}/>
    </> },
    { name: 'The Clue Garden', mood: 'day', art: <>
      <Tree x={61} y={119} scale={1.15}/><Tree x={297} y={135} scale={0.9}/>
      <g stroke={ink} strokeWidth="2" strokeLinejoin="round">
        <path d="M106 193h146l-17 26H119Z" fill={gold}/><path d="M117 219v12m119-12v12m-113-25h108" fill="none"/>
        <path d="M135 194q-9-29-26-25 1 18 26 25Zm18 0q-7-38 7-41 12 17-7 41Zm66 0q5-30 24-32 0 19-24 32Z" fill={sky}/>
        <path d="M191 192v-33m-17 4 17 8 17-9" fill="none"/><circle cx="191" cy="151" r="12" fill={red}/><circle cx="191" cy="151" r="5" fill={gold}/>
        <path d="M103 85v46m-20-46h56l13 12-13 12H83Z" fill={paper}/><path d="M94 97h32" strokeLinecap="round"/>
      </g>
      <Owl x={259} y={172} scale={0.8}/>
    </> },
    { name: 'Lantern Trail', mood: 'night', art: <>
      <g fill={dusk} stroke={sky} strokeOpacity=".65" strokeWidth="1.25">{[44, 81, 268, 307].map((x, i) => <path key={x} d={`M${x} ${108 + i % 2 * 17}l-19 42h10l-15 25h21v11h6v-11h21l-15-25h10Z`}/>)}</g>
      <path d="M172 245q-53-29-22-52t62-40l7 5q-29 34-36 39t78 48Z" fill={gold} opacity=".7"/>
      <path d="M209 170v33m-13-31 14-18 14 18Z" stroke={ink} strokeWidth="2" fill={red}/>
      <circle cx="117" cy="162" r="34" fill={gold} opacity=".26"/><circle cx="117" cy="162" r="23" fill={gold} opacity=".32"/>
      <path d="M107 149h20v22h-20zm-2 22h24m-21-22 9-10 9 10" stroke={ink} strokeWidth="2" fill={gold} strokeLinejoin="round"/>
      <Owl x={157} y={190} scale={0.82}/>
    </> },
    { name: 'The Evidence Workshop', mood: 'room', art: <>
      <g stroke={ink} strokeWidth="2" strokeLinejoin="round">
        <rect x="52" y="70" width="187" height="110" rx="7" fill={gold}/>
        <path d="M60 78h171v94H60Z" fill={dusk}/>
        <path d="m90 99 92 42m-46-36-42 46" stroke={gold} strokeDasharray="4 3"/>
        <rect x="74" y="85" width="39" height="34" rx="3" fill={paper} transform="rotate(-7 74 85)"/>
        <rect x="121" y="90" width="34" height="27" rx="3" fill={sky} transform="rotate(6 121 90)"/>
        <rect x="166" y="121" width="48" height="33" rx="3" fill={paper} transform="rotate(-6 166 121)"/>
        <rect x="74" y="135" width="42" height="23" rx="3" fill={gold}/>
        <path d="M81 94h22m-22 7h17m91 33 7-4 7 4m-25 10h25m-121 2h24" fill="none" strokeLinecap="round"/>
        <path d="M53 200h230v12H53zm12 12v23m206-23v23" fill={gold}/>
        <circle cx="173" cy="179" r="16" fill={sky}/><circle cx="173" cy="179" r="10" fill={paper}/><path d="m184 190 14 13" strokeWidth="6"/>
      </g>
      <Owl x={258} y={166} scale={0.9}/>
    </> },
    { name: 'The Story Stage', mood: 'room', art: <>
      <g stroke={ink} strokeWidth="2" strokeLinejoin="round">
        <rect x="55" y="69" width="230" height="151" rx="12" fill={ink}/>
        <path d="M73 83h194v124H73Z" fill={dusk}/>
        <path d="m137 83-54 120h183L205 83Z" fill={gold} opacity=".8" stroke="none"/>
        <path d="M65 74h62c-4 36-20 65-48 74l12 57H67Zm211 0h-62c4 36 20 65 48 74l-12 57h26Z" fill={red}/>
        <path d="M80 91v38m15-39-9 38m174-37v38m-15-39 9 38M80 150h16m148 0h16" stroke={gold} fill="none" strokeLinecap="round"/>
        <rect x="60" y="209" width="220" height="14" rx="4" fill={gold}/>
        <path d="M196 193v17m-8 0h17m-9-17-8-12" fill="none"/>
        <circle cx="187" cy="179" r="4" fill={sky}/>
      </g>
      <Owl x={154} y={170} scale={0.93}/>
    </> },
    challengeScene('literacy', 'The Debate Hall', 'room', 'M3 5h23v17H13l-7 6v-6H3Zm19 23v8h13l7 6v-6h3V19H32M9 12h11m-11 4h8'),
    challengeScene('literacy', 'The Verification Desk', 'night', 'M6 4h22v30H6ZM12 12h10m-10 7h7m13 18 7 7m-3-15a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z'),
    challengeScene('literacy', 'The Writers’ Studio', 'room', 'M7 5h22v37H7Zm6 10h10m-10 6h7m4 10 15-15 5 5-15 15-7 2Z'),
    challengeScene('literacy', 'The Layout Bench', 'day', 'M5 6h15v9H5Zm23 0h15v9H28ZM5 31h38v10H5Zm8-16v8h22v-8M24 23v8'),
    challengeScene('literacy', 'The Editorial Room', 'night', 'M6 7h36v34H6Zm5 6h26m-26 7h11v10H11Zm17 0h9m-9 5h9m-9 5h9m-26 5h26'),
  ],
  numeracy: [
    { name: 'Percentage Market', mood: 'day', art: <>
      <Tree x={292} y={129} scale={1}/>
      <g stroke={ink} strokeWidth="2" strokeLinejoin="round">
        <path d="M56 99h177v104H56Z" fill={paper}/><path d="M68 104h153v70H68Z" fill={dusk}/>
        <path d="m48 109 14-33h165l14 33Z" fill={gold}/>
        <path d="m80 76-9 33h28l7-33Zm58 0-2 33h29l-3-33Zm53 0 4 33h29l-9-33Z" fill={red}/>
        <path d="M49 109h191v10q-14 14-28 0-14 14-28 0-14 14-28 0-14 14-28 0-14 14-28 0-14 14-28 0-12 11-23 0Z" fill={gold}/>
        <path d="M51 175h185v30H51Z" fill={gold}/><path d="M63 186h162" fill="none"/>
        <path d="M84 174v-29l15-7 15 7v29Zm80 0v-28h29v28" fill={sky}/>
        <path d="M110 93h68v28h-68Z" fill={paper}/><g transform="translate(144 107)"><path d="m-8 8 16-16"/><circle cx="-7" cy="-5" r="3" fill={sky}/><circle cx="7" cy="5" r="3" fill={sky}/></g>
      </g>
      <Robot x={247} y={186} scale={0.87}/>
    </> },
    { name: 'Ratio Ridge', mood: 'day', art: <>
      <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
        <path d="m36 161 57-85 46 62 29-29 47 52Z" fill={dusk}/><path d="m71 108 22-32 23 31-13-4-8 9-12-10Z" fill={paper}/>
        <path d="M120 163q46-18 68 0-44 27 12 41l107 41H158q-61-25-39-53 16-19 61-30" fill={paper}/>
        <path d="M62 198v35m-12-23 18-35 17 35Z" fill={gold}/>
        <path d="M233 94v78m-18-70h58l12 11-12 11h-58Zm-13 35 12-10h52v20h-52Z" fill={gold}/>
        <path d="M232 113h27m-36 24h29" fill="none"/><path d="m91 213 12-9 12 9m128-19 10-8 12 9" fill="none"/>
      </g>
      <Robot x={198} y={184} scale={0.85}/>
    </> },
    { name: 'Data Observatory', mood: 'night', art: <>
      <g stroke={ink} strokeWidth="2" strokeLinejoin="round">
        <circle cx="117" cy="95" r="22" fill={gold}/><ellipse cx="117" cy="95" rx="34" ry="8" transform="rotate(-24 117 95)" fill="none" stroke={sky} strokeWidth="2.4"/>
        <path d="M65 189v-22a65 65 0 0 1 130 0v22Z" fill={sky}/>
        <path d="M117 185v-13l40-65 21 12-34 66Z" fill={paper}/><path d="m151 117 26-39 25 16-26 39Z" fill={gold}/><path d="m177 78 6-9 25 17-6 8Z" fill={red}/>
        <path d="M60 188h141v33H60Z" fill={dusk}/><path d="M76 198h33v14H76zm74 0h33v14h-33Z" fill={gold}/>
        <rect x="224" y="104" width="69" height="60" rx="7" fill={paper}/>
        <path d="M234 114v39h49" fill="none"/><path d="M240 151v-14h8v14m4 0v-23h8v23m4 0v-33h8v33" fill={sky}/>
      </g>
      <Robot x={244} y={195} scale={0.8}/>
    </> },
    { name: 'The Budget Arcade', mood: 'room', art: <>
      <g stroke={ink} strokeWidth="2" strokeLinejoin="round">
        <path d="M58 196V86l11-19h102l13 24v105Z" fill={red}/><rect x="74" y="78" width="94" height="19" rx="4" fill={gold}/>
        <rect x="74" y="104" width="94" height="61" rx="7" fill={ink}/>
        <path d="M83 154q22-20 38 0 22-16 39 0" fill="none" stroke={sky}/>
        <circle cx="121" cy="126" r="14" fill={gold} stroke={paper}/><path d="M117 134v-17h4a4 4 0 0 1 0 8h-4m-3-4h11" fill="none" strokeLinecap="round"/>
        <path d="M70 177h106l-8 17H76Z" fill={gold}/><path d="M95 181v-13m-5-2a5 5 0 1 0 10 0 5 5 0 0 0-10 0Z" fill={red}/><circle cx="146" cy="182" r="3" fill={sky}/>
        <path d="M216 76h63v64h-63Z" fill={sky}/><path d="M225 86h45v8h-45Z" fill={paper}/>{[105, 117, 129].map(y => <path key={y} d={`M231 ${y}h6m5 0h6m5 0h6`} fill="none" strokeLinecap="round"/>)}
        <path d="M192 209h31l-4 12h-24Zm27-7h20l-3 12h-19Z" fill={gold}/>
      </g>
      <Robot x={266} y={184} scale={0.88}/>
    </> },
    { name: 'Field Trip Station', mood: 'day', art: <>
      <Tree x={51} y={130} scale={1.05}/><Tree x={300} y={109} scale={0.9}/>
      <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
        <path d="M65 191h228" strokeDasharray="14 8" fill="none"/><path d="M66 209h225" fill="none"/>
        <path d="M96 153v-33q0-17 17-17h113q13 0 21 15l26 37v29H96Z" fill={gold}/>
        <path d="M108 117h35v34h-35Zm46 0h35v34h-35Zm47 0h23q8 0 13 11l12 23h-48Z" fill={sky}/>
        <path d="M96 159h176v13H96Z" fill={red}/><path d="M96 177h15m149 0h13" stroke={paper} strokeWidth="4"/>
        <circle cx="132" cy="184" r="13" fill={ink}/><circle cx="132" cy="184" r="5" fill={paper}/><circle cx="235" cy="184" r="13" fill={ink}/><circle cx="235" cy="184" r="5" fill={paper}/>
        <path d="M69 197v-54m-11-6h22v17H58Z" fill={paper}/>
        <path d="M62 143h13m-12 5h8" fill="none"/>
      </g>
      <Robot x={178} y={196} scale={0.74}/>
    </> },
    challengeScene('numeracy', 'The Equation Vault', 'night', 'm5 12 11 13m0-13L5 25m19-11h18m-18 9h18m-18 9h18'),
    challengeScene('numeracy', 'The Geometry Yard', 'day', 'M5 39 23 7l18 32ZM23 7v32m0-8h8v8'),
    challengeScene('numeracy', 'The Probability Lab', 'room', 'M7 7h34v34H7Zm9 9h.1m16 0h.1m-8 8h.1m-8 8h.1m16 0h.1'),
    challengeScene('numeracy', 'The Savings Station', 'room', 'M5 22a16 16 0 1 1 32 0 16 16 0 0 1-32 0Zm20-7h-8v14m0-13h6a4 4 0 1 1 0 8h-6m-3-6h13m-13 3h13m8 16h9m-4-4v8'),
    challengeScene('numeracy', 'The Decision Observatory', 'night', 'M6 7v34h37M13 35V25h6v10Zm10 0V18h6v17Zm10 0V11h6v24Z'),
  ],
}

export function QuestScene({ module, level, compact = false, frameClass = 'rounded-2xl border border-[var(--ui-edge)] bg-alabaster shadow-sm' }: { module: Module; level: number; compact?: boolean; frameClass?: string }) {
  const scene = scenes[module][level - 1]
  const night = scene.mood === 'night'
  const room = scene.mood === 'room'
  return <figure className={compact ? 'absolute inset-0 overflow-hidden' : `min-w-0 overflow-hidden ${frameClass}`}>
    <svg aria-hidden="true" viewBox="0 0 340 245" preserveAspectRatio="xMidYMid slice" className={compact ? 'size-full' : 'block h-44 w-full sm:h-52 lg:h-auto'}>
      <rect width="340" height="245" fill={night ? ink : room ? mist : sky}/>
      {room ? <>
        {[22, 47, 307, 322].map(x => <path key={x} d={`M${x} 0v204`} stroke={ink} strokeOpacity=".13"/>)}
        <rect y="189" width="340" height="56" fill={sky}/>
        <path d="M0 206h340M0 232h340m-304 13 55-56m49 56 22-56m63 56-11-56m104 56-48-56" stroke={ink} strokeOpacity=".19" fill="none"/>
        <path d="M0 189h340" stroke={ink} strokeOpacity=".42" strokeWidth="2"/>
      </> : <>
        <circle cx="251" cy="58" r="27" fill={gold}/>
        {night ? <path d="M264 32a27 27 0 0 1-36 38 27 27 0 0 0 36-38Z" fill={paper}/> : <path d="M27 66h94c0-7-8-12-16-11-3-12-25-18-34-3-7-5-18-3-23 5-11-2-21 1-21 9Zm190 27h91c-2-7-10-8-16-7-5-11-21-13-29-4-8-4-20-1-24 5-11-3-18 1-22 6Z" fill={paper} opacity=".8"/>}
        <path d="M0 153q33-27 75-17 22-29 57-24 27 3 51 30 38-40 93-20 33-8 64 13v110H0Z" fill={night ? dusk : mist}/>
        <path d="M0 179q78-38 154-20 60-17 111 2 42-12 75 2v82H0Z" fill={night ? '#728CD6' : gold}/>
        <path d="M15 230q75-24 106-8m139 14q31-20 63-12" fill="none" stroke={night ? paper : ink} strokeOpacity=".28" strokeWidth="2" strokeLinecap="round"/>
      </>}
      <g fill={night ? paper : red} opacity={night ? '.9' : '.63'}>{[[33, 38], [102, 26], [154, 50], [202, 31], [300, 57], [315, 96]].map(([x, y]) => <path key={x} d={`M${x} ${y-4}q1 3 4 4-3 1-4 4-1-3-4-4 3-1 4-4Z`}/>)}</g>
      {scene.art}
    </svg>
    {!compact && <figcaption className="flex items-center gap-2.5 border-t border-white/65 px-4 py-3"><span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${night ? 'bg-sapphire' : 'bg-crimson'}`}/><span className="font-serif text-lg font-semibold">{scene.name}</span></figcaption>}
  </figure>
}
