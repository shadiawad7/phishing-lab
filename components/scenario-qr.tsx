'use client'

import Image from 'next/image'
import { useEffect, useState } from 'react'

export function ScenarioQr({ path }: { path: string }) {
  const [image, setImage] = useState('')
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true
    const target = new URL(path, window.location.origin).href

    void import('qrcode')
      .then(({ toDataURL }) => toDataURL(target, { width: 208, margin: 4 }))
      .then(source => { if (active) setImage(source) })
      .catch(() => { if (active) setError(true) })

    return () => { active = false }
  }, [path])

  return <div className="flex flex-wrap items-center gap-3">
    {image ? <Image unoptimized src={image} alt="Código QR escaneable de esta actividad" width={88} height={88} className="rounded-lg" /> :
      <p className="text-sm text-muted-foreground" role="status">{error ? 'No se pudo generar el QR.' : 'Generando código QR…'}</p>}
    <a className="text-sm text-primary underline" href={path} target="_blank" rel="noopener noreferrer">Abrir la vista en otra pestaña</a>
  </div>
}
