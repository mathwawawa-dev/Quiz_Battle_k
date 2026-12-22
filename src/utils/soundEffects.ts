// Web Audio API 기반 게임 효과음 신시사이저 (외부 에셋 다운로드 없이 0ms 즉시 재생)

let audioCtx: AudioContext | null = null
let muted = false

// 브라우저 AudioContext 초기화 및 resume (사용자 인터랙션 대응)
function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (AudioContextClass) {
      audioCtx = new AudioContextClass()
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume()
  }
  return audioCtx
}

export function isSoundMuted(): boolean {
  return muted
}

export function toggleSoundMute(): boolean {
  muted = !muted
  return muted
}

export function setSoundMuted(m: boolean): void {
  muted = m
}

/** 정답 사운드 (맑고 밝은 3화음 상승) */
export function playCorrectSound() {
  if (muted) return
  const ctx = getAudioContext()
  if (!ctx) return

  const notes = [523.25, 659.25, 783.99] // C5, E5, G5
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'triangle'
    osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.08)

    gain.gain.setValueAtTime(0, ctx.currentTime + i * 0.08)
    gain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + i * 0.08 + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.08 + 0.25)

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start(ctx.currentTime + i * 0.08)
    osc.stop(ctx.currentTime + i * 0.08 + 0.28)
  })
}

/** 오답 사운드 (둔탁한 저음 하강) */
export function playWrongSound() {
  if (muted) return
  const ctx = getAudioContext()
  if (!ctx) return

  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(220, ctx.currentTime) // A3
  osc.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 0.25) // A2

  gain.gain.setValueAtTime(0.18, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28)

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.start(ctx.currentTime)
  osc.stop(ctx.currentTime + 0.3)
}

/** 보물상자 열리는 소리 (신비로운 마법 차임) */
export function playChestOpenSound() {
  if (muted) return
  const ctx = getAudioContext()
  if (!ctx) return

  const chord = [392.00, 523.25, 659.25, 783.99, 1046.50] // G4, C5, E5, G5, C6
  chord.forEach((freq, idx) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.05)

    gain.gain.setValueAtTime(0, ctx.currentTime + idx * 0.05)
    gain.gain.linearRampToValueAtTime(0.15, ctx.currentTime + idx * 0.05 + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.05 + 0.5)

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start(ctx.currentTime + idx * 0.05)
    osc.stop(ctx.currentTime + idx * 0.05 + 0.55)
  })
}

/** 골드 획득 찰랑거리는 소리 (연속 동전음) */
export function playCoinShowerSound() {
  if (muted) return
  const ctx = getAudioContext()
  if (!ctx) return

  const coinFreqs = [987.77, 1318.51, 1567.98, 1975.53, 2637.02] // B5 ~ E7
  for (let i = 0; i < 7; i++) {
    const delay = i * 0.06
    const freq = coinFreqs[i % coinFreqs.length]

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, ctx.currentTime + delay)

    gain.gain.setValueAtTime(0, ctx.currentTime + delay)
    gain.gain.linearRampToValueAtTime(0.18, ctx.currentTime + delay + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.18)

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start(ctx.currentTime + delay)
    osc.stop(ctx.currentTime + delay + 0.2)
  }
}

/** 대박 잭팟 팡파르 소리 */
export function playJackpotSound() {
  if (muted) return
  const ctx = getAudioContext()
  if (!ctx) return

  // 화려한 아르페지오 팡파르
  const melody = [
    { freq: 523.25, time: 0.00, dur: 0.10 }, // C5
    { freq: 659.25, time: 0.10, dur: 0.10 }, // E5
    { freq: 783.99, time: 0.20, dur: 0.10 }, // G5
    { freq: 1046.50, time: 0.30, dur: 0.35 }, // C6
    { freq: 783.99, time: 0.45, dur: 0.10 }, // G5
    { freq: 1046.50, time: 0.55, dur: 0.50 }, // C6 (길게)
  ]

  melody.forEach(({ freq, time, dur }) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'triangle'
    osc.frequency.setValueAtTime(freq, ctx.currentTime + time)

    gain.gain.setValueAtTime(0, ctx.currentTime + time)
    gain.gain.linearRampToValueAtTime(0.25, ctx.currentTime + time + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + time + dur)

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start(ctx.currentTime + time)
    osc.stop(ctx.currentTime + time + dur + 0.05)
  })
}

/** 골드 훔치기 소리 (쉭! 날렵한 스텔스 스위시) */
export function playStealSound() {
  if (muted) return
  const ctx = getAudioContext()
  if (!ctx) return

  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(800, ctx.currentTime)
  osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.2)

  gain.gain.setValueAtTime(0.2, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25)

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.start(ctx.currentTime)
  osc.stop(ctx.currentTime + 0.25)
}

/** 골드 맞바꾸기 소리 (공명 워프 사운드) */
export function playSwapSound() {
  if (muted) return
  const ctx = getAudioContext()
  if (!ctx) return

  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = 'sine'
  osc.frequency.setValueAtTime(300, ctx.currentTime)
  osc.frequency.linearRampToValueAtTime(700, ctx.currentTime + 0.15)
  osc.frequency.linearRampToValueAtTime(350, ctx.currentTime + 0.3)

  gain.gain.setValueAtTime(0.2, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35)

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.start(ctx.currentTime)
  osc.stop(ctx.currentTime + 0.35)
}
