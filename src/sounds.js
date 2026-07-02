// All sounds synthesized via Web Audio API — no audio files needed.
// Looping/sustained cues return a stop() function; call it to fade out early.

let ctx = null

function getCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)()
  return ctx
}

function playTone(freq, duration, type = 'sine', gain = 0.3) {
  try {
    const ac  = getCtx()
    const osc = ac.createOscillator()
    const g   = ac.createGain()
    osc.connect(g); g.connect(ac.destination)
    osc.type = type
    osc.frequency.setValueAtTime(freq, ac.currentTime)
    g.gain.setValueAtTime(gain, ac.currentTime)
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration)
    osc.start(ac.currentTime)
    osc.stop(ac.currentTime + duration)
  } catch {}
}

// Short white-noise buffer — reused by click/crack/rustle cues
function makeBuf(ac, seconds) {
  const n   = Math.floor(ac.sampleRate * seconds)
  const buf = ac.createBuffer(1, n, ac.sampleRate)
  const d   = buf.getChannelData(0)
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
  return buf
}

// ── Cue 1 · Crank press ─────────────────────────────────────────────────────
// Bandpassed noise burst + falling-pitch sawtooth ring → metallic click/clack

export function playCrankClick() {
  try {
    const ac  = getCtx()
    const now = ac.currentTime

    const src = ac.createBufferSource()
    src.buffer = makeBuf(ac, 0.055)
    const bp  = ac.createBiquadFilter()
    bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 2.5
    const g   = ac.createGain()
    g.gain.setValueAtTime(0.75, now)
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.055)
    src.connect(bp); bp.connect(g); g.connect(ac.destination)
    src.start(now)

    // Low metallic ring underneath
    const osc = ac.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(380, now)
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.09)
    const g2  = ac.createGain()
    g2.gain.setValueAtTime(0.12, now)
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.09)
    osc.connect(g2); g2.connect(ac.destination)
    osc.start(now); osc.stop(now + 0.09)
  } catch {}
}

// ── Cue 2 · Spin-up whir ────────────────────────────────────────────────────
// Sawtooth sweep 62 → 290 Hz over ~0.85 s — motor revving to full speed

export function playSpinUp() {
  try {
    const ac  = getCtx()
    const now = ac.currentTime
    const dur = 0.85

    const osc = ac.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(62, now)
    osc.frequency.exponentialRampToValueAtTime(290, now + dur)
    const g   = ac.createGain()
    g.gain.setValueAtTime(0.001, now)
    g.gain.linearRampToValueAtTime(0.15, now + 0.12)
    g.gain.setValueAtTime(0.15, now + dur - 0.08)
    g.gain.linearRampToValueAtTime(0, now + dur)
    osc.connect(g); g.connect(ac.destination)
    osc.start(now); osc.stop(now + dur)
  } catch {}
}

// ── Cue 3 · Tumbling balls (sustained, during spin phase) ───────────────────
// Pre-shaped noise: amplitude baked with a beating pattern (two near-coprime
// LFOs multiplied together) → irregular ball-impact rhythm, not repetitive.
// Returns a stop function that fades out in ~180 ms.

export function startTumbling() {
  try {
    const ac  = getCtx()
    const now = ac.currentTime
    const dur = 5.5   // longer than the spinning phase
    const sr  = ac.sampleRate

    const buf = ac.createBuffer(1, Math.floor(sr * dur), sr)
    const d   = buf.getChannelData(0)
    for (let i = 0; i < d.length; i++) {
      const t   = i / sr
      const env = 0.55 + 0.42 * Math.sin(Math.PI * 2 * 7.3 * t) * Math.sin(Math.PI * 2 * 4.9 * t)
      d[i] = (Math.random() * 2 - 1) * Math.max(0, env)
    }

    const src = ac.createBufferSource()
    src.buffer = buf

    const hp  = ac.createBiquadFilter()
    hp.type = 'highpass'; hp.frequency.value = 160

    const pk  = ac.createBiquadFilter()
    pk.type = 'peaking'; pk.frequency.value = 550; pk.gain.value = 9; pk.Q.value = 1.4

    const g   = ac.createGain()
    g.gain.setValueAtTime(0.28, now)

    src.connect(hp); hp.connect(pk); pk.connect(g); g.connect(ac.destination)
    src.start(now)

    return () => {
      try {
        const n = ac.currentTime
        g.gain.cancelScheduledValues(n)
        g.gain.setValueAtTime(0.28, n)
        g.gain.linearRampToValueAtTime(0, n + 0.18)
        src.stop(n + 0.22)
      } catch {}
    }
  } catch { return () => {} }
}

// ── Cue 4 · Deceleration ────────────────────────────────────────────────────
// Sawtooth sweeps DOWN from 290 → 42 Hz over 1.1 s — motor coasting to a stop

export function playDecelerate() {
  try {
    const ac  = getCtx()
    const now = ac.currentTime
    const dur = 1.1

    const osc = ac.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(290, now)
    osc.frequency.exponentialRampToValueAtTime(42, now + dur)
    const g   = ac.createGain()
    g.gain.setValueAtTime(0.14, now)
    g.gain.linearRampToValueAtTime(0, now + dur)
    osc.connect(g); g.connect(ac.destination)
    osc.start(now); osc.stop(now + dur)
  } catch {}
}

// ── Cue 5 · Ball exits the cage ─────────────────────────────────────────────
// Low pitch-drop sine (thud) + brief square-wave click (gate ring)

