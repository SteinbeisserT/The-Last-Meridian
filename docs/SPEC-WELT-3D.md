# SPEC-WELT-3D: Weltgeometrie von Meridian (3D-Blockout)

Dieses Dokument ergänzt `docs/story-bible.md`, `docs/decisions.md` und `docs/SPEC-TOUCH.md`. **Bei Widersprüchen zu Lage, Maßen und Höhen der Orte gilt dieses Dokument.** Story, Daten und Spiellogik bleiben unverändert; Farb- und Lichtstimmung sowie der handgemachte Uhrwerk-Diorama-Stil bleiben erhalten.

---

## 1. Koordinatensystem und Maßstab

- Einheit: **1 Einheit = 1 Meter**, Y zeigt nach oben, **+X = Osten, −Z = Norden** (Three.js-Konvention, rechtshändig).
- Spielfigur: Höhe 1,75 m, Gehen 3,5 m/s, zügig 5 m/s.
- Ursprung `(0, 0, 0)` ist die Mitte des Pendelturms.
- Alle Orte, Wege, Brücken, Stege, Ketten, Seilbahnen und Türen entstehen aus **`src/data/world/layout.json`** (mit Zod validiert). Der Code erzeugt die Welt daraus.

---

## 2. Stadtgrundriss

- Die Stadt ist eine **Kreisscheibe mit Außenradius 190 m**. In der Mitte liegt der **Pendelturm** (Radius 45 m am Sockel, 30 m am Schaft).
- Der Ring zwischen 45 m und 190 m ist in **vier Bezirks-Sektoren zu je 90°** geteilt, getrennt durch die Achsen X und Z:

| Bezirk | Sektor | Terrassenhöhe (Deck, Y) | Schematische Farbe | Diorama-Akzent |
|---|---|---|---|---|
| Zahnradgassen | SW (x<0, z>0) | 0 m | #d9b894 | #B87333 |
| Glasviertel | NW (x<0, z<0) | +14 m | #9fd3cf | #3FA7A0 |
| Observatorium | NO (x>0, z<0) | +30 m | #9a8fc0 | #5B4B8A |
| Tiefenkais | SO (x>0, z>0) | −8 m (Stege bis −12 m) | #7fa3b0 | #2E5C6E |
| Uhrwerk | Mitte (r<45) | +14 m Sockel, Turm bis +134 m | #b9964a | #D4A017 |

- **Terrassengrenzen sind Klippen und Stützmauern** (Höhenunterschiede 8 bis 38 m). Zwischen Bezirken gibt es **keinen Fußweg** – Bezirkswechsel erfolgen über Seilbahnstationen und den Zentralaufzug.
- Die Sektoren sind **dicke Platten**, Unterseite bei `Y = −25 m`. Darunter hängt die Kielkonstruktion.
- **Weißmeer:** Halbtransparente Nebelschichten bei `Y = −18 m` (dicht) und `Y = −75 m` (dünn), weit über den Stadtrand hinaus, ergänzt durch Szenen- und Höhennebel synchron zur Tageszeit.

---

## 3. Orte: Position, Footprint, Höhe

Format: `ID | Name | Mittelpunkt (x, z) | Breite × Tiefe × Höhe | Bezirk`. Deck-Y wird je Bezirk addiert.

### Zahnradgassen (Deck 0 m)
- `Z01` Atelier „Zur Letzten Stunde“ | `(−65, 62)` | `14×12×16` (Dachkammer im 4. Geschoss, Spielstart)
- `Z02` Backstube Brandt | `(−122, 75)` | `14×12×10`
- `Z03` Schmiede „Die Glut“ | `(−140, 95)` | `18×14×12`
- `Z04` Apotheke „Zum Hellen Kopf“ | `(−90, 118)` | `12×12×12`
- `Z05` Wache Nr. 4 | `(−62, 105)` | `14×12×10`
- `Z06` Marktplatz der Räder | `(−95, 85)` | Platz Radius `16 m`, Uhrenbrunnen in der Mitte (Radius `3 m`, Höhe `5 m`)
- `Z07` Kettenhalle (Seilbahnstation) | `(−124, 124)` | `18×18×18`

### Glasviertel (Deck +14 m)
- `G01` Rathaus | `(−62, −62)` | `18×14×16`
- `G02` Aurel-Palais | `(−90, −105)` | `36×28×22`
- `G03` Maskenladen „Zweites Gesicht“ | `(−140, −60)` | `14×12×12`
- `G04` Konservatorium | `(−45, −130)` | `20×16×14`
- `G05` Wintergarten der Spiegel | `(−135, −92)` | `24×18×12`
- `G06` Station Glasviertel | `(−124, −124)` | `18×18×18`
- **Spiegelbrücke** (Rathaus ↔ Palais, `8 m` über Deck, `4 m` breit) & **Kandelaber-Allee** (von der Achse `Z=0` zum Palais).

