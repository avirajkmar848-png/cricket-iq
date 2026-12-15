import { TEAM_IMAGES, teamBrand } from '../lib/teams'

type Props = {
  team: string
  size?: number
  className?: string
}

export default function TeamCrest({ team, size = 26, className = '' }: Props) {
  const brand = teamBrand(team)
  const image = brand ? TEAM_IMAGES[brand.short] : undefined

  if (image) {
    return (
      <img
        src={image}
        alt={brand?.name ?? team}
        width={size}
        height={size}
        className={`shrink-0 object-contain ${className}`}
        style={{ width: size, height: size }}
      />
    )
  }

  return (
    <span
      aria-label={brand?.name ?? team}
      className={`inline-flex shrink-0 items-center justify-center rounded-[5px] font-display font-semibold uppercase ${className}`}
      style={{
        width: size,
        height: size,
        background: brand?.color ?? '#23262c',
        color: brand?.ink ?? '#a0a5ae',
        fontSize: Math.max(8, Math.round(size * 0.36)),
        letterSpacing: '0.02em',
        boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.13)',
      }}
    >
      {brand?.short ?? team.slice(0, 3).toUpperCase()}
    </span>
  )
}