'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function saveLesson(_previous: string, form: FormData) {
  const operation = form.get('operation')
  const id = form.get('id')
  const moduleId = form.get('module')
  const title = form.get('title')
  const body = form.get('body')
  if (
    typeof moduleId !== 'string' || typeof title !== 'string' || typeof body !== 'string' ||
    !/^[a-z-]{1,32}$/.test(moduleId) || title.trim().length < 2 || title.trim().length > 120 ||
    body.trim().length < 10 || body.trim().length > 8000
  ) return 'Revisa el módulo, el título y el contenido.'

  const supabase = await createClient()
  const fields = { module_id: moduleId, title: title.trim(), body: body.trim() }
  if (operation === 'create') {
    const { error } = await supabase.from('lecciones').insert(fields)
    if (error) return 'No se pudo crear el borrador.'
  } else {
    if (typeof id !== 'string' || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id)) return 'La lección no es válida.'
    const state = operation === 'publish' ? 'published' : operation === 'archive' ? 'archived' : operation === 'draft' ? 'draft' : null
    if (!state && operation !== 'save') return 'La acción no es válida.'
    const update = { ...fields, ...(state ? { state } : {}), updated_at: new Date().toISOString() }
    const { data, error } = await supabase.from('lecciones').update(update).eq('id', id).select('id').maybeSingle()
    if (error || !data) return 'No se pudieron guardar los cambios.'
  }

  revalidatePath('/admin/contenidos')
  revalidatePath('/modulos')
  return 'Cambios guardados.'
}
