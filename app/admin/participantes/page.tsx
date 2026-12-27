import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AppShell } from '@/components/app-shell'
import { createClient } from '@/lib/supabase/server'

type Participant = {
  id: string
  email: string | null
  alta: string
  modulos: number
  retos: number
  aciertos: number
  inicial: number | null
  final: number | null
}

const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 })

export default async function ParticipantsPage({ searchParams }: { searchParams: Promise<{ pagina?: string }> }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || user.is_anonymous) notFound()
  const { data: admin } = await supabase.from('administradores').select('user_id').eq('user_id', user.id).maybeSingle()
  if (!admin) notFound()

  const requested = Number((await searchParams).pagina)
  const page = Number.isSafeInteger(requested) && requested >= 1 && requested <= 100000 ? requested : 1
  const { data, error } = await supabase.rpc('participantes_admin', { p_offset: (page - 1) * 50 })
  const participants = (data ?? []) as Participant[]

  return <AppShell active="/admin" title="Participantes">
    <Link href="/admin" className="text-primary underline">Volver a estadísticas</Link>
    <h1 className="mt-4 text-3xl font-semibold">Participantes</h1>
    {error ? <p className="mt-4" role="alert">No se pudieron cargar los participantes.</p> : participants.length ? <>
      <div className="panel mt-5 overflow-x-auto p-4">
        <table className="w-full text-left text-sm">
          <thead><tr>{['Cuenta', 'Alta', 'Módulos', 'Retos', 'Aciertos', 'Inicial', 'Final'].map(label =>
            <th key={label} className="p-2" scope="col">{label}</th>)}</tr></thead>
          <tbody>{participants.slice(0, 50).map(row => <tr key={row.id} className="border-t border-border">
            <th scope="row" className="p-2 font-medium">{row.email ?? `Invitado · ${row.id.slice(0, 8)}`}</th>
            <td className="p-2">{new Date(row.alta).toLocaleDateString('es-ES')}</td>
            <td className="p-2">{row.modulos}</td><td className="p-2">{row.retos}</td><td className="p-2">{row.aciertos}</td>
            <td className="p-2">{row.inicial === null ? '—' : `${number.format(row.inicial)} %`}</td>
            <td className="p-2">{row.final === null ? '—' : `${number.format(row.final)} %`}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <nav className="mt-4 flex gap-3" aria-label="Páginas de participantes">
        {page > 1 && <Link className="btn-quiet" href={`?pagina=${page - 1}`}>Anterior</Link>}
        {participants.length > 50 && <Link className="btn-quiet" href={`?pagina=${page + 1}`}>Siguiente</Link>}
      </nav>
    </> : <p className="mt-4">No hay participantes en esta página.</p>}
  </AppShell>
}