### Observatorium (Deck +30 m)
- `O01` Große Kuppel | `(95, −95)` | `30×30×20` plus Halbkugel (Radius `15 m`) obenauf, Dachterrasse „Himmelsblick“ + Assistentenwerkstatt als Anbau
- `O02` Orrery-Saal | `(60, −70)` | `22×22×16`
- `O03` Archiv der Messungen | `(140, −60)` | `18×14×12`
- `O04` Kapelle der Stunde | `(50, −130)` | `16×20×14`
- `O05` Windkanal | `(140, −85)` | `26×12×10`
- `O06` Station Observatorium | `(124, −124)` | `18×18×18`

### Tiefenkais (Deck −8 m)
- `T01` Kai 3 | `(135, 100)` | `32×18×8`, Steg nach Osten (Mitte `(171, 110)`, `40×4`)
- `T02` Taverne „Zum Ertrunkenen Mond“ | `(80, 85)` | `16×14×12`
- `T03` Pfandhaus „Pell & Söhne“ | `(65, 120)` | `14×12×12`
- `T04` Fährhaus Barnabas | `(150, 70)` | `14×12×10`, Laternensteg nach Osten (Mitte `(174, 70)`, `33×4`)
- `T05` Netzflickerei | `(85, 150)` | `16×12×9`
- `T06` Alte Pumpstation | `(40, 150)` | `14×12×10`
- `T07` Station Tiefenkais | `(108, 140)` | `16×16×16`
- `T08` Kutter „Weiße Witwe“ | `(205, 110)`, `Y = −14`, Maße `24×6×8`
- `T09` Kielkammer | `(124, 94)`, `Y = −54` bis `−30` (unter dem Deck), `30×20×24`, Treppenschacht unter Kai 3, **Glied 7**.

### Uhrwerk (Mitte, Sockel Y 0 bis +14 m, Turm +14 bis +134 m)
- Vertikale Schichtung: Zeitratssaal (`+14`) · Aufzugsschacht (zentral) · Zahnradkathedrale (`+25` bis `+65`) · Herzkammer mit Herzfeder (`+65` bis `+85`) · Pendelkammer (`+85` bis `+110`) · Glockenstube (`+110` bis `+134`) · Kegel-Dach (Radius `36 m`, Höhe `24 m`).

---

## 4. Chronarch (immer sichtbar)

- Mittelpunkt **`(0, 430, 0)`**, vertikale Scheibe in der X-Y-Ebene, **Radius 150 m**, goldener Rahmen, Zifferblatt, 12 Marken, **doppelseitig lesbar**.
- **Zeiger** zeigen die aktuelle Spielzeit; um 18:00 steht der Stundenzeiger unten.
- **Pendel**: Länge `190 m`, Schwingung `±0,3 rad`, Periode ca. `5 s`, goldene Kugel (Radius `14 m`).
- **Aufhängung**: Kette nach oben bis `Y ≈ 900`, im Nebel verschwindend.
- Kamera-Far-Plane und Nebel sind so abgestimmt, dass der Chronarch beim Blick nach oben jederzeit sichtbar bleibt.

---

## 5. Kielkette und Auftrieb (unter der Stadt)

- **12 Ketten** auf Radius **`155 m`**, von `Y = −25` bis zum **Käfigring (Torus, Radius 155 m) bei `Y = −130`**. **Kette Nr. 7 liegt bei 37°** (`≈ (124, 93)` unter Kai 3 / Kielkammer); die weiteren im Abstand von `30°`.
- **Glied 7**: Markantes Detailobjekt in/an der Kielkammer (Grauzinn mit Kerbe „7“ und Bruchrissen).
- **6 Auftriebskörper**: Radius `30 m` (vertikal auf `70 %` gestaucht) auf Radius `95 m` bei `Y = −62`, halbtransparent im Nebel sichtbar.

---

## 6. Seilbahnen und Bezirkswechsel

- Vier Randstationen (`Z07`, `G06`, `O06`, `T07`) mit sichtbaren Seilen und pendelnden Gondeln entlang der vier Bezirksgrenzen (`Zahnradgassen ↔ Glasviertel`, `Glasviertel ↔ Observatorium`, `Observatorium ↔ Tiefenkais`, `Tiefenkais ↔ Zahnradgassen`).
- Diagonale Wechsel sowie der Zugang zum zentralen **Uhrwerk** erfolgen über den Zentralaufzug bzw. die Bezirksstationen.
