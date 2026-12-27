import { notFound } from 'next/navigation'
import { AppShell } from '@/components/app-shell'
import { createClient } from '@/lib/supabase/server'
import { LessonForm } from './lesson-form'

const labels: Record<string, string> = { draft: 'Borrador', published: 'Publicada', archived: 'Archivada' }

export default async function ContentPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || user.is_anonymous) notFound()
  const { data: admin } = await supabase.from('administradores').select('user_id').eq('user_id', user.id).maybeSingle()
  if (!admin) notFound()

  const [modules, lessons] = await Promise.all([
    supabase.from('modulos').select('id,title').order('position'),
    supabase.from('lecciones').select('id,module_id,title,body,state').order('updated_at', { ascending: false }),
  ])

  return <AppShell active="/admin" title="Contenido">
    <h1 className="text-3xl font-semibold">Lecciones complementarias</h1>
    {modules.error || lessons.error ? <p role="alert" className="mt-4">No se pudo cargar el editor.</p> :
      <div className="mt-5 grid gap-4">
        <h2 className="font-semibold">Nueva lección</h2>
        <LessonForm modules={modules.data ?? []} />
        {lessons.data?.map(lesson => <details className="rounded-xl border border-border p-3" key={lesson.id}>
          <summary className="mb-3 cursor-pointer">{lesson.title} · {labels[lesson.state]}</summary>
          <LessonForm lesson={lesson} modules={modules.data ?? []} />
        </details>)}
      </div>}
  </AppShell>
}
