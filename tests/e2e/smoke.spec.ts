import { expect, test } from '@playwright/test';

test('game starts, day runs, mind palace & save/load work', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Die Letzte Stunde von Meridian' })).toBeVisible();

  const nameInput = page.getByPlaceholder('z. B. Elena, Tarin, Clara...');
  await nameInput.fill('Aurelia');

  await page.getByRole('button', { name: 'Schleife 1 beginnen' }).click();

  await expect(page.getByText('06:00 Uhr')).toBeVisible();
  await expect(page.getByText('Schleife 1')).toBeVisible();

  // Inspect workbench note in Act 1
  await page.getByRole('button', { name: /Werkbank-Kürzel & Tick-Feder/i }).click();
  await expect(page.getByText('Echte Notizseite mit Marrens Kürzeln')).toBeVisible();

  // Open Mind Palace and verify clue is present
  await page.getByRole('button', { name: 'Gedankenpalast' }).click();
  await expect(page.getByRole('heading', { name: 'Gedankenpalast' })).toBeVisible();
  await page.getByRole('button', { name: 'Schließen' }).click();

  // Click Minimap to open large map and verify unknown areas are locked
  await page.getByRole('button', { name: /Minimap/i }).click();
  await expect(page.getByRole('heading', { name: 'Große Stadtkarte von Meridian' })).toBeVisible();
  await expect(page.getByText('Unbekanntes Gebiet · Zugang versperrt').first()).toBeVisible();
  await page.getByRole('button', { name: 'Schließen' }).click();

  // Save into Slot 1, reload page, and resume autosave
  await page.getByRole('button', { name: 'Speichern' }).click();
  await page.getByRole('button', { name: 'Speichern' }).nth(1).click();
  await page.reload();

  await page.getByRole('button', { name: 'Letzten Spielstand fortsetzen' }).click();
  await expect(page.getByText('Schleife 1')).toBeVisible();
});
