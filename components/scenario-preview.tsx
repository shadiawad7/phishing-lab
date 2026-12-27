import { Globe2, Mail, MessageSquare, Phone, SquareArrowOutUpRight } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Category } from '@/lib/scenarios'
import { ScenarioQr } from './scenario-qr'
import { QrDestinationPreview, QrScenarioContext } from './qr-destination-preview'

const emails = [
  { sender: 'Soporte Nébula', address: 'avisos@externo.example.test', subject: 'Revisión de acceso pendiente', body: 'Tu cuenta figura como pendiente de revisión. Si el trámite sigue abierto hoy a las 18:00, se suspenderá el acceso al aula.', item: 'Validar mi acceso', alert: 'address', context: 'En la ficha de soporte del aula, el correo publicado termina en @nebula.example.test. Dentro del aula tu cuenta figura como activa.' },
  { sender: 'Facturación Nébula', address: 'recibos@nebula.example.test', subject: 'Recibo NB-142 disponible', body: 'Ya puedes consultar el recibo NB-142 por 24,00 € en la sección Facturación de tu área de cliente.', context: 'El recibo NB-142 y el importe de 24,00 € aparecen en la aplicación que utilizaste para contratar el servicio.' },
  { sender: 'Pedidos · Taller Trébol', address: 'pedidos@trebol.example.test', subject: 'Documentación del pedido TR-581', body: 'Te envío un archivo con la próxima factura. Confírmame la recepción cuando puedas.', item: 'factura-TR581.zip', alert: 'item', context: 'Reconoces al proveedor. En el portal de compras, TR-581 sigue en preparación y la factura aún no se ha emitido.' },
  { sender: 'Soporte Aula Bruma', address: 'ayuda@bruma.example.test', subject: 'Caso BR-204 recibido', body: 'Hemos recibido tu solicitud sobre el acceso al aula. El caso BR-204 está en revisión. Puedes seguirlo desde el centro de soporte.', context: 'Registraste esa incidencia esta mañana. En el centro de soporte que abriste por separado figura el mismo número.' },
  { sender: 'Administración · Taller Trébol', address: 'pedidos@trebol.example.test', replyTo: 'pagos@externo.example.test', subject: 'Cambio en los datos de facturación', body: 'Para la siguiente factura, utiliza los nuevos datos de pago. Responde a este correo para confirmar el cambio antes de la transferencia.', alert: 'address', context: 'La ficha del proveedor mantiene el contacto de facturación en @trebol.example.test. Tu equipo verifica los cambios de cuenta mediante el teléfono que figura en esa ficha.' },
  { sender: 'Equipo de sistemas Nébula', address: 'avisos@nebula.example.test', subject: 'Mantenimiento previsto de 22:00 a 23:30', body: 'Esta noche el portal estará temporalmente fuera de servicio. Tus documentos seguirán disponibles al finalizar la intervención.', context: 'La intranet que usas habitualmente anuncia el mantenimiento para esa misma franja.' },
]

const messages = [
  { sender: 'Envíos Bruma', time: '10:18', message: 'Tu paquete está retenido. Quedan 1,80 € de gestión. Resuelve la incidencia hoy.', item: 'entrega-bruma.example.test', context: 'Tenías una compra en camino, pero su ficha dice que todavía está en preparación. No hay un envío ni un cargo pendiente.' },
  { sender: 'Taller Trébol', time: '13:42', message: 'El pedido TR-581 estará listo para recoger hoy a partir de las 16:00. Indica el número de pedido en el mostrador.', context: 'En la aplicación de la tienda aparecen el mismo número de pedido y la misma franja de recogida.' },
  { sender: 'Nébula', time: '08:24', previous: 'Tu recibo de abril está disponible en el área de cliente.', message: 'Aviso de bloqueo. Recupera el acceso antes de que finalice el día.', item: 'cuenta-ayuda.example.test', context: 'El aviso está en el mismo hilo que el recibo anterior. Entras por tu aplicación habitual y la cuenta aparece activa.' },
  { sender: 'Centro Linde', time: '17:06', message: 'Te recordamos tu cita el martes a las 11:30 en recepción. Puedes cambiarla desde el canal de reserva habitual.', context: 'La cita que pediste figura a las 11:30 en la agenda del centro.' },
  { sender: 'Pagos Nébula', time: '12:05', message: 'Tenemos pendiente el abono de tu último pago. Responde con el código que acabas de recibir para liberar el importe.', context: 'No solicitaste un abono. La notificación del código indica que sirve para iniciar sesión, y el SMS no identifica ninguna operación.' },
  { sender: 'Soporte Aula Bruma', time: '16:31', message: 'La incidencia BR-204 ha pasado a revisión. Consulta el estado desde el centro de soporte del aula.', context: 'El centro de soporte muestra BR-204 con el estado En revisión.' },
]

