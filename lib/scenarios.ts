export const categories = {
  phishing: 'Correo',
  smishing: 'SMS',
  quishing: 'QR',
  'web-phishing': 'Web',
  'ingenieria-social': 'Ingeniería social',
} as const

export type Category = keyof typeof categories

type Scenario = {
  title: string
  shown: string
  detail: string
  advice: string
}

export const scenarios: Record<Category, Scenario[]> = {
  phishing: [
    { title: 'Cierre de cuenta', shown: 'Tu cuenta se cerrará hoy. Usa el botón del aviso para validarla.', detail: 'El remitente completo es avisos@externo.example.test y el servicio habitual es Nébula.', advice: 'Abre la cuenta desde tu marcador y comunica la sospecha por el canal habitual.' },
    { title: 'Recibo esperado', shown: 'Tu recibo ya está disponible en el área de cliente.', detail: 'El importe y la fecha coinciden con la operación que confirmaste en la aplicación. El mensaje no trae adjuntos ni enlaces.', advice: 'Consulta el recibo desde la aplicación que ya utilizas.' },
    { title: 'Adjunto de un proveedor', shown: 'Te envío un documento sobre la próxima factura.', detail: 'El contacto es conocido, pero la factura no figura en el pedido y es un archivo que no solicitaste.', advice: 'Confirma el envío por una vía independiente antes de abrir el archivo.' },
    { title: 'Respuesta del centro de soporte', shown: 'Hemos recibido la solicitud de acceso al aula.', detail: 'El número de caso coincide con el que ves en el centro de soporte que abriste por separado.', advice: 'Continúa el seguimiento desde el centro de soporte.' },
    { title: 'Cambio de cuenta bancaria', shown: 'Usa los nuevos datos de pago antes de la próxima transferencia.', detail: 'Los datos de respuesta pertenecen a un dominio distinto del registrado para el proveedor.', advice: 'Verifica el cambio con el contacto registrado y aplica la doble aprobación.' },
    { title: 'Recordatorio de mantenimiento', shown: 'El portal estará en mantenimiento esta noche.', detail: 'El calendario interno enlazado desde tu intranet confirma la misma ventana. El mensaje no pide ninguna acción.', advice: 'Comprueba la ventana en el calendario interno si necesitas planificar una tarea.' },
  ],
  smishing: [
    { title: 'Paquete desconocido', shown: 'Tu paquete está retenido. Queda pendiente un cargo.', detail: 'No hay ningún pedido asociado en la aplicación de compras.', advice: 'Consulta la aplicación o el comercio por sus canales habituales.' },
    { title: 'Aviso de recogida', shown: 'Tu pedido estará disponible a las 16:00.', detail: 'La franja coincide con la que aparece en la aplicación abierta por separado.', advice: 'Sigue las indicaciones que ya figuran en la aplicación.' },
    { title: 'Alerta en el mismo hilo', shown: 'Se ha bloqueado la cuenta. Usa la dirección del mensaje para recuperarla.', detail: 'El teléfono lo agrupa con mensajes antiguos, pero la aplicación no muestra ningún bloqueo.', advice: 'Inicia cualquier gestión desde el área de cliente habitual.' },
    { title: 'Confirmación de cita', shown: 'Tu cita en el centro está confirmada para el martes.', detail: 'La agenda que consultaste por separado muestra la misma cita y el SMS no solicita datos.', advice: 'Gestiona la cita desde el canal de reserva que usaste.' },
    { title: 'Supuesto cobro duplicado', shown: 'Solicita el abono inmediato de tu último pago.', detail: 'El mensaje no identifica la operación y la vía indicada pide un código de un solo uso.', advice: 'Consulta los movimientos desde tu cuenta y conserva el código en privado.' },
    { title: 'Estado de incidencia', shown: 'Tu incidencia ha pasado a revisión.', detail: 'El código de incidencia y el estado aparecen también en el área de soporte que ya conoces.', advice: 'Comprueba novedades desde el área de soporte.' },
  ],
  quishing: [
    { title: 'Menú con un paso inesperado', shown: 'Consulta el menú del Café Linde. Antes de verlo, inicia sesión con tu cuenta del campus.', detail: 'La cuenta del campus no tiene relación con consultar un menú. El personal confirma que la carta se consulta sin iniciar sesión.', advice: 'Pide la carta al personal y evita entregar credenciales desde un QR inesperado.' },
    { title: 'Plano del recinto', shown: 'Escanea para consultar el plano.', detail: 'El programa entregado en información anuncia un plano. La página muestra la distribución de los pabellones y las salidas.', advice: 'Comprueba que el contenido coincide con el programa que recibiste.' },
    { title: 'QR para un formulario', shown: 'Lee el QR para inscribirte en esta actividad.', detail: 'El centro cívico pide solo el nombre en recepción. Solicitar una foto del documento no encaja con el procedimiento anunciado.', advice: 'Confirma la inscripción en recepción antes de compartir información.' },
    { title: 'Etiqueta de exposición', shown: 'Más información sobre esta pieza.', detail: 'La página muestra la ficha de la pieza 24. El número y la obra coinciden con la etiqueta de la sala.', advice: 'Comprueba que el contenido que se abre corresponde a la guía.' },
    { title: 'Supuesto pago del aparcamiento', shown: 'Abona la estancia ahora desde este QR para evitar un recargo.', detail: 'El aviso presiona para pagar y el operador indica que para ese aparcamiento solo se paga en el parquímetro o en su aplicación.', advice: 'Usa un parquímetro o el método de pago indicado por el operador.' },
    { title: 'Material del curso', shown: 'Acceso a la ficha de esta sesión.', detail: 'La página muestra la ficha de la sesión que anunció la docente. El título y el material coinciden con el temario.', advice: 'Puedes consultar el material entrando también desde tu aula.' },
  ],
  'web-phishing': [
    { title: 'Dominio parecido', shown: 'Portal del alumnado Nébula', detail: 'La vista muestra nebula-acceso.example.test; tu marcador indica nebula.example.test.', advice: 'Cierra la vista y vuelve a entrar desde tu marcador.' },
    { title: 'Consulta en el portal habitual', shown: 'Estado de la matrícula', detail: 'Accediste desde tu marcador y el identificador de trámite coincide.', advice: 'Continúa desde la ruta que has verificado.' },
    { title: 'Candado y petición anómala', shown: 'Verificación de identidad', detail: 'Hay HTTPS, pero el sitio pide datos bancarios para un trámite de biblioteca gratuito.', advice: 'Comprueba el procedimiento por el contacto oficial de la biblioteca.' },
    { title: 'Página de estado', shown: 'Información sobre una interrupción', detail: 'La intranet enlaza al subdominio de estado y el aviso coincide con el calendario.', advice: 'Consulta las actualizaciones desde la intranet.' },
    { title: 'Contacto circular', shown: 'Llama a asistencia para confirmar que esta página es oficial.', detail: 'El número únicamente aparece en la página y el correo que la enlazó.', advice: 'Busca el teléfono en una fuente verificada antes de contactar.' },
    { title: 'Acceso desde la aplicación', shown: 'Preferencias de notificación', detail: 'Abriste la sección desde la aplicación oficial y comprobaste el host que indica su guía de soporte.', advice: 'Revisa los cambios antes de confirmar.' },
  ],
  'ingenieria-social': [
    { title: 'Transferencia reservada', shown: 'Soy de dirección. Haz una transferencia ahora y evita consultar a nadie.', detail: 'La petición evita el canal habitual y la doble aprobación.', advice: 'Confirma con dirección por el canal conocido y sigue el procedimiento.' },
    { title: 'Solicitud registrada', shown: 'Necesito que revises un cambio de inventario.', detail: 'La compañera inicia el trámite en el sistema y espera la aprobación habitual.', advice: 'Verifica la solicitud en el sistema antes de aprobarla.' },
    { title: 'Código de soporte', shown: 'Para resolver tu incidencia, dime el código que acaba de llegar a tu móvil.', detail: 'El aviso del código indica que sirve para iniciar sesión.', advice: 'Corta la conversación y contacta con soporte por una vía verificada.' },
    { title: 'Visita anunciada', shown: 'Vengo a revisar un equipo de la sala.', detail: 'Recepción comprueba la cita y la persona acepta seguir el procedimiento de acceso.', advice: 'Acompaña la visita según el procedimiento de tu organización.' },
    { title: 'Envío excepcional de datos', shown: 'Envía el listado de personal al contacto que te indicaré.', detail: 'La petición invoca una auditoría, pero no consta en el procedimiento ni identifica al responsable.', advice: 'Consulta con el responsable de los datos antes de compartir información.' },
    { title: 'Corrección de un pedido', shown: 'El pedido necesita una revisión antes de confirmarse.', detail: 'La modificación está registrada en el sistema y mantiene las aprobaciones previstas.', advice: 'Comprueba el cambio y su justificación en el sistema.' },
  ],
}

export const challengesPerSession = 3

export function isCategory(value: unknown): value is Category {
  return typeof value === 'string' && Object.hasOwn(categories, value)
}

export const moduleTitles: Record<Category, string> = {
  phishing: 'Phishing',
  smishing: 'Smishing',
  quishing: 'Quishing',
  'web-phishing': 'Web phishing',
  'ingenieria-social': 'Ingeniería social',
}
