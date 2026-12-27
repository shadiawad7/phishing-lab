'use client'

import { useActionState } from 'react'
import { deleteAccount } from './delete-account'

export function DeleteAccountForm() {
  const [message, action, pending] = useActionState(deleteAccount, '')

  return <details className="mt-8 border-t border-border pt-4">
    <summary className="cursor-pointer">Eliminar mi cuenta y mis datos del curso</summary>
    <p className="mt-2 text-sm text-muted-foreground">Se eliminarán tu cuenta, progreso y resultados. Esta acción es permanente.</p>
    <form action={action} className="mt-3 grid max-w-sm gap-2">
      <label htmlFor="delete-confirmation">Escribe ELIMINAR para confirmar</label>
      <input id="delete-confirmation" name="confirm" required pattern="ELIMINAR" className="rounded border border-border p-2" autoComplete="off" />
      <button className="btn-quiet w-fit" disabled={pending}>{pending ? 'Eliminando…' : 'Eliminar cuenta'}</button>
      {message && <p role="alert">{message}</p>}
    </form>
  </details>
}
