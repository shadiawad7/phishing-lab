'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export function SignOutButton() {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [supabase] = useState(createClient)

  async function signOut() {
    setPending(true)
    const { error } = await supabase.auth.signOut()
    if (!error) router.refresh()
    setPending(false)
  }

  return <button type="button" onClick={signOut} disabled={pending} className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-muted-foreground transition hover:text-foreground" aria-label="Cerrar sesión"><LogOut size={14} />{pending ? 'Saliendo…' : 'Cerrar sesión'}</button>
}
