import { useState, useEffect, useCallback, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import confetti from 'canvas-confetti'
import { useGameState } from './useGameState'
import RealBingoCage, { BALL_COLORS } from './components/RealBingoCage'
import DrawnBall from './components/DrawnBall'
import History from './components/History'
import DareEditor from './components/DareEditor'
import {
  playCrankClick, playSpinUp, startTumbling,
  playDecelerate, playBallExit, startRolling,
  playBallSettle, playShellCrack, playScrollRustle,
  playReveal,
} from './sounds'

export default function App() {
  const { dares, remaining, history, drawDare, reset, addDare, removeDare, editDare } = useGameState()
  const [phase, setPhase] = useState(null)
  const [currentDare, setCurrentDare] = useState(null)
  const [soundOn, setSoundOn] = useState(true)
  const [presentationMode, setPresentationMode] = useState(false)
  const [drawnBallIdx, setDrawnBallIdx] = useState(null)
  const isDrawing   = useRef(false)
  const timeoutIds  = useRef([])
  const stopSoundRef = useRef(null)   // holds stop() for any currently-looping sound

  const fireReveal = useCallback(() => {
    setPhase('reveal')
    if (soundOn) playReveal()
    confetti({
      particleCount: 140,
      spread: 90,
      origin: { y: 0.45 },
      colors: ['#d4af37', '#ffffff', '#e63946', '#4361ee', '#06d6a0', '#8338ec'],
    })
    isDrawing.current = false
  }, [soundOn])

  const handleDraw = useCallback(() => {
    if (isDrawing.current || remaining.length === 0) return
    isDrawing.current = true
    timeoutIds.current.forEach(clearTimeout)

    const dare = drawDare()
    if (!dare) { isDrawing.current = false; return }
    setCurrentDare(dare)
    setDrawnBallIdx(Math.floor(Math.random() * 48))
    if (soundOn) { playCrankClick(); playSpinUp() }
    setPhase('spinning')
    if (soundOn) stopSoundRef.current = startTumbling()

    timeoutIds.current = [
      // Cage decelerates — stop tumbling, play wind-down
      setTimeout(() => {
        setPhase('slowing')
        stopSoundRef.current?.(); stopSoundRef.current = null
        if (soundOn) playDecelerate()
      }, 4500),

      // Ball exits cage and starts rolling
      setTimeout(() => {
        setPhase('ball')
        if (soundOn) {
          playBallExit()
          stopSoundRef.current = startRolling()
        }
      }, 5500),

      // Ball settles on platform (~100 ms before shell opens)
      setTimeout(() => {
        stopSoundRef.current?.(); stopSoundRef.current = null
        if (soundOn) playBallSettle()
      }, 6600),

      // Shell splits open
      setTimeout(() => {
        setPhase('opening')
        if (soundOn) playShellCrack()
      }, 6700),

      // Scroll unrolls
      setTimeout(() => {
        setPhase('scroll')
        if (soundOn) playScrollRustle()
      }, 7300),

      setTimeout(fireReveal, 8100),
    ]
  }, [remaining, drawDare, soundOn, fireReveal])

  // Shift+D — dev skip: collapses remaining timeouts and jumps straight to reveal
  const handleSkip = useCallback(() => {
    if (!isDrawing.current) return
    timeoutIds.current.forEach(clearTimeout)
    timeoutIds.current = []
    stopSoundRef.current?.(); stopSoundRef.current = null
    fireReveal()
  }, [fireReveal])

  const handleDismiss = () => {
    stopSoundRef.current?.(); stopSoundRef.current = null
    setPhase(null)
    setCurrentDare(null)
    setDrawnBallIdx(null)
  }

  useEffect(() => {
    const handler = (e) => {
      if (e.code === 'Space' && e.target.tagName !== 'INPUT') {
        e.preventDefault()
        if (phase === 'reveal') handleDismiss()
        else handleDraw()
      }
      if (e.code === 'Escape' && phase === 'reveal') handleDismiss()
      if (e.shiftKey && e.code === 'KeyD')           handleSkip()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [handleDraw, handleSkip, phase])

  const isActive = phase !== null
  const isDrawing_ = isActive && phase !== 'reveal'

  return (
    <div className="app-root">

      {/* ── HEADER ── */}
      <header className="app-header">
        <div className="header-logo">
          <span className="logo-text">BINGROW</span>
          <span className="logo-sub">DARE DRAW</span>
        </div>
        <div className="header-actions">
          <button
            className={`hdr-btn ${soundOn ? 'hdr-btn--active' : ''}`}
            onClick={() => setSoundOn(s => !s)}
            title="Toggle sound"
          >
            {soundOn ? '🔊' : '🔇'}
          </button>
          <button
            className={`hdr-btn ${presentationMode ? 'hdr-btn--gold' : ''}`}
            onClick={() => setPresentationMode(m => !m)}
          >
            {presentationMode ? 'EXIT PRESENT' : 'PRESENT'}
          </button>
        </div>
      </header>

      {/* ── BODY ── */}
      <div className={`app-body ${presentationMode ? 'app-body--present' : ''}`}>

        {/* LEFT: Stage + Cage */}
        <div className="stage-col">

          {/* Spotlights */}
          <div className="spotlight spotlight--center" />
          <div className="spotlight spotlight--left" />
          <div className="spotlight spotlight--right" />
          <div className="stage-floor" />

          {/* Content within stage */}
          <div className="stage-content">

            <div className="cage-title">
              <h1 className="title-main">DARE DRAW</h1>
            </div>

            <div className="cage-wrap">
              <RealBingoCage
                spinning={phase === 'spinning'}
                phase={phase}
                drawnBallIdx={drawnBallIdx}
              />
            </div>

            <div className="remaining-row">
              <span className="remaining-dot" />
              <span className="remaining-text">
                {remaining.length === 0
                  ? 'All dares drawn'
                  : `${remaining.length} dare${remaining.length === 1 ? '' : 's'} remaining`}
              </span>
            </div>

            <div className="draw-btn-wrap">
              <motion.button
                className="draw-btn"
                onClick={remaining.length === 0 ? reset : handleDraw}
                disabled={isDrawing_}
                whileHover={isDrawing_ ? {} : { scale: 1.03, y: -2 }}
                whileTap={isDrawing_ ? {} : { scale: 0.97 }}
                style={{ opacity: isDrawing_ ? 0.45 : 1 }}
              >
                {remaining.length === 0
                  ? 'RESET & PLAY AGAIN'
                  : phase === 'reveal'
                  ? 'DRAW AGAIN'
                  : 'DRAW DARE'}
              </motion.button>

              {phase === 'reveal' && (
                <motion.button
                  className="dismiss-btn"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  onClick={handleDismiss}
                >
                  DISMISS  ·  ESC
                </motion.button>
              )}

              <p className="spacebar-hint">Press spacebar to draw</p>
            </div>
          </div>
        </div>

        {/* RIGHT: History + Editor */}
        {!presentationMode && (
          <aside className="side-col">
            <History history={history} onReset={reset} />
            <DareEditor
              dares={dares}
              remaining={remaining}
              onAdd={addDare}
              onRemove={removeDare}
              onEdit={editDare}
            />
            {history.length > 0 && (
              <button className="reset-all-btn" onClick={reset}>
                RESET ALL DARES
              </button>
            )}
          </aside>
        )}
      </div>

      {/* Dare reveal overlay */}
      <DrawnBall
        dare={currentDare}
        phase={['opening', 'scroll', 'reveal'].includes(phase) ? phase : null}
        ballColor={drawnBallIdx != null ? BALL_COLORS[drawnBallIdx % BALL_COLORS.length] : null}
      />

      {phase === 'reveal' && (
        <div
          onClick={handleDismiss}
          style={{ position: 'fixed', inset: 0, zIndex: 49, cursor: 'pointer' }}
        />
      )}
    </div>
  )
}
