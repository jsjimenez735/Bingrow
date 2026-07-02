import { Canvas, useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'

// ── Shared constants ─────────────────────────────────────────────────────────
const SPHERE_R    = 1.68
const N_MERIDIANS = 12
const WIRE_R      = 0.026
const GOLD        = '#c9a227'
const SPIN_SPEED  = 3.2
const LAT_DEG = [-70, -48, -24, 0, 24, 48, 70]

// Stand geometry
const SUPPORT_X     = 2.12
const BASE_Y        = -2.85
const POST_HEIGHT   = 2.75
const POST_CENTER_Y = BASE_Y + POST_HEIGHT / 2

const POST_PROFILE = [
  [0.245, -1.375], [0.196, -1.090], [0.142, -0.760], [0.106, -0.410],
  [0.097,  0.000], [0.106,  0.410], [0.142,  0.760], [0.179,  1.060],
  [0.203,  1.300], [0.210,  1.375],
].map(([r, y]) => new THREE.Vector2(r, y))

const CRANK_X   = 2.38
const CRANK_ARM = 0.70
const CRANK_PIN = 0.30

// ── Ball constants ────────────────────────────────────────────────────────────
const BALL_R      = 0.215
const N_BALLS     = 48
export const BALL_COLORS = ['#e63946', '#4361ee', '#2ec4b6', '#8338ec', '#f77f00', '#f4d03f']

// ── Draw-sequence path (scene-group local space) ──────────────────────────────
// EXIT_GATE: where ball passes through when leaving the cage
// PLATFORM_POS: centre of the low pedestal at the bottom of the ramp
// BALL_REST: ball centre when settled on top of the pedestal
const EXIT_GATE    = [0, -SPHERE_R * 0.90, 0.32]
const PLATFORM_POS = [0, -2.10, 1.05]
const BALL_REST    = [0, PLATFORM_POS[1] + 0.04 + BALL_R, PLATFORM_POS[2]]

function smoothstep(t) {
  t = Math.max(0, Math.min(1, t))
  return t * t * (3 - 2 * t)
}

// ── Deterministic PRNG (mulberry32) ──────────────────────────────────────────
function mkRng(seed) {
  let s = seed
  return () => {
    s = (s + 0x6D2B79F5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ── Gravity-settle placement ─────────────────────────────────────────────────
function makeBalls() {
  const rng  = mkRng(42)
  const maxR = SPHERE_R - BALL_R - 0.01
  const diam = BALL_R * 2
  const diam2 = diam * diam
  const placed = []
  const balls  = []

  for (let i = 0; i < N_BALLS; i++) {
    let bestPos = null
    let bestY   = Infinity

    for (let att = 0; att < 400; att++) {
      const angle  = rng() * Math.PI * 2
      const rHoriz = Math.sqrt(rng()) * maxR * 0.78
      const cx = rHoriz * Math.cos(angle)
      const cz = rHoriz * Math.sin(angle)
      const xzR2 = cx * cx + cz * cz
      if (xzR2 >= maxR * maxR) continue

      let yMin = -Math.sqrt(maxR * maxR - xzR2)
      for (const p of placed) {
        const dx = cx - p.x, dz = cz - p.z
        const dxz2 = dx * dx + dz * dz
        if (dxz2 < diam2) yMin = Math.max(yMin, p.y + Math.sqrt(diam2 - dxz2))
      }
      if (cx * cx + yMin * yMin + cz * cz > maxR * maxR + 0.001) continue
      if (yMin < bestY) { bestY = yMin; bestPos = new THREE.Vector3(cx, yMin, cz) }
    }

    if (!bestPos) {
      const stackY = placed.length ? placed[placed.length - 1].y + diam : -maxR
      bestPos = new THREE.Vector3(0, Math.min(stackY, maxR - 0.01), 0)
    }

    placed.push(bestPos)
    balls.push({
      id: i, color: BALL_COLORS[i % BALL_COLORS.length], rest: bestPos.clone(),
      phase: rng() * Math.PI * 2,
      speed: 0.65 + rng() * 0.72,
      tFreq: [0.55 + rng() * 0.65, 0.80 + rng() * 0.55, 0.50 + rng() * 0.75],
      tPhas: [rng() * 10, rng() * 10, rng() * 10],
      tAmp:  [0.10 + rng() * 0.16, 0.08 + rng() * 0.12, 0.10 + rng() * 0.15],
      xFreq: 0.40 + rng() * 0.45,
      xPhas: rng() * 10,
      xAmp:  0.06 + rng() * 0.10,
    })
  }
  return balls
}

const BALLS = makeBalls()

// ── Reusable gold material ───────────────────────────────────────────────────
function GoldMat({ roughness = 0.22 }) {
  return <meshStandardMaterial color={GOLD} metalness={0.84} roughness={roughness} />
}

// ── CageSphere ───────────────────────────────────────────────────────────────
function CageSphere({ spinning, phase }) {
  const groupRef  = useRef()
  const speedRef  = useRef(0)
  const phaseRef  = useRef(phase)
  phaseRef.current = phase

  useFrame((_, delta) => {
    if (!groupRef.current) return
    const ph = phaseRef.current
    let target, rate
    if (ph === 'spinning') {
      target = SPIN_SPEED; rate = 3.5   // spin up / hold full speed
    } else if (ph === 'slowing') {
      target = 0;          rate = 2.5   // gradual coast to stop (~1 s)
    } else {
      target = 0;          rate = 6.0   // snap stop after dismiss / idle
    }
    speedRef.current = THREE.MathUtils.lerp(speedRef.current, target, Math.min(delta * rate, 1))
    groupRef.current.rotation.x += speedRef.current * delta
  })

  const meridians = Array.from({ length: N_MERIDIANS }, (_, i) => {
    const phi = (i / N_MERIDIANS) * Math.PI
    return (
      <mesh key={`m${i}`} rotation={[phi, 0, 0]}>
        <torusGeometry args={[SPHERE_R, WIRE_R, 6, 72]} />
        <GoldMat />
      </mesh>
    )
  })

  const latRings = LAT_DEG.map((deg, i) => {
    const alpha = (deg * Math.PI) / 180
    const xPos  = SPHERE_R * Math.sin(alpha)
    const rRing = SPHERE_R * Math.cos(alpha)
    return (
      <mesh key={`lat${i}`} position={[xPos, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[rRing, deg === 0 ? WIRE_R * 1.55 : WIRE_R, 6, 56]} />
        <GoldMat />
      </mesh>
    )
  })

  const poleCaps = [-1, 1].map((side, i) => (
    <mesh key={`cap${i}`} position={[side * SPHERE_R, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.14, 0.14, 0.08, 14]} />
      <GoldMat roughness={0.15} />
    </mesh>
  ))

  const AXLE_LEN = SUPPORT_X * 2 + 0.6
  const axle = (
    <mesh rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.052, 0.052, AXLE_LEN, 10]} />
      <GoldMat roughness={0.15} />
    </mesh>
  )

  const crank = (
    <group position={[CRANK_X, 0, 0]}>
      <mesh position={[0, -CRANK_ARM / 2, 0]}>
        <cylinderGeometry args={[0.042, 0.034, CRANK_ARM, 8]} />
        <GoldMat />
      </mesh>
      <mesh position={[CRANK_PIN / 2, -CRANK_ARM, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.036, 0.036, CRANK_PIN, 8]} />
        <GoldMat />
      </mesh>
      <mesh position={[CRANK_PIN, -CRANK_ARM, 0]}>
        <sphereGeometry args={[0.088, 14, 10]} />
        <GoldMat roughness={0.18} />
      </mesh>
    </group>
  )

  return (
    <group ref={groupRef}>
      {meridians}{latRings}{poleCaps}{axle}{crank}
    </group>
  )
}

// ── Stand ────────────────────────────────────────────────────────────────────
function Stand() {
  return (
    <group>
      {[-1, 1].map(side => (
        <group key={side} position={[side * SUPPORT_X, 0, 0]}>
          <mesh position={[0, POST_CENTER_Y, 0]}>
            <latheGeometry args={[POST_PROFILE, 20]} />
            <GoldMat roughness={0.26} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.13, 0.13, 0.18, 12]} />
            <GoldMat roughness={0.18} />
          </mesh>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.13, 0.025, 6, 18]} />
            <GoldMat roughness={0.15} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, BASE_Y - 0.24, 0]}>
        <boxGeometry args={[4.80, 0.48, 0.95]} />
        <GoldMat roughness={0.32} />
      </mesh>
      {[-1, 1].map(side => (
        <mesh key={side} position={[side * 2.12, BASE_Y - 0.54, 0]}>
          <boxGeometry args={[0.58, 0.12, 0.95]} />
          <GoldMat roughness={0.32} />
        </mesh>
      ))}
      <mesh position={[0, BASE_Y + 0.025, 0]}>
        <boxGeometry args={[4.82, 0.05, 0.97]} />
        <GoldMat roughness={0.10} />
      </mesh>
    </group>
  )
}