export function playBallExit() {
  try {
    const ac  = getCtx()
    const now = ac.currentTime

    // Thud
    const o1  = ac.createOscillator()
    o1.type = 'sine'
    o1.frequency.setValueAtTime(115, now)
    o1.frequency.exponentialRampToValueAtTime(48, now + 0.22)
    const g1  = ac.createGain()
    g1.gain.setValueAtTime(0.45, now)
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.22)
    o1.connect(g1); g1.connect(ac.destination)
    o1.start(now); o1.stop(now + 0.22)

    // Gate ring
    const o2  = ac.createOscillator()
    o2.type = 'square'
    o2.frequency.setValueAtTime(900, now)
    o2.frequency.exponentialRampToValueAtTime(280, now + 0.07)
    const g2  = ac.createGain()
    g2.gain.setValueAtTime(0.14, now)
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.07)
    o2.connect(g2); g2.connect(ac.destination)
    o2.start(now); o2.stop(now + 0.07)
  } catch {}
}

// ── Cue 6 · Ball rolling down the ramp ──────────────────────────────────────
// Highpassed noise with fast periodic texture (surface contact rhythm).
// Returns a stop function.

export function startRolling() {
  try {
    const ac  = getCtx()
    const now = ac.currentTime
    const dur = 1.8
    const sr  = ac.sampleRate

    const buf = ac.createBuffer(1, Math.floor(sr * dur), sr)
    const d   = buf.getChannelData(0)
    for (let i = 0; i < d.length; i++) {
      const t   = i / sr
      const env = 0.55 + 0.42 * Math.abs(Math.sin(Math.PI * 2 * 26 * t))
      d[i] = (Math.random() * 2 - 1) * env
    }

    const src = ac.createBufferSource()
    src.buffer = buf

    const hp  = ac.createBiquadFilter()
    hp.type = 'highpass'; hp.frequency.value = 350

    const lp  = ac.createBiquadFilter()
    lp.type = 'lowpass'; lp.frequency.value = 3200

    const g   = ac.createGain()
    g.gain.setValueAtTime(0, now)
    g.gain.linearRampToValueAtTime(0.21, now + 0.18)

    src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(ac.destination)
    src.start(now)

    return () => {
      try {
        const n = ac.currentTime
        g.gain.cancelScheduledValues(n)
        g.gain.setValueAtTime(0.21, n)
        g.gain.linearRampToValueAtTime(0, n + 0.12)
        src.stop(n + 0.16)
      } catch {}
    }
  } catch { return () => {} }
}

// ── Cue 7 · Ball settles on platform ────────────────────────────────────────
// Softer, lower-pitched thud than the exit — ball coming to rest

export function playBallSettle() {
  try {
    const ac  = getCtx()
    const now = ac.currentTime

    const osc = ac.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(85, now)
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.20)
    const g   = ac.createGain()
    g.gain.setValueAtTime(0.28, now)
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.20)
    osc.connect(g); g.connect(ac.destination)
    osc.start(now); osc.stop(now + 0.20)
  } catch {}
}

// ── Cue 8 · Shell splits open ───────────────────────────────────────────────
// Three descending highpassed noise transients — crack, pop, trailing click

export function playShellCrack() {
  try {
    const ac = getCtx()

    const crack = (t, gain, secs) => {
      const src = ac.createBufferSource()
      src.buffer = makeBuf(ac, secs)
      const hp  = ac.createBiquadFilter()
      hp.type = 'highpass'; hp.frequency.value = 2200
      const g   = ac.createGain()
      g.gain.setValueAtTime(gain, t)
      g.gain.exponentialRampToValueAtTime(0.001, t + secs)
      src.connect(hp); hp.connect(g); g.connect(ac.destination)
      src.start(t)
    }

    const now = ac.currentTime
    crack(now,         0.78, 0.045)
    crack(now + 0.075, 0.46, 0.035)
    crack(now + 0.135, 0.28, 0.028)
  } catch {}
}

// ── Cue 9 · Scroll unrolls ──────────────────────────────────────────────────
// Highpassed noise with a fast rise then gentle decay — paper rustle swoosh

export function playScrollRustle() {
  try {
    const ac  = getCtx()
    const now = ac.currentTime
    const dur = 0.48

    const src = ac.createBufferSource()
    src.buffer = makeBuf(ac, dur)

    const hp  = ac.createBiquadFilter()
    hp.type = 'highpass'; hp.frequency.value = 2800

    const g   = ac.createGain()
    g.gain.setValueAtTime(0, now)
    g.gain.linearRampToValueAtTime(0.26, now + 0.05)
    g.gain.linearRampToValueAtTime(0.18, now + 0.28)
    g.gain.linearRampToValueAtTime(0, now + dur)

    src.connect(hp); hp.connect(g); g.connect(ac.destination)
    src.start(now)
  } catch {}
}

// ── Cue 10 · Reveal chime ───────────────────────────────────────────────────
// Ascending sine arpeggio (unchanged from original)

export function playReveal() {
  playTone(523,  0.10, 'sine', 0.30)
  setTimeout(() => playTone(659,  0.10, 'sine', 0.30), 100)
  setTimeout(() => playTone(784,  0.10, 'sine', 0.30), 200)
  setTimeout(() => playTone(1047, 0.40, 'sine', 0.40), 300)
}

// Keep for any references elsewhere — no longer called in the draw flow
export function playDraw() {
  playTone(220, 0.15, 'sawtooth', 0.2)
  setTimeout(() => playTone(330, 0.15, 'sawtooth', 0.2), 80)
  setTimeout(() => playTone(440, 0.15, 'sawtooth', 0.2), 160)
  setTimeout(() => playTone(550, 0.30, 'sawtooth', 0.25), 240)
}
