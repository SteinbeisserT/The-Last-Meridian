# Credits & Lizenzen

Alle Spielinhalte, Texte, 3D-Modelle, Texturen und Klänge wurden eigens für **„Die Letzte Stunde von Meridian“** prozedural erzeugt oder stammen aus Open-Source-Bibliotheken mit permissiven Lizenzen.

## Eigene Assets (CC0 / Projekt-Lizenz)
- **Story, Weltbau, Dialoge & Charaktere**: Eigenentwicklung auf Deutsch.
- **Prozedurale 3D-Welt & Marionetten (`src/procgen/`, `src/world/`)**: Sämtliche 3D-Gebäude, Zahnräder, der Chronarch am Himmel, Bezirks-Inseln, artikulierte Marionetten-Figuren sowie Canvas-Texturen (Papierkorn, Kopfsteinpflaster, Zifferblatt, Toon-Gradient) werden zur Laufzeit in TypeScript erzeugt. Keine externen `.glb`/`.png`-Fremdassets.
- **Prozedurale Musik & Soundeffekte (`src/systems/audioEngine.ts`)**: Synthetisiert zur Laufzeit über die Browser Web Audio API.

## Verwendete Open-Source-Pakete
- **Three.js** (`0.187.0`) – MIT License
- **@dimforge/rapier3d-compat** (`0.21.0`) – Apache-2.0 License
- **postprocessing** (`6.39.6`) – Zlib License
- **three-pathfinding** (`1.3.0`) – MIT License
- **Preact** (`11.3.0`) – MIT License
- **Zod** (`4.6.7`) – MIT License
- **Tailwind CSS** (`4.3.3`) – MIT License
- **Vite** (`8.3.0`) – MIT License
- **Vitest** (`5.1.2`) – MIT License
- **Playwright** (`1.66.0`) – Apache-2.0 License
- **ESLint** (`10.17.0`) / **Prettier** (`3.10.3`) / **TypeScript** (`7.0.2`) – MIT / Apache-2.0 License

## Schriften
- *Cormorant Garamond*, *Plus Jakarta Sans*, *JetBrains Mono* (via Google Fonts, SIL Open Font License 1.1; System-Fallbacks hinterlegt).
