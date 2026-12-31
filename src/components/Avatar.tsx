import { initials, photoUrl } from '../lib/photos'
import type { Player } from '../types'

export function Avatar({ player, name, size = 36 }: { player?: Player | null; name: string; size?: number }) {
  const url = photoUrl(player)
  const style = { width: size, height: size, fontSize: size * 0.38 }
  return url ? (
    <img className="avatar" src={url} alt="" style={style} loading="lazy" />
  ) : (
    <span className="avatar avatar-empty" style={style} aria-hidden="true">{initials(name)}</span>
  )
}