// ── ExitGate ─────────────────────────────────────────────────────────────────
// Gold collar ring at the cage exit — marks where the drawn ball passes out.
function ExitGate() {
  const [gx, gy, gz] = EXIT_GATE
  return (
    <group position={[gx, gy, gz]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.30, 0.028, 8, 22]} />
        <GoldMat roughness={0.12} />
      </mesh>
    </group>
  )
}

// ── Ramp ─────────────────────────────────────────────────────────────────────
// Angled slide running from the exit gate down to the platform pedestal.
// All geometry is placed in a group rotated to match the ramp incline so that
// local Y is perpendicular to the ramp surface and local Z runs down the slide.
function Ramp() {
  // Bottom of ramp: the back-top edge of the platform
  const botY = PLATFORM_POS[1] + 0.04       // platform top face y
  const botZ = PLATFORM_POS[2] - 0.275      // platform back edge z

  const dy = botY - EXIT_GATE[1]             // -0.548
  const dz = botZ - EXIT_GATE[2]             // 0.455
  const L  = Math.sqrt(dy * dy + dz * dz)   // ≈ 0.712

  // Rotation around X that aligns the group's +Z with the ramp direction
  const rx = Math.atan2(-dy, dz)             // ≈ 0.878 rad (≈ 50°)

  const midY = (EXIT_GATE[1] + botY) * 0.5
  const midZ = (EXIT_GATE[2] + botZ) * 0.5

  return (
    <group position={[0, midY, midZ]} rotation={[rx, 0, 0]}>
      {/* Ramp board */}
      <mesh>
        <boxGeometry args={[0.44, 0.032, L]} />
        <GoldMat roughness={0.20} />
      </mesh>
      {/* Left guardrail */}
      <mesh position={[-0.21, 0.046, 0]}>
        <boxGeometry args={[0.022, 0.060, L + 0.04]} />
        <GoldMat roughness={0.24} />
      </mesh>
      {/* Right guardrail */}
      <mesh position={[0.21, 0.046, 0]}>
        <boxGeometry args={[0.022, 0.060, L + 0.04]} />
        <GoldMat roughness={0.24} />
      </mesh>
    </group>
  )
}

