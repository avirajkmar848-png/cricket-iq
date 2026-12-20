export type SplitColumn<Row> = {
  key: string
  label: string
  render: (row: Row) => string
}

type Props<Row extends { label: string }> = {
  rows: Row[]
  columns: SplitColumn<Row>[]
}

export default function SplitTable<Row extends { label: string }>({
  rows,
  columns,
}: Props<Row>) {
  if (rows.length === 0) return null

  return (
    <div className="mt-4 overflow-x-auto rounded-lg border border-slate-800">
      <table className="w-full text-sm">
        <thead className="bg-slate-900 text-xs uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-4 py-3 text-left font-semibold">Split</th>
            {columns.map((column) => (
              <th key={column.key} className="px-4 py-3 text-right font-semibold">
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {rows.map((row) => (
            <tr key={row.label} className="hover:bg-slate-900/60">
              <td className="px-4 py-3 font-medium">{row.label}</td>
              {columns.map((column) => (
                <td
                  key={column.key}
                  className="px-4 py-3 text-right tabular-nums text-slate-300"
                >
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}