import type { CSSProperties } from 'react'

interface LeafSpec {
  left: string
  size: number
  duration: string
  delay: string
  sway: string
  rotateStart: string
  opacity: number
  color: string
  variant: 0 | 1 | 2 | 3
  blur?: boolean
}

const LEAVES: LeafSpec[] = [
  // Foreground glowing hero leaves
  { left: '4%', size: 28, duration: '15s', delay: '-2s', sway: '58px', rotateStart: '10deg', opacity: 0.45, color: '#A3E635', variant: 0 },
  { left: '14%', size: 22, duration: '19s', delay: '-9s', sway: '-48px', rotateStart: '50deg', opacity: 0.38, color: '#22C55E', variant: 1 },
  { left: '25%', size: 32, duration: '17s', delay: '-5s', sway: '64px', rotateStart: '-20deg', opacity: 0.32, color: '#4ADE80', variant: 2, blur: true },
  { left: '36%', size: 20, duration: '21s', delay: '-14s', sway: '-42px', rotateStart: '70deg', opacity: 0.42, color: '#D9F99D', variant: 3 },
  { left: '47%', size: 26, duration: '16s', delay: '-7s', sway: '52px', rotateStart: '-35deg', opacity: 0.34, color: '#22C55E', variant: 0 },
  { left: '58%', size: 29, duration: '20s', delay: '-11s', sway: '-60px', rotateStart: '24deg', opacity: 0.44, color: '#A3E635', variant: 2 },
  { left: '69%', size: 19, duration: '23s', delay: '-3s', sway: '40px', rotateStart: '95deg', opacity: 0.36, color: '#4ADE80', variant: 1 },
  { left: '79%', size: 27, duration: '14s', delay: '-12s', sway: '-50px', rotateStart: '-10deg', opacity: 0.48, color: '#22C55E', variant: 0 },
  { left: '89%', size: 23, duration: '18s', delay: '-6s', sway: '-44px', rotateStart: '40deg', opacity: 0.4, color: '#A3E635', variant: 3 },
  { left: '95%', size: 30, duration: '22s', delay: '-15s', sway: '-54px', rotateStart: '-60deg', opacity: 0.28, color: '#D9F99D', variant: 2, blur: true },
  // Distant smaller depth leaves
  { left: '9%', size: 14, duration: '25s', delay: '-18s', sway: '30px', rotateStart: '30deg', opacity: 0.28, color: '#4ADE80', variant: 1 },
  { left: '21%', size: 15, duration: '27s', delay: '-4s', sway: '-28px', rotateStart: '80deg', opacity: 0.25, color: '#A3E635', variant: 3 },
  { left: '32%', size: 13, duration: '24s', delay: '-16s', sway: '34px', rotateStart: '-45deg', opacity: 0.26, color: '#22C55E', variant: 0 },
  { left: '53%', size: 16, duration: '26s', delay: '-8s', sway: '-32px', rotateStart: '15deg', opacity: 0.27, color: '#D9F99D', variant: 1 },
  { left: '64%', size: 12, duration: '28s', delay: '-20s', sway: '26px', rotateStart: '110deg', opacity: 0.24, color: '#4ADE80', variant: 3 },
  { left: '75%', size: 15, duration: '23s', delay: '-13s', sway: '-36px', rotateStart: '-25deg', opacity: 0.29, color: '#A3E635', variant: 2 },
  { left: '85%', size: 14, duration: '25s', delay: '-1s', sway: '-30px', rotateStart: '55deg', opacity: 0.27, color: '#22C55E', variant: 1 },
  { left: '42%', size: 17, duration: '29s', delay: '-22s', sway: '40px', rotateStart: '-75deg', opacity: 0.24, color: '#A3E635', variant: 0 },
]

const FIREFLIES = [
  { left: '8%', top: '28%', size: 4, dur: '6.5s', delay: '0s', color: '#D9F99D' },
  { left: '19%', top: '64%', size: 3, dur: '8s', delay: '-2s', color: '#A3E635' },
  { left: '29%', top: '22%', size: 5, dur: '7s', delay: '-4s', color: '#4ADE80' },
  { left: '38%', top: '76%', size: 3, dur: '9s', delay: '-1s', color: '#D9F99D' },
  { left: '49%', top: '38%', size: 4, dur: '6s', delay: '-3s', color: '#A3E635' },
  { left: '57%', top: '72%', size: 5, dur: '8.5s', delay: '-5s', color: '#22C55E' },
  { left: '67%', top: '26%', size: 3, dur: '7.5s', delay: '-2.5s', color: '#D9F99D' },
  { left: '76%', top: '58%', size: 4, dur: '6.8s', delay: '-1.5s', color: '#A3E635' },
  { left: '86%', top: '34%', size: 5, dur: '9.2s', delay: '-4.2s', color: '#4ADE80' },
  { left: '93%', top: '68%', size: 3, dur: '7.2s', delay: '-0.8s', color: '#D9F99D' },
  { left: '12%', top: '82%', size: 4, dur: '8.4s', delay: '-3.6s', color: '#A3E635' },
  { left: '44%', top: '14%', size: 3, dur: '6.2s', delay: '-2.2s', color: '#D9F99D' },
  { left: '71%', top: '84%', size: 4, dur: '7.8s', delay: '-4.8s', color: '#4ADE80' },
  { left: '82%', top: '16%', size: 3, dur: '8.8s', delay: '-1.9s', color: '#A3E635' },
]

