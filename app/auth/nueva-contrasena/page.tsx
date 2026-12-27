'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { useAuth } from '@/components/auth-provider'
import { createClient } from '@/lib/supabase/client'

export default function NewPasswordPage() {
  const user = useAuth()
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const password = new FormData(form).get('password')
    if (typeof password !== 'string' || password.length < 8) return
    setPending(true)
    try {
      const { error } = await createClient().auth.updateUser({ password })
      setMessage(error ? 'No se pudo actualizar la contraseña. Comprueba los requisitos de tu cuenta.' : 'Contraseña actualizada.')
      if (!error) form.reset()
    } catch {
      setMessage('No se pudo conectar con el servicio de acceso.')
    } finally {
      setPending(false)
    }
  }

  return <main className="mx-auto max-w-lg px-4 py-10">
    <h1 className="text-3xl font-semibold">Nueva contraseña</h1>
    {user && !user.is_anonymous ? <form onSubmit={changePassword} className="panel mt-5 grid gap-3 p-5">
      <label htmlFor="password">Introduce tu nueva contraseña</label>
      <input required minLength={8} name="password" id="password" type="password" autoComplete="new-password" className="rounded-lg border border-border p-2" />
      <button className="btn-primary w-fit" disabled={pending}>{pending ? 'Guardando…' : 'Cambiar contraseña'}</button>
      {message && <p role="status">{message}</p>}
    </form> : <p className="mt-4">Solicita un enlace de recuperación desde la pantalla de acceso.</p>}
    <Link href="/dashboard" className="btn-quiet mt-5">Volver a la formación</Link>
  </main>
}
