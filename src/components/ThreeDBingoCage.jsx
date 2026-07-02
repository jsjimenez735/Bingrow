import { motion, useAnimationControls } from 'framer-motion'
import { useEffect } from 'react'

const BALL_COLORS = [
  '#e63946', '#f4a261', '#e9c46a', '#3a86ff', '#8338ec',
  '#f77f00', '#06d6a0', '#ff006e', '#4361ee', '#2a9d8f',
  '#e63946', '#f4a261', '#8338ec', '#06d6a0', '#f77f00',
]

// Ball positions within the 300×300 sphere div, clustered in lower half
const BALL_POSITIONS = [
  { x: 118, y: 182, size: 30 },
  { x: 152, y: 176, size: 28 },
  { x: 184, y: 183, size: 30 },
  { x: 100, y: 210, size: 28 },
  { x: 134, y: 212, size: 32 },
  { x: 167, y: 208, size: 28 },
  { x: 198, y: 213, size: 26 },
  { x: 113, y: 240, size: 26 },
  { x: 148, y: 242, size: 30 },
  { x: 179, y: 236, size: 28 },
  { x: 130, y: 267, size: 24 },
  { x: 160, y: 269, size: 26 },
  { x: 188, y: 262, size: 24 },
  { x: 143, y: 285, size: 22 },
  { x: 170, y: 283, size: 20 },
]

// Horizontal latitude rings as flat 2D ellipses overlaid on the sphere
const LATITUDE_RINGS = [
  { top: 6,   width: 54,  height: 10 },
  { top: 22,  width: 142, height: 15 },
  { top: 76,  width: 245, height: 20 },
  { top: 148, width: 296, height: 24 },
  { top: 222, width: 245, height: 20 },
  { top: 278, width: 142, height: 15 },
  { top: 292, width: 54,  height: 10 },
]

function GlossyBall({ x, y, size, color, spinning, idx }) {
  return (
    <motion.div
      style={{
        position: 'absolute',
        left: x - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
        borderRadius: '50%',
        background: [
          `radial-gradient(circle at 34% 28%, rgba(255,255,255,0.88) 0%, rgba(255,255,255,0) 38%)`,
          `radial-gradient(circle at 66% 70%, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 48%)`,
          `radial-gradient(circle at 50% 50%, ${color} 0%, ${color}cc 55%, #04040d 100%)`,
        ].join(', '),
        boxShadow: `0 ${Math.round(size * 0.18)}px ${Math.round(size * 0.5)}px rgba(0,0,0,0.75), 0 0 ${Math.round(size * 0.3)}px ${color}55`,
      }}
      animate={spinning ? {
        x: [0, Math.sin(idx * 2.1 + 1.4) * 7, Math.cos(idx * 1.7 + 0.8) * 5, Math.sin(idx * 2.8) * 4, 0],
        y: [0, Math.cos(idx * 1.9) * 6, Math.sin(idx * 2.3 + 1.1) * 7, Math.cos(idx * 3.1) * 3, 0],
      } : { x: 0, y: 0 }}
      transition={{
        duration: 0.85 + (idx % 4) * 0.12,
        repeat: Infinity,
        ease: 'easeInOut',
        delay: idx * 0.06,
      }}
    />
  )
}