function LeafShape({ variant, color }: { variant: 0 | 1 | 2 | 3; color: string }) {
  if (variant === 0) {
    // Classic sunlit teardrop leaf
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-full w-full drop-shadow-[0_0_10px_rgba(163,230,53,0.65)]">
        <path
          d="M20 3C11.5 3 5 9 4.8 17.5C4.8 18.6 5 19.6 5.3 20.6C6.4 20.9 7.6 21.1 8.8 21.1C17.2 21.1 21 13.5 21 5C21 4.3 20.9 3.6 20.8 3H20Z"
          fill={color}
          fillOpacity="0.92"
        />
        <path d="M6 19.5C9.5 14.5 13.5 10.5 19.4 4.6" stroke="#07130E" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    )
  }
  if (variant === 1) {
    // Slender rice / wheat blade leaf
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-full w-full drop-shadow-[0_0_8px_rgba(34,197,94,0.6)]">
        <path
          d="M21 2C14 4 8.5 9.5 4 21C9.5 17 15.5 12 21 2Z"
          fill={color}
          fillOpacity="0.9"
        />
        <path d="M5 20L19.5 4.2" stroke="#F5F7F2" strokeOpacity="0.35" strokeWidth="0.9" strokeLinecap="round" />
      </svg>
    )
  }
  if (variant === 2) {
    // Broad glossy botanical leaf with dual veins
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-full w-full drop-shadow-[0_0_12px_rgba(163,230,53,0.55)]">
        <path
          d="M12 2C6.5 6.2 4 11.4 6.2 16.8C7.6 19.8 10.2 21.5 12 22C13.8 21.5 16.4 19.8 17.8 16.8C20 11.4 17.5 6.2 12 2Z"
          fill={color}
          fillOpacity="0.88"
        />
        <path d="M12 4V20.5M12 9L9 11.5M12 12.5L15 10M12 15L9.2 17" stroke="#07130E" strokeOpacity="0.38" strokeWidth="1" strokeLinecap="round" />
      </svg>
    )
  }
  // Delicate angled sprout leaf
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-full w-full drop-shadow-[0_0_10px_rgba(217,249,157,0.65)]">
      <path
        d="M18.5 4C11.8 4.2 6.8 8.2 6 15C12.8 15.6 18 11.4 18.5 4Z"
        fill={color}
        fillOpacity="0.92"
      />
      <path d="M6.5 14.5C9.8 11.4 13.5 8.5 17.5 5" stroke="#07130E" strokeOpacity="0.4" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  )
}

/**
 * Eye-catching, GPU-accelerated ambient farm atmosphere:
 * layered falling botanical leaves, golden-lime dawn fireflies,
 * drifting emerald aurora pools, and faint diagonal morning sunbeams.
 */
export function AmbientLeaves() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Subtle diagonal sunrise sunbeams */}
      <div className="animate-sunbeam pointer-events-none absolute -left-1/4 -top-1/4 h-[140%] w-[55%] rotate-[22deg] bg-gradient-to-r from-transparent via-accent-lime/[0.06] to-transparent blur-2xl" />
      <div className="animate-sunbeam-slow pointer-events-none absolute -top-1/4 left-1/3 h-[140%] w-[38%] rotate-[26deg] bg-gradient-to-r from-transparent via-accent-green/[0.05] to-transparent blur-2xl" />

      {/* Rich drifting atmospheric aurora glow pools */}
      <div className="animate-orb-float absolute -left-32 top-1/5 h-[480px] w-[480px] rounded-full bg-accent-green/14 blur-[90px]" />
      <div className="animate-orb-float-slow absolute -right-28 bottom-1/5 h-[520px] w-[520px] rounded-full bg-accent-lime/11 blur-[100px]" />
      <div className="animate-orb-float absolute left-1/3 -bottom-40 h-[420px] w-[420px] rounded-full bg-emerald-dark/45 blur-[90px]" />

      {/* Twinkling dawn fireflies / sunlit dew sparkles */}
      {FIREFLIES.map((dot, i) => (
        <span
          key={`ff-${i}`}
          className="animate-firefly absolute rounded-full"
          style={
            {
              left: dot.left,
              top: dot.top,
              width: dot.size,
              height: dot.size,
              backgroundColor: dot.color,
              boxShadow: `0 0 ${dot.size * 3.5}px ${dot.color}, 0 0 ${dot.size * 6}px rgba(163,230,53,0.45)`,
              '--ff-dur': dot.dur,
              '--ff-delay': dot.delay,
            } as CSSProperties
          }
        />
      ))}

      {/* Layered drifting botanical leaves (foreground + distant depth) */}
      {LEAVES.map((leaf, i) => (
        <span
          key={`leaf-${i}`}
          className={`animate-leaf-fall absolute -top-12 ${leaf.blur ? 'blur-[1px]' : ''}`}
          style={
            {
              left: leaf.left,
              width: leaf.size,
              height: leaf.size,
              opacity: leaf.opacity,
              '--leaf-dur': leaf.duration,
              '--leaf-delay': leaf.delay,
              '--leaf-sway': leaf.sway,
              '--leaf-rot': leaf.rotateStart,
            } as CSSProperties
          }
        >
          <LeafShape variant={leaf.variant} color={leaf.color} />
        </span>
      ))}
    </div>
  )
}
