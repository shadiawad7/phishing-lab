'use client'

import Link from 'next/link'
import { ArrowDown, ArrowRight, BookOpen, Check, Code2, Eye, Globe2, LockKeyhole, Menu, QrCode, Shield, Smartphone, X } from 'lucide-react'
import { useState } from 'react'
import { ThemeToggle } from '@/components/theme-toggle'

const topics = [
  { icon: LockKeyhole, title: 'Phishing', detail: 'Correos que buscan manipularte', tone: 'cyan' },
  { icon: Smartphone, title: 'Smishing', detail: 'Fraudes que llegan por SMS', tone: 'blue' },
  { icon: QrCode, title: 'Quishing', detail: 'Riesgos ocultos tras un QR', tone: 'cyan' },
  { icon: Globe2, title: 'Web phishing', detail: 'Sitios que suplantan servicios', tone: 'blue' },
]

export function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false)
  return (
    <main className="shell-bg min-h-screen overflow-hidden">
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
        <Link href="/" className="flex items-center gap-3" aria-label="Phishing Lab, inicio">
          <span className="grid size-10 place-items-center rounded-xl border border-border bg-card text-primary"><Shield size={21} /></span>
          <span className="text-base font-semibold tracking-tight">Phishing <span className="text-primary">Lab</span></span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm text-muted-foreground md:flex" aria-label="Navegación principal">
          <a className="transition hover:text-foreground" href="#plataforma">La plataforma</a>
          <a className="transition hover:text-foreground" href="#modulos">Módulos</a>
          <a className="transition hover:text-foreground" href="#proyecto">Proyecto</a>
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          <ThemeToggle />
          <Link className="btn-quiet !min-h-10 !px-4 !text-sm" href="/dashboard">Acceder al laboratorio <ArrowRight size={16} /></Link>
        </div>
        <div className="flex items-center gap-2 md:hidden"><ThemeToggle /><button className="grid size-10 place-items-center rounded-lg border border-border" aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={19} /> : <Menu size={19} />}</button></div>
      </header>
      {menuOpen && <nav className="relative z-10 flex flex-col gap-4 border-y border-border bg-card px-6 py-5 text-sm md:hidden"><a href="#plataforma" onClick={() => setMenuOpen(false)}>La plataforma</a><a href="#modulos" onClick={() => setMenuOpen(false)}>Módulos</a><a href="#proyecto" onClick={() => setMenuOpen(false)}>Proyecto</a><Link href="/dashboard">Acceder al laboratorio</Link></nav>}

      <section className="relative mx-auto grid min-h-[660px] max-w-7xl items-center gap-10 px-5 pb-16 pt-14 sm:px-8 lg:grid-cols-[1.02fr_.98fr] lg:px-12 lg:pb-20 lg:pt-16">
        <div className="relative z-[1] max-w-2xl">
          <div className="eyebrow mb-7">Ciberseguridad para la vida real</div>
          <h1 className="text-balance max-w-2xl text-5xl font-semibold leading-[1.04] tracking-[-.055em] sm:text-6xl lg:text-[4.35rem]">Aprende a detectar el engaño <span className="text-primary">antes de caer en él</span></h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">Entrena tu criterio frente al phishing, smishing, quishing y sitios fraudulentos con ejercicios seguros y explicaciones claras.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link className="btn-primary" href="/dashboard">Comenzar formación <ArrowRight size={17} /></Link>
            <a className="btn-quiet" href="#modulos">Explorar módulos <ArrowDown size={16} /></a>
          </div>
          <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted-foreground">
            {['Práctica interactiva', 'Ejemplos ficticios', 'Sin datos personales'].map((item) => <span key={item} className="flex items-center gap-2"><Check size={15} className="text-primary" />{item}</span>)}
          </div>
        </div>
        <div className="relative hidden h-[440px] lg:block" aria-hidden="true">
          <div className="hero-orbit"><div className="hero-shield"><Shield /></div></div>
          <div className="absolute right-[14%] top-[20%] grid size-11 place-items-center rounded-xl border border-border bg-card text-primary"><LockKeyhole size={19} /></div>
          <div className="absolute bottom-[21%] left-[12%] grid size-11 place-items-center rounded-xl border border-border bg-card text-primary"><Eye size={19} /></div>
          <div className="absolute bottom-[35%] right-[4%] grid size-11 place-items-center rounded-xl border border-border bg-card text-primary"><Check size={19} /></div>
          <div className="absolute bottom-[4%] left-0 max-w-[250px] rounded-2xl border border-border bg-card p-4 shadow-2xl">
            <div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-lg bg-secondary text-primary"><Eye size={17} /></span><div><p className="text-sm font-medium">Pausa. Observa. Decide.</p><p className="text-xs text-muted-foreground">Un hábito que se entrena.</p></div></div>
          </div>
        </div>
      </section>

      <section id="plataforma" className="border-y border-border bg-background">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 md:grid-cols-[.8fr_1.2fr] lg:px-12 lg:py-20">
          <div><div className="eyebrow mb-4">Aprender haciendo</div><h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">La mejor defensa empieza con una buena pregunta.</h2></div>
          <div className="max-w-2xl"><p className="text-base leading-7 text-muted-foreground">Phishing Lab es un entorno de aprendizaje para practicar cómo identificar señales de fraude digital. Analiza ejemplos, toma decisiones y recibe una explicación inmediata para que cada ejercicio se convierta en experiencia.</p><Link className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary" href="/dashboard">Conocer el recorrido <ArrowRight size={16} /></Link></div>
        </div>
      </section>

      <section id="modulos" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><div className="eyebrow mb-3">Cuatro formas de entrenar</div><h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Reconoce las señales.</h2></div><p className="max-w-md text-sm leading-6 text-muted-foreground">De los mensajes de siempre a los códigos QR: aprende a detectar el mismo engaño en distintos formatos.</p></div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{topics.map(({ icon: Icon, title, detail }, index) => <article key={title} className="module-card p-5"><span className="mb-8 grid size-11 place-items-center rounded-xl border border-border bg-card text-primary"><Icon size={20} /></span><p className="mb-1 text-xs font-medium text-muted-foreground">MÓDULO 0{index + 1}</p><h3 className="text-lg font-semibold">{title}</h3><p className="mt-2 text-sm text-muted-foreground">{detail}</p></article>)}</div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-8 lg:px-12 lg:pb-20">
        <div className="grid gap-4 rounded-2xl border border-border bg-card p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center"><div><div className="eyebrow mb-3">Tu recorrido</div><h2 className="text-2xl font-semibold tracking-tight">Una práctica guiada, a tu ritmo.</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Empieza con una evaluación breve, aprende con módulos prácticos y vuelve a medir lo que has aprendido. Sin envíos reales ni enlaces externos.</p></div><Link className="btn-primary w-fit" href="/dashboard">Ver mi recorrido <ArrowRight size={17} /></Link></div>
      </section>

      <section id="proyecto" className="border-t border-border bg-background"><div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-12 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12"><div className="flex gap-4"><span className="grid size-11 shrink-0 place-items-center rounded-xl border border-border bg-card text-primary"><Code2 size={20} /></span><div><h2 className="text-lg font-semibold">Un proyecto abierto de la UPV</h2><p className="mt-1 max-w-xl text-sm leading-6 text-muted-foreground">Prototipo académico de la Universitat Politècnica de València. Diseñado para evolucionar con la comunidad y fomentar una cultura de ciberseguridad.</p></div></div><div className="flex items-center gap-2 text-sm text-muted-foreground"><BookOpen size={16} className="text-primary" /> Formación responsable y segura</div></div></section>
      <footer className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12"><span>© {new Date().getFullYear()} Phishing Lab · Proyecto académico UPV</span><span>Simulaciones ficticias · Sin recopilación de credenciales</span></footer>
    </main>
  )
}
