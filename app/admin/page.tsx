import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AppShell } from '@/components/app-shell'
import { createClient } from '@/lib/supabase/server'
import { PlatformStatistics, type Statistics } from './statistics'

export default async function AdminPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || user.is_anonymous) notFound()

  const { data: admin } = await supabase.from('administradores')
    .select('user_id').eq('user_id', user.id).maybeSingle()
  if (!admin) notFound()

  const { data } = await supabase.rpc('estadisticas_plataforma')
  const stats = data as Statistics | null

  return <AppShell active="/admin" title="Administración">
    <h1 className="text-3xl font-semibold">Administración de Phishing Lab</h1>
    {stats ? <PlatformStatistics stats={stats} /> : <p role="alert" className="mt-5">No se pudieron cargar las estadísticas.</p>}
    <Link className="btn-quiet mr-3 mt-5" href="/admin/participantes">Ver participantes</Link>
    <Link className="btn-quiet mr-3 mt-5" href="/admin/contenidos">Gestionar lecciones</Link>
    <a className="btn-primary mt-5" href="/admin/investigacion">Descargar estadísticas agregadas de investigación</a>
  </AppShell>
}
