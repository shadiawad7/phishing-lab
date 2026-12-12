'use client'

import { Moon, Sun } from 'lucide-react'
import { useTheme } from '@/components/theme-provider'

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const nextTheme = theme === 'dark' ? 'claro' : 'oscuro'
  return <button type="button" onClick={toggleTheme} aria-label={`Modo ${theme === 'dark' ? 'oscuro' : 'claro'}`} aria-pressed={theme === 'light'} className="grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-card text-foreground transition hover:border-primary" title={`Cambiar a modo ${nextTheme}`}>{theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}</button>
}
