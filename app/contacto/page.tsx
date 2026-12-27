import { Mail } from 'lucide-react'
import { AppShell } from '@/components/app-shell'

const supportEmail = 'soporte@phishinglab.example'

export default function ContactPage() {
  return <AppShell active="/contacto" title="Contacto">
    <h1 className="text-3xl font-semibold">Contacto</h1>
    <section className="panel mt-6 max-w-lg p-5">
      <h2 className="font-semibold">Soporte de Phishing Lab</h2>
      <a className="btn-quiet mt-4" href={`mailto:${supportEmail}`}>
        <Mail size={18} aria-hidden="true" />
        <span>{supportEmail}</span>
      </a>
    </section>
  </AppShell>
}
