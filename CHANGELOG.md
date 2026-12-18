# Changelog

## [2.2.0-M2 bis M5] – Spielbarer Prolog, 3D-Markierungen, Gewissens-Epiloge & Quest-Bots (`Q-M2`–`Q-M5`)
- **Cutscene-System & Spielbarer Prolog (`Q-M2`, `src/core/cutscene/`, `src/ui/PrologueOverlay.tsx`, `RecapModal.tsx`)**: Datengetriebene Kamera-Skripte (`prologue_p1..p3`, `catastrophe_1800`) mit Lerp/Orbit-Fahrten, 18:00-Weißblende, Rückblende Jahr 211 in T09 (3 Inspektionen + Haltungswahl, Kontrollpunkt 1), Ticks Aufzieh-Interaktion am Bettpfosten (`F001`, `F002`, `S00`) und dem „Was bisher geschah“-Rückblick beim Fortsetzen nach einer Schleife.
- **3D-Weltmarkierungen, 12 Kreide-Uhren & Auto-Walk (`Q-M3`, `src/world/markers/`, `src/data/chalkMarks.ts`)**: Eigenes `WorldMarkersSystem` für goldene NPC-Quest-Ringe, 12 auffindbare Kreide-Uhren der Früheren (`QG03` + Zusatzbelohnung im Archiv `dlg_fruehere`) über alle fünf Bezirke, Ticks vorfliegenden Messingspatz sowie laufzeitgestützten Auto-Walk (inkl. Seilbahn/Aufzug-Übergängen) und Zeit-Chips in der Stadtkarte.
- **Akte 2–5, Gewissensfragen & Personalisierte Epiloge (`Q-M4`, `dialogs_part1/2.json`, `store.ts`, `EndingModal.tsx`)**: Ausgebaute moralische Abzweigungen (`QM01`–`QM06`: Fenn-Beistand, Seraphine-Diskretion vs. Erpressung, Pells verpfändete Phiolen, Fenwicks Entlastung, Kutterwahl, Vespers Urteil) mit eigener Auswertung unter „Spuren deines Gewissens“ im Enddialog.
- **Headless Quest-Bots & Erweiterte E2E-Suite (`Q-M5`, `tools/quest-bot/`, `tests/unit/questBot.test.ts`, `tests/e2e/questFlow.spec.ts`)**: Drei reine Node-Bots (*OptimalBot* beweist alle 6 Enden und `PT01–PT07`; *HintBot* erreicht das Wahre Ende rein über `getNextSteps` & Tick-Hinweise; *ForgetfulBot* beweist Soft-Lock-Freiheit trotz Gedächtnisverlust) sowie Desktop- & iPad-Touch-E2E-Tests (`>= 48 px` Ziele & Wischgesten).
- **Kanon- & Planer-Feinschliff**: Prologsätze (`QP01–03`) bleiben nach Abschluss über Schleifen hinweg gelöst; `give`-Ziele (`PT06`/`PT07`/`QH505`) prüfen je Schleife echte Laufzeit-Flags statt vererbter Erinnerungsfakten; der Planer löst aktuelle NPC-Aufenthaltsorte dynamisch aus dem Zeitplan auf.

---

## [2.2.0-M1] – 5-Reiter-Journal, Tagesplan & Tick-Hinweise (`Q-M1`)
- **Neues 5-Reiter-Journal (`src/ui/journal/`)**: Touch-wischbare und tastaturbedienbare (`1–5`, Pfeiltasten, `>= 48 px` Ziele) Reiter *Faden* (Akt-Leitfrage, 5-Segment-Zifferblatt, Uhrmacher-Karten), *Spuren* („Heute möglich“ zuerst, Lücken-Hinweise bei verblasstem Wissen), *Heute* (vereinheitlichter 06:00–18:00 Tagesplan + Perfekter-Tag-Fahrplan-Tafel mit Laufzeit-Aufbruchwarnungen), *Menschen* (20 Figuren mit Vertrauen `0–5`, `QV`-Frage & „Wen brauche ich heute?“) und *Enden* (6 spoilerfreie Silhouetten).
- **Tick-Hinweissystem & Führungsmodi (`src/ui/TickHintWidget.tsx`, `SettingsModal.tsx`)**: Taste `[H]` oder Tippen auf Tick durchläuft Stufen 1–3 mit Pfeifen-Untertiteln; auswählbare Modi *Entdecker*, *Standard* und *Geführt*, Morgenvorschlag um 06:00 sowie Erinnerungen 5 Minuten vor geplanten Aufbrüchen.
- **Bidirektionaler Gedankenpalast (`src/ui/MindPalaceModal.tsx`)**: Klickbare „Hängt an Quest…“-Marken je Karte, Rücksprung per „Im Palast zeigen“ und Geisterkarte `F060` („Warum bin ich gegangen?“).

---

## [2.2.0-M0] – Quest-Datenmodell, Engine & Laufzeitmatrix (`Q-M0`)
- **Reine Quest-Engine (`src/core/quests/`)**: Zod-Schemata, Event-Bus (`worldEventBus`), Zustandslose Projektion `deriveQuestState`, Erklärungen (`explainQuest`), Tick-Hinweise 1–3, Rückwärtsverkettungs-Planer (`planner.ts`) mit 3D-Laufzeitmatrix (`travelMatrix.ts`) aus `layout.json`.
- **Vollständiger Quest-Katalog (`src/data/quests/`)**: 93 validierte Quests über Prolog (`QP01–03`), Hauptfaden (`QH101–505`), Perfekter Tag (`PT01–07`), optionale Spuren (`QS01–06`), 18 wiederkehrende Krisen (`QK01–18`), 19 Vertrauensgeschichten (`QV_*`), Gewissensfragen (`QM01–06`), Geheimnisse (`QG01–05`) und 6 spoilerarme Endpfade (`QE01–06`).
- **Kanon-Ergänzungen & Zirkel-Check**: Tutorial-Deduktion `S00` (`F001 + F002 -> F156`), Lenores Messingfeder (`F157`), sekundäre Belauschen-Quellen (`eavesdropRewards.json`), `spoiler_guard.json` sowie topologische Zirkel-, Zwei-Wege-, Krisen-Zeitfenster- und Fairness-Prüfung in `scripts/checkStoryConsistency.ts`.

