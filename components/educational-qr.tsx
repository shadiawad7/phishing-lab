'use client'

import { useRef, useState } from 'react'

export function EducationalQr() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [destination, setDestination] = useState('')
  const [error, setError] = useState(false)
  const [pending, setPending] = useState(false)

  async function generate() {
    if (!canvas.current) return
    const target = new URL('/actividad-qr', window.location.origin).href
    setPending(true)
    setError(false)
    try {
      const { toCanvas } = await import('qrcode')
      await toCanvas(canvas.current, target, { width: 192, margin: 4, errorCorrectionLevel: 'M' })
      setDestination(target)
    } catch {
      setError(true)
    } finally {
      setPending(false)
    }
  }

  return <section className="mt-5 grid gap-2 rounded-lg border border-border p-3">
    <h3 className="text-sm font-semibold">Práctica de inspección de QR</h3>
    <p className="text-sm text-muted-foreground">Genera un código y compara la dirección que muestra tu lector con el destino de la actividad. Puedes hacerlo sin abrir el resultado.</p>
    {!destination && <button className="btn-quiet w-fit" type="button" onClick={generate} disabled={pending}>{pending ? 'Generando…' : 'Mostrar QR educativo'}</button>}
    <canvas ref={canvas} hidden={!destination} aria-label="Código QR de la actividad educativa" role="img" />
    {destination && <p className="break-all font-mono text-sm">{destination}</p>}
    {error && <p role="alert" className="text-sm">No se pudo generar el código.</p>}
  </section>
}
