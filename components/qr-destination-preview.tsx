import { ArrowUpRight, Globe2, MapPin } from 'lucide-react'

const destinations = [
  {
    brand: 'Café Linde', section: 'Carta de la casa', title: 'Consulta nuestra carta',
    intro: 'Desayunos, bocadillos y menú del día.',
    rows: ['Menú del día · 12,50 €', 'Opciones vegetarianas disponibles'],
    action: 'Accede con tu cuenta del campus para ver la carta completa.',
    context: 'Estás en un café abierto al público. Su carta impresa se puede consultar directamente en la barra.',
  },
  {
    brand: 'Feria Horizonte', section: 'Guía de la visita', title: 'Plano del recinto',
    intro: 'La feria se celebra en dos pabellones. El acceso desde la entrada principal está señalizado.',
    rows: ['Pabellón A · Expositores y punto de información', 'Pabellón B · Charlas y zona de descanso', 'Salida · Junto al punto de información'],
    context: 'Recogiste el programa en el punto de información. En el reverso indica que el QR abre el plano de los dos pabellones.',
  },
  {
    brand: 'Taller Horizonte', section: 'Actividades', title: 'Reserva tu plaza',
    intro: 'Taller gratuito de fotografía. Viernes a las 17:00.',
    rows: ['Aforo · 20 plazas', 'Lugar · Sala 2'],
    action: 'La página solicita una foto de tu documento antes de mostrar las plazas.',
    context: 'El centro cívico anuncia el mismo taller. En su programa, la reserva se hace en recepción dando solo el nombre.',
  },
  {
    brand: 'Museo de la Ribera', section: 'Guía de sala', title: 'Pieza 24 · Jarra de cerámica',
    intro: 'Cerámica torneada, segunda mitad del siglo XIX. La jarra formaba parte de un servicio doméstico.',
    rows: ['Sala 3 · Oficios y vida cotidiana', 'Material · Barro cocido y esmalte'],
    context: 'La etiqueta está junto a la pieza 24. La guía de la sala explica que esos códigos abren fichas de las obras expuestas.',
  },
  {
    brand: 'Aparcamiento Prado', section: 'Gestión de estancia', title: 'Pago pendiente',
    intro: 'Importe en pantalla: 3,60 €. El aviso anuncia un recargo si no se abona de inmediato.',
    rows: ['Estancia · Sin referencia de entrada'],
    action: 'La página solicita los datos de una tarjeta para cerrar la estancia.',
    context: 'La máquina de salida muestra el importe y permite pagar allí. El cartel del operador indica que también se puede pagar desde su aplicación habitual.',
  },
  {
    brand: 'Aula Bruma', section: 'Recursos del curso', title: 'Ficha de la sesión 4',
    intro: 'Material de repaso de la sesión sobre verificación de fuentes.',
    rows: ['Actividad · Contrasta dos avisos', 'Lectura · Señales de suplantación'],
    context: 'La docente compartió el QR en clase y anunció que abriría la ficha de esta sesión. El título coincide con el del temario.',
  },
]

export function QrDestinationPreview({ step, highlight = false }: { step: number; highlight?: boolean }) {
  const page = destinations[step]

  return <div className="overflow-hidden rounded-xl border border-slate-300 bg-white text-slate-900">
    <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-100 px-4 py-2 text-xs text-slate-700">
      <Globe2 size={14} aria-hidden="true" /> Vista previa del destino
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 px-4 py-3 text-white">
      <span className="flex items-center gap-2 font-semibold"><MapPin size={16} aria-hidden="true" />{page.brand}</span>
      <span className="text-xs text-slate-300">{page.section}</span>
    </div>
    <div className="grid gap-3 p-4 sm:p-5">
      <h3 className="text-xl font-semibold">{page.title}</h3>
      <p className="text-sm leading-6 text-slate-700">{page.intro}</p>
      <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 text-sm">
        {page.rows.map(row => <li className="px-3 py-2" key={row}>{row}</li>)}
      </ul>
      {page.action && <div className={`flex items-start gap-2 rounded-lg bg-slate-100 p-3 text-sm ${highlight ? 'ring-2 ring-red-600' : ''}`}>
        <ArrowUpRight size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
        <p>{page.action}{highlight && <span className="mt-1 block font-semibold text-red-700">Señal de alerta</span>}</p>
      </div>}
    </div>
  </div>
}

export function QrScenarioContext({ step }: { step: number }) {
  return <div className="rounded-lg border border-border p-3 text-sm leading-6">
    <p className="font-semibold">Dónde encontraste el QR</p>
    <p className="mt-1 text-muted-foreground">{destinations[step].context}</p>
  </div>
}