export default function ThreeDBingoCage({ remaining, spinning }) {
  const count = Math.min(remaining, 15)
  const controls = useAnimationControls()

  useEffect(() => {
    if (spinning) {
      controls.start({
        rotateY: 360,
        transition: { duration: 1.1, repeat: Infinity, ease: 'linear' },
      })
    } else {
      controls.stop()
    }
  }, [spinning, controls])

  return (
    <div style={{ position: 'relative', width: 420, height: 430, userSelect: 'none', flexShrink: 0 }}>

      {/* Ambient glow halo around cage */}
      <div style={{
        position: 'absolute',
        top: 20, left: 40, right: 40, bottom: 80,
        borderRadius: '50%',
        background: 'radial-gradient(ellipse, rgba(212,175,55,0.09) 0%, transparent 68%)',
        filter: 'blur(22px)',
        pointerEvents: 'none',
      }} />

      {/* ── SPHERE (300×300, centered in 420px container) ── */}
      <div style={{ position: 'absolute', top: 22, left: 60, width: 300, height: 300 }}>

        {/* Layer 1: 3D perspective wrapper + spinning meridian rings */}
        <div style={{
          position: 'absolute', inset: 0,
          perspective: '820px',
          perspectiveOrigin: '50% 45%',
          zIndex: 1,
        }}>
          {/* Static tilt wrapper */}
          <div style={{
            position: 'absolute', inset: 0,
            transformStyle: 'preserve-3d',
            transform: 'rotateX(-8deg)',
          }}>
            {/* Animated spin wrapper */}
            <motion.div
              animate={controls}
              style={{
                position: 'absolute', inset: 0,
                transformStyle: 'preserve-3d',
              }}
            >
              {[0, 36, 72, 108, 144].map((deg, i) => (
                <div key={i} style={{
                  position: 'absolute', inset: 0,
                  borderRadius: '50%',
                  border: '2.5px solid rgba(212,175,55,0.68)',
                  boxShadow: '0 0 5px rgba(212,175,55,0.22), inset 0 0 3px rgba(212,175,55,0.1)',
                  transform: `rotateY(${deg}deg)`,
                }} />
              ))}
            </motion.div>
          </div>
        </div>

        {/* Layer 2: Glossy balls inside cage */}
        <div style={{ position: 'absolute', inset: 0, zIndex: 2 }}>
          {count > 0
            ? BALL_POSITIONS.slice(0, count).map((pos, i) => (
                <GlossyBall
                  key={i}
                  x={pos.x} y={pos.y} size={pos.size}
                  color={BALL_COLORS[i % BALL_COLORS.length]}
                  spinning={spinning}
                  idx={i}
                />
              ))
            : (
              <div style={{
                position: 'absolute', inset: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'rgba(212,175,55,0.35)',
                fontSize: 13, letterSpacing: 4,
                textTransform: 'uppercase', fontFamily: 'monospace',
              }}>
                EMPTY
              </div>
            )
          }
        </div>

        {/* Layer 3: Horizontal latitude bands (wire overlay on top of balls) */}
        <div style={{ position: 'absolute', inset: 0, zIndex: 3, pointerEvents: 'none' }}>
          {LATITUDE_RINGS.map((r, i) => (
            <div key={i} style={{
              position: 'absolute',
              left: '50%',
              top: r.top,
              marginLeft: -r.width / 2,
              marginTop: -r.height / 2,
              width: r.width,
              height: r.height,
              borderRadius: '50%',
              border: '2px solid rgba(212,175,55,0.52)',
            }} />
          ))}
        </div>

        {/* Layer 4: Metallic sheen and shadow overlay */}
        <div style={{
          position: 'absolute', inset: 0, zIndex: 4,
          borderRadius: '50%',
          background: [
            'radial-gradient(ellipse at 28% 22%, rgba(255,255,255,0.07) 0%, transparent 52%)',
            'radial-gradient(ellipse at 70% 78%, rgba(0,0,0,0.38) 0%, transparent 50%)',
          ].join(', '),
          pointerEvents: 'none',
        }} />

        {/* Pole caps */}
        {[{ top: -6, bottom: undefined }, { top: undefined, bottom: -6 }].map((pos, i) => (
          <div key={i} style={{
            position: 'absolute',
            ...pos,
            left: '50%', marginLeft: -9,
            width: 18, height: 18,
            borderRadius: '50%',
            background: 'radial-gradient(circle at 35% 35%, rgba(255,220,100,0.95), rgba(180,130,20,0.85))',
            border: '1px solid rgba(212,175,55,0.85)',
            boxShadow: '0 0 10px rgba(212,175,55,0.5)',
            zIndex: 5,
          }} />
        ))}
      </div>

      {/* ── STAND LEGS ── */}
      {/* Left leg */}
      <div style={{
        position: 'absolute', top: 296, left: 85,
        width: 11, height: 72,
        background: 'linear-gradient(to right, rgba(160,120,15,0.5), rgba(212,175,55,0.85), rgba(160,120,15,0.5))',
        borderRadius: 5,
        transform: 'skewX(14deg)',
        boxShadow: '2px 2px 8px rgba(0,0,0,0.5)',
      }} />
      {/* Right leg */}
      <div style={{
        position: 'absolute', top: 296, right: 86,
        width: 11, height: 72,
        background: 'linear-gradient(to right, rgba(160,120,15,0.5), rgba(212,175,55,0.85), rgba(160,120,15,0.5))',
        borderRadius: 5,
        transform: 'skewX(-14deg)',
        boxShadow: '-2px 2px 8px rgba(0,0,0,0.5)',
      }} />

      {/* ── CROSS BAR ── */}
      <div style={{
        position: 'absolute', top: 336, left: 76, right: 76,
        height: 9,
        background: 'linear-gradient(to bottom, rgba(255,220,100,0.65), rgba(180,140,30,0.55))',
        borderRadius: 4,
        border: '1px solid rgba(212,175,55,0.35)',
        boxShadow: '0 3px 8px rgba(0,0,0,0.45), 0 0 14px rgba(212,175,55,0.08)',
      }} />

      {/* ── BASE PLATFORM ── */}
      <div style={{
        position: 'absolute', bottom: 22, left: 56, right: 56,
        height: 22,
        background: 'linear-gradient(to bottom, rgba(212,175,55,0.68), rgba(140,110,20,0.5))',
        borderRadius: '5px 5px 8px 8px',
        border: '1px solid rgba(212,175,55,0.5)',
        boxShadow: '0 5px 18px rgba(0,0,0,0.65), 0 0 28px rgba(212,175,55,0.1)',
      }} />

      {/* Base shadow/reflection */}
      <div style={{
        position: 'absolute', bottom: 8, left: 72, right: 72,
        height: 14,
        background: 'linear-gradient(to bottom, rgba(212,175,55,0.2), transparent)',
        borderRadius: '0 0 50% 50%',
        filter: 'blur(6px)',
        pointerEvents: 'none',
      }} />

      {/* ── CHUTE (ball exit) ── */}
      <div style={{
        position: 'absolute', top: 320, left: '50%', marginLeft: -22,
        width: 44, height: 26,
        background: 'linear-gradient(to bottom, rgba(28,20,6,0.96), rgba(12,8,2,0.98))',
        border: '2.5px solid rgba(212,175,55,0.45)',
        borderTop: 'none',
        borderRadius: '0 0 12px 12px',
        boxShadow: 'inset 0 3px 10px rgba(0,0,0,0.9)',
        zIndex: 10,
      }}>
        <div style={{
          position: 'absolute', bottom: 3, left: 5, right: 5, height: 8,
          borderRadius: 4,
          background: 'radial-gradient(ellipse, rgba(212,175,55,0.18), transparent)',
        }} />
      </div>

      {/* ── CRANK (right side at sphere equator) ── */}
      <div style={{ position: 'absolute', top: 162, right: 4 }}>
        {/* Horizontal arm */}
        <div style={{
          width: 30, height: 7,
          background: 'linear-gradient(to bottom, rgba(255,225,110,0.65), rgba(175,135,25,0.7))',
          borderRadius: '3px 0 0 3px',
          border: '1px solid rgba(212,175,55,0.5)',
          boxShadow: '0 2px 6px rgba(0,0,0,0.4)',
        }} />
        {/* Vertical bar */}
        <div style={{
          marginLeft: 23, marginTop: -1,
          width: 7, height: 35,
          background: 'linear-gradient(to right, rgba(255,225,110,0.65), rgba(175,135,25,0.7))',
          borderRadius: '0 3px 3px 3px',
          border: '1px solid rgba(212,175,55,0.5)',
          boxShadow: '2px 2px 6px rgba(0,0,0,0.4)',
        }} />
        {/* Handle ball */}
        <div style={{
          marginLeft: 17, marginTop: -1,
          width: 18, height: 18,
          borderRadius: '50%',
          background: 'radial-gradient(circle at 35% 32%, rgba(255,235,130,0.95), rgba(175,130,18,0.9))',
          border: '1.5px solid rgba(212,175,55,0.75)',
          boxShadow: '0 3px 10px rgba(0,0,0,0.55), 0 0 12px rgba(212,175,55,0.35)',
        }} />
      </div>

      {/* ── Remaining count (inside cage center) ── */}
      {remaining > 0 && (
        <div style={{
          position: 'absolute',
          top: 22 + 120,
          left: 60 + 150,
          transform: 'translateX(-50%)',
          color: 'rgba(212,175,55,0.32)',
          fontSize: 13, letterSpacing: 5,
          textTransform: 'uppercase',
          fontFamily: 'monospace',
          userSelect: 'none',
          pointerEvents: 'none',
          zIndex: 0,
          textShadow: '0 0 12px rgba(212,175,55,0.15)',
        }}>
          {remaining}
        </div>
      )}
    </div>
  )
}