---

## [2.1.0] – Touch-Steuerung, Vollbild & iPad-Tauglichkeit

### Multi-Touch, Virtueller Joystick & Gedankenpalast
- **Multi-Touch-3D-Kamera (`render/dioramaRenderer.ts`, `render/MeridianCanvas.tsx`)**: 1-Finger-Orbit, 1-Finger-Tap zum Hinlaufen/Interagieren und 2-Finger-Pinch-to-Zoom ohne ungewolltes Seitenscrollen (`touch-action: none`).
- **Ergonomischer Thumbstick (`ui/VirtualJoystick.tsx`)**: Analoge Steuerung unten links mit `setPointerCapture` und automatischem Laufen am äußeren Rand (`> 85 %`), kombinierbar mit `44+ px` Daumen-Aktionsbuttons rechts.
- **Touch-Drag im Gedankenpalast (`ui/MindPalaceModal.tsx`)**: Flüssiges Finger-Verschieben von Hinweiskarten per Pointer Capture und `touch-action: none`.

### Vollbild, iPad-Viewport, Lebenszyklus & Mobile-Performance
- **Vollbild & iPadOS-Zen-Modus (`systems/fullscreen.ts`, `ui/HudBar.tsx`)**: Native Fullscreen API mit automatischem Kino-/Zen-Fallback in iPad-Safari-Tabs inkl. Home-Bildschirm-Hinweis.
- **Safe-Areas & `100dvh`**: `viewport-fit=cover`, `env(safe-area-inset-*)`, `overscroll-behavior: none` und `dvh`-Modals verhindern abgeschnittene Bedienelemente bei eingeblendeten Safari-Leisten.
- **Auto-Pause & WebAudio-Resumption**: `visibilitychange` und `pagehide` pausieren Uhr sowie WebGL-Loop und sichern den `autosave`; `pointerdown` weckt unterbrochene iOS-AudioContexts wieder auf.
- **Adaptive Grafik-Stufen (`SettingsModal.tsx`)**: `Automatisch`, `Hoch` und `Energiesparen` mit Mobile-DPR-Begrenzung (`<= 1.5`) und adaptiver Frame-Budget-Überwachung.

---

## [2.0.0] – 3D-Uhrwerk-Diorama (Three.js + Rapier + NavMesh)

### 3D-Darstellung, Physik & Post-Processing
- Phaser-2D-Bühne vollständig durch **Three.js 0.187.0** ersetzt (`render/dioramaRenderer.ts`, `render/MeridianCanvas.tsx`).
- Prozedurale Textur- und Geometrie-Generatoren (`procgen/textures.ts`, `procgen/architecture.ts`, `procgen/marionette.ts`) für ein handgemachtes **Uhrwerk-Diorama**: gestufte Toon-Schattierung, Papierkorn-Anmutung, `BackSide`-Umrisslinien, schwingender Himmels-Chronarch und artikulierte Marionetten mit Messing-Gelenken für alle 16 benannten NPCs.
- **Rapier WASM** (`@dimforge/rapier3d-compat` 0.21.0) für den Charakter-Controller und statische Gebäudekollisionen (`world/physicsWorld.ts`).
- **three-pathfinding** (`1.3.0`) mit prozeduralem NavMesh pro Bezirk (`world/navSystem.ts`, `actors/npcAgent.ts`): NPCs laufen ihre Zeitpläne real durch die Stadt ab.
- **postprocessing** (`6.39.6`) für Bloom, God Rays am Chronarchen, Tiefenschärfe, Papier-/Filmkorn, Vignette und ACES Tone Mapping inkl. automatischem Software-WebGL-Fallback.

### Interaktion & UI-Feinschliff
- Dritte-Person-Steuerung (`WASD`/Pfeile, `Shift` Rennen, Klick-zu-Gehen, Kamera-Schwenk & Zoom, Touch-Steuerkreuz).
- Näherungs-Interaktionen in der 3D-Welt: `[E]` Sprechen/Untersuchen/Bezirksübergang, `[L]` Belauschen, `[F]` Verfolgen.
- Neue **Fahrplan-Tafel** im Detektiv-Journal zum Nachverfolgen aktiver NPC-Standorte.
- `backdrop-blur` über dem WebGL-Canvas zugunsten klarer, kontraststarker Oberflächen entfernt.

---

## [1.0.0] – Meilensteine M0 bis M5 abgeschlossen

### M0 – Fundament
- Repository-Struktur (`core/`, `systems/`, `ui/`, `data/`, `docs/`) angelegt.
- TypeScript Strict Mode, ESLint Flat Config, Prettier, Vitest, Playwright und GitHub-Pages-Workflow (`.github/workflows/deploy.yml`) eingerichtet.

### M1–M5 – Kernmechaniken, Story & Tests
- Zeitsystem (06:00–18:00), NPC-Zeitpläne, Dialoggraph-DSL, Gedankenpalast (Drag & Drop), Erinnerungsverlust & Verankern, persistentes Vertrauen, 5 Bezirke, 16 NPCs, 5 erreichbare Enden, versionierte Speicherslots und Web Audio Synthesizer.
