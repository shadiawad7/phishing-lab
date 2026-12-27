import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { DeleteAccountForm } from './delete-account-form'
import { Consent } from './consent'

export default async function PrivacyPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data, error } = user
    ? await supabase.from('consentimientos').select('granted_at').maybeSingle()
    : { data: null, error: null }

  return <main className="mx-auto max-w-3xl px-5 py-10">
    <Link href="/dashboard" className="btn-quiet mb-6">Volver a la formación</Link>
    <h1 className="text-3xl font-semibold">Privacidad y participación en investigación</h1>
    <p className="mt-4">Phishing Lab guarda el progreso y los resultados de evaluación asociados a tu sesión. Las sesiones de invitado se pueden usar sin proporcionar nombre ni correo.</p>
    <h2 className="mt-6 text-xl font-semibold">Participación voluntaria</h2>
    <p className="mt-3">Puedes usar toda la formación sin participar en investigación. Si consientes, tus evaluaciones completadas a partir de ese momento pueden contribuir a un resumen estadístico por versión de evaluación. Retirar tu consentimiento excluye tus resultados de futuras exportaciones de investigación.</p>
    {error ? <p className="mt-4" role="alert">No se pudo consultar tu elección.</p> : user && <Consent granted={Boolean(data)} />}
    {user && <DeleteAccountForm />}
  </main>
}
