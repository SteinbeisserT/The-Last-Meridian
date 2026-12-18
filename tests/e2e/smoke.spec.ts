import { expect, test } from '@playwright/test';

test('playable prologue P0-P4, cutscenes, mind palace, map lock, and save/load work', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Die Letzte Stunde von Meridian' })).toBeVisible();

  await page.getByRole('button', { name: '2 Uhr: Neue Schleife' }).click();
  const nameInput = page.getByPlaceholder('z. B. Elena, Tarin, Clara...');
  await nameInput.fill('Aurelia');

  await page.getByRole('button', { name: 'Schleife 1 beginnen' }).click();

  // P0: Tap to begin
  await expect(page.getByRole('button', { name: 'Tippen oder Taste drücken zum Starten' })).toBeVisible();
  await page.getByRole('button', { name: 'Tippen oder Taste drücken zum Starten' }).click();

  // P1 -> Skip with confirm -> P2
  await expect(page.getByText('Das Weißmeer')).toBeVisible();
  await page.getByRole('button', { name: 'Szene überspringen' }).click();
  await page.getByRole('button', { name: 'Szene wirklich überspringen?' }).click();

  // P2 -> Skip with confirm -> P3
  await expect(page.getByText('Drei Jahre zuvor: Die Messuhr')).toBeVisible();
  await page.getByRole('button', { name: 'Szene überspringen' }).click();
  await page.getByRole('button', { name: 'Szene wirklich überspringen?' }).click();

  // P3 -> Skip with confirm -> P4
  await expect(page.getByText('Gestern Abend', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Szene überspringen' }).click();
  await page.getByRole('button', { name: 'Szene wirklich überspringen?' }).click();

  // P4: Wind Tick, Read note, Combine F001 + F002 -> S00, Exit to Marktplatz der Räder
  await expect(page.getByText('1. Tick am Bettpfosten aufziehen')).toBeVisible();
  await page.getByRole('button', { name: /Schlüssel drehen/i }).click();

  await expect(page.getByText('2. Zettel ohne Unterschrift lesen')).toBeVisible();
  await page.getByRole('button', { name: /Botschaft einstecken/i }).click();

  await expect(page.getByText('3. Erste Gewissheit im Gedankenpalast (QP02)')).toBeVisible();
  await page.getByRole('button', { name: /Gedankenpalast öffnen/i }).click();
  await expect(page.getByRole('heading', { name: 'Gedankenpalast' })).toBeVisible();
  await expect(page.getByText('Warum bin ich gegangen?')).toBeVisible();

  await page
    .locator('article', { hasText: 'Atelier „Zur Letzten Stunde“ & Der Wandtresor' })
    .getByRole('button', { name: 'Wählen' })
    .click();
  await page
    .locator('article', { hasText: 'Der 18:00-Schlag des Chronarchen' })
    .getByRole('button', { name: 'Wählen' })
    .click();
  await page.getByRole('button', { name: 'Ausgewählte verknüpfen' }).click();
  await expect(page.getByText(/Neue Schlussfolgerung/i)).toBeVisible();
  await page.getByRole('button', { name: 'Schließen', exact: true }).click();

  await expect(page.getByText('4. Führungsmodus wählen & Tür öffnen (QP03)')).toBeVisible();
  await page.getByRole('button', { name: /Ateliertür öffnen/i }).click();

  await expect(page.getByText('06:00 Uhr')).toBeVisible();
  await expect(page.getByText('Schleife 1')).toBeVisible();

  // Inspect fountain clue on Zahnradplatz
  await page.getByRole('button', { name: /Jubiläums-Anschlag am Brunnen/i }).click();
  await expect(page.getByText(/Jubiläums-Anschlag am Brunnen/i).first()).toBeVisible();

  // Click Minimap to open large map and verify unknown areas are locked
  await page.getByRole('button', { name: /Minimap/i }).click();
  await expect(page.getByRole('heading', { name: 'Große Stadtkarte von Meridian' })).toBeVisible();
  await expect(page.getByText('Unbekanntes Gebiet · Zugang versperrt').first()).toBeVisible();
  await page.getByRole('button', { name: 'Schließen', exact: true }).click();

  // Open 5-Tab Journal & Tick Hint
  await page.getByRole('button', { name: 'Journal' }).click();
  await expect(page.getByRole('heading', { name: 'Journal' })).toBeVisible();
  await page.getByRole('button', { name: 'Schließen', exact: true }).click();

  // Save into Slot 1, reload page, and resume autosave
  await page.getByRole('button', { name: 'Speichern' }).click();
  await page.getByRole('button', { name: 'Speichern' }).nth(1).click();
  await page.reload();

  await page.getByRole('button', { name: /12 Uhr: Fortsetzen/i }).click();
  await expect(page.getByText('Schleife 1')).toBeVisible();
});
