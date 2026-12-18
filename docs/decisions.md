# Architekturentscheidungen – Die Letzte Stunde von Meridian

## 1. UI-Layer: Preact 11 über 3D-Canvas
- **Entscheidung**: Nutzung von `preact` (11.3.0) mit `@preact/preset-vite` für das DOM-UI-Overlay (Dialoge, Gedankenpalast, Journal & Fahrplan-Tafel, Stadtkarte, Näherungs-HUD, Menüs).
- **Begründung**: Minimaler Runtime-Overhead (~4 KB gzipped) neben Three.js und Rapier, scharfe Typografie, Barrierefreiheit und Drag & Drop im Gedankenpalast. Bewusst kein CSS `backdrop-blur` über dem WebGL-Canvas zur Vermeidung von Compositing-Artefakten.

## 2. 3D-Engine: Three.js (0.187.0) im Stil „Uhrwerk-Diorama“
- **Entscheidung**: Ablösung von Phaser 4 durch Three.js (0.187.0) mit prozedural erzeugter Geometrie (`procgen/architecture.ts`, `procgen/marionette.ts`) und Canvas-Texturen (`procgen/textures.ts`).
- **Begründung**: Meridian wird als begehbares 3D-Uhrwerk-Diorama dargestellt: `MeshToonMaterial` mit gestufter 3-Ton-Schattierung, Papierkorn-Textur, `BackSide`-Umrisslinien und artikulierten Marionetten mit sichtbaren Messing-Gelenken. Der gigantische Chronarch schwingt am Himmel, synchron zur 06:00–18:00-Tageszeit.

## 3. Physik & Kollision: Rapier WASM (`@dimforge/rapier3d-compat` 0.21.0)
- **Entscheidung**: Nutzung der `compat`-Variante von Rapier (eingebettetes Base64-WASM) ausschließlich für den `KinematicCharacterController` der Spielfigur sowie statische Quader-Kollider (Inselrand, Gebäude, Bänke).
- **Begründung**: Die `compat`-Variante umgeht `.wasm`-MIME- und Pfadprobleme auf statischem GitHub-Pages-Hosting zuverlässig. Bewusst keine unnötigen Starrkörper-Physikspielereien.

## 4. NPC-Navigation: `three-pathfinding` (1.3.0) + Lokale Ausweichsteuerung
- **Entscheidung**: Prozedural generiertes Begehbarkeits-NavMesh pro Bezirk (`buildDistrictNavGeometry` in `world/worldLayout.ts`) mit `three-pathfinding` und einfacher Abstands-Ausweichsteuerung zwischen Agenten.
- **Begründung**: Schlanker und deterministischer für schwebende Diorama-Plattformen als schwere C++-WASM-Portierungen (`recast-navigation`), ohne zusätzlichen WASM-Download. NPCs laufen ihre kanonischen JSON-Zeitpläne real zwischen Plätzen, Werkbänken und Bänken ab.

## 5. Post-Processing & Software-WebGL-Fallback (`postprocessing` 6.39.6)
- **Entscheidung**: `EffectComposer` mit `BloomEffect`, `GodRaysEffect` (ausgehend vom Chronarch-Kern), `DepthOfFieldEffect` (Diorama-Tiefenschärfe), `NoiseEffect` (dezentes Papier-/Filmkorn), `VignetteEffect` und `ToneMappingEffect` (ACES Filmic). Automatische Erkennung von Software-Renderern (z. B. SwiftShader/llvmpipe) mit Rückfall auf direktes Rendering und gedrosselter Frame-Taktung.
- **Begründung**: Volle visuelle Atmosphäre auf GPUs bei gleichzeitig stabiler Bedienbarkeit in Headless-Browsern und älteren Geräten.

## 6. Strikte Schichttrennung (`core/` & `systems/` ⇄ `world/` & `render/`)
- **Entscheidung**: `core/`, `systems/` und `data/` importieren keinerlei Three.js-, Rapier- oder Postprocessing-Module. Der 3D-Layer liest Zustand und abonniert Ereignisse aus `gameStore`.
- **Begründung**: Alle Unit-Tests für Zeit, Wissens-Gating, Gedankenpalast, NPC-Zeitpläne und Speichermigrationen laufen weiterhin blitzschnell in Node/Vitest ohne WebGL-Kontext.