const pages = [
  { address: 'nebula-acceso.example.test', brand: 'Aula Nébula', section: 'Área del alumnado', title: 'Revisión del acceso al aula', rows: ['Estado · Pendiente de revisión', 'La página solicita volver a identificarte para continuar.'], alert: 'address', context: 'En la bienvenida del curso guardaste el marcador nebula.example.test. Llegaste a esta página desde un aviso que recibiste hoy.' },
  { address: 'nebula.example.test/matricula', brand: 'Aula Nébula', section: 'Secretaría académica', title: 'Estado de la matrícula', rows: ['Referencia · MAT-184', 'Estado · Documentación recibida', 'Siguiente paso · Esperar revisión'], context: 'Abriste el portal desde el marcador habitual. La referencia MAT-184 coincide con el justificante de tu matrícula.' },
  { address: 'https://biblioteca.example.test', brand: 'Biblioteca de Linde', section: 'Carné de préstamo', title: 'Verificación de identidad', rows: ['Trámite · Alta de carné gratuito', 'Para terminar, la página pide los datos de una tarjeta bancaria.'], alert: 'last', context: 'El folleto que te dieron en biblioteca indica que el alta es gratuita y que solo hace falta acreditar que perteneces al centro.' },
  { address: 'estado.nebula.example.test', brand: 'Estado de Nébula', section: 'Servicios del aula', title: 'Mantenimiento programado', rows: ['Aula virtual · Intervención de 22:00 a 23:30', 'Correo · Operativo', 'Archivos · Operativo'], context: 'El menú de ayuda del aula lleva a esta dirección y la hora coincide con el calendario de mantenimiento que consultaste.' },
  { address: 'asistencia-nebula.example.test', brand: 'Asistencia Nébula', section: 'Verificación del sitio', title: 'Confirma que estás en la página oficial', rows: ['Caso · Comprobación de acceso', 'La página te remite al teléfono que venía en el aviso para confirmar su identidad.'], alert: 'last', context: 'El aviso y esta página son las únicas fuentes que muestran ese contacto. La guía de soporte de tu centro indica otro canal.' },
  { address: 'nebula.example.test/preferencias', brand: 'Mi cuenta Nébula', section: 'Preferencias', title: 'Notificaciones', rows: ['Avisos del aula · Activados', 'Resumen semanal · Desactivado', 'Canal preferido · Aplicación'], context: 'Abriste Preferencias desde el menú de tu aplicación habitual. La guía de soporte identifica esa misma sección.' },
]

