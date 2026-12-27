import { redirect } from 'next/navigation'
import { isCategory } from '@/lib/scenarios'

export default async function LaboratoryPage({ searchParams }: { searchParams: Promise<{ categoria?: string; caso?: string }> }) {
  const { categoria, caso } = await searchParams
  if (!isCategory(categoria)) redirect('/modulos')
  const question = categoria === 'quishing' && caso && /^[1-6]$/.test(caso) ? `?caso=${caso}` : ''
  redirect(`/modulos/${categoria}${question}`)
}
