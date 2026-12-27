'use client'

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

type CategoryResult = { category: string; initial: number | null; final: number | null }

export function LearningResultsChart({ data }: { data: CategoryResult[] }) {
  return <div className="mt-4 h-64 min-w-0" aria-hidden="true">
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ left: 0, right: 12 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis dataKey="category" hide />
        <YAxis domain={[0, 100]} unit="%" width={48} stroke="var(--muted-foreground)" />
        <Tooltip cursor={{ fill: 'var(--secondary)' }} />
        <Bar name="Inicial" dataKey="initial" fill="var(--chart-2)" />
        <Bar name="Final" dataKey="final" fill="var(--chart-1)" />
      </BarChart>
    </ResponsiveContainer>
  </div>
}
