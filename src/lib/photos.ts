import type { Player } from '../types'

/** Indirizzo da usare in <img> per la foto di un giocatore (null se non ce l'ha). */
export function photoUrl(p: Pick<Player, 'photo'> | null | undefined): string | null {
  const photo = p?.photo
  if (!photo) return null
  if (/^(https?:|data:|blob:)/.test(photo)) return photo
  return import.meta.env.BASE_URL + photo.replace(/^\//, '')
}

/** Iniziali per chi non ha la foto. */
export const initials = (name: string) => name.trim().slice(0, 2).toUpperCase() || '♠'

/** Ritaglia al centro e riduce la foto a un quadrato JPEG di `size` pixel, pronto da caricare. */
export async function resizePhoto(file: File, size = 256): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  // inquadratura leggermente spostata verso l'alto, dove di solito c'è il viso
  const sx = (bitmap.width - side) / 2
  const sy = Math.max(0, (bitmap.height - side) * 0.4)
  ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size)
  bitmap.close()
  return await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('foto non leggibile'))), 'image/jpeg', 0.85),
  )
}
