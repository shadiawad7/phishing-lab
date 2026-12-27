'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function deleteAccount(_previous: string, form: FormData) {
  if (form.get('confirm') !== 'ELIMINAR') return 'Escribe ELIMINAR para confirmar.'
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return 'Tu sesión ha caducado.'
  const { data, error } = await supabase.rpc('learning_delete_account')
  if (error || !data) return 'No se pudo eliminar la cuenta. Contacta con la persona responsable de la plataforma.'
  await supabase.auth.signOut({ scope: 'local' })
  redirect('/')
}