## 7. Grafik, Audio & Deployment
- **Grafik & Audio**: 100 % prozedural in TypeScript/Canvas/Web Audio API erzeugt; keine externen Bild-, Modell- oder Audio-URLs.
- **Deployment**: GitHub Pages ohne Backend (`VITE_BASE_PATH`), versioniertes `localStorage` + JSON-Export/Import.

## 8. Touch-Steuerung, Vollbild & iPad-Tauglichkeit (`docs/SPEC-TOUCH.md`)
- **Multi-Touch-Eingabe**: `MeridianCanvas` und `dioramaRenderer` verfolgen aktive Pointer per `Map<number, {x, y}>` mit `touch-action: none`: 1-Finger-Ziehen schwenkt die Kamera, 1-Finger-Tap (`< 9 px`) löst Raycasting (Gehen / Interagieren) aus, 2-Finger-Pinch zoomt stufenlos (`7.5 m`–`24 m`). Der ergonomische `VirtualJoystick` unten links nutzt `setPointerCapture` und aktiviert ab `> 85 %` Ausschlag automatisch zügiges Laufen.
- **Vollbild & iPadOS-Zen-Modus**: `systems/fullscreen.ts` kombiniert `requestFullscreen` / `webkitRequestFullscreen` mit einem automatischen Kino-/Zen-Modus für iPadOS-Safari-Tabs, die natives Fullscreen verweigern. Über `100dvh`, `viewport-fit=cover` und `env(safe-area-inset-*)` bleiben alle Bedienelemente und Modals auf iPads (inkl. Split View) vollständig erreichbar.
- **Lebenszyklus & Auto-Pause**: `visibilitychange` (wenn verborgen) und `pagehide` pausieren die Spieluhr, sichern den `autosave`-Stand und stoppen die WebGL-Animationsschleife akkuschonend; `pointerdown` reaktiviert unter iOS Safari unterbrochene `AudioContext`-Instanzen.
- **Adaptive Mobile-Grafik**: `graphicsQuality` (`auto` | `high` | `eco`) begrenzt auf Touch-Geräten die Pixel-Ratio auf `<= 1.5`, spart teure DOF-/GodRays-Pässe ein und schaltet über einen 90-Frame-Durchschnittswächter (`> 31 ms`) bei Bedarf automatisch eine Stufe herunter.

## 9. Kreisförmige Weltgeometrie & Blockout (`docs/SPEC-WELT-3D.md`)
- **Zentrale Layout-Quelle**: Alle Maße, Sektorhöhen, Gebäude-Footprints, Plätze, Stege, Kielkonstruktion und Seilbahnlinien stammen aus `src/data/world/layout.json`, validiert durch `WorldLayoutSchema` (Zod).
- **Einheitliches Stadt-Diorama**: Statt isolierter Rechteck-Inseln wird Meridian vollständig als Kreisscheibe (`r = 190 m`, Unterseite `Y = -25 m`) mit vier gestuften 90°-Klippen-Terrassen (`0 m`, `+14 m`, `+30 m`, `-8 m`), zentralem Pendelturm (`r = 45/30 m`, Höhe `+134 m` + `24 m` Dach, sichtbares Turmpendel bei `Y = 110 m`), Himmels-Chronarch bei `(0, 430, 0)` (`r = 150 m`, doppeltes Zifferblatt ohne Pendel im Ring), 12 Kielketten (Kette 7 / Glied 7 bei `37°`), 6 Auftriebskörpern (`Y = -62 m`), Stegen mit Kutter „Weiße Witwe“ und zwei Weißmeer-Nebelschichten (`Y = -18 m`, `Y = -75 m`) generiert.
- **Farbstimmung & Stil**: Die schematische Geometrie übernimmt exakt Maße und Positionen aus `SPEC-WELT-3D`, behält aber die gedeckte, warme Uhrwerk-Diorama-Farbstimmung (Toon+PBR-Materialien, beleuchtete Bernstein-Fenster, Messing-Konturen und Tageszeit-Atmosphäre) bei. Die schematischen Sektorfarben (`schematicColor`) dienen ergänzend im kreisförmigen Stadtplan (`MapModal.tsx`).

