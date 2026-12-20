import { useSearchParams } from 'react-router-dom'
import HeadToHeadResult from '../components/HeadToHeadResult'
import PlayerPicker from '../components/PlayerPicker'
import { usePlayerName } from '../lib/usePlayerName'

function parseId(value: string | null): number | null {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

export default function HeadToHeadPickerPage() {
  const [params, setParams] = useSearchParams()

  const batterId = parseId(params.get('batter'))
  const bowlerId = parseId(params.get('bowler'))

  const batterName = usePlayerName(batterId)
  const bowlerName = usePlayerName(bowlerId)

  function update(next: Record<string, string | null>) {
    const copy = new URLSearchParams(params)

    for (const [key, value] of Object.entries(next)) {
      if (value === null || value === '') copy.delete(key)
      else copy.set(key, value)
    }

    // replace: swapping players shouldn't fill up the Back button.
    setParams(copy, { replace: true })
  }

  const samePlayer = batterId !== null && batterId === bowlerId

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl font-semibold tracking-tight text-chalk">Head-to-head</h1>
        <p className="mt-1 text-sm text-slate-400">
          Pick any batter and any bowler. Every ball between them, all seasons.
        </p>
      </div>

      <div className="grid gap-4 rounded-lg border border-slate-800 bg-slate-900/40 p-4 sm:grid-cols-2">
        <PlayerPicker
          label="Batter"
          selectedId={batterId}
          selectedName={batterName}
          onSelect={(player) => update({ batter: String(player.id) })}
          onClear={() => update({ batter: null })}
        />
        <PlayerPicker
          label="Bowler"
          selectedId={bowlerId}
          selectedName={bowlerName}
          onSelect={(player) => update({ bowler: String(player.id) })}
          onClear={() => update({ bowler: null })}
        />
      </div>

      {samePlayer && (
        <p className="text-sm text-amber-400">Pick two different players.</p>
      )}

      {!samePlayer && (!batterId || !bowlerId) && (
        <p className="rounded-lg border border-slate-800 bg-slate-900 p-6 text-sm text-slate-400">
          Pick a batter and a bowler above to see every ball between them.
        </p>
      )}

      {!samePlayer && batterId && bowlerId && (
        <HeadToHeadResult batterId={batterId} bowlerId={bowlerId} />
      )}
    </div>
  )
}