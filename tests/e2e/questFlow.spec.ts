import { expect, test } from '@playwright/test';

test.describe('Quest Flow, 5-Tab Journal, Tick Hints & iPad Touch (Q-M5)', () => {
  test('Desktop: mid-prologue checkpoint resume, 5-tab Journal, Tagesplan & Tick 1-3 Auto-Walk', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    await page.getByRole('button', { name: '2 Uhr: Neue Schleife' }).click();
    await page.getByPlaceholder('z. B. Elena, Tarin, Clara...').fill('Aurelia');
    await page.getByRole('button', { name: 'Schleife 1 beginnen' }).click();

    // P0 -> tap start -> P1 -> skip -> P2
    await page.getByRole('button', { name: 'Tippen oder Taste drücken zum Starten' }).click();
    await page.getByRole('button', { name: 'Szene überspringen' }).click();
    await page.getByRole('button', { name: 'Szene wirklich überspringen?' }).click();

    // P2: Inspect 3 objects in Year-211 Kielkammer & choose conscience option
    await expect(page.getByText('Drei Jahre zuvor: Die Messuhr')).toBeVisible();
    await page.getByRole('button', { name: /Das Siebte Glied/i }).click({ timeout: 25_000 });
    await page.getByRole('button', { name: /Die verbolzte Halterung/i }).click();
    await page.getByRole('button', { name: /Marrens Messuhr/i }).click();
    await page.getByRole('button', { name: 'Vesper antworten' }).click();
    await page
      .getByRole('button', { name: /„Ich habe sauber gemessen, Anselm\./i })
      .click();
    await expect(page.getByText('Gestern Abend', { exact: true })).toBeVisible({ timeout: 20_000 });

    // Reload mid-prologue and verify checkpoint resumes right at P3
    await page.reload();
    await page.getByRole('button', { name: /12 Uhr: Fortsetzen/i }).click();
    await expect(page.getByText('Gestern Abend', { exact: true })).toBeVisible();

    // Skip P3 -> P4 -> finish prologue
    await page.getByRole('button', { name: 'Szene überspringen' }).click();
    await page.getByRole('button', { name: 'Szene wirklich überspringen?' }).click();

    await page.getByRole('button', { name: /Schlüssel drehen/i }).click();
    await page.getByRole('button', { name: /Botschaft einstecken/i }).click();
    await page.getByRole('button', { name: /Gedankenpalast öffnen/i }).click();
    await page
      .locator('article', { hasText: 'Atelier „Zur Letzten Stunde“ & Der Wandtresor' })
      .getByRole('button', { name: 'Wählen' })
      .click();
    await page
      .locator('article', { hasText: 'Der 18:00-Schlag des Chronarchen' })
      .getByRole('button', { name: 'Wählen' })
      .click();
    await page.getByRole('button', { name: 'Ausgewählte verknüpfen' }).click();
    await page.getByRole('button', { name: 'Schließen', exact: true }).click();
    await page.getByRole('button', { name: /Ateliertür öffnen/i }).click();

    await expect(page.getByText('06:00 Uhr')).toBeVisible();

    // Tick Hint Levels 1 -> 2 -> 3 & Auto-Walk button
    await page.getByRole('button', { name: /Tick fragen \[H\]/i }).click();
    await expect(page.getByText(/Stufe 1\/3/i)).toBeVisible();
    await page.getByRole('button', { name: /Tiefer fragen \(2\/3\)/i }).click();
    await expect(page.getByText(/Stufe 2\/3/i)).toBeVisible();
    await page.getByRole('button', { name: /Tiefer fragen \(3\/3\)/i }).click();
    await expect(page.getByText(/Stufe 3\/3/i)).toBeVisible();
    await page.getByRole('button', { name: /Hingehen \(/i }).click();
    await expect(page.getByText(/Tick weist den Weg/i)).toBeVisible();

    // Open 5-Tab Journal & navigate all tabs
    await page.getByRole('button', { name: 'Journal' }).click();
    await expect(page.getByRole('heading', { name: 'Journal' })).toBeVisible();
    await expect(page.getByText(/Aktuelle Leitfrage · Akt 1 von 5/i)).toBeVisible();

    await page.getByRole('tab', { name: /Spuren/i }).click();
    await expect(page.getByText(/Wiederholt sich derselbe Morgen\?/i)).toBeVisible();

    await page.getByRole('tab', { name: /Heute/i }).click();
    const vorhabenInput = page.locator('#plan-title');
    await vorhabenInput.fill('Mit Brun in Schmiede reden');
    await page.getByRole('button', { name: 'Merken' }).click();
    await expect(page.getByText('Mit Brun in Schmiede reden')).toBeVisible();
    await page
      .locator('article', { hasText: 'Mit Brun in Schmiede reden' })
      .getByRole('button', { name: 'Entfernen' })
      .click();
    await expect(page.getByText('Mit Brun in Schmiede reden')).not.toBeVisible();

    await page.getByRole('button', { name: /Fahrplan-Tafel · Perfekter Tag/i }).click();
    await expect(
      page.getByText(/Der Perfekte Tag verbindet sieben genaue Termine bis 17:58 Uhr/i),
    ).toBeVisible();

    await page.getByRole('tab', { name: /Menschen/i }).click();
    await expect(page.getByText(/Brunhild „Brun“ Kessel/i)).toBeVisible();

    await page.getByRole('tab', { name: /Enden/i }).click();
    await expect(page.getByText(/Sechs mögliche Antworten auf Meridian/i)).toBeVisible();

    await page.getByRole('button', { name: 'Schließen', exact: true }).click();
  });

  test('iPad Touch (1024x768): >= 48px touch targets and swipeable 5-tab Journal', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 1024, height: 768 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();
    await page.goto('/');

    await page.getByRole('button', { name: '2 Uhr: Neue Schleife' }).tap();
    await page.getByPlaceholder('z. B. Elena, Tarin, Clara...').fill('Aurelia');
    await page.getByRole('button', { name: 'Schleife 1 beginnen' }).tap();
    await page.getByRole('button', { name: 'Tippen oder Taste drücken zum Starten' }).tap();

    // P1 -> P2 -> P3 -> P4 cleanly via skip confirmations
    await expect(page.getByText('Das Weißmeer')).toBeVisible();
    await page.getByRole('button', { name: 'Szene überspringen' }).tap();
    await page.getByRole('button', { name: 'Szene wirklich überspringen?' }).tap();

    await expect(page.getByText('Drei Jahre zuvor: Die Messuhr')).toBeVisible();
    await page.getByRole('button', { name: 'Szene überspringen' }).tap();
    await page.getByRole('button', { name: 'Szene wirklich überspringen?' }).tap();

    await expect(page.getByText('Gestern Abend', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Szene überspringen' }).tap();
    await page.getByRole('button', { name: 'Szene wirklich überspringen?' }).tap();

    await page.getByRole('button', { name: /Schlüssel drehen/i }).tap();
    await page.getByRole('button', { name: /Botschaft einstecken/i }).tap();
    await page.getByRole('button', { name: /Gedankenpalast öffnen/i }).tap();
    await page
      .locator('article', { hasText: 'Atelier „Zur Letzten Stunde“ & Der Wandtresor' })
      .getByRole('button', { name: 'Wählen' })
      .tap();
    await page
      .locator('article', { hasText: 'Der 18:00-Schlag des Chronarchen' })
      .getByRole('button', { name: 'Wählen' })
      .tap();
    await page.getByRole('button', { name: 'Ausgewählte verknüpfen' }).tap();
    await page.getByRole('button', { name: 'Schließen', exact: true }).tap();
    await page.getByRole('button', { name: /Ateliertür öffnen/i }).tap();

    // Verify Tick hint button is >= 48px high on touch viewport
    const tickBtn = page.getByRole('button', { name: /Tick fragen \[H\]/i });
    const tickBox = await tickBtn.boundingBox();
    expect(tickBox?.height ?? 0).toBeGreaterThanOrEqual(48);

    // Open Journal and verify tab hitboxes >= 48px
    await page.getByRole('button', { name: 'Journal' }).tap();
    const spurenTab = page.getByRole('tab', { name: /Spuren/i });
    const spurenBox = await spurenTab.boundingBox();
    expect(spurenBox?.height ?? 0).toBeGreaterThanOrEqual(48);

    // Tap Spuren, then verify tab selection switches and swipe right->left advances to Heute
    await spurenTab.tap();
    await expect(spurenTab).toHaveAttribute('aria-selected', 'true');

    const panel = page.getByRole('tabpanel');
    const panelBox = await panel.boundingBox();
    if (panelBox) {
      const y = panelBox.y + 80;
      await panel.dispatchEvent('pointerdown', {
        bubbles: true,
        pointerId: 1,
        clientX: panelBox.x + 500,
        clientY: y,
      });
      await panel.dispatchEvent('pointerup', {
        bubbles: true,
        pointerId: 1,
        clientX: panelBox.x + 250,
        clientY: y,
      });
    }
    await expect(page.getByRole('tab', { name: /Heute/i })).toHaveAttribute('aria-selected', 'true');

    await context.close();
  });
});
