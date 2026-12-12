'use client'

import Link from 'next/link'
import { useAuth } from '@/components/auth-provider'
import { Activity, Award, BookOpen, ChevronRight, CircleHelp, ClipboardCheck, FlaskConical, LayoutDashboard, Shield, ShieldAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { ThemeToggle } from '@/components/theme-toggle'
import { AuthPanel } from '@/components/auth-panel'
import { SignOutButton } from '@/components/sign-out-button'

const navigation = [
  { href: '/dashboard', label: 'Inicio', icon: LayoutDashboard },
  { href: '/evaluacion', label: 'Evaluación inicial', icon: ClipboardCheck },
  { href: '/modulos', label: 'Módulos de formación', icon: BookOpen },
  { href: '/laboratorio', label: 'Laboratorio', icon: FlaskConical },
  { href: '/evaluacion-final', label: 'Evaluación final', icon: ShieldAlert },
  { href: '/resultados', label: 'Mis resultados', icon: Award },
]

export function AppShell({ children, active = '/dashboard', title = 'Espacio de aprendizaje' }: { children: ReactNode; active?: string; title?: string }) {
  const user = useAuth()
  if (!user) return <AuthPanel />

  return (
    <div className="min-h-screen bg-background text-foreground">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[248px] flex-col border-r border-border bg-background px-4 py-5 lg:flex">
        <Link href="/" className="mb-9 flex items-center gap-3 px-2"><span className="grid size-10 place-items-center rounded-xl border border-border bg-card text-primary"><Shield size={20} /></span><span className="font-semibold tracking-tight">Phishing <span className="text-primary">Lab</span></span></Link>
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[.15em] text-muted-foreground">Formación</p>
        <nav className="flex flex-col gap-1" aria-label="Navegación de aprendizaje">{navigation.map(({ href, label, icon: Icon }) => <Link key={href} href={href} aria-current={active === href ? 'page' : undefined} className="nav-link"><Icon size={17} /><span>{label}</span></Link>)}</nav>
        <div className="mt-auto flex flex-col gap-1 border-t border-border pt-4"><Link href="/admin" aria-current={active === '/admin' ? 'page' : undefined} className="nav-link"><Activity size={17} /><span>Panel de administración</span></Link><Link href="/#proyecto" className="nav-link"><CircleHelp size={17} /><span>Sobre el proyecto</span></Link></div>
        <div className="mt-4 rounded-xl border border-border bg-card p-3"><div className="flex items-center gap-2 text-xs font-semibold"><span className="size-2 rounded-full bg-primary" />Modo demostración</div><p className="mt-2 text-xs leading-5 text-muted-foreground">Tus evaluaciones se guardan en tu cuenta privada.</p></div>
      </aside>
      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-10 border-b border-border bg-background/95 px-4 py-3 backdrop-blur sm:px-7">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3"><Link href="/" className="flex items-center gap-2.5 lg:hidden"><span className="grid size-8 place-items-center rounded-lg bg-card text-primary"><Shield size={17} /></span><span className="text-sm font-semibold">Phishing <span className="text-primary">Lab</span></span></Link><p className="hidden text-sm text-muted-foreground lg:block">{title}</p><div className="flex items-center gap-2"><span className="hidden max-w-44 truncate text-xs text-muted-foreground sm:inline">{user.email}</span><ThemeToggle /><SignOutButton /></div></div>
        </header>
        <nav className="flex gap-1 overflow-x-auto border-b border-border bg-background px-3 py-2 lg:hidden" aria-label="Navegación móvil">{navigation.map(({ href, label, icon: Icon }) => <Link key={href} href={href} aria-current={active === href ? 'page' : undefined} className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs text-muted-foreground aria-[current=page]:bg-secondary aria-[current=page]:text-foreground"><Icon size={15} />{label}</Link>)}</nav>
        <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-7 sm:py-9">{children}</main>
        <footer className="px-4 pb-6 text-center text-xs text-muted-foreground sm:px-7">Entorno educativo seguro · No se envían mensajes ni se recogen credenciales <ChevronRight className="ml-1 inline" size={12} /></footer>
      </div>
    </div>
  )
}
