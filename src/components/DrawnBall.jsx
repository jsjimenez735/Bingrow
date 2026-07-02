import { motion, AnimatePresence } from 'framer-motion'

export default function DrawnBall({ dare, phase, ballColor }) {
  const color = ballColor || '#c9a227'
  // phase: null | 'ball' | 'opening' | 'scroll' | 'reveal'
  // 'ball':    3D cage handles ball exit — overlay shows backdrop only
  // 'opening': decorative shell appears and splits open
  // 'scroll':  scroll rises from the shell
  // 'reveal':  dare text fades in on the scroll

  const shellVisible = phase === 'opening' || phase === 'scroll' || phase === 'reveal'
  const shellOpen    = phase === 'scroll'  || phase === 'reveal'

  return (
    <AnimatePresence>
      {phase && (
        <motion.div
          key="reveal-root"
          style={{
            position: 'fixed', inset: 0, zIndex: 50,
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            pointerEvents: phase === 'reveal' ? 'auto' : 'none',
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          {/* Dark cinematic backdrop */}
          <div style={{
            position: 'fixed', inset: 0,
            background: 'rgba(4,2,10,0.88)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
            pointerEvents: 'none',
          }} />

          {/* Gold spotlight cone */}
          <motion.div
            style={{
              position: 'fixed', inset: 0,
              background: 'radial-gradient(ellipse 420px 540px at 50% 42%, rgba(212,175,55,0.14) 0%, transparent 68%)',
              pointerEvents: 'none',
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.15, duration: 0.5 }}
          />

          {/* Accent light from below — uses the drawn ball's color */}
          <motion.div
            style={{
              position: 'fixed', inset: 0,
              background: `radial-gradient(ellipse 600px 300px at 50% 90%, ${color}40 0%, transparent 70%)`,
              pointerEvents: 'none',
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.6 }}
          />

          {/* ── DECORATIVE SHELL ─────────────────────────────────────── */}
          <AnimatePresence>
            {shellVisible && (
              <motion.div
                key="shell"
                style={{
                  position: 'fixed',
                  top: '70%', left: '50%',
                  marginLeft: -88, marginTop: -74,
                  zIndex: 2,
                  display: 'flex',
                  perspective: '700px',
                  pointerEvents: 'none',
                }}
                initial={{ opacity: 0, scale: 0.45, y: 24 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.2 }}
                transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
              >
                {/* Left half */}
                <motion.div
                  style={{
                    width: 88, height: 148,
                    borderRadius: '74px 0 0 74px',
                    background: [
                      'radial-gradient(ellipse at 32% 26%, rgba(255,255,255,0.48) 0%, rgba(255,255,255,0) 52%)',
                      `linear-gradient(170deg, ${color} 0%, ${color}cc 45%, ${color}33 100%)`,
                    ].join(', '),
                    boxShadow: [
                      `0 0 48px ${color}8c`,
                      'inset -6px 0 22px rgba(0,0,0,0.5)',
                      `inset 4px 0 14px ${color}22`,
                    ].join(', '),
                    transformOrigin: 'right center',
                    flexShrink: 0,
                  }}
                  animate={shellOpen ? { x: -84, rotateY: -52 } : { x: 0, rotateY: 0 }}
                  transition={{ duration: 0.88, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
                />

                {/* Right half */}
                <motion.div
                  style={{
                    width: 88, height: 148,
                    borderRadius: '0 74px 74px 0',
                    background: [
                      'radial-gradient(ellipse at 68% 26%, rgba(255,255,255,0.38) 0%, rgba(255,255,255,0) 52%)',
                      `linear-gradient(190deg, ${color} 0%, ${color}cc 45%, ${color}33 100%)`,
                    ].join(', '),
                    boxShadow: [
                      `0 0 48px ${color}8c`,
                      'inset 6px 0 22px rgba(0,0,0,0.5)',
                      `inset -4px 0 14px ${color}22`,
                    ].join(', '),
                    transformOrigin: 'left center',
                    flexShrink: 0,
                  }}
                  animate={shellOpen ? { x: 84, rotateY: 52 } : { x: 0, rotateY: 0 }}
                  transition={{ duration: 0.88, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
                />

                {/* Glow seam using the drawn ball's color */}
                <motion.div
                  style={{
                    position: 'absolute',
                    top: 0, left: '50%',
                    transform: 'translateX(-50%)',
                    width: 10, height: 148,
                    background: `linear-gradient(180deg, transparent 0%, ${color}e6 35%, ${color}bf 55%, transparent 100%)`,
                    filter: 'blur(4px)',
                    pointerEvents: 'none',
                  }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: shellOpen ? 1 : 0 }}
                  transition={{ delay: shellOpen ? 0.28 : 0, duration: 0.38 }}
                />

              </motion.div>
            )}
          </AnimatePresence>

          {/* ── PARCHMENT SCROLL ─────────────────────────────────────── */}
          {/* Rises from the shell; transformOrigin bottom-center so it unrolls upward */}
          <AnimatePresence>
            {(phase === 'scroll' || phase === 'reveal') && (
              <motion.div
                key="scroll"
                style={{
                  transformOrigin: 'bottom center',
                  position: 'relative', zIndex: 3,
                  display: 'flex', flexDirection: 'column', alignItems: 'center',
                  width: 'min(580px, 92vw)',
                  marginTop: '40px',
                }}
                initial={{ scaleY: 0, opacity: 0, y: 130 }}
                animate={{ scaleY: 1, opacity: 1, y: 0 }}
                exit={{ scaleY: 0, opacity: 0 }}
                transition={{ duration: 0.58, type: 'spring', stiffness: 130, damping: 16 }}
              >
                {/* Scroll top curl */}
                <div style={{
                  width: '88%', height: 22,
                  background: 'linear-gradient(to bottom, #f8edd4, #e8d5a8)',
                  borderRadius: '50% 50% 0 0 / 100% 100% 0 0',
                  boxShadow: '0 -3px 10px rgba(0,0,0,0.4)',
                }} />

                {/* Scroll body */}
                <div style={{
                  width: '88%',
                  background: 'linear-gradient(160deg, #fdf7e8 0%, #f5e6c4 45%, #eddbb8 100%)',
                  padding: '36px 48px 40px',
                  position: 'relative',
                  boxShadow: '0 6px 40px rgba(0,0,0,0.55), 0 2px 0 rgba(212,175,55,0.2)',
                  borderLeft: '1px solid rgba(212,175,55,0.25)',
                  borderRight: '1px solid rgba(212,175,55,0.25)',
                }}>
                  {/* Horizontal paper lines */}
                  {[0, 1, 2, 3, 4, 5].map(i => (
                    <div key={i} style={{
                      position: 'absolute', left: 0, right: 0,
                      top: `${24 + i * 30}px`, height: 1,
                      background: 'rgba(0,0,0,0.05)',
                    }} />
                  ))}

                  {/* Left margin line */}
                  <div style={{
                    position: 'absolute', top: 0, bottom: 0, left: 48,
                    width: 1, background: 'rgba(200,100,100,0.12)',
                  }} />

                  <AnimatePresence>
                    {phase === 'reveal' && (
                      <motion.div
                        key="dare-text"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.32, duration: 0.55 }}
                      >
                        <div style={{
                          fontSize: 11, letterSpacing: 5,
                          textTransform: 'uppercase',
                          color: '#9a7010',
                          marginBottom: 18,
                          fontFamily: 'Georgia, serif',
                          fontWeight: 600,
                        }}>
                          Your Dare
                        </div>
                        <div style={{
                          fontSize: 'clamp(22px, 3.5vw, 32px)',
                          fontWeight: 700,
                          color: '#1e1006',
                          lineHeight: 1.4,
                          fontFamily: 'Georgia, serif',
                        }}>
                          {dare}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Scroll bottom curl */}
                <div style={{
                  width: '88%', height: 22,
                  background: 'linear-gradient(to top, #f8edd4, #e8d5a8)',
                  borderRadius: '0 0 50% 50% / 0 0 100% 100%',
                  boxShadow: '0 5px 12px rgba(0,0,0,0.4)',
                }} />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