// ── Platform ─────────────────────────────────────────────────────────────────
// Low, wide pedestal at the bottom of the ramp where the drawn ball rests.
function Platform() {
  return (
    <group position={PLATFORM_POS}>
      {/* Main pedestal body */}
      <mesh>
        <boxGeometry args={[0.72, 0.08, 0.55]} />
        <GoldMat roughness={0.22} />
      </mesh>
      {/* Polished top face (slightly brighter accent) */}
      <mesh position={[0, 0.045, 0]}>
        <boxGeometry args={[0.72, 0.010, 0.55]} />
        <GoldMat roughness={0.08} />
      </mesh>
    </group>
  )
}

// ── Ball ─────────────────────────────────────────────────────────────────────
function Ball({ color, groupRef }) {
  return (
    <group ref={groupRef}>
      <mesh>
        <sphereGeometry args={[BALL_R, 18, 12]} />
        <meshStandardMaterial
          color={color} roughness={0.18} metalness={0.06}
          emissive={color} emissiveIntensity={0.08}
        />
      </mesh>
    </group>
  )
}

// ── BallsGroup ───────────────────────────────────────────────────────────────
function BallsGroup({ spinning, phase, drawnBallIdx }) {
  const speedRef    = useRef(0)
  const ballRefs    = useRef(BALLS.map(() => ({ current: null })))
  const posCache    = useRef(BALLS.map(() => ({ x: 0, y: 0, z: 0 })))
  const exitProg    = useRef(0)
  const phaseRef    = useRef(phase)
  const drawnIdxRef = useRef(drawnBallIdx)
  phaseRef.current    = phase
  drawnIdxRef.current = drawnBallIdx

  useFrame(({ clock }, delta) => {
    const ph = phaseRef.current
    let target, rate
    if (ph === 'spinning') {
      target = SPIN_SPEED; rate = 3.5
    } else if (ph === 'slowing') {
      target = 0;          rate = 2.5
    } else {
      target = 0;          rate = 6.0
    }
    speedRef.current = THREE.MathUtils.lerp(speedRef.current, target, Math.min(delta * rate, 1))

    const dIdx = drawnIdxRef.current
    const isExiting = ph === 'ball' || ph === 'opening' || ph === 'scroll' || ph === 'reveal'

    if (isExiting) {
      exitProg.current = Math.min(exitProg.current + delta * 0.82, 1)
    } else {
      exitProg.current = 0
    }

    const act   = Math.min(speedRef.current / SPIN_SPEED, 1)
    const t     = clock.getElapsedTime()
    const maxR  = SPHERE_R - BALL_R - 0.01
    const diam  = BALL_R * 2
    const diam2 = diam * diam
    const pos   = posCache.current
    const n     = BALLS.length

    // ── Pass 1: tentative positions ───────────────────────────────────────
    for (let i = 0; i < n; i++) {
      const ball = BALLS[i]
      const tx = Math.sin(t * ball.tFreq[0] + ball.tPhas[0]) * ball.tAmp[0] * act
      const ty = Math.sin(t * ball.tFreq[1] + ball.tPhas[1]) * ball.tAmp[1] * act
      const tz = Math.sin(t * ball.tFreq[2] + ball.tPhas[2]) * ball.tAmp[2] * act
      const sa    = t * ball.speed + ball.phase
      const swAmp = act * 0.44
      const swy   = Math.cos(sa) * swAmp
      const swz   = Math.sin(sa) * swAmp * 0.58
      const swx   = Math.sin(t * ball.xFreq + ball.xPhas) * ball.xAmp * act
      let nx = ball.rest.x + tx + swx
      let ny = ball.rest.y + ty + swy
      let nz = ball.rest.z + tz + swz
      const d = Math.sqrt(nx * nx + ny * ny + nz * nz)
      if (d > maxR) { const s = maxR / d; nx *= s; ny *= s; nz *= s }
      pos[i].x = nx; pos[i].y = ny; pos[i].z = nz
    }

    // ── Two-stage exit: cage → exit gate → ramp down to platform ──────────
    // Stage 1 (EP 0 → 0.42): ball moves from rest toward EXIT_GATE ring
    // Stage 2 (EP 0.42 → 1):  ball slides down ramp to BALL_REST on platform
    const EP = exitProg.current
    if (EP > 0 && dIdx != null && dIdx < n) {
      const ball = BALLS[dIdx]
      let ex, ey, ez
      if (EP < 0.42) {
        const s = smoothstep(EP / 0.42)
        ex = ball.rest.x + (EXIT_GATE[0] - ball.rest.x) * s
        ey = ball.rest.y + (EXIT_GATE[1] - ball.rest.y) * s
        ez = ball.rest.z + (EXIT_GATE[2] - ball.rest.z) * s
      } else {
        // Ease-in so the ball accelerates as it drops down the ramp
        const raw = (EP - 0.42) / 0.58
        const s   = raw * raw   // ease-in (gravity feel)
        ex = EXIT_GATE[0] + (BALL_REST[0] - EXIT_GATE[0]) * s
        ey = EXIT_GATE[1] + (BALL_REST[1] - EXIT_GATE[1]) * s
        ez = EXIT_GATE[2] + (BALL_REST[2] - EXIT_GATE[2]) * s
      }
      pos[dIdx].x = ex; pos[dIdx].y = ey; pos[dIdx].z = ez
    }

    // ── Pass 2: pairwise collision (skip drawn ball while exiting) ─────────
    for (let iter = 0; iter < 4; iter++) {
      for (let a = 0; a < n - 1; a++) {
        if (isExiting && a === dIdx) continue
        for (let b = a + 1; b < n; b++) {
          if (isExiting && b === dIdx) continue
          const dx = pos[b].x - pos[a].x
          const dy = pos[b].y - pos[a].y
          const dz = pos[b].z - pos[a].z
          const dist2 = dx * dx + dy * dy + dz * dz
          if (dist2 >= diam2 || dist2 < 1e-8) continue
          const dist = Math.sqrt(dist2)
          const push = (diam - dist) * 0.5 / dist
          const px = dx * push, py = dy * push, pz = dz * push
          pos[a].x -= px; pos[a].y -= py; pos[a].z -= pz
          pos[b].x += px; pos[b].y += py; pos[b].z += pz
        }
      }
      for (let i = 0; i < n; i++) {
        if (isExiting && i === dIdx) continue
        const d = Math.sqrt(pos[i].x * pos[i].x + pos[i].y * pos[i].y + pos[i].z * pos[i].z)
        if (d > maxR) { const s = maxR / d; pos[i].x *= s; pos[i].y *= s; pos[i].z *= s }
      }
    }

    // ── Pass 3: write to mesh refs ─────────────────────────────────────────
    for (let i = 0; i < n; i++) {
      const ref = ballRefs.current[i]
      if (ref.current) ref.current.position.set(pos[i].x, pos[i].y, pos[i].z)
    }
  })

  return (
    <>
      {BALLS.map((ball, i) => (
        <Ball key={ball.id} color={ball.color} groupRef={ballRefs.current[i]} />
      ))}
    </>
  )
}

