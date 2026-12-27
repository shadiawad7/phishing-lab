import { expect, test, type Page } from '@playwright/test'

async function completeAssessment(page: Page) {
  await page.getByRole('button', { name: 'Comenzar', exact: true }).click()
  for (let question = 0; question < 20; question += 1) {
    await page.getByRole('radio').first().check()
    await page.getByRole('button', { name: question === 19 ? 'Enviar evaluación' : 'Siguiente', exact: true }).click()
  }
  await expect(page.getByRole('heading', { name: 'Mis resultados', exact: true })).toBeVisible()
}

test('la portada permite entrar a los módulos y las rutas de acceso responden', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Aprende a detectar el engaño antes de caer en él' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Preguntas frecuentes' })).toHaveCount(0)
  await expect(page.getByRole('contentinfo')).toHaveCount(0)
  await page.goto('/privacidad')
  await expect(page.getByRole('heading', { name: 'Privacidad y participación en investigación' })).toBeVisible()
  await page.goto('/modulos')
  await expect(page.getByRole('button', { name: 'Continuar como invitado' })).toBeVisible()
  await page.goto('/admin')
  await expect(page.getByRole('heading', { name: '404' })).toBeVisible()
})

test('una sesión invitada completa el itinerario', async ({ page }) => {
  test.skip(process.env.PHISHING_LAB_E2E !== '1', 'Requiere un proyecto Supabase de pruebas con acceso anónimo y migraciones aplicadas')
  test.slow()
  await page.goto('/dashboard')
  await page.getByRole('button', { name: 'Continuar como invitado' }).click()
  await expect(page.getByRole('heading', { name: 'Tu formación' })).toBeVisible()
  await page.goto('/evaluacion-final')
  await expect(page.getByRole('link', { name: 'Completar los módulos para acceder' })).toBeVisible()
  await page.goto('/evaluacion')
  await completeAssessment(page)
  await page.goto('/modulos')
  for (const id of ['phishing', 'smishing', 'quishing', 'web-phishing', 'ingenieria-social']) {
    const lessonCard = page.locator(`#${id}`)
    await lessonCard.getByRole('link', { name: 'Practicar módulo' }).click()
    for (let step = 0; step < 3; step += 1) {
      await expect(page.getByText('Señal de alerta', { exact: true })).toHaveCount(0)
      const advance = page.getByRole('button', { name: step === 2 ? 'Terminar módulo' : 'Siguiente situación' })
      await expect(advance).toBeDisabled()
      await page.getByRole('radio').first().check()
      await expect(advance).toBeDisabled()
      await page.getByRole('button', { name: 'Guardar respuesta' }).click()
      await expect(advance).toBeEnabled()
      await advance.click()
    }
    await expect(lessonCard.getByText('Módulo completado', { exact: true })).toBeVisible()
  }
  await page.locator('#phishing').getByRole('link', { name: 'Repetir módulo' }).click()
  await expect(page.getByRole('button', { name: 'Guardar respuesta' })).toBeVisible()
  await page.goto('/evaluacion-final')
  await completeAssessment(page)
  await expect(page.getByRole('heading', { name: 'Revisión de la evaluación final' })).toBeVisible()
})