const conversations = [
  { channel: 'Llamada entrante', person: 'Persona que dice ser de Dirección', opening: '¿Tienes un momento? Necesito cerrar el pago a un proveedor antes de salir.', question: 'Puedo abrir la solicitud para que Finanzas la revise.', reply: 'Hazlo ahora y deja la revisión para después. Prefiero que esto quede entre nosotros.', context: 'El procedimiento exige una solicitud registrada y dos aprobaciones antes de transferir dinero.', alert: true },
  { channel: 'Chat de inventario', person: 'Marta · Almacén', opening: 'He abierto el cambio INV-36 para corregir el recuento del almacén.', question: '¿Lo reviso desde el expediente?', reply: 'Sí. Lo he dejado pendiente de aprobación en el sistema.', context: 'INV-36 aparece en la plataforma de inventario con el estado Pendiente de aprobación.' },
  { channel: 'Llamada entrante', person: 'Persona que dice ser de Soporte', opening: 'Te llamo por el problema de acceso al aula.', question: 'Acabo de recibir una notificación en el móvil.', reply: 'Dime el código que te ha llegado para cerrar la incidencia.', context: 'La notificación dice «Código para iniciar sesión». El centro de soporte permite consultar la incidencia por separado.', alert: true },
  { channel: 'Recepción', person: 'Técnico de mantenimiento', opening: 'Tengo una cita a las 10:30 para revisar el proyector de la sala 2.', question: 'Primero tengo que confirmar la visita en recepción.', reply: 'De acuerdo. Espero aquí mientras verificáis la cita y me acompañáis.', context: 'Recepción encuentra la cita a las 10:30 y confirma que coincide el equipo que se va a revisar.' },
  { channel: 'Petición telefónica', person: 'Persona que dice coordinar una auditoría', opening: 'Estamos cerrando la revisión de personal esta tarde.', question: '¿Dónde está registrada la solicitud?', reply: 'Mándame el listado de personal al contacto que te indicaré. Luego dejamos constancia.', context: 'El calendario de auditorías no recoge esa revisión. Los accesos a listados de personal se registran antes de compartirlos.', alert: true },
  { channel: 'Sistema de pedidos', person: 'Iván · Compras', opening: 'He corregido las unidades del pedido PO-71.', question: '¿En qué estado queda el pedido?', reply: 'Sigue pendiente de revisión. Las aprobaciones previstas aparecen en la ficha.', context: 'El historial de PO-71 muestra un cambio de unidades y las aprobaciones siguen pendientes.' },
]

function Context({ children }: { children: ReactNode }) {
  return <details className="rounded-lg border border-border p-3 text-sm">
    <summary className="cursor-pointer font-medium">Comparar con lo que ya sabes</summary>
    <p className="mt-2 leading-6 text-muted-foreground">{children}</p>
  </details>
}

const alertRing = 'ring-2 ring-red-600'
function AlertLabel() {
  return <span className="mt-1 block text-xs font-semibold text-red-700">Señal de alerta</span>
}