// ── Scene ────────────────────────────────────────────────────────────────────
function Scene({ spinning, phase, drawnBallIdx }) {
  return (
    <>
      <directionalLight position={[4, 8, 7]}   intensity={2.0} />
      <directionalLight position={[-5, 3, 5]}  intensity={0.7} color="#ffe8a0" />
      <directionalLight position={[0, -3, -8]} intensity={0.6} color="#5533cc" />
      <ambientLight intensity={0.32} />

      <group position={[0, 0.65, 0]}>
        <CageSphere spinning={spinning} phase={phase} />
        <BallsGroup spinning={spinning} phase={phase} drawnBallIdx={drawnBallIdx} />
        <Stand />
        <ExitGate />
        <Ramp />
        <Platform />
      </group>
    </>
  )
}

// ── RealBingoCage (exported) ─────────────────────────────────────────────────
export default function RealBingoCage({ spinning, phase, drawnBallIdx }) {
  return (
    <div style={{ width: 580, height: 460, position: 'relative', flexShrink: 0 }}>
      <Canvas
        camera={{ position: [2.2, 1.0, 7.5], fov: 40, near: 0.1, far: 100 }}
        gl={{ alpha: true, antialias: true }}
        dpr={[1, 2]}
        style={{ background: 'transparent' }}
      >
        <Scene spinning={spinning} phase={phase} drawnBallIdx={drawnBallIdx} />
      </Canvas>
    </div>
  )
}
