/**
 * Canzone di fine livello: un solo lettore per tutta l'app, a volume massimo,
 * che si ferma da solo dopo i secondi scelti (con una breve dissolvenza).
 */
let audio: HTMLAudioElement | null = null
let stopTimer: ReturnType<typeof setTimeout> | null = null
let fadeTimer: ReturnType<typeof setInterval> | null = null
const listeners = new Set<(playing: boolean) => void>()

const notify = (playing: boolean) => listeners.forEach((l) => l(playing))

/** Prepara la canzone in anticipo, così parte subito a fine livello. */
export function preloadSound(url: string | null | undefined) {
  if (!url) return
  if (audio?.src === url) return
  audio?.pause()
  audio = new Audio(url)
  audio.preload = 'auto'
  audio.addEventListener('ended', () => notify(false))
}

export async function playSound(url: string, seconds: number): Promise<void> {
  preloadSound(url)
  if (!audio) return
  clearTimers()
  audio.currentTime = 0
  audio.volume = 1
  try {
    await audio.play()
    notify(true)
  } catch {
    // il browser blocca l'audio finché nessuno ha toccato la pagina
    notify(false)
    throw new Error('tocca lo schermo una volta per attivare il suono')
  }
  stopTimer = setTimeout(() => fadeOut(), Math.max(1, seconds) * 1000)
}

function fadeOut() {
  if (!audio) return
  const a = audio
  fadeTimer = setInterval(() => {
    a.volume = Math.max(0, a.volume - 0.1)
    if (a.volume <= 0.01) stopSound()
  }, 150)
}

function clearTimers() {
  if (stopTimer) clearTimeout(stopTimer)
  if (fadeTimer) clearInterval(fadeTimer)
  stopTimer = fadeTimer = null
}

export function stopSound() {
  clearTimers()
  if (audio) {
    audio.pause()
    audio.volume = 1
  }
  notify(false)
}

export function onSoundChange(cb: (playing: boolean) => void): () => void {
  listeners.add(cb)
  return () => listeners.delete(cb)
}
