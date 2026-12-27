'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function updateConsent(_previous: string, form: FormData) {
  const operation = form.get('operation')
  if (operation !== 'accept' && operation !== 'withdraw') return 'La acción no es válida.'
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return 'Inicia sesión para gestionar tu consentimiento.'
  const result = operation === 'accept'
    ? await supabase.from('consentimientos').insert({ protocol_version: 1 })
    : await supabase.from('consentimientos').delete().eq('user_id', user.id)
  if (result.error && result.error.code !== '23505') return 'No se pudo guardar tu elección.'
  revalidatePath('/privacidad')
  return operation === 'accept' ? 'Consentimiento registrado.' : 'Consentimiento retirado.'
}
