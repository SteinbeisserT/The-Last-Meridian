import { expect, test } from '@playwright/test';

test.describe('Zifferblatt-Menü, Taschenuhr-Pause & iPad Responsive', () => {
  test('Dial marks >= 56px without overlap in Portrait (768x1024) & Landscape (1024x768) and all 6 submenus work', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`PAGEERROR: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`CONSOLE: ${msg.text()}`);
    });
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Die Letzte Stunde von Meridian' })).toBeVisible();

    const checkNoOverlapAndMin56 = async () => {
      const boxes: Array<{ x: number; y: number; width: number; height: number }> = [];
      const buttons = page.locator('button[data-dial-mark="true"]');
      const count = await buttons.count();
      expect(count).toBe(6);
      for (let i = 0; i < count; i++) {
        const box = await buttons.nth(i).boundingBox();
        expect(box).not.toBeNull();
        expect(box!.height).toBeGreaterThanOrEqual(56);
        boxes.push(box!);
      }
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i];
          const b = boxes[j];
          const overlaps =
            a.x < b.x + b.width &&
            a.x + a.width > b.x &&
            a.y < b.y + b.height &&
            a.y + a.height > b.y;
          expect(overlaps).toBe(false);
        }
      }
    };

    // Landscape (1024x768)
    await checkNoOverlapAndMin56();

    // Portrait (768x1024) - iPad mini portrait
    await page.setViewportSize({ width: 768, height: 1024 });
    await checkNoOverlapAndMin56();

    // Open Enden-Galerie (4 Uhr)
    await page.getByRole('button', { name: /4 Uhr: Enden-Galerie/i }).click();
    expect(errors).toEqual([]);
    await expect(page.getByRole('heading', { name: 'Enden-Galerie' })).toBeVisible();
    await expect(page.getByText('SILHOUETTE 1')).toBeVisible();
    await page.getByRole('button', { name: 'Schließen', exact: true }).click();

    // Open Optionen (6 Uhr)
    await page.getByRole('button', { name: /6 Uhr: Optionen/i }).click();
    await expect(page.getByRole('heading', { name: /Optionen/i })).toBeVisible();
    await page.getByRole('button', { name: 'Schließen', exact: true }).click();

    // Open Spielstände (8 Uhr)
    await page.getByRole('button', { name: /8 Uhr: Spielstände/i }).click();
    await expect(page.getByRole('heading', { name: /Spielstände & Import/i })).toBeVisible();
    await page.getByRole('button', { name: 'Schließen', exact: true }).click();

    // Open Mitwirkende (10 Uhr)
    await page.getByRole('button', { name: /10 Uhr: Mitwirkende/i }).click();
    await expect(page.getByRole('heading', { name: /Mitwirkende & Lizenzen/i })).toBeVisible();
    await page.getByRole('button', { name: 'Schließen', exact: true }).click();

    // Tap Tick for controls explanation & toggle top-right Audio button
    await page.getByRole('button', { name: /Tick fragen: Steuerung erklären/i }).click();
    await expect(page.getByText('So bewegt sich Meridian')).toBeVisible();
    await page.getByRole('button', { name: 'Steuerungshinweis schließen' }).click();

    const audioBtn = page.getByRole('button', { name: 'Ton an' });
    await audioBtn.click();
    await expect(page.getByRole('button', { name: 'Stumm' })).toBeVisible();
  });

  test('Corrupted autosave shows gray Fortsetzen mark and opens recovery dialog', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      window.localStorage.setItem('meridian_save_v1_autosave', '{corrupted_payload');
    });
    await page.reload();

    const resumeBtn = page.getByRole('button', { name: /12 Uhr: Fortsetzen/i });
    await expect(resumeBtn).toContainText('Beschädigt');
    await resumeBtn.click();

    await expect(page.getByRole('heading', { name: 'Der Spielstand ist beschädigt' })).toBeVisible();
    await expect(page.getByText('JSON-Spielstand importieren')).toBeVisible();
  });

  test('Esc opens Pocket-Watch Pause menu during gameplay and returns cleanly to Zifferblatt-Menü', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.goto('/');

    await page.getByRole('button', { name: '2 Uhr: Neue Schleife' }).click();
    await page.getByRole('button', { name: 'Schleife 1 beginnen' }).click();

    // Advance straight through prologue using Skip Confirm
    await page.getByRole('button', { name: 'Tippen oder Taste drücken zum Starten' }).click();
    await page.getByRole('button', { name: 'Szene überspringen' }).click();
    await page.getByRole('button', { name: 'Szene wirklich überspringen?' }).click();
    await page.getByRole('button', { name: 'Szene überspringen' }).click();
    await page.getByRole('button', { name: 'Szene wirklich überspringen?' }).click();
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

    // Press Esc -> Pocket Watch Pause Menu
    await page.keyboard.press('Escape');
    await expect(page.getByText('Taschenuhr · Pause')).toBeVisible();
    await expect(page.getByRole('button', { name: '12 Uhr: Weiter' })).toBeVisible();

    // Resume via Weiter -> back in world
    await page.getByRole('button', { name: '12 Uhr: Weiter' }).click();
    await expect(page.getByText('Taschenuhr · Pause')).not.toBeVisible();

    // Re-open via Esc -> go to Hauptmenü
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: '10 Uhr: Hauptmenü' }).click();

    await expect(page.getByRole('heading', { name: 'Die Letzte Stunde von Meridian' })).toBeVisible();
    await expect(page.getByText('Tag 1, Akt 1').first()).toBeVisible();
    await expect(page.getByRole('progressbar', { name: /Erinnerung erhalten/i })).toBeVisible();

    // Resume back into world via 12 Uhr Fortsetzen
    await page.getByRole('button', { name: /12 Uhr: Fortsetzen/i }).click();
    await expect(page.getByText('06:00 Uhr')).toBeVisible();
  });
});
