import { Link, useParams } from 'react-router-dom'
import HeadToHeadResult from '../components/HeadToHeadResult'

export default function HeadToHeadPage() {
  const { batterId: rawBatter, bowlerId: rawBowler } = useParams()
  const batterId = Number(rawBatter)
  const bowlerId = Number(rawBowler)

  return (
    <div className="space-y-8">
      <div>
        <Link
          to="/head-to-head"
          className="text-sm text-slate-400 hover:text-slate-200"
        >
          ← Pick another matchup
        </Link>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-chalk">Head-to-head</h1>
        <p className="mt-1 text-sm text-slate-400">Batter vs bowler · all seasons</p>
      </div>

      <HeadToHeadResult batterId={batterId} bowlerId={bowlerId} />
    </div>
  )
}