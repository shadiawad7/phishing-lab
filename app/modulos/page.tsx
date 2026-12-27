import Link from 'next/link'
import { ArrowRight, BookOpen, CheckCircle2, Globe2, LockKeyhole, QrCode, Smartphone } from 'lucide-react'
import { AppShell } from '@/components/app-shell'
import { createClient } from '@/lib/supabase/server'

const modules = [
  {
    id: 'phishing', icon: LockKeyhole, title: 'Phishing',
    summary: 'Correos que imitan a alguien de confianza.',
    tips: ['Revisa la dirección completa del remitente.', 'Confirma por otro canal los enlaces, adjuntos o pagos inesperados.'],
  },
  {
    id: 'smishing', icon: Smartphone, title: 'Smishing',
    summary: 'SMS que te presionan para abrir un enlace o pagar.',
    tips: ['Comprueba el aviso desde la aplicación oficial.', 'Guarda para ti los códigos de verificación.'],
  },
  {
    id: 'quishing', icon: QrCode, title: 'Quishing',
    summary: 'Códigos QR que llevan a un destino engañoso.',
    tips: ['Comprueba quién publica el QR y qué te pide.', 'Revisa la dirección en la vista previa antes de abrirla.'],
  },
  {
    id: 'web-phishing', icon: Globe2, title: 'Web phishing',
    summary: 'Páginas falsas que se parecen a webs conocidas.',
    tips: ['Comprueba el dominio completo, incluso si hay candado.', 'En caso de duda, entra desde tu marcador o la aplicación oficial.'],
  },
  {
    id: 'ingenieria-social', icon: BookOpen, title: 'Ingeniería social',
    summary: 'Peticiones que usan la confianza o la presión para que actúes deprisa.',
    tips: ['Haz una pausa ante peticiones urgentes o secretas.', 'Confirma la identidad por un canal que ya conozcas.'],
  },
]

const lessons: Record<string, { heading: string; text: string }[]> = {
  phishing: [
    { heading: 'Comprueba el remitente', text: 'Expande los detalles del mensaje y lee la dirección completa. Un nombre visible como Soporte Nébula puede acompañar a una dirección ajena. Incluso una dirección habitual puede pertenecer a una cuenta comprometida. Si el mensaje cambia el procedimiento o te pide datos, confirma por un contacto conocido.' },
    { heading: 'Enlaces y adjuntos', text: 'Un botón puede enseñar un texto distinto del destino. Si tu cliente de correo permite previsualizar la dirección sin abrirla, comprueba el dominio. Si el adjunto era inesperado, confirma que te lo enviaron y para qué. Mantén la protección del dispositivo activada.' },
    { heading: 'Comunica la sospecha', text: 'Usa el canal de notificación de tu organización y sigue su procedimiento para conservar el correo. Si introdujiste datos, avisa cuanto antes al equipo responsable desde otra vía.' },
  ],
  smishing: [
    { heading: 'Interpreta el contexto', text: 'Un SMS sobre una entrega, multa o bloqueo debe encajar con algo que puedas comprobar. La agrupación en el mismo hilo y el nombre del remitente son información visual del teléfono y pueden inducir a error.' },
    { heading: 'Comprueba un aviso de entrega', text: 'Supón que el SMS dice que falta un pequeño pago. Consulta el pedido en la app en la que compraste. Si hay una gestión pendiente, resuélvela allí con el procedimiento habitual.' },
    { heading: 'Cuida los datos que compartes', text: 'Evita introducir datos bancarios o compartir códigos de autenticación en respuesta a avisos inesperados. Si te presionan para pagar, consulta una fuente oficial que ya conozcas.' },
  ],
  quishing: [
    { heading: 'Antes de leer el código', text: 'Comprueba dónde aparece el QR y quién lo ha colocado. Un aviso sin responsable identificado o una petición que no encaja con el contexto justifican consultar por un canal conocido.' },
    { heading: 'Inspecciona la vista previa', text: 'Comprueba el dominio sin abrir el resultado. Si la dirección está acortada o no puedes identificar su origen, utiliza la aplicación habitual o pide la dirección oficial al establecimiento.' },
    { heading: 'Compara la finalidad con la petición', text: 'Un QR para consultar un menú no necesita tus credenciales corporativas. Si el destino te solicita datos ajenos a la finalidad anunciada, cierra la vista y verifica por otra vía.' },
  ],
  'web-phishing': [
    { heading: 'Distingue nombres parecidos', text: 'Si esperas aula.example.test y ves aula-acceso.example.test, son nombres distintos. Revisa el host completo antes de confiar en una página, incluso si su cabecera copia una marca familiar.' },
    { heading: 'Interpreta HTTPS', text: 'HTTPS cifra la conexión con el dominio que muestra el navegador. Un sitio que presenta información engañosa también puede usarlo.' },
    { heading: 'Verifica antes de actuar', text: 'Accede desde un marcador, tu aplicación habitual o un contacto que hayas comprobado previamente. Si necesitas llamar, localiza el teléfono mediante una fuente independiente.' },
  ],
  'ingenieria-social': [
    { heading: 'Reconoce la presión', text: 'La autoridad, la urgencia y la confidencialidad pueden combinarse para forzar una decisión rápida. Identifica la acción solicitada y qué comprobación esperan que te saltes.' },
    { heading: 'Practica una respuesta', text: 'Si alguien que dice ser de dirección te pide una transferencia urgente, guarda la solicitud y consulta al contacto habitual. Aplica la doble aprobación si está prevista en el procedimiento.' },
    { heading: 'Conserva el control', text: 'Los códigos de autenticación sirven para autorizar accesos u operaciones. Si un interlocutor te pide dictarlos, termina la conversación y contacta con soporte por un canal verificado.' },
  ],
}

const references: Record<string, { title: string; url: string }> = {
  phishing: { title: 'INCIBE · Phishing', url: 'https://www.incibe.es/aprendeciberseguridad/phishing' },
  smishing: { title: 'INCIBE · Qué es el smishing', url: 'https://www.incibe.es/sites/default/files/docs/poster-smishing.pdf' },
  quishing: { title: 'INCIBE · Phishing y comprobación de enlaces', url: 'https://www.incibe.es/sites/default/files/docs/phishing.pdf' },
  'web-phishing': { title: 'INCIBE · Guía de ciberseguridad para todos', url: 'https://www.incibe.es/sites/default/files/docs/senior/guia_ciberseguridad_para_todos.pdf' },
  'ingenieria-social': { title: 'INCIBE · Guía nacional de notificación de ciberincidentes', url: 'https://www.incibe.es/sites/default/files/contenidos/guias/doc/guia_nacional_notificacion_gestion_ciberincidentes.pdf' },
}

export default async function ModulesPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const supabase = await createClient()
  const [{ data: progress }, supplemental] = await Promise.all([
    supabase.from('progreso').select('module_id'),
    supabase.from('lecciones').select('id,module_id,title,body').eq('state', 'published').order('updated_at'),
  ])
  const completed = new Set((progress ?? []).map(row => row.module_id))
  const { error } = await searchParams
  return <AppShell active="/modulos" title="Módulos de formación">
    <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Módulos de formación</h1>
    {error && <p role="alert" className="mt-4">No se pudo guardar el módulo. Vuelve a intentarlo.</p>}
    <section className="mt-6 grid gap-4 xl:grid-cols-2">{modules.map(({ id, icon: Icon, title, summary, tips }) => <article key={id} id={id} className="module-card scroll-mt-24 p-5 sm:p-6">
    <div className="flex items-start gap-4">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-border bg-card text-primary"><Icon size={20} /></span>
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{summary}</p>
      </div>
    </div>
    <ul className="mt-4 grid gap-2">
      {tips.map(tip => <li key={tip} className="flex gap-2 text-sm text-muted-foreground">
        <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-primary" />{tip}
      </li>)}
    </ul>
    <details className="mt-4 border-t border-border pt-3">
      <summary className="cursor-pointer text-sm font-medium">Leer más</summary>
      <div className="mt-4 grid gap-3">
      {lessons[id].map(lesson => <section key={lesson.heading}>
        <h3 className="text-sm font-semibold">{lesson.heading}</h3>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">{lesson.text}</p>
      </section>)}
    </div>
    {supplemental.data?.filter(lesson => lesson.module_id === id).map(lesson => <section key={lesson.id} className="mt-5 border-t border-border pt-4">
      <h3 className="text-sm font-semibold">{lesson.title}</h3>
      <p className="mt-1 whitespace-pre-line text-sm leading-6 text-muted-foreground">{lesson.body}</p>
    </section>)}
    <a className="mt-4 block text-sm text-primary underline" href={references[id].url}>{references[id].title}</a>
    </details>
    <Link prefetch={false} href={`/modulos/${id}`} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">
      {completed.has(id) ? 'Repetir módulo' : 'Practicar módulo'} <ArrowRight size={15} />
    </Link>
    {completed.has(id) && <p className="mt-2 text-sm text-muted-foreground">Módulo completado</p>}
    </article>)}</section>
  </AppShell>
}
