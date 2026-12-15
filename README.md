# Die Letzte Stunde von Meridian

Ein atmosphärisches **3D-Zeitschleifen-Detektiv-Adventure** in einer schwebenden Uhrwerkstadt. Entwickelt im begehbaren *Uhrwerk-Diorama*-Stil mit Three.js für den direkten Betrieb im Browser und auf GitHub Pages (ohne Server-Backend).

## Spielprinzip

- **Begehbare 3D-Uhrwerkstadt:** Du läufst frei zu Fuß durch 5 Bezirke, stehst deinen Gesprächspartnern gegenüber, belauschst Flüstern aus der Distanz (`[L]`), verfolgst Verdächtige (`[F]`) und siehst den gewaltigen Chronarchen am Himmel schwingen.
- **Tagesschleife (06:00–18:00):** Ca. 15 Minuten Echtzeit pro Tag (konfigurierbar, pausierbar). Um Punkt 18:00 Uhr schlägt der Chronarch zwölfmal, Meridian stürzt in den Nebel und der Tag beginnt von vorn.
- **NPC-Tagesabläufe:** 16 benannte Figuren laufen ihre Zeitpläne real über NavMesh-Pfade durch die Gassen ab – inklusive Fahrplan-Tafel im Journal.
- **Gedankenpalast:** Hinweise auf einem visuellen Verknüpfungs-Board per Drag & Drop (oder Klick/Tastatur) zu neuen Schlussfolgerungen verbinden.
- **Erinnerungsverlust & Verankern:** Nicht verankerte Hinweise verblassen nach einigen Schleifen. Mit begrenzten Anker-Ladungen pro Schleife lassen sich Schlüsselfakten dauerhaft sichern.
- **5 erreichbare Enden:** Vom Bruch der Schleife über Gideons ewiges Gefängnis bis hin zum geheimen dritten Ausweg (*Die Offene Hemmung*), der vollständiges Wissen und vereintes Vertrauen erfordert.

## Verwendete Versionen & Tech-Stack (Stand Dezember 2026)

- **Three.js:** `0.187.0` (`@types/three` `0.187.0`) – Prozedurales 3D-Uhrwerk-Diorama, Marionetten, Chronarch, dynamische Tageslichtstimmung
- **Rapier WASM:** `@dimforge/rapier3d-compat` `0.21.0` – `KinematicCharacterController` & statische Kollider
- **three-pathfinding:** `1.3.0` – NavMesh-Wegfindung für NPC-Tagesabläufe
- **postprocessing:** `6.39.6` – Bloom, God Rays am Chronarchen, Diorama-Tiefenschärfe, Filmkorn, Vignette, ACES Tone Mapping
- **Preact:** `11.3.0` mit `@preact/preset-vite` `2.10.6` – DOM-UI-Layer für Dialoge, Gedankenpalast, Journal, Karte & Optionen
- **Zod:** `4.6.7` – Schema-Validierung aller JSON-Spieldaten und versionierten Spielstände
- **Tailwind CSS:** `4.3.3` (`@tailwindcss/vite`)
- **TypeScript:** `7.0.2` (Strict Mode)
- **Qualitätssicherung:** `eslint` `10.17.0`, `prettier` `3.10.3`, `vitest` `5.1.2`, `@playwright/test` `1.66.0`

## Lokal starten, testen & bauen

```bash
# Abhängigkeiten installieren
npm install

# Entwicklungsserver starten (http://localhost:3000)
npm run dev

# Typprüfung & ESLint
npm run lint

# Unit-Tests (Zeitpläne, Wissens-Gating, Gedankenpalast, Speichermigrationen, 3D-Welt-Layout)
npm test

# Produktions-Build erstellen (Ausgabe in ./dist)
npm run build

# End-to-End Smoke-Test (erfordert installierte Playwright-Browser)
npx playwright install chromium
npm run test:e2e
```

## Deployment auf GitHub Pages

1. Repository auf GitHub pushen (`main`-Branch).
2. In den Repository-Einstellungen unter **Settings → Pages → Build and deployment → Source** die Option **GitHub Actions** auswählen.
3. Der Workflow `.github/workflows/deploy.yml` führt automatisch `npm ci` → `npm run lint` → `npm test` → `npm run build` (mit korrektem `VITE_BASE_PATH=/<repo-name>/`) aus und veröffentlicht `dist/` auf GitHub Pages.

## Steuerung (Desktop, Touch & iPad)

### Desktop (Maus & Tastatur)
- `WASD` / `Pfeiltasten` (+ `Shift` zum Rennen) oder **Linksklick auf den Boden**: Zu Fuß durch Meridian gehen
- **Maus ziehen** & **Mausrad**: Kamera um die Figur schwenken und zoomen
- `E` oder **Klick auf Figur / Spur / Tor**: Sprechen, Untersuchen oder Bezirksübergang betreten
- `L`: Nahes Gespräch belauschen
- `F`: Person markieren und verfolgen
- `G`: Gedankenpalast öffnen / schließen · `K`: Stadtkarte · `J`: Journal & Fahrplan-Tafel
- `Leertaste`: Spielzeit pausieren / fortsetzen · `Esc`: Dialog, Fenster oder Zen-Modus schließen

### Touch & iPadOS
- **Linker Daumen (Virtueller Stick)**: Analoges Gehen relativ zur Kamera (äußerer Rand = Rennen); in den Optionen auf *Automatisch / Immer / Aus* stellbar
- **1 Finger Ziehen / 2 Finger Pinch**: Kamera schwenken und stufenlos zoomen
- **1 Finger Tippen**: Direkt zu Orten, Personen, Spuren oder Bezirksübergängen laufen und interagieren
- **Rechter Daumen**: Kontext-Buttons (`44+ px`) für Sprechen, Belauschen und Verfolgen sowie Drag & Drop im Gedankenpalast
- **Vollbild / Kino-Modus**: Native `Fullscreen API` am Desktop bzw. randloser Zen-Modus im iPadOS-Safari (Tipp: über *„Teilen → Zum Home-Bildschirm“* als Web-App nutzbar)

## Weiterführende Dokumentation

- `docs/story-bible.md`: Vollständige Story-Bibel, Figuren, Zeitpläne, Faktengraph und alle 5 Enden
- `docs/SPEC-TOUCH.md`: Spezifikation für Touch-Steuerung, Vollbild/Zen-Modus, iPad-Layout und Mobile-Performance
- `docs/decisions.md`: Architekturentscheidungen (inkl. 3D-Umstellung und Touch/iPad-Layer)
- `CHANGELOG.md`: Meilenstein-Fortschritt
- `CREDITS.md`: Lizenzübersicht aller prozeduralen Assets und Bibliotheken

