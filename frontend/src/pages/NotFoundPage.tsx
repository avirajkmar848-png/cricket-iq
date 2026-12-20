import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div className="text-center">
      <h1 className="font-display text-4xl font-semibold tracking-tight text-chalk">404</h1>
      <p className="mt-2 text-slate-400">That page doesn't exist.</p>
      <Link to="/" className="mt-6 inline-block text-emerald-400 hover:underline">
        Back to home
      </Link>
    </div>
  )
}