## 10. Kanonische Story-Angleichung (`docs/SPEC-STORY.md` & `docs/story-bible.md`)
- **Überschreibung von Figuren, Fakten & Enden**: Gemäß `SPEC-STORY.md` ersetzt die kanonische Besetzung rund um **Marren** (Nachname Marren, wählbarer Vorname & Anrede), **Meister Anselm Vesper** (Gegenspieler mit Splitterfeder), **Lenore Vesper**, **Die Frühere** (Automat im Uhrwerk) und den Uhrwerk-Spatz **Tick** alle früheren Arbeitsentwürfe (`Blei`, `Dorn`, `Gideon`, `Aschmeer`-Kriegsmotiv).
- **Erhalt der 3D-Orts-IDs**: Die 11 begehbaren `locationId`-Schlüssel aus `src/data/world/layout.json` (`werkstatt`, `zahnradplatz`, `giesserei`, `glashalle`, `salon_vermilion`, `nebeldock`, `untergrund_taverne`, `kuppel`, `archivturm`, `vorhalle_uhrwerk`, `herz_chronarch`) bleiben als technische Anker erhalten, sodass 3D-Gebäude (`Z01..Z07`, `G01..G06`, `O01..O06`, `T01..T09`), NavMesh und Rapier-Kollider deckungsgleich bleiben. Ihre Namen, Beschreibungen, Inspektionsobjekte und Zeitpläne werden vollständig auf `SPEC-STORY.md` (z. B. Atelier „Zur Letzten Stunde“, Schmiede „Die Glut“, Aurel-Palais, Kai 3 mit Kutter „Weiße Witwe“, Zeitratssaal & Herzkammer) umgestellt.
- **Erweiterter Faktengraph (`≥150` Fakten / `≥60` Schlussfolgerungen)**: Um `SPEC-STORY.md` Abschnitt 8 und 13 einzuhalten, wird der Gedankenpalast auf **155 Fakten** (`F001..F155`, inklusive der verbindlichen IDs `F003`, `F045`, `F051..F054`, `F060..F065`) und **62 Schlussfolgerungen** (`S01..S62`) ausgebaut. Jede Twist-Schlussfolgerung (`S01..S08`) besitzt nachweislich mindestens drei Vorzeichen-Fakten oder -Szenen vor ihrer Enthüllung.
- **Sechs Enden & personalisierte Epiloge**: Neben den fünf Hauptenden (*Der Letzte Schlag*, *Das Ewige Heute*, *Die Überfahrt*, *Das Heilige Fallen*, *Neunzehn Uhr* mit den drei Varianten *Vergebung*, *Abrechnung* und *Opfer*) wird das sechste geheime Ende **Ausschlafen** über dreimaliges Liegenbleiben im Atelier über mehrere Schleifen hinweg integriert. `EndingModal.tsx` setzt die Epilog-Bausteine dynamisch aus Vertrauen (`≥3`), Kutter-Passagierliste (maximal 12 Plätze) und moralischer Haltung zusammen.
- **Verborgener Schleifenzähler (`1.213`) & Datum**: Jede Schleife beginnt sichtbar am **3. Nebelmond, Jahr 214** bei „Schleife 1“; erst die Entdeckung von `F063` am verborgenen Zählwerk im Chronarch enthüllt die wahre Laufzeit (`1.213` Tage + laufende Schleifen).

## 11. Quest-System, Spielführung & Prolog (`docs/SPEC-QUESTS.md`)
- **Reine Quest-Projektion (`src/core/quests/`)**: `deriveQuestState(state, quests, factsById)` ist streng zustandslos und leitet alle 8 Quest-Zustände (`hidden`, `hinted`, `open`, `solved`, `missed_today`, `dormant`, `faded`, `excluded`) ausschließlich aus `MetaState` und `RunState` ab. Kein Three.js-, Rapier- oder UI-Import in `core/quests/`.
- **Kanon-Abgleich für `S00` und Lenores Geschenk-Feder (`F156` / `F157`)**:
  - Die neue Tutorial-Deduktion `S00` („Der Tag wiederholt sich“ aus `F001 + F002`) erzeugt den Schlussfakt `F156` (`isConclusion: true`, nicht verblassend), damit alle bestehenden Deduktionen `S01..S64` unverändert bleiben.
  - Da `F066` im Story-Kanon bereits fest mit *„Konstruktionspläne des Chronarch im Archiv“* (`S04`) belegt ist, wird Lenores kleine Messingfeder aus P2 (Jahr 211) als **`F157` („Lenores winzige Messingfeder in Tick“)** ohne Kollision mit `S04` verankert.
