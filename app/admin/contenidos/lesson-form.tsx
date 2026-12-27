'use client'

import { useActionState } from 'react'
import { saveLesson } from './actions'

type Lesson = { id: string; module_id: string; title: string; body: string; state: string }
type Module = { id: string; title: string }

export function LessonForm({ lesson, modules }: { lesson?: Lesson; modules: Module[] }) {
  const [message, action, pending] = useActionState(saveLesson, '')

  return <form className="panel grid gap-3 p-5" action={action}>
    {lesson && <input type="hidden" name="id" value={lesson.id} />}
    <label className="grid gap-1">
      Módulo
      <select className="rounded border border-border bg-background p-2" name="module" defaultValue={lesson?.module_id} required>
        {modules.map(module => <option value={module.id} key={module.id}>{module.title}</option>)}
      </select>
    </label>
    <label className="grid gap-1">
      Título
      <input className="rounded border border-border p-2" name="title" defaultValue={lesson?.title} minLength={2} maxLength={120} required />
    </label>
    <label className="grid gap-1">
      Contenido
      <textarea className="rounded border border-border p-2" name="body" defaultValue={lesson?.body} rows={4} minLength={10} maxLength={8000} required />
    </label>
    <div className="flex flex-wrap gap-2">
      {lesson ? <>
        <button className="btn-primary" name="operation" value="save" disabled={pending}>Guardar cambios</button>
        {lesson.state !== 'published' && <button className="btn-quiet" name="operation" value="publish" disabled={pending}>Publicar</button>}
        {lesson.state === 'published' && <button className="btn-quiet" name="operation" value="draft" disabled={pending}>Retirar publicación</button>}
        {lesson.state !== 'archived' && <button className="btn-quiet" name="operation" value="archive" disabled={pending}>Archivar</button>}
      </> : <button className="btn-primary" name="operation" value="create" disabled={pending}>Crear borrador</button>}
    </div>
    {message && <p role="status">{message}</p>}
  </form>
}
