# Changelog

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
