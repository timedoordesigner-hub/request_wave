"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Building2, Maximize2, Minimize2, Sparkles, UserRound, Users, Volume2, VolumeX, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type RevealEntry = { id: string; name: string; count: number };
export type RevealSlide = {
  id: "team" | "branch" | "pic";
  label: string;
  title: string;
  /** "output" for team/branch, "task" for PIC (same meaning as Recap Yearly). */
  unit: string;
  /** Up to 3, best first. */
  entries: RevealEntry[];
};

const icons = { team: Users, branch: Building2, pic: UserRound } as const;

// Pure pseudo-random in [0,1): the same input always gives the same output, so server and client render alike.
const rand = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

function WinnerEmblem({ rank, size = "normal" }: { rank: 1 | 2 | 3; size?: "normal" | "large" }) {
  const scale = size === "large" ? "h-24 w-28 sm:h-32 sm:w-36" : "h-16 w-20 sm:h-20 sm:w-24";
  const metallic = rank === 1 ? ["#FFFBE5", "#FFD54A", "#ECA000", "#A86400"] : rank === 2 ? ["#FFFFFF", "#E1E4E9", "#9CA3AF", "#666B73"] : ["#FFF0DF", "#F5A86F", "#B65D2D", "#783714"];
  const id = `emblem-${rank}-${size}`;
  return (
    <svg viewBox="0 0 144 126" className={cn(scale, "overflow-visible drop-shadow-[0_8px_8px_rgba(15,23,42,0.16)]")} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="1" y2="1"><stop stopColor={metallic[0]}/><stop offset=".42" stopColor={metallic[1]}/><stop offset=".76" stopColor={metallic[2]}/><stop offset="1" stopColor={metallic[3]}/></linearGradient>
        <linearGradient id={`${id}-ribbon`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#10A875"/><stop offset=".55" stopColor="#08744F"/><stop offset="1" stopColor="#034F39"/></linearGradient>
        <linearGradient id={`${id}-shine`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#FFFFFF" stopOpacity=".82"/><stop offset=".48" stopColor="#FFFFFF" stopOpacity=".08"/><stop offset="1" stopColor="#5B3410" stopOpacity=".18"/></linearGradient>
        <filter id={`${id}-shadow`} x="-40%" y="-30%" width="180%" height="180%"><feGaussianBlur stdDeviation="3"/></filter>
      </defs>
      {/* emerald award ribbons */}
      <path d="M43 73L30 121L52 111L65 124L72 75Z" fill={`url(#${id}-ribbon)`} />
      <path d="M101 73L114 121L92 111L79 124L72 75Z" fill={`url(#${id}-ribbon)`} />
      <path d="M46 79L38 108L51 102L59 111L65 80Z" fill="#76D9AE" opacity=".42" />
      {/* medal / trophy shadow */}
      <ellipse cx="72" cy="91" rx="39" ry="7" fill="#0f172a" opacity=".12" filter={`url(#${id}-shadow)`} />
      {rank === 1 ? (
        <g>
          {/* trophy bowl with flared lip */}
          <path d="M46 24Q72 17 98 24L92 55Q88 70 72 76Q56 70 52 55Z" fill={`url(#${id}-metal)`} />
          <path d="M43 22Q72 14 101 22L99 30Q72 23 45 30Z" fill={`url(#${id}-metal)`} stroke="#D29216" strokeWidth="1.2" />
          <path d="M49 31Q35 28 36 40Q37 54 53 55M95 31Q109 28 108 40Q107 54 91 55" fill="none" stroke={`url(#${id}-metal)`} strokeWidth="7" strokeLinecap="round" />
          <path d="M50 31Q39 30 41 41Q42 48 51 50M94 31Q105 30 103 41Q102 48 93 50" fill="none" stroke="#FFF5B4" strokeOpacity=".8" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M72 29L76 38L86 39L79 45L81 55L72 50L63 55L65 45L58 39L68 38Z" fill="#FFF9D7" stroke="#D6950A" strokeWidth="1.5" />
          <path d="M64 73H80V85H64Z" fill={`url(#${id}-metal)`} />
          <path d="M56 84Q72 79 88 84L92 91Q72 96 52 91Z" fill={`url(#${id}-metal)`} />
          <path d="M48 24Q72 17 96 24" fill="none" stroke="#FFFFFF" strokeOpacity=".9" strokeWidth="2" />
          <path d="M56 31Q60 54 66 61" fill="none" stroke="#FFFFFF" strokeOpacity=".36" strokeWidth="3" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          {/* coin / shield silhouette */}
          {rank === 2 ? <circle cx="72" cy="46" r="34" fill={`url(#${id}-metal)`} /> : <path d="M72 9L105 23V47Q102 69 72 84Q42 69 39 47V23Z" fill={`url(#${id}-metal)`} />}
          {rank === 2 && <circle cx="72" cy="46" r="29" fill="none" stroke="#FFFFFF" strokeOpacity=".72" strokeWidth="2" />}
          {rank === 3 && <path d="M72 15L99 27V47Q96 65 72 77Q48 65 45 47V27Z" fill="none" stroke="#FFF3E2" strokeOpacity=".75" strokeWidth="2" />}
          <path d="M72 24L78 38L93 39L82 48L86 63L72 55L58 63L62 48L51 39L66 38Z" fill="#FFFCF4" fillOpacity=".92" stroke={metallic[3]} strokeWidth="1.8" />
          <path d="M50 25Q58 16 69 14" fill="none" stroke="#FFFFFF" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      <path d="M45 26Q72 17 99 26L93 54Q87 70 72 75Q57 70 51 54Z" fill={`url(#${id}-shine)`} opacity={rank === 1 ? ".42" : ".32"} />
    </svg>
  );
}

const cssVars = (vars: Record<string, string>) => vars as React.CSSProperties;

// Metal finishes for 1st / 2nd / 3rd.
const metal = {
  1: { colors: ["#FFF4B0", "#FFE066", "#FFC400", "#ECA000", "#A86400"], top: ["#FFFBE5", "#FFF0A3", "#FFD54A", "#FFC400"], ring: "#FFD54A", ink: "#704500", glow: "0 12px 35px rgba(236,160,0,0.24)" },
  2: { colors: ["#FFFFFF", "#F0F2F5", "#C8CDD4", "#9CA3AF", "#666B73"], top: ["#FFFFFF", "#F7F8FA", "#E1E4E9", "#B9BEC6"], ring: "#AEB4BC", ink: "#454A52", glow: "0 10px 28px rgba(100,116,139,0.18)" },
  3: { colors: ["#FFE0BF", "#FFB578", "#DA8549", "#B65D2D", "#783714"], top: ["#FFF0DF", "#FFD0A6", "#F5A86F", "#D47A3E"], ring: "#D88954", ink: "#713917", glow: "0 10px 28px rgba(161,84,39,0.2)" },
} as const;
const heights = { 1: "h-48 sm:h-[clamp(15rem,34vh,23rem)]", 2: "h-40 sm:h-[clamp(12rem,27vh,18rem)]", 3: "h-36 sm:h-[clamp(10rem,23vh,15rem)]" } as const;

// ---------------------------------------------------------------- stage
const star = "polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%)";

function SpotlightEffect({ lit }: { lit: Record<1 | 2 | 3, boolean> }) {
  const targets = [
    { rank: 2 as const, sx: 220, tx: 438 },
    { rank: 1 as const, sx: 800, tx: 800 },
    { rank: 3 as const, sx: 1380, tx: 1162 },
  ];
  return (
    <svg className="reveal-toplight pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="reveal-purple-beam" x1="0" y1="0" x2="0.4" y2="1"><stop stopColor="#FFFBE5" stopOpacity=".92"/><stop offset=".18" stopColor="#FFE680" stopOpacity=".66"/><stop offset=".52" stopColor="#F7D76A" stopOpacity=".34"/><stop offset=".85" stopColor="#EAC75F" stopOpacity=".12"/><stop offset="1" stopColor="#EAC75F" stopOpacity="0"/></linearGradient>
        <radialGradient id="reveal-purple-lamp"><stop stopColor="#FFFFFF"/><stop offset=".2" stopColor="#FFF4B8" stopOpacity=".98"/><stop offset=".56" stopColor="#FFD54A" stopOpacity=".56"/><stop offset="1" stopColor="#FFD54A" stopOpacity="0"/></radialGradient>
        <filter id="reveal-purple-soft"><feGaussianBlur stdDeviation="13"/></filter>
        <filter id="reveal-purple-glow"><feGaussianBlur stdDeviation="8"/></filter>
      </defs>
      {targets.map(({ rank, sx, tx }) => {
        const active = lit[rank];
        const topHalf = rank === 1 ? 48 : 42;
        const baseHalf = rank === 1 ? 154 : 140;
        return (
          <g key={rank} className="reveal-beam" style={{ opacity: active ? 1 : .2, transition: "opacity 900ms ease" }}>
            <path d={`M${sx-topHalf} 44 L${sx+topHalf} 44 L${tx+baseHalf} 735 Q${tx} 776 ${tx-baseHalf} 735 Z`} fill="url(#reveal-purple-beam)" filter="url(#reveal-purple-soft)" opacity={active ? 1 : .54} />
            <path d={`M${sx-topHalf*.62} 48 L${sx+topHalf*.62} 48 L${tx+baseHalf*.68} 716 Q${tx} 747 ${tx-baseHalf*.68} 716 Z`} fill="url(#reveal-purple-beam)" opacity={active ? .48 : .24} />
            <ellipse cx={tx} cy="736" rx={baseHalf+22} ry="24" fill="url(#reveal-purple-lamp)" opacity={active ? .92 : .28} />
          </g>
        );
      })}
      {/* Fixtures in both upper corners, with broad warm glow. */}
      {[220, 1380].map((x) => <g key={x}><circle cx={x} cy="45" r="43" fill="url(#reveal-purple-lamp)" filter="url(#reveal-purple-glow)"/><circle cx={x} cy="43" r="7" fill="#FFFBE5" opacity=".96"/><circle cx={x} cy="43" r="19" fill="none" stroke="#FFE680" strokeOpacity=".36" strokeWidth="2"/></g>)}
    </svg>
  );
}

function Backdrop({ lit }: { lit: Record<1 | 2 | 3, boolean> }) {
  const decor = ["#45C7FF", "#E8B65A", "#6F8CFF", "#D77BAE", "#4CCB93", "#E58C63", "#8F72E8"];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_52%_55%,#4E35A5_0%,#30206F_55%,#21154F_100%)]" aria-hidden="true">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,rgba(142,119,255,0.24)_0%,transparent_52%),radial-gradient(ellipse_at_90%_88%,rgba(107,63,190,0.28)_0%,transparent_45%)]" />
      <SpotlightEffect lit={lit} />
      {Array.from({ length: 26 }, (_, i) => {
        const color = decor[i % decor.length];
        const kind = i % 5;
        const x = 3 + rand(i, 51) * 94;
        const y = 4 + rand(i, 52) * 72;
        const size = 7 + Math.round(rand(i, 53) * 12);
        return <span key={`confetti-${i}`} className="reveal-float absolute" style={{ ...cssVars({ "--r0": `${Math.round(rand(i, 54) * 160)}deg`, "--dur": `${7 + Math.round(rand(i, 55) * 7)}s`, "--delay": `${-Math.round(rand(i, 56) * 8)}s` }), left: `${x}%`, top: `${y}%`, width: kind === 0 ? size * .55 : size, height: kind === 0 ? size * 1.7 : size * .75, background: color, borderRadius: kind === 2 ? "50%" : "2px", clipPath: kind === 1 ? "polygon(50% 0,100% 100%,0 100%)" : undefined, transform: `rotate(${Math.round(rand(i,57)*80-40)}deg)`, boxShadow: `0 0 10px ${color}66`, opacity: .82 }} />;
      })}
      {Array.from({ length: 17 }, (_, i) => <span key={`star-${i}`} className="absolute size-3 bg-amber-300" style={{ left: `${4 + rand(i,61)*92}%`, top: `${8 + rand(i,62)*72}%`, clipPath: star, filter: "drop-shadow(0 0 7px rgba(255,213,74,.92))", opacity: .92 }} />)}
      {Array.from({ length: 6 }, (_, i) => <span key={`ribbon-${i}`} className="reveal-ribbon absolute h-8 w-2 rounded-full border-x-2 border-[#e4a838]" style={{ left: `${8 + rand(i,71)*84}%`, top: `${18 + rand(i,72)*55}%`, transform: `rotate(${Math.round(rand(i,73)*90-45)}deg)`, background: "linear-gradient(90deg,#D99A25,#FFE48D,#D99A25)", opacity: .9 }} />)}
    </div>
  );
}

/** Soft floor light pools below each podium. Top beams live in the SVG Awards backdrop. */
function Spotlights({ lit }: { lit: Record<1 | 2 | 3, boolean> }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
      {([2, 1, 3] as const).map((rank) => (
        <span key={`under-${rank}`} className={cn("reveal-underlight absolute bottom-[-4%] h-[20%] w-[32%] -translate-x-1/2 rounded-full transition-opacity duration-[1500ms]", lit[rank] ? "opacity-30" : "opacity-0")} style={{ left: rank === 2 ? "17%" : rank === 1 ? "50%" : "83%", background: `radial-gradient(ellipse, ${metal[rank].ring}35 0%, ${metal[rank].ring}14 42%, transparent 76%)`, filter: "blur(24px)" }} />
      ))}
    </div>
  );
}

const celebrate = ["#FFD700", "#FFF7C2", "#ffffff", "#4ade80", "#86efac", "#34d399"];

function Confetti() {
  return (
    <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden" aria-hidden="true">
      {Array.from({ length: 48 }, (_, i) => (
        <span
          key={i}
          className="reveal-confetti absolute top-0"
          style={{
            ...cssVars({ "--dx": `${Math.round((rand(i, 14) - 0.5) * 260)}px`, "--rot": `${Math.round(360 + rand(i, 15) * 720)}deg`, "--dur": `${(2.8 + rand(i, 16) * 2.4).toFixed(2)}s`, "--delay": `${(rand(i, 17) * 0.8).toFixed(2)}s` }),
            left: `${Math.round(rand(i, 11) * 100)}%`,
            width: 6 + Math.round(rand(i, 12) * 7),
            height: 10 + Math.round(rand(i, 13) * 10),
            background: celebrate[i % celebrate.length],
            borderRadius: i % 3 === 0 ? "50%" : "2px",
          }}
        />
      ))}
    </div>
  );
}

const bursts = [
  { x: 22, y: 16, delay: 0 },
  { x: 78, y: 12, delay: 0.3 },
  { x: 50, y: 6, delay: 0.6 },
  { x: 32, y: 34, delay: 1.0 },
  { x: 68, y: 32, delay: 1.3 },
  { x: 50, y: 24, delay: 1.8 },
];

/** Firework bursts of gold, white and mint sparks around the top of the stage. */
function Fireworks() {
  return (
    <div className="pointer-events-none absolute inset-0 z-20" aria-hidden="true">
      {bursts.flatMap((burst, b) =>
        Array.from({ length: 18 }, (_, i) => {
          const angle = (i / 18) * Math.PI * 2 + rand(b, i) * 0.3;
          const dist = 80 + rand(b * 20 + i, 3) * 100;
          return (
            <span
              key={`${b}-${i}`}
              className="reveal-spark absolute rounded-full"
              style={{
                ...cssVars({ "--dx": `${Math.round(Math.cos(angle) * dist)}px`, "--dy": `${Math.round(Math.sin(angle) * dist)}px`, "--delay": `${burst.delay.toFixed(2)}s` }),
                left: `${burst.x}%`,
                top: `${burst.y}%`,
                width: i % 3 === 0 ? 7 : 5,
                height: i % 3 === 0 ? 7 : 5,
                background: celebrate[(b + i) % celebrate.length],
                boxShadow: "0 0 10px 2px rgba(255,236,150,0.8)",
              }}
            />
          );
        }),
      )}
    </div>
  );
}

/** Counts from 0 up to `to` once, after an optional delay. */
function CountUp({ to, delay = 0 }: { to: number; delay?: number }) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now() + (reduce ? 0 : delay);
    const duration = reduce ? 0 : 1200;
    let frame = 0;
    const tick = (now: number) => {
      const t = duration ? Math.min(1, Math.max(0, (now - start) / duration)) : 1;
      setValue(Math.round(to * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, delay]);
  return <>{value}</>;
}

function MetallicPodium({ rank, lit, width = "100%", height = "100%" }: { rank: 1 | 2 | 3; lit?: boolean; width?: string; height?: string }) {
  const m = metal[rank];
  const id = `podium-${rank}`;
  return (
    <svg className="absolute inset-0 size-full overflow-visible" style={{ width, height }} viewBox="0 0 320 220" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-front`} x1="0" y1="0" x2="1" y2=".85">{m.colors.map((c,i)=><stop key={i} offset={`${i/(m.colors.length-1)*100}%`} stopColor={c}/>)}</linearGradient>
        <linearGradient id={`${id}-top`} x1="0" y1="0" x2=".4" y2="1">{m.top.map((c,i)=><stop key={i} offset={`${i/(m.top.length-1)*100}%`} stopColor={c}/>)}</linearGradient>
        <linearGradient id={`${id}-left`} x1="0" y1="0" x2="1" y2="0"><stop stopColor="#fff" stopOpacity=".68"/><stop offset="1" stopColor="#fff" stopOpacity=".04"/></linearGradient>
        <linearGradient id={`${id}-right`} x1="0" y1="0" x2="1" y2="0"><stop stopColor={m.ink} stopOpacity=".02"/><stop offset="1" stopColor={m.ink} stopOpacity=".42"/></linearGradient>
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" stopOpacity=".58"/><stop offset=".4" stopColor="#fff" stopOpacity=".04"/><stop offset="1" stopColor="#fff" stopOpacity=".18"/></linearGradient>
        <filter id={`${id}-blur`} x="-30%" y="-40%" width="160%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>
      </defs>
      {/* soft ground reflection and contact shadow */}
      <ellipse cx="160" cy="207" rx="146" ry="10" fill="#1D1050" opacity=".25" filter={`url(#${id}-blur)`}/>
      <ellipse cx="160" cy="205" rx="132" ry="7" fill={m.ring} opacity={lit ? ".24" : ".06"} filter={`url(#${id}-blur)`}/>
      {/* Rectangular cuboid: four-corner top plane, straight four-corner front, vertical sides. */}
      <path d="M50 22 L270 22 L290 52 L30 52 Z" fill={`url(#${id}-top)`}/>
      <path d="M50 22 L30 52 L30 184 L50 196 Z" fill={`url(#${id}-left)`}/>
      <path d="M270 22 L290 52 L290 184 L270 196 Z" fill={`url(#${id}-right)`}/>
      <path d="M30 52 L290 52 L290 196 L30 196 Z" fill={`url(#${id}-front)`}/>
      <path d="M34 56 L286 56 L286 192 L34 192 Z" fill={`url(#${id}-sheen)`}/>
      {/* Soft bevel lighting only; all visible block faces remain quadrilaterals. */}
      <path d="M50 22 L270 22 L290 52 L30 52 Z" fill="none" stroke="#fff" strokeOpacity=".12" strokeWidth="1.2"/>
      <path d="M30 52 L290 52" fill="none" stroke={m.ink} strokeOpacity=".1" strokeWidth="2"/>
      {/* soft vertical engraved/fluted lines */}
      {Array.from({length:15},(_,i)=>{const x=62+i*14;return <path key={i} d={`M${x} 78 L${x} 188`} fill="none" stroke={i%2?m.ink:"#fff"} strokeOpacity={i%2?.07:.14} strokeWidth={i%2?2:2.5}/>})}
      {/* compact laurel sprigs frame, but do not crowd, the centered rank */}
      <g fill="none" stroke={m.top[2]} strokeWidth="2.5" strokeLinecap="round" opacity=".58"><path d="M112 176 C94 158 96 139 108 123"/><path d="M208 176 C226 158 224 139 212 123"/></g>
      <g fill={m.top[2]} opacity=".55">
        {[0,1,2].map(i=><path key={`leaf-l${i}`} d={`M${108-i*2} ${160-i*12} Q${91-i*2} ${155-i*10} ${98-i} ${142-i*9} Q${109+i} ${146-i*10} ${108-i*2} ${160-i*12}Z`}/>)}
        {[0,1,2].map(i=><path key={`leaf-r${i}`} d={`M${212+i*2} ${160-i*12} Q${229+i*2} ${155-i*10} ${222+i} ${142-i*9} Q${211-i} ${146-i*10} ${212+i*2} ${160-i*12}Z`}/>)}
      </g>
      {/* Centered oversized rank number with clear metallic emboss */}
      <text x="160" y="172" textAnchor="middle" fontFamily="Georgia,serif" fontSize="104" fontWeight="800" fill="#20163F" opacity=".42" transform="translate(1 6)">{rank}</text>
      <text x="160" y="165" textAnchor="middle" fontFamily="Georgia,serif" fontSize="104" fontWeight="800" fill={`url(#${id}-top)`} stroke={m.ink} strokeOpacity=".62" strokeWidth="2.4" paintOrder="stroke">{rank}</text>
      <text x="156" y="158" textAnchor="middle" fontFamily="Georgia,serif" fontSize="104" fontWeight="800" fill="#FFFFFF" opacity=".42">{rank}</text>
      {/* subtle metallic lower edge, shaded not outlined */}
      <path d="M56 192 Q160 198 264 192" fill="none" stroke={m.ink} strokeOpacity=".12" strokeWidth="7"/>
    </svg>
  );
}

function Place({ rank, entry, shown, unit, category }: { rank: 1 | 2 | 3; entry?: RevealEntry; shown: boolean; unit: string; category: RevealSlide["id"] }) {
  const m = metal[rank];
  const CategoryIcon = category === "team" ? Users : Building2;
  const lit = Boolean(entry) && shown;
  const delay = rank === 1 ? 700 : 450;
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center justify-end">
      <div className="relative mb-3 flex min-h-36 w-full flex-col items-center justify-end text-center sm:min-h-48">
        {lit && entry ? (
          <div key="winner" className="reveal-pop flex w-full flex-col items-center" style={cssVars({"--delay":`${delay}ms`})}>
            {category === "pic" ? <WinnerEmblem rank={rank} size={rank === 1 ? "large" : "normal"} /> : <span className="mb-2 flex size-14 items-center justify-center rounded-2xl border border-white/30 bg-white/15 text-emerald-100 shadow-lg backdrop-blur"><CategoryIcon className="size-8" aria-hidden="true" /></span>}
            <p className="-mt-1 w-full break-words text-balance text-[clamp(.85rem,1.8vw,1.22rem)] font-extrabold leading-tight text-white drop-shadow-[0_2px_7px_rgba(20,10,50,.5)]">{entry.name}</p>
            <p className="mt-1.5 inline-flex items-baseline gap-1.5 rounded-full border border-white/45 bg-white/20 px-3.5 py-1 text-white shadow-sm backdrop-blur-md">
              <span className="text-base font-extrabold tabular-nums sm:text-xl"><CountUp to={entry.count} delay={delay+150}/></span><span className="text-xs font-semibold">{unit}</span>
            </p>
          </div>
        ) : <span className="flex size-11 items-center justify-center rounded-full border border-white/35 bg-white/10 text-xl font-bold text-white/55">{entry?"?":"–"}</span>}
      </div>
      <div className={cn("relative w-full", heights[rank])}>
        {!lit && <div className="absolute inset-x-[4%] inset-y-[8%] rounded-[50%] bg-white/10"/>}
        {lit && <div className="reveal-rise absolute inset-0 overflow-visible" style={{filter:`drop-shadow(0 17px 19px rgba(20,10,50,.28)) ${rank===1?`drop-shadow(0 0 24px ${m.ring}60)`:""}`}}><MetallicPodium rank={rank} lit={lit}/></div>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- page
const glass = "border border-white/20 bg-white/10 text-white/85 shadow-lg shadow-indigo-950/15 backdrop-blur-xl";

export default function RevealShow({ slides, year }: { slides: RevealSlide[]; year: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ slide: 0, step: 0 });
  const [full, setFull] = useState(false);
  const [muted, setMuted] = useState(false);
  const audio = useRef<AudioContext | null>(null);

  // Synthesised, short celebratory fanfare. Created only after a user gesture; no audio files or autoplay.
  const playHype = useCallback((rank: number, final = false) => {
    if (muted || typeof window === "undefined") return;
    try {
      const AudioContextCtor = window.AudioContext;
      if (!AudioContextCtor) return;
      const ctx = audio.current ?? new AudioContextCtor();
      audio.current = ctx;
      if (ctx.state === "suspended") void ctx.resume();
      const now = ctx.currentTime;
      // A short, layered applause burst: filtered noise transients with varied timing and stereo position.
      // Web Audio only; starts after the Reveal click, so browsers won't block it as autoplay.
      const applause = final || rank === 1;
      if (applause) {
        const sampleRate = ctx.sampleRate;
        const buffer = ctx.createBuffer(1, Math.ceil(sampleRate * 0.11), sampleRate);
        const samples = buffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) {
          const fade = Math.pow(1 - i / samples.length, 2.4);
          samples[i] = (Math.random() * 2 - 1) * fade;
        }
        const hits = final ? 34 : 25;
        for (let i = 0; i < hits; i++) {
          const start = now + 0.08 + i * (final ? 0.052 : 0.058) + Math.random() * 0.035;
          const source = ctx.createBufferSource();
          const high = ctx.createBiquadFilter();
          const low = ctx.createBiquadFilter();
          const envelope = ctx.createGain();
          const pan = ctx.createStereoPanner();
          source.buffer = buffer;
          high.type = "highpass";
          high.frequency.value = 700 + Math.random() * 900;
          low.type = "lowpass";
          low.frequency.value = 3000 + Math.random() * 2600;
          envelope.gain.setValueAtTime(0.0001, start);
          envelope.gain.exponentialRampToValueAtTime(final ? 0.12 : 0.09, start + 0.004);
          envelope.gain.exponentialRampToValueAtTime(0.0001, start + 0.105);
          pan.pan.value = Math.random() * 1.4 - 0.7;
          source.connect(high).connect(low).connect(envelope).connect(pan).connect(ctx.destination);
          source.start(start);
          source.stop(start + 0.11);
        }
      }
      const notes = final ? [523.25, 659.25, 783.99, 1046.5] : rank === 1 ? [392, 523.25, 659.25] : rank === 2 ? [329.63, 392] : [261.63, 329.63];
      notes.forEach((frequency, index) => {
        const start = now + index * (final ? 0.13 : 0.09);
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(frequency, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(final ? 0.085 : 0.055, start + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + (final ? 0.48 : 0.3));
        osc.connect(gain).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + (final ? 0.5 : 0.32));
      });
    } catch { /* audio is optional and may be disabled by browser/device policy */ }
  }, [muted]);

  useEffect(() => () => { if (audio.current && audio.current.state !== "closed") void audio.current.close(); }, []);

  const slide = slides[pos.slide];
  const n = slide.entries.length;
  const last = pos.slide === slides.length - 1;
  const done = pos.step >= n;
  const Icon = icons[slide.id];
  // Rank n is revealed first, rank 1 last.
  const revealedRank = (rank: number) => pos.step >= n - rank + 1;
  const latestRank = pos.step > 0 ? n - pos.step + 1 : 0;
  const latest = latestRank ? slide.entries[latestRank - 1] : undefined;
  const lit = { 1: Boolean(slide.entries[0]) && revealedRank(1), 2: Boolean(slide.entries[1]) && revealedRank(2), 3: Boolean(slide.entries[2]) && revealedRank(3) } as const;

  const advance = useCallback(() => {
    if (!done) playHype(n - pos.step);
    else if (last) playHype(0, true);
    setPos((p) => {
      const max = slides[p.slide].entries.length;
      if (p.step < max) return { ...p, step: p.step + 1 };
      if (p.slide < slides.length - 1) return { slide: p.slide + 1, step: 0 };
      return p;
    });
  }, [slides, playHype, done, last, n, pos.step]);
  const back = useCallback(() => {
    setPos((p) => {
      if (p.step > 0) return { ...p, step: p.step - 1 };
      if (p.slide > 0) return { slide: p.slide - 1, step: slides[p.slide - 1].entries.length };
      return p;
    });
  }, [slides]);

  // Auto-run the podium reveal, then advance to the next category; users can still use tabs/arrows to navigate manually.
  useEffect(() => {
    const remaining = n - pos.step;
    if (remaining > 0) {
      const timer = window.setTimeout(advance, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1000 : 10000);
      return () => window.clearTimeout(timer);
    }
    if (pos.slide < slides.length - 1) {
      const timer = window.setTimeout(advance, 3800);
      return () => window.clearTimeout(timer);
    }
  }, [advance, n, pos.slide, pos.step, slides.length]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("select")) return; // the year picker keeps its own keys
      // Space/Enter on a focused button or link already activate it; arrows always move the slides.
      const onControl = target?.closest("a,button");
      if (event.key === "ArrowRight" || (!onControl && (event.key === " " || event.key === "Enter"))) { event.preventDefault(); advance(); }
      else if (event.key === "ArrowLeft") { event.preventDefault(); back(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [advance, back]);

  useEffect(() => {
    const sync = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await root.current?.requestFullscreen();
    } catch { /* fullscreen can be blocked by the browser; the page still works */ }
  }

  const nextLabel = done ? `Berikutnya: ${slides[pos.slide + 1]?.label ?? ""}` : `Reveal #${n - pos.step}`;

  return (
    <div ref={root} className="fixed inset-0 z-[60] flex flex-col overflow-y-auto bg-[radial-gradient(ellipse_at_52%_55%,#4E35A5_0%,#30206F_55%,#21154F_100%)] text-white">
      <Backdrop lit={lit} />

      {/* Top bar */}
      <header className="relative z-30 flex items-center gap-3 px-4 py-3 sm:px-8 sm:py-5">
        <Link href="/recap-yearly" aria-label="Tutup dan kembali ke Recap Yearly" className={cn("flex size-10 items-center justify-center rounded-full outline-none transition-colors hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-[#16a34a]", glass)}>
          <X className="size-5" aria-hidden="true" />
        </Link>
        <p className={cn("hidden items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold sm:flex", glass)}>
          <Sparkles className="size-4 text-[#15803d]" aria-hidden="true" /> Output Overview Reveal
        </p>
        <ol className={cn("mx-auto flex items-center gap-1 rounded-full p-1", glass)} aria-label="Slide">
          {slides.map((item, index) => {
            const SlideIcon = icons[item.id];
            const active = index === pos.slide;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => setPos({ slide: index, step: 0 })}
                  aria-current={active ? "step" : undefined}
                  className={cn(
                    "flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold outline-none transition-all focus-visible:ring-2 focus-visible:ring-white sm:text-sm",
                    active ? "bg-gradient-to-r from-violet-500 via-violet-600 to-indigo-600 text-white shadow-md shadow-indigo-950/35 ring-1 ring-white/25" : "text-white/75 hover:bg-white/10 hover:text-white",
                  )}
                >
                  <SlideIcon className="size-4" aria-hidden="true" />
                  <span className={active ? "" : "hidden sm:inline"}>{item.label}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <span className={cn("rounded-full px-4 py-2 text-sm font-bold tabular-nums", glass)} aria-label={`Tahun ${year}`}>{year}</span>
        <button type="button" onClick={() => setMuted((value) => !value)} aria-label={muted ? "Aktifkan suara" : "Matikan suara"} aria-pressed={!muted} title={muted ? "Aktifkan suara reveal" : "Matikan suara reveal"} className={cn("hidden size-10 cursor-pointer items-center justify-center rounded-full outline-none transition-colors hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-[#16a34a] sm:flex", glass)}>
          {muted ? <VolumeX className="size-4" aria-hidden="true" /> : <Volume2 className="size-4" aria-hidden="true" />}
        </button>
        <button type="button" onClick={toggleFullscreen} aria-label={full ? "Keluar layar penuh" : "Layar penuh"} className={cn("hidden size-10 cursor-pointer items-center justify-center rounded-full outline-none transition-colors hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-[#16a34a] sm:flex", glass)}>
          {full ? <Minimize2 className="size-4" aria-hidden="true" /> : <Maximize2 className="size-4" aria-hidden="true" />}
        </button>
      </header>

      {/* Stage */}
      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 pb-4 sm:px-8">
        <Spotlights lit={lit} />
        <div key={slide.id} className="relative z-10 animate-in fade-in slide-in-from-right-10 duration-500 motion-reduce:animate-none">
          <div className="mb-4 text-center sm:mb-8">
            <span className={cn("mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl sm:size-16", glass)}>
              <Icon className="size-7 text-[#166534] sm:size-8" aria-hidden="true" />
            </span>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300 sm:text-sm">{slide.label}</p>
            <h1 className="mt-2 text-balance text-2xl font-extrabold leading-tight tracking-tight text-white drop-shadow-[0_3px_12px_rgba(15,23,42,0.25)] sm:text-5xl">{slide.title}</h1>
          </div>

          {n === 0 ? (
            <p className="py-16 text-center text-lg text-slate-600">Belum ada data untuk slide ini.</p>
          ) : (
            // Podium order: 2nd, 1st, 3rd.
            <div className="flex items-end gap-2 sm:gap-5">
              {([2, 1, 3] as const).map((rank) => (
                <Place key={rank} rank={rank} entry={slide.entries[rank - 1]} shown={lit[rank]} unit={slide.unit} category={slide.id} />
              ))}
            </div>
          )}
        </div>
        {lit[1] && <Fireworks key={`fw-${slide.id}-${year}`} />}
      </main>
      {lit[1] && <Confetti key={`${slide.id}-${year}`} />}

      {/* Screen readers hear each reveal. */}
      <p className="sr-only" role="status" aria-live="polite">
        {latest ? `Peringkat ${latestRank} ${slide.label}: ${latest.name}, ${latest.count} ${slide.unit}` : ""}
      </p>

      {/* Controls */}
      <footer className="relative z-30 flex items-center justify-between gap-3 px-4 pb-5 pt-2 sm:px-8 sm:pb-8">
        <button
          type="button"
          onClick={back}
          disabled={pos.slide === 0 && pos.step === 0}
          className={cn("flex h-12 cursor-pointer items-center gap-2 rounded-full px-5 text-sm font-semibold outline-none transition-colors hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-[#16a34a] disabled:cursor-not-allowed disabled:opacity-30", glass)}
        >
          <ArrowLeft className="size-4" aria-hidden="true" /> Kembali
        </button>
        <p className={cn("hidden rounded-full px-4 py-2 text-xs text-slate-500 sm:block", glass)}>Spasi / Enter / → untuk lanjut</p>
        {done && last ? (
          <Link href="/recap-yearly" className="flex h-12 items-center gap-2 rounded-full bg-gradient-to-b from-amber-300 to-amber-500 px-6 text-sm font-bold text-amber-950 shadow-[0_0_30px_rgba(251,191,36,0.5)] outline-none transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-white active:scale-95">
            Lihat Recap Lengkap <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        ) : (
          <button
            type="button"
            onClick={advance}
            className="flex h-12 cursor-pointer items-center gap-2 rounded-full bg-gradient-to-b from-amber-300 to-amber-500 px-6 text-sm font-bold text-amber-950 shadow-[0_0_30px_rgba(251,191,36,0.5)] outline-none transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-white active:scale-95"
          >
            {nextLabel} <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        )}
      </footer>
    </div>
  );
}
