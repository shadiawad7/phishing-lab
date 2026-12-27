import { randomInt } from 'node:crypto'
import { notFound } from 'next/navigation'
import { AppShell } from '@/components/app-shell'
import { ModulePractice } from '@/components/module-practice'
import { challengesPerSession, isCategory, moduleTitles, scenarios } from '@/lib/scenarios'
import { createClient } from '@/lib/supabase/server'

function shuffle(positions: number[]) {
  for (let index = positions.length - 1; index > 0; index--) {
    const other = randomInt(index + 1)
    const position = positions[index]
    positions[index] = positions[other]
    positions[other] = position
  }
  return positions
}

export default async function ModulePracticePage({ params, searchParams }: {
  params: Promise<{ categoria: string }>
  searchParams: Promise<{ caso?: string }>
}) {
  const { categoria } = await params
  if (!isCategory(categoria)) notFound()

  const { caso } = await searchParams
  const positions = scenarios[categoria].map((_, index) => index + 1)
  const requested = Number(caso)
  const first = categoria === 'quishing' && positions.includes(requested) ? [requested] : []
  const supabase = await createClient()
  const { data, error } = await supabase.from('simulaciones').select('position').eq('category', categoria)
  const used = new Set((data ?? []).map(row => row.position))
  const available = positions.filter(position => !first.includes(position))
  const session = [
    ...first,
    ...shuffle(available.filter(position => !used.has(position))),
    ...shuffle(available.filter(position => used.has(position))),
  ].slice(0, challengesPerSession)

  const title = moduleTitles[categoria]

  return <AppShell active="/modulos" title={title}>
    {error ? <p role="alert">No se pudo cargar el progreso del módulo. Vuelve a intentarlo.</p> :
      <ModulePractice key={`${categoria}-${session.join('-')}`} category={categoria} title={title} positions={session} />}
  </AppShell>
}
