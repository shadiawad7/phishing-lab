import { categories, scenarios, type Category } from '@/lib/scenarios'

type Challenge = { category: Category; position: number; participants: number; correct: number }

export type Statistics = {
  organizations: number
  registered: number
  participants: number
  consenting: number
  initial: number
  final: number
  paired: number
  initialMean: number | null
  finalMean: number | null
  change: number | null
  challenges: Challenge[]
}

const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 })

function accuracy(challenge: Challenge) {
  return 100 * challenge.correct / challenge.participants
}

function title(challenge: Challenge) {
  return scenarios[challenge.category]?.[challenge.position - 1]?.title ?? `Reto ${challenge.position}`
}

function percent(value: number | null) {
  return value === null ? '—' : `${number.format(value)} %`
}

export function PlatformStatistics({ stats }: { stats: Statistics }) {
  const compared = stats.challenges.filter(challenge => challenge.participants >= 5)
    .sort((a, b) => accuracy(b) - accuracy(a))
  const mostPlayed = stats.challenges[0]?.participants ?? 0
  const best = compared[0]
  const worst = compared.at(-1)
  const cards = [
    { label: 'Participantes activos', value: stats.participants },
    { label: 'Entidades registradas', value: stats.organizations },
    { label: 'Cuentas registradas', value: stats.registered },
    { label: 'Consentimientos vigentes', value: stats.consenting },
    { label: 'Evaluaciones iniciales', value: stats.initial },
    { label: 'Evaluaciones finales', value: stats.final },
    { label: 'Participantes con ambas evaluaciones', value: stats.paired },
  ]

  return <>
    <dl className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {cards.map(({ label, value }) => <div key={label} className="panel p-4">
        <dt>{label}</dt><dd className="mt-2 text-2xl font-semibold">{number.format(value)}</dd>
      </div>)}
    </dl>
    <p className="mt-3 text-sm text-muted-foreground">Participantes activos incluye cuentas y sesiones de invitado con algún módulo completado, evaluación entregada o reto respondido.</p>
    <section className="panel mt-6 p-5">
      <h2 className="text-xl font-semibold">Comparación antes y después</h2>
      <p className="mt-2 text-sm text-muted-foreground">Se usa la evaluación más reciente de cada tipo de quienes completaron ambas. Estos indicadores incluyen toda la actividad de la plataforma.</p>
      <dl className="mt-4 grid gap-3 sm:grid-cols-3">
        <div><dt>Media inicial</dt><dd>{percent(stats.initialMean)}</dd></div>
        <div><dt>Media final</dt><dd>{percent(stats.finalMean)}</dd></div>
        <div><dt>Cambio medio</dt><dd>{stats.change === null ? '—' : `${number.format(stats.change)} puntos porcentuales`}</dd></div>
      </dl>
    </section>
    <section className="panel mt-6 p-5">
      <h2 className="text-xl font-semibold">Rendimiento por reto</h2>
      <p className="mt-2 text-sm text-muted-foreground">Se cuenta la primera respuesta guardada de cada participante por reto. La comparación de aciertos exige al menos cinco respuestas por reto.</p>
      {mostPlayed > 0 ? <dl className="mt-4 grid gap-3 sm:grid-cols-3">
        <div><dt>Más practicado</dt><dd>{stats.challenges.filter(c => c.participants === mostPlayed).map(title).join(', ')} · {mostPlayed}</dd></div>
        <div><dt>Mayor porcentaje de aciertos</dt><dd>{best ? `${compared.filter(c => accuracy(c) === accuracy(best)).map(title).join(', ')} · ${percent(accuracy(best))}` : 'Datos insuficientes'}</dd></div>
        <div><dt>Menor porcentaje de aciertos</dt><dd>{worst ? `${compared.filter(c => accuracy(c) === accuracy(worst)).map(title).join(', ')} · ${percent(accuracy(worst))}` : 'Datos insuficientes'}</dd></div>
      </dl> : <p className="mt-4">Todavía no hay respuestas a los retos.</p>}
      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr><th scope="col">Reto</th><th scope="col">Categoría</th><th scope="col">Participantes</th><th scope="col">Aciertos</th></tr></thead>
          <tbody>{stats.challenges.map(challenge => <tr key={`${challenge.category}-${challenge.position}`} className="border-t border-border">
            <th scope="row" className="py-2 pr-4">{title(challenge)}</th>
            <td className="pr-4">{categories[challenge.category]}</td>
            <td>{challenge.participants}</td>
            <td>{challenge.participants ? `${challenge.correct}/${challenge.participants} · ${percent(accuracy(challenge))}` : '—'}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </section>
  </>
}
