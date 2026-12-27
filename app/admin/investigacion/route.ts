import { createClient } from '@/lib/supabase/server'

const fields = ['initial_version', 'final_version', 'paired_participants', 'initial_mean', 'final_mean', 'change_mean'] as const

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || user.is_anonymous) return new Response(null, { status: 404 })
  const { data: admin } = await supabase.from('administradores').select('user_id').eq('user_id', user.id).maybeSingle()
  if (!admin) return new Response(null, { status: 404 })

  const { data, error } = await supabase.rpc('learning_research_summary')
  if (error) return new Response('No se pudo preparar la exportación', { status: 500 })
  const rows = (data ?? []) as Record<typeof fields[number], number>[]
  const csv = [fields.join(','), ...rows.map(row => fields.map(field => Number(row[field])).join(','))].join('\r\n')
  return new Response(csv, { headers: {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': 'attachment; filename="phishing-lab-investigacion.csv"',
    'Cache-Control': 'private, no-store',
  } })
}
