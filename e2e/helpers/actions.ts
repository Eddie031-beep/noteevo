import { expect, type Page } from '@playwright/test'

/**
 * Abre la app en una base local nueva (cada test tiene su propio contexto de
 * navegador, así que su propia IndexedDB) y cierra el onboarding si aparece.
 */
export async function openApp(page: Page): Promise<void> {
  await page.goto('/dashboard')
  const skip = page.getByRole('button', { name: 'Omitir' })
  try {
    await skip.waitFor({ state: 'visible', timeout: 5_000 })
    await skip.click()
    await expect(skip).toBeHidden()
  } catch {
    // sin onboarding: nada que cerrar
  }
}

/** Crea una libreta desde el sidebar y espera a verla abierta. */
export async function createNotebook(page: Page, name: string): Promise<void> {
  await page.getByTestId('new-notebook-btn').click()
  await page.getByTestId('notebook-name-input').fill(name)
  await page.getByTestId('notebook-create-submit').click()
  await expect(page.getByRole('heading', { name, level: 2 })).toBeVisible()
}

/**
 * Crea una nota nueva en la libreta seleccionada y espera a que el editor abra
 * (el input de título de la nota es visible).
 */
export async function createNote(page: Page): Promise<void> {
  await page.getByTestId('new-note-btn').click()
  await expect(page.getByTestId('note-title-input')).toBeVisible()
}
