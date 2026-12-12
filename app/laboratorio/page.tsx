'use client'

import { useState } from 'react'
import { ArrowRight, CheckCircle2, Globe2, Mail, QrCode, ShieldAlert, Smartphone } from 'lucide-react'
import { AppShell } from '@/components/app-shell'

const examples = [
  { kind: 'Correo ficticio', icon: Mail, title: 'Aviso de cuenta', sender: 'Soporte de Nébula · aviso@example.test', content: 'Detectamos un acceso inusual. Confirma tu cuenta hoy para evitar una suspensión temporal.', clue: 'El mensaje crea urgencia y el dominio example.test no representa a un servicio real.', suspicious: true },
  { kind: 'SMS ficticio', icon: Smartphone, title: 'Entrega pendiente', sender: 'Remitente no verificado', content: 'No se pudo completar tu entrega. Revisa los datos del envío en portal.example.test antes de esta noche.', clue: 'No esperabas el envío y el mensaje impone un plazo. Verifica desde la aplicación oficial.', suspicious: true },
  { kind: 'Vista web ficticia', icon: Globe2, title: 'Acceso al portal', sender: 'cuenta-universidad.example.test', content: 'Esta vista es una maqueta estática. El dominio solo aparece como texto; no hay formularios ni enlaces activos.', clue: 'El dominio está inventado para la práctica. No introduzcas información en páginas abiertas desde mensajes.', suspicious: true },
  { kind: 'Ejercicio QR', icon: QrCode, title: 'Cartel en el campus', sender: 'Cartel impreso: “Consulta el menú de hoy”', content: 'Imagina que aparece un QR pegado sobre otro. No escanees: valora primero el contexto y quién colocó el cartel.', clue: 'Un QR superpuesto o fuera de contexto debe verificarse con el establecimiento. Aquí no hay QR real que escanear.', suspicious: true },
]

export default function LaboratoryPage() {
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState<boolean | null>(null)
  const current = examples[index]
  const Icon = current.icon
  const next = () => { setIndex((value) => (value + 1) % examples.length); setAnswer(null) }
  return <AppShell active="/laboratorio" title="Laboratorio de simulaciones">
    <div className="max-w-3xl"><p className="eyebrow mb-3">Práctica segura</p><h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Laboratorio de simulaciones</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">Analiza ejemplos inventados dentro de Phishing Lab. Ningún botón abre enlaces, envía mensajes o solicita datos personales.</p></div>
    <div className="mt-6 flex items-start gap-3 rounded-xl border border-border bg-card p-4"><ShieldAlert className="mt-0.5 shrink-0 text-primary" size={18} /><p className="text-sm leading-6 text-muted-foreground"><strong className="text-foreground">Entorno aislado.</strong> Los dominios terminan en .test (reservado para ejemplos). No escanees códigos ni copies datos a sitios externos.</p></div>
    <div className="mt-7 grid gap-5 lg:grid-cols-[1fr_.72fr]">
      <section className="panel overflow-hidden"><div className="flex items-center justify-between border-b border-border px-5 py-4"><div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-lg bg-secondary text-primary"><Icon size={18} /></span><div><p className="text-sm font-semibold">{current.kind}</p><p className="text-xs text-muted-foreground">Ejemplo {index + 1} de {examples.length}</p></div></div><div className="flex gap-1">{examples.map((item, i) => <span key={item.title} className={`h-1.5 w-7 rounded-full ${i <= index ? 'bg-primary' : 'bg-[#20364a]'}`} />)}</div></div>
        <div className="p-5 sm:p-7"><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{current.sender}</p><h2 className="mt-3 text-xl font-semibold">{current.title}</h2><p className="mt-4 rounded-xl border border-border bg-background p-5 text-sm leading-7 text-muted-foreground">{current.content}</p><p className="mt-4 text-xs text-muted-foreground">Contenido de demostración · sin vínculos interactivos</p></div>
      </section>
      <section className="panel p-5 sm:p-6"><p className="eyebrow">Tu decisión</p><h2 className="mt-3 text-xl font-semibold">¿Qué harías con este ejemplo?</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Clasifícalo según las señales observadas. Puedes cambiar de opinión al ver la explicación.</p><div className="mt-5 grid gap-3"><button onClick={() => setAnswer(true)} className={`btn-quiet w-full justify-start ${answer === true ? 'border-primary' : ''}`}>Lo trataría como sospechoso</button><button onClick={() => setAnswer(false)} className={`btn-quiet w-full justify-start ${answer === false ? 'border-primary' : ''}`}>Parece legítimo</button></div>
        {answer !== null && <div aria-live="polite" className="mt-5 rounded-xl border border-border bg-secondary p-4"><div className="flex items-center gap-2 text-sm font-semibold"><CheckCircle2 size={17} className="text-primary" />{answer === current.suspicious ? 'Bien observado' : 'Una pausa más te ayudaría'}</div><p className="mt-2 text-sm leading-6 text-muted-foreground">{current.clue}</p><p className="mt-3 text-xs text-muted-foreground">Recomendación: accede al servicio desde un canal conocido y solicita ayuda si tienes dudas.</p></div>}
        <button onClick={next} className="btn-primary mt-5 w-full" aria-label="Ver siguiente ejemplo">{index === examples.length - 1 ? 'Repetir práctica' : 'Siguiente ejemplo'} <ArrowRight size={16} /></button>
      </section>
    </div>
  </AppShell>
}
