'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Shield } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export function AuthPanel() {
  const router = useRouter()
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const [supabase] = useState(createClient)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    setPending(true)

    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) {
          if (error.code === 'email_not_confirmed') setMessage('Confirma tu correo desde el mensaje recibido antes de iniciar sesión.')
          else if (error.status === 429) setMessage('Demasiados intentos. Espera un momento y vuelve a probar.')
          else if (error.code === 'invalid_credentials') setMessage('Correo o contraseña no válidos.')
          else setMessage('No se pudo completar el acceso. Inténtalo de nuevo más tarde.')
          return
        }
        router.refresh()
        return
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ?? `${window.location.origin}/auth/callback`,
        },
      })

      if (error) {
        if (error.code === 'weak_password') setMessage('La contraseña no cumple los requisitos de seguridad.')
        else if (error.code === 'email_address_invalid') setMessage('Introduce una dirección de correo válida.')
        else if (error.code === 'over_email_send_rate_limit' || error.status === 429) setMessage('Se alcanzó el límite de intentos. Espera un momento antes de volver a probar.')
        else setMessage('No se pudo completar el registro. Comprueba el correo y vuelve a intentarlo; si ya tienes una cuenta, inicia sesión.')
        return
      }

      if (data.session) router.refresh()
      else setMessage('Si los datos permiten crear la cuenta, recibirás un correo para confirmar el registro.')
    } catch {
      setMessage('No se pudo conectar con el servicio de acceso. Inténtalo de nuevo más tarde.')
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 py-10 text-foreground">
      <section className="panel w-full max-w-md p-6 sm:p-8">
        <div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-xl border border-border bg-card text-primary"><Shield size={21} /></span><span className="font-semibold tracking-tight">Phishing <span className="text-primary">Lab</span></span></div>
        <p className="eyebrow mt-7">Espacio de aprendizaje</p>
        <h1 className="mt-2 text-2xl font-semibold">{mode === 'signin' ? 'Accede a tu progreso' : 'Crea tu cuenta'}</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">Tus evaluaciones se guardan de forma privada en tu cuenta. Solo tú puedes consultar tus resultados.</p>
        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
          <div className="flex flex-col gap-2"><label htmlFor="auth-email" className="text-sm font-medium">Correo electrónico</label><input id="auth-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary" /></div>
          <div className="flex flex-col gap-2"><label htmlFor="auth-password" className="text-sm font-medium">Contraseña</label><input id="auth-password" type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary" /><p className="text-xs leading-5 text-muted-foreground">Usa al menos 8 caracteres.</p></div>
          {message && <p role="status" aria-live="polite" className="rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm leading-5 text-muted-foreground">{message}</p>}
          <button className="btn-primary w-full justify-center" type="submit" disabled={pending}>{pending ? 'Un momento…' : mode === 'signin' ? 'Iniciar sesión' : 'Crear cuenta'}</button>
        </form>
        <p className="mt-5 text-center text-sm text-muted-foreground">{mode === 'signin' ? '¿Aún no tienes cuenta?' : '¿Ya tienes cuenta?'}{' '}<button type="button" onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setMessage('') }} className="font-medium text-primary underline-offset-4 hover:underline">{mode === 'signin' ? 'Crear cuenta' : 'Iniciar sesión'}</button></p>
        <p className="mt-5 border-t border-border pt-4 text-xs leading-5 text-muted-foreground">Practica únicamente con ejemplos ficticios. Phishing Lab no envía mensajes ni solicita credenciales de otros servicios.</p>
      </section>
    </main>
  )
}
