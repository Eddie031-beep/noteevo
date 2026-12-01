import { test, expect } from '@playwright/test'
import { PREFIX } from './helpers/constants'
import { openApp, createNotebook, createNote } from './helpers/actions'

test('buscar una nota por su título', async ({ page }) => {
  const notebookName = `${PREFIX}NB-${Date.now()}`
  const noteTitle = `${PREFIX}buscar-${Date.now()}`

  await openApp(page)
  await createNotebook(page, notebookName)
  await createNote(page)

  // Asignar un título único y dar tiempo al autosave (~800ms).
  const titleInput = page.getByTestId('note-title-input')
  await titleInput.click()
  await titleInput.fill(noteTitle)
  await page.waitForTimeout(2_000)

  // Buscar con la paleta Ctrl+K (Phase 20: el panel ya no tiene campo de búsqueda).
  await page.getByTestId('sidebar-search').click()
  await page.keyboard.type(noteTitle)
  await page.getByText(`Ver todos los resultados de «${noteTitle}»`).click()
  await expect(page.getByText(noteTitle).first()).toBeVisible({ timeout: 15_000 })
})
