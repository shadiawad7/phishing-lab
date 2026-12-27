'use client'

import { useActionState } from 'react'
import { updateConsent } from './actions'

export function Consent({ granted }: { granted: boolean }) {
  const [message, action, pending] = useActionState(updateConsent, '')
  return <form className="mt-4" action={action}>
    <input type="hidden" name="operation" value={granted ? 'withdraw' : 'accept'} />
    <button className="btn-quiet" disabled={pending}>{granted ? 'Retirar consentimiento' : 'Consentir el uso para investigación'}</button>
    {message && <p className="mt-2 text-sm" role="status">{message}</p>}
  </form>
}