- **Zirkelbezugs-Prüfung (Abschnitt 11 der Spec)**:
  - Die topologische Prüfung im Validator (`scripts/checkStoryConsistency.ts`) prüft den vollständigen Abhängigkeitsgraph (`F001/F002` → Bezirks-Tore → Orte/Inspektionen/Dialoge/Belauschen → Deduktionen → Enden). In unserer kanonischen Faktenbasis sind `glasviertel` (`F094, F016`), `tiefenkais` (`F095, F027`), `observatorium` (`F096, F048`) und `uhrwerk` (`F098, F032`) bereits strikt azyklisch geordnet; jede neue Quelle wird gegen diesen Graph geprüft.
- **Zwei-Wege-Garantie durch Belauschen (`src/data/eavesdropRewards.json`)**: Jede Hauptquest (`QH*`) besitzt mindestens zwei unabhängige Zugänge zu ihren Kernfakten (Untersuchen, Dialog oder gezieltes Belauschen am jeweiligen Tagesplan-Ort).
- **Laufzeitmatrix für 3D-Wege (`src/core/quests/travelMatrix.ts`)**: Die Wegzeiten zwischen allen 11 Orten werden dynamisch aus der Fußdistanz (Gehgeschwindigkeit `3,5 m/s` nach `SPEC-WELT-3D.md`) plus den Seilbahn-/Turmlift-Verbindungen in `layout.json` berechnet und steuern die Aufbruchwarnungen („Du müsstest um HH:MM losgehen“) im Tagesplan sowie die Krisen-Erreichbarkeit im Validator.

## 12. Cutscene-Engine, 3D-Markierungen, Gewissens-Projektion & Headless Quest-Bots (`Q-M2`–`Q-M5`)
- **Zustandsmaschine für Cutscenes (`src/core/cutscene/cutsceneEngine.ts`)**: Cutscenes und Prolog-Rückblenden laufen deterministisch in `core/cutscene/` mit kontinuierlicher `cameraEndPos`/`cameraEndLookAt`/FOV-Interpolation ohne Three.js-Import; `PrologueOverlay` treibt die Kamera über `requestAnimationFrame` ohne unnötige DOM-Re-Renders, während `DioramaRenderer` ferne Schatten/DOF-Pässe ausblendet und Licht/Nebel sowie GPU-Vignetten ohne langsame Canvas-CSS-Filter steuert.
- **Isoliertes Markierungssystem (`src/world/markers/worldMarkers.ts`)**: Quest-Ringe an NPCs, die 12 Kreide-Uhren der Früheren (`src/data/chalkMarks.ts`) und Ticks Wegweiser-Flug liegen gekapselt im World-Layer außerhalb der 3D-Geometriegeneratoren (`architecture.ts`/`marionette.ts`) und gehorchen direkt den Barrierefreiheits- und Führungsmodus-Einstellungen (`guidanceMode`, `showWorldMarkers`, `showChalkMarks`).
- **Automatische Gewissens-Erfassung (`src/core/store.ts` → `EndingModal.tsx`)**: Moralische Dialog-Flags (`flag_qm02_*` bis `flag_qm05_*`, `flag_neunzehn_*`) sowie die Kutterwahl werden zentral in `applyEffectsInternal` in `meta.conscienceChoices` und `run.decidedToday` gespiegelt, ohne das bestehende `Effect`-Schema aufzublähen.
- **Reine Node-Simulation (`tools/quest-bot/`)**: Alle drei automatischen Quest-Bots (*OptimalBot*, *HintBot*, *ForgetfulBot*) laufen komplett ohne Three.js, Rapier oder DOM direkt auf `GameState`, `deriveQuestState`, `getNextSteps` und `travelMatrix` und verifizieren Enden, Perfekten Tag (`PT01–PT07`) sowie Soft-Lock-Freiheit in der regulären Vitest-Suite.

