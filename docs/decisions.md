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

