# SPEC-TOUCH: Touch-Steuerung, Vollbild und iPad-Tauglichkeit

Dieses Dokument ergänzt `docs/story-bible.md` sowie die 3D-Architektur (`docs/decisions.md`) und definiert verbindlich Eingabe, Vollbild, responsives Layout, Lebenszyklus und Mobile-Performance für Touch-Geräte – insbesondere **iPadOS (Safari & Zum-Home-Bildschirm-Modus)** – sowie Desktop-Browser.

Story, Daten, Dialoge, Zeitpläne und Kernmechaniken bleiben unverändert.

---

## 1. Eingabe & Touch-Steuerung

1. **Multi-Touch auf dem 3D-Canvas (`touch-action: none`):**
   - **1 Finger Ziehen / Maus Ziehen:** Stufenloses Schwenken und Neigen der Kamera (`cameraYaw`, `cameraPitch`).
   - **1 Finger Tippen / Linksklick (Bewegung < 8 px):** Strahlverfolgung (*Raycasting*) auf NPCs, Spuren, Bezirkstore oder den Diorama-Boden (Tippen zum Hinlaufen / Interagieren).
   - **2 Finger Pinch-to-Zoom / Mausrad:** Stufenloses Zoomen der Kameradistanz (`7.5 m` bis `24 m`) ohne versehentliches Auslösen einer Gehbewegung.
2. **Ergonomischer Virtueller Thumbstick (Daumenzone unten links):**
   - Erscheint automatisch auf Touch-/Coarse-Pointer-Geräten (oder manuell in den Optionen umschaltbar: *Automatisch / Immer / Aus*).
   - Analoge Richtungssteuerung relativ zur aktuellen Kameraperspektive; voller Ausschlag (`> 85 %`) aktiviert automatisch zügiges Laufen.
   - Verwendet `setPointerCapture` und `touch-action: none`, damit Wischgesten nie abbrechen oder die Seite scrollen.
3. **Daumenzone unten rechts (Kontextaktionen):**
   - Sobald eine Person, Spur oder ein Tor in Reichweite ist, erscheinen berührungsfreundliche Schaltflächen (`min. 44 × 44 px`) für **Sprechen / Untersuchen / Betreten** (`[E]`), **Lauschen** (`[L]`) und **Verfolgen** (`[F]`).
4. **Gedankenpalast-Touch-Bedienung:**
   - Hinweis-Karten nutzen `touch-action: none` und `setPointerCapture`, sodass Karten auf dem iPad flüssig per Finger verschoben und zum Verknüpfen übereinandergezogen werden können, ohne dass das Board versehentlich scrollt.

---

## 2. Vollbild & Zen-Modus (iPadOS-Fallback)

1. **Vollbild-Schaltfläche** in der oberen Leiste (`HudBar`) sowie in den Optionen:
   - Ruft auf unterstützten Browsern die native `Fullscreen API` (`requestFullscreen` / `webkitRequestFullscreen`) auf.
   - Auf **iPadOS Safari** im normalen Tab-Modus, wo das System `requestFullscreen()` blockiert, schaltet der Button nahtlos in den **Kino-/Zen-Modus**: Alle störenden Zusatzleisten werden ausgeblendet, das 3D-Diorama füllt volle `100dvh`, und oben rechts bleibt lediglich ein diskreter Button zum Beenden erreichbar.
   - Ein kurzer Hinweis empfiehlt bei iPad-Nutzung optional *„Teilen → Zum Home-Bildschirm“* für echtes randloses Vollbild ohne Adresszeile.

---

## 3. Layout, Safe-Areas & iPad-Viewport

1. **Dynamische Viewport-Höhe (`100dvh`):** Verhindert Abschneiden der unteren Aktionsleiste durch ein- und ausblendende Safari-Werkzeugleisten.
2. **Safe-Area-Insets (`viewport-fit=cover`):** Obere Leiste, untere Daumen-Steuerung und Modals respektieren `env(safe-area-inset-top/bottom/left/right)` für abgerundete iPad-Ecken und den Home-Indikator.
3. **Touch-Zielgrößen:** Alle primären Schaltflächen und Modalkontrollen besitzen mindestens `44 × 44 px` Tippfläche im Touch-Kontext und verhindern unbeabsichtigte Textmarkierung (`user-select: none` auf Spielflächen) sowie Gummiband-Scrollen (`overscroll-behavior: none`).
4. **Split-View & Hoch-/Querformat:** Das UI passt sich ab `375 px` bis `1440+ px` nahtlos an und informiert den WebGL-Renderer sofort über `resize` / `visualViewport`.

---

## 4. Lebenszyklus & Auto-Pause

1. **App-Wechsel & Bildschirmsperre (`visibilitychange` / `pagehide`):**
   - Wird der Tab in den Hintergrund geschaltet oder das iPad gesperrt, pausiert die Spieluhr automatisch, speichert sofort den Autosave-Stand und hält die WebGL-Render-Schleife an (kein Akkuverbrauch im Hintergrund, kein Verpassen von 18:00 Uhr).
   - Beim Zurückkehren wird die Frame-Delta-Zeit sauber zurückgesetzt (`dt`-Sprünge vermieden); ein klarer Pause-Hinweis erlaubt das gezielte Fortsetzen.

---

## 5. Mobile-Performance & Grafik-Qualität

1. **Qualitätsstufen in den Optionen (`Automatisch` / `Hoch` / `Energiesparmodus`):**
   - **Automatisch:** Erkennt Touch-/Mobilgeräte sowie Software-WebGL. Auf Mobilgeräten wird die Pixel-Ratio auf max. `1.5` begrenzt und schwere Mehrfach-Post-Processing-Pässe (Tiefenschärfe & God Rays) werden zugunsten konstanter Bildrate eingespart; ein adaptiver Frame-Budget-Wächter schaltet bei anhaltend > 28 ms/Frame automatisch herunter.
   - **Hoch:** Volle Effekte (Bloom, God Rays, Tiefenschärfe, Filmkorn, Schatten) bis DPR `2.0`.
   - **Energiesparmodus:** DPR `1.0`, Schatten reduziert/deaktiviert, schlankes Direkt-Rendering für maximale Akkulaufzeit auf älteren iPads.
