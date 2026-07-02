import { motion, AnimatePresence } from 'framer-motion'
import { useState, useEffect, useRef } from 'react'

const BALL_COLORS = [
  '#e63946', '#f4a261', '#e9c46a', '#2a9d8f', '#457b9d',
  '#7b2d8b', '#f77f00', '#06d6a0', '#ef233c', '#4361ee',
]

function Ball({ index, total, spinning, selected }) {
  const angle = (index / total) * 360
  const radius = 110
  const rad = (angle * Math.PI) / 180
  const x = Math.cos(rad) * radius
  const y = Math.sin(rad) * radius
  const color = BALL_COLORS[index % BALL_COLORS.length]

  return (
    <motion.div
      style={{
        position: 'absolute',
        width: 40,
        height: 40,
        borderRadius: '50%',
        background: `radial-gradient(circle at 35% 35%, ${color}dd, ${color}88)`,
        border: `2px solid ${color}`,
        boxShadow: `0 0 12px ${color}66, inset 0 2px 4px rgba(255,255,255,0.3)`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        left: `calc(50% + ${x}px - 20px)`,
        top: `calc(50% + ${y}px - 20px)`,
        cursor: 'default',
      }}
      animate={spinning ? {
        scale: [1, 1.1, 0.9, 1],
        opacity: [1, 0.7, 1],
      } : { scale: 1, opacity: 1 }}
      transition={{
        duration: 0.4,
        repeat: spinning ? Infinity : 0,
        delay: index * 0.05,
      }}
    />
  )
}

export default function BallCage({ remaining, spinning, selectedBall, phase }) {
  const count = Math.min(remaining, 20)
  const cageRef = useRef(null)

  return (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {/* Cage outer ring */}
      <motion.div
        style={{
          width: 300,
          height: 300,
          borderRadius: '50%',
          border: '3px solid rgba(212,175,55,0.6)',
          boxShadow: '0 0 40px rgba(212,175,55,0.2), inset 0 0 60px rgba(0,0,0,0.5)',
          position: 'relative',
          background: 'radial-gradient(circle, rgba(20,20,40,0.9) 0%, rgba(10,10,20,0.95) 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
        animate={spinning ? { rotate: 360 } : { rotate: 0 }}
        transition={spinning ? { duration: 1.2, repeat: Infinity, ease: 'linear' } : { duration: 0.5 }}
      >
        {/* Cage bars */}
        {[0, 45, 90, 135].map(angle => (
          <div key={angle} style={{
            position: 'absolute',
            width: '100%',
            height: '2px',
            background: 'rgba(212,175,55,0.25)',
            transform: `rotate(${angle}deg)`,
          }} />
        ))}

        {/* Balls */}
        {count > 0 && Array.from({ length: count }, (_, i) => (
          <Ball key={i} index={i} total={count} spinning={spinning} />
        ))}

        {/* Center label */}
        <div style={{
          position: 'absolute',
          color: 'rgba(212,175,55,0.5)',
          fontSize: 13,
          fontFamily: 'monospace',
          letterSpacing: 3,
          textTransform: 'uppercase',
          userSelect: 'none',
        }}>
          {remaining === 0 ? 'EMPTY' : `${remaining} left`}
        </div>
      </motion.div>

      {/* Outer decorative ring */}
      <div style={{
        position: 'absolute',
        width: 320,
        height: 320,
        borderRadius: '50%',
        border: '1px solid rgba(212,175,55,0.3)',
        pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute',
        width: 340,
        height: 340,
        borderRadius: '50%',
        border: '1px solid rgba(212,175,55,0.15)',
        pointerEvents: 'none',
      }} />
    </div>
  )
}