export function ScenarioPreview({ category, step, suspicious }: { category: Category; step: number; suspicious: boolean }) {
  if (category === 'quishing') return <div className="mt-4 grid gap-3">
    <QrScenarioContext step={step} />
    <QrDestinationPreview step={step} highlight={suspicious} />
    <ScenarioQr key={step} path={`/actividad-qr?caso=${step + 1}`} />
  </div>

  if (category === 'phishing') {
    const email = emails[step]
    const addressAlert = suspicious && email.alert === 'address'
    const itemAlert = suspicious && email.alert === 'item'

    return <div className="mt-4 grid gap-3">
      <article className="overflow-hidden rounded-xl border border-slate-300 bg-white text-slate-900">
        <header className="flex items-center gap-2 border-b border-slate-200 bg-slate-100 px-4 py-2 text-sm"><Mail size={16} aria-hidden="true" /> Bandeja de entrada</header>
        <div className="grid gap-3 p-4 sm:p-5">
          <h3 className="text-xl font-semibold">{email.subject}</h3>
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-indigo-100 font-semibold text-indigo-900" aria-hidden="true">{email.sender.charAt(0)}</span>
            <div className="min-w-0 text-sm">
              <p className="font-semibold">{email.sender}</p>
              <p className="break-all text-slate-700">{email.address}</p>
              <details className={`mt-2 rounded-md p-2 ${addressAlert ? alertRing : 'bg-slate-100'}`} open={addressAlert || undefined}>
                <summary className="cursor-pointer">Detalles del remitente</summary>
                <dl className="mt-1 break-all text-xs leading-5">
                  <div><dt className="inline font-semibold">De · </dt><dd className="inline">{email.address}</dd></div>
                  <div><dt className="inline font-semibold">Responder a · </dt><dd className="inline">{email.replyTo ?? email.address}</dd></div>
                </dl>
                {addressAlert && <AlertLabel />}
              </details>
            </div>
          </div>
          <p className="border-t border-slate-200 pt-3 text-sm leading-6">{email.body}</p>
          {email.item && <div className={`w-fit rounded-md bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-950 ${itemAlert ? alertRing : ''}`}>
            {email.item}{itemAlert && <AlertLabel />}
          </div>}
        </div>
      </article>
      <Context>{email.context}</Context>
    </div>
  }

  if (category === 'smishing') {
    const sms = messages[step]
    return <div className="mt-4 grid gap-3">
      <article className="mx-auto w-full max-w-sm overflow-hidden rounded-[1.65rem] border-4 border-slate-700 bg-slate-50 text-slate-900">
        <header className="grid justify-items-center gap-1 border-b border-slate-200 bg-white p-3">
          <span className="grid size-9 place-items-center rounded-full bg-sky-100 text-sky-900"><MessageSquare size={17} aria-hidden="true" /></span>
          <h3 className="font-semibold">{sms.sender}</h3>
          <span className="text-xs text-slate-600">Mensaje de texto</span>
        </header>
        <div className="grid gap-3 p-4">
          {sms.previous && <p className="mr-7 rounded-2xl bg-slate-200 p-3 text-sm">{sms.previous}</p>}
          <p className="text-center text-xs text-slate-600">Hoy · {sms.time}</p>
          <div className={`mr-4 rounded-2xl rounded-tl-sm bg-slate-200 p-3 text-sm leading-6 ${suspicious ? alertRing : ''}`}>
            <p>{sms.message}</p>
            {sms.item && <p className="break-all font-mono text-xs text-slate-800">{sms.item}</p>}
            {suspicious && <AlertLabel />}
          </div>
        </div>
      </article>
      <Context>{sms.context}</Context>
    </div>
  }

  if (category === 'web-phishing') {
    const page = pages[step]
    return <div className="mt-4 grid gap-3">
      <article className="overflow-hidden rounded-xl border border-slate-300 bg-white text-slate-900">
        <div className="bg-slate-200 p-2">
          <p className={`flex min-w-0 items-center gap-2 rounded-md bg-white p-2 font-mono text-xs ${suspicious && page.alert === 'address' ? alertRing : ''}`}>
            <Globe2 size={15} className="shrink-0" aria-hidden="true" /><span className="break-all">{page.address}</span>
          </p>
          {suspicious && page.alert === 'address' && <AlertLabel />}
        </div>
        <header className="flex flex-wrap items-center justify-between gap-2 bg-indigo-950 px-4 py-3 text-white">
          <span className="font-semibold">{page.brand}</span><span className="text-xs text-indigo-100">{page.section}</span>
        </header>
        <div className="p-4 sm:p-5">
          <h3 className="text-xl font-semibold">{page.title}</h3>
          <ul className="mt-3 grid gap-2 text-sm">
            {page.rows.map((row, index) => {
              const flagged = suspicious && page.alert === 'last' && index === page.rows.length - 1
              return <li key={row} className={`rounded-lg border border-slate-200 bg-slate-50 p-3 ${flagged ? alertRing : ''}`}>
                <span className="flex items-start gap-2">{flagged && <SquareArrowOutUpRight size={16} className="mt-0.5 shrink-0" aria-hidden="true" />}{row}</span>
                {flagged && <AlertLabel />}
              </li>
            })}
          </ul>
        </div>
      </article>
      <Context>{page.context}</Context>
    </div>
  }

  const call = conversations[step]
  return <div className="mt-4 grid gap-3">
    <article className="overflow-hidden rounded-xl border border-slate-300 bg-white text-slate-900">
      <header className="flex gap-3 bg-emerald-950 p-4 text-white">
        <Phone size={19} className="mt-1 shrink-0" aria-hidden="true" />
        <div><p className="text-xs text-emerald-100">{call.channel}</p><h3 className="font-semibold">{call.person}</h3></div>
      </header>
      <ol className="grid gap-3 p-4 text-sm leading-6">
        <li className="mr-5 rounded-xl bg-slate-100 p-3">{call.opening}</li>
        <li className="ml-5 rounded-xl bg-emerald-100 p-3"><span className="block text-xs font-semibold text-emerald-950">Tú</span>{call.question}</li>
        <li className={`mr-5 rounded-xl bg-slate-100 p-3 ${suspicious && call.alert ? alertRing : ''}`}>
          {call.reply}{suspicious && call.alert && <AlertLabel />}
        </li>
      </ol>
    </article>
    <Context>{call.context}</Context>
  </div>
}
