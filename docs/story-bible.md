# Story-Bibel: „Die Letzte Stunde von Meridian“

Kanonische Erzähl-Bibel gemäß `docs/SPEC-STORY.md`. Alle Namen, Uhrzeiten, Orte, Fakten-IDs (`F001–F155`), Schlussfolgerungen (`S01–S62`), Akte, Figuren-Bögen und sechs Enden sind verbindlich für Datendateien, Dialoge und UI.

---

## 1. Prämisse, Emotionaler Kern & Regeln der Schleife

**Logline:** In der schwebenden Stadt Meridian stürzt jeden Abend um **18:00 Uhr** alles ins Weißmeer, und nur eine ehemalige Uhrmeisterin erinnert sich – doch jede Wiederholung kostet sie ein Stück ihrer eigenen Erinnerung. Sie muss die Wahrheit über den Absturz finden, bevor sie sich selbst vergisst.

**Emotionaler Kern:** Schuld, Liebe und Loslassen. **Marren** (Nachname Marren, Vorname und Anrede vom Spieler gewählt) hat den Chronarch aus Liebe und Verzweiflung selbst mitgebaut. Die zentrale Frage lautet nicht bloß *„Wie rette ich Meridian?“*, sondern *„Darf man einen einzigen Tag festhalten, nur weil ein geliebter Mensch in ihm noch atmet?“* **Anselm Vesper** sagt Ja; Marren muss ihre eigene Antwort finden.

**Ein Satz über allem:** *„Die Stunde richtet nicht, sie erinnert.“* (Motto des Ordens der Letzten Stunde – am Ende neu gelesen: Die Stunde erinnert Marren an alles.)

**Datum & Zeitschleifen-Regeln:**
- **Startzeitpunkt:** Jede Schleife beginnt um **06:00 Uhr am 3. Nebelmond, Jahr 214** in Marrens Dachkammer über dem Atelier *„Zur Letzten Stunde“* (`Z01`, `werkstatt`).
- **Wahre Schleifenzahl (`F063`):** Die Schleife läuft tatsächlich seit **1.213 Tagen**. Die Anzeige startet sichtbar bei *„Schleife 1“*; erst ein verstecktes Zählwerk im Inneren des Chronarchen enthüllt die wahre Zahl.
- **Zurückgesetzt um 18:00:** Standorte der NPCs, physische Zerstörung (z. B. Brandspuren), tagesaktuelle Gespräche und Einmal-Schlüssel.
- **Bleibend:** Marrens Gedächtnis (mit Verfallsmechanik für unverankerte Fakten), das Notizbuch, **Tick**, die dumpfe **„Ahnung“** der NPCs (Vertrauenswert) und das Gedankenpalast-Board.
- **Menschliche Würde:** Kein NPC ist bloße Kulisse. Jede Person erlebt ihren Tag mit echter Hoffnung und echter Angst; Gewalt und Kämpfe als Spielmechanik sind ausgeschlossen; Tod geschieht stilisiert und off-screen (PEGI 12).

---

## 2. Innere Stimmen & Tick

- **Präzision:** Nüchtern, technisch, misst Toleranzen, Materialien und Widersprüche (max. 1 Satz).
- **Mitgefühl:** Spürt Schuld, Erschütterung und unausgesprochene Trauer bei anderen (max. 1 Satz).
- **Gedächtnis:** Flüstert über *Déjà-vu*, verlorene Namen und verblasste Erinnerungen (max. 1 Satz).
- **Trotz:** Hält gegen Resignation und Vespers Verführung stand (max. 1 Satz).
- **Tick (Uhrwerk-Spatz):** Spricht **kein** Wort. Pfeift in vier Mustern:
  - *kurz* = Aufmerksamkeit / Hinweis in der Nähe
  - *lang* = Trost in Momenten der Erschütterung
  - *schnell* = drohende Krise / Gefahr (z. B. 11:15 Funkenbrand, 16:50 Glitch)
  - *Lenores Melodie* = Erinnerung an das Versprechen in der Herzkammer (*„Morgen reparieren wir es zusammen“*). Innen im Gehäuse trägt er die Gravur **„M.“** (`F003`).
- **Die Frühere (Echo im Uhrwerk-Automat):** Marren selbst aus früheren der 1.213 Schleifen. Ihr wiederkehrendes Echo: *„Wenn du das liest, hast du mich schon wieder vergessen. Das ist in Ordnung.“*

---

## 3. Wahrheits-Zeitleiste (Entwickler-Kanon)

1. **Jahr 180–200:** Marren steigt als Lehrling zur Oberen Uhrmeisterin (bzw. zum Oberen Uhrmeister) des Zeitrats auf. **Anselm Vesper** ist Lehrmeister und engster Freund; Marren wird Patin seiner Tochter **Lenore** und bringt ihr ihr Werkbank-Lied bei.
2. **Jahr 211 (`F060`):** Marren entdeckt Haarrisse im **Siebten Glied** der Kielkette (37°-Ausleger) und warnt den Zeitrat. Gräfin **Seraphine von Aurel** und Bürgermeister **Halvard Roth** drängen auf Entlassung; Vesper entlässt Marren offiziell, um sie angeblich zu schützen. Marren zieht sich grollend ins Atelier *„Zur Letzten Stunde“* zurück.
3. **Jahr 213:** Unter Kostendruck schmiedet **Brunhild Kessel** das neue Siebte Glied mit spröder **Grauzinn-Beimischung**. Die Gräfin zweigt Wartungsgelder ab, um das **214. Jubiläum der Kielweihe** (Maskenball und neue **Jubiläumsglocke**) zu finanzieren.
4. **Frühjahr 214, 17. Mond (`F062`, `F065`):** **Prof. Edda Lindgren-Voss** berechnet, dass die Jubiläumsglocke exakt auf der Eigenfrequenz des Siebten Glieds schwingt. Der Zeitrat lehnt ihre Warnung ab; **Vesper stimmt als Vorsitzender dagegen**.
5. **Tag Null – 3. Nebelmond, Jahr 214:** Morgens um 09:40 wird das Siebte Glied verbaut; **Mags Strand** entlädt schwere Bronzegewichte an Kai 3 ohne Frachtkontrolle. Um 17:00 wird die Glocke aufgezogen. Um **18:00** bricht das Siebte Glied, Meridian stürzt, **Lenore stirbt in der Herzkammer (`F051`)**. Zwischen **17:59 und 18:00** bauen Marren und Vesper mit der **Herzfeder** den **Chronarch**. Marren spannt sie mit ihren Erinnerungen (`F052`), Vesper sichert heimlich eine **Splitterfeder**.
6. **Schleife 1 bis 1.213 (`F063`):** Der Chronarch friert Tag Null in endlosen 43.200-Sekunden-Schleifen (`F048`) ein. Vesper fälscht später **Notizseite 1** (*„Feder“* statt *„Kette“*, `F061`), um Marren sanft von sich wegzulenken.

---

## 4. Die Figuren (19 benannte NPCs + Die Frühere + Tick)

> **Ortszuordnung im 3D-Diorama:** Alle 11 `locationId`-Anker stammen aus `src/data/world/layout.json` (`werkstatt` = Z01, `zahnradplatz` = Z02/Z04/Z05/Z06, `giesserei` = Z03, `glashalle` = G01/G06, `salon_vermilion` = G02/G03/G04, `nebeldock` = T01/T04/T08/T09, `untergrund_taverne` = T02/T03, `kuppel` = O01/O02, `archivturm` = O03/O04, `vorhalle_uhrwerk` = Zeitratssaal & Zahnradkathedrale, `herz_chronarch` = Herzkammer +65 m).

### 4.1 `brun` – Brunhild „Brun“ Kessel (Schmiedin, Zahnradgassen)
- **Zeitplan-Anker:** 06:00–09:30 `giesserei` (Schlacke schüren & Eisen prüfen) · 09:30–10:15 `zahnradplatz` (Lieferung des Siebten Glieds um 09:40 an den Aufzug) · 10:15–13:00 `giesserei` (Arbeit am überhitzten Blasbalg; **11:15 Funkenbrand-Krise**) · 13:00–15:30 `zahnradplatz` (rußiges Schwarzbier bei Brandts Bank) · 15:30–18:00 `giesserei` (Messerschliff vor Schließung, wenn gerettet auch Hilfe im `werkstatt`-Umfeld).
- **Beziehungen:** Respektiert Marren als ehrliche Handwerkerin; schuldet Mathilde Brandt Nachbarschaftstreue; verachtet die leeren Siegel der Gräfin; meidet Wachtmeister Grau.
- **Wunsch / Angst / Bogen:** *Wunsch:* ehrliches Handwerk, endlich ruhig schlafen. *Angst:* dass ihr Pfusch Menschen tötet. *Bogen:* von schroffer Abwehr („Ware, kein Gewissen“) zu Beichte und stiller Wiedergutmachung.
- **Krise (11:15 Funkenbrand):** *Vorher:* übermüdet, schroff, verweigert Auskunft zum Grauzinn. *Nachher (gerettet):* bricht in kalten Schweiß aus, gesteht die Grauzinn-Beimischung unter Budgetdruck, vertraut Marren ihr Lieferbuch an.
- **10 Stimmzeilen:**
  1. „Kein Platz für müde Augen am Tiegel, Uhrmacherin. Eisen vergisst Unachtsamkeit nicht.“
  2. „Das Ding ist bestellt, gegossen und bezahlt. Ware hat kein Gewissen.“
  3. „Du schnüffelst wie damals vor drei Jahren. Geh mir aus dem Zug.“
  4. „Ein Wort ist wie Eisen: heiß formbar, kalt gefährlich.“
  5. „Der Zeitrat wollte billig und schnell. Reines Eisen kostet mehr als ein Maskenball.“
  6. „Um Punkt neun Uhr vierzig rollt die Kiste aus dem Hof. Kein Gramm zu spät.“
  7. „Grauzinn? Wer hat dir das geflüstert – die Glut selbst?“
  8. „Mathilde hat mich da rausgezogen, oder warst du das vor dem Rauch?“
  9. „Nimm meine Schmiedemarke. Wenn die Stadt fällt, soll wenigstens einer wissen, warum.“
  10. „Bleib nicht allein heute Abend, Marren. Es ist spät geworden für alle.“
- **Ahnungszeilen (Vertrauen 1–5):**
  - *Stufe 1:* „Du klopfst im selben Takt wie gestern… nein, Unsinn, gestern warst du gar nicht hier.“
  - *Stufe 2:* „Komisch. Ich hab das Gefühl, ich hätte dich schon mal um Verzeihung gebeten.“
  - *Stufe 3:* „Wenn ich deine Hände sehe, zuckt mir die Schulter – als hätte ich mich schon einmal auf dich gestützt.“
  - *Stufe 4:* „Ich schwöre bei meinem Amboss: Du warst schon einmal im Feuer, und ich hab dir damals geglaubt.“
  - *Stufe 5:* „Falls die Kette bricht, Marren: Meine Hand bleibt in deiner, bis der Schlag verklingt.“

### 4.2 `pip` – Pip Tolliver (11, Bote, Zahnradgassen)
- **Zeitplan-Anker:** 06:00–09:00 `werkstatt` (hält früh vor Marrens Tür Ausschau nach Botenlohn) · 09:00–13:30 `zahnradplatz` (Rennt Botengänge zwischen Z05, Z06 und Kettenhalle) · 13:30–16:00 `glashalle` (Liefert versiegelte Depeschen ins Rathaus) · 16:00–18:00 `zahnradplatz` (versteckt sich am Brunnenrand, falls der Wind kalt wird).
- **Beziehungen:** Sieht zu Marren auf; stibitzt Zuckerbrezeln von Mathilde; fürchtet die grauen Boten des Zeitrats; beobachtet unbemerkt Fenwick und Vesper.
- **Wunsch / Angst / Bogen:** *Wunsch:* Zuckerzeug, endlich ernst genommen werden. *Angst:* dass ihm niemand glaubt. *Bogen:* vom geschäftstüchtigen Straßenkind zum treuesten Späher Meridians.
- **Krise (11:15 / Nachmittag):** *Vorher:* plappert gegen Münze oder Süßes. *Nachher:* rennt nach dem Funkenbrand freiwillig Warnungen aus und liefert Marren Schleichwege an den Wachen vorbei.
- **10 Stimmzeilen:**
  1. „Morgen Uhrmacherin dein Vogel klackert schon wieder so hell hast du Zucker“
  2. „Hab ich dir das nicht schon gesagt Komisch ich weiß gar nicht wann“
  3. „Heute früh um halb sechs lief einer in grauer Livree mit rotem Siegel hinterm Brunnen durch“
  4. „Du ziehst die Schultern genau wie die Frau die früher manchmal am Turm stand“
  5. „Wenn du bei Grau nicht durchkommst sag es mir ich kenne jedes Rohr unter der Rampe“
  6. „Die feinen Leute oben riechen nach Zimt und altem Angstschweiß das merkst du gleich“
  7. „Zahnrad noch mal der Tiegel bei Brun hat geraucht wie eine kaputte Lok“
  8. „Mathilde sagt Kinder dürfen nicht in den Schacht aber der Schacht flüstert“
  9. „Ich vergesse immer die Hälfte von gestern obwohl doch erst heute Morgen war“
  10. „Wenn die Glocke läutet halt ich die Ohren zu und sing so laut ich kann“
- **Ahnungszeilen (Vertrauen 1–5):**
  - *Stufe 1:* „Du schaust mich immer an als hätte ich die Antwort längst verraten.“
  - *Stufe 2:* „Manchmal träume ich dass wir beide schon tausendmal am selben Brunnen standen.“
  - *Stufe 3:* „Ich vertrau dir sogar mein Geheimversteck an und das sag ich nicht mal Mathilde.“
  - *Stufe 4:* „Wenn du rufst renn ich los noch bevor du ausgesprochen hast.“
  - *Stufe 5:* „Falls ich nach sechs Uhr noch singe hörst du es bestimmt ganz oben.“

### 4.3 `mathilde` – Mathilde Brandt (Bäckerin, Zahnradgassen)
- **Zeitplan-Anker:** 06:00–10:30 `zahnradplatz` (Backstube Z02 & duftende Auslage am Marktplatz) · 10:30–12:00 `giesserei` (Bringt Laugenstangen und Wasser zur Schmiede – **öffnet 11:15 den Nebengassen-Ausgang**) · 12:00–16:30 `zahnradplatz` (Klatsch am Stand & Versorgung armer Lehrlinge) · 16:30–18:00 `werkstatt` (Klopft vor Abend bei Marren mit warmem Brot an).
- **Beziehungen:** Mütterlich gegenüber Marren, Pip und Brun; schimpft liebevoll mit Fenn über seine dünne Suppe; misstraut der Gräfin.
- **Wunsch / Angst / Bogen:** *Wunsch:* alle sollen satt und sicher sein. *Angst:* allein in der kalten Backstube zu sitzen, wenn kein Ofen mehr brennt. *Bogen:* harmloser Marktklatsch wird zu lebensrettender Fürsorge.
- **Krise (11:15 Funkenbrand):** *Vorher:* verteilt Gerüchte über das Jubiläum. *Nachher:* reißt geistesgegenwärtig die Notpforte hinter Z02 auf und rettet zwei Schmiedelehrlinge vor dem Rauch.
- **10 Stimmzeilen:**
  1. „Setz dich, Kind, du siehst aus wie Teig, der nicht aufgegangen ist.“
  2. „Nimm ein Kümmelbrötchen, das Gespräch geht mit leerem Magen nur halb so gut.“
  3. „Die Gräfin kauft für drei Paläste Marzipan, während an Bruns Ofen der Ruß von der Decke fällt.“
  4. „Herr Vesper war heute früh schon freundlich wie ein Feiertag – das macht mich immer misstrauisch.“
  5. „Mein Hintergang unter dem Dampfrohr steht offen, falls die Luft im Schacht dick wird.“
  6. „Der alte Fenn kauft wieder nur Salzstangen und nennt es Medizin.“
  7. „Zahnrad noch mal, lass das arme Kind Pip nicht immer auf dem kalten Stein sitzen!“
  8. „Manchmal riecht das Mehl nach verbranntem Messing, als läge Rauch von morgen in der Luft.“
  9. „Ich backe bis fünf, egal was oben auf dem Turm geläutet wird.“
  10. „Wenn heute die Welt endet, dann wenigstens mit warmem Kümmel auf dem Tisch.“
- **Ahnungszeilen (Vertrauen 1–5):**
  - *Stufe 1:* „Du weißt schon, wie ich meinen Tee ziehe, dabei waren wir seit Wochen nicht beisammen.“
  - *Stufe 2:* „Mein Herz klopft jedes Mal schneller, wenn du an der Ecke auftauchst – als hättest du mir schon einmal geholfen.“
  - *Stufe 3:* „Ich hab dir instinktiv ein zweites Brot zurückgelegt, frag mich nicht warum.“
  - *Stufe 4:* „Wenn der Ofen auskühlt, bleibst du mir als einzige Gewissheit, Kind.“
  - *Stufe 5:* „Komm um halb sechs herüber – dann teilen wir das letzte Brot im Takt der Uhr.“

### 4.4 `fenn` – Dr. Ignaz Fenn (Apotheker, Zahnradgassen)
- **Zeitplan-Anker:** 06:00–12:00 `zahnradplatz` (Apotheke Z04 & Kräutertisch am Marktplatz) · 12:00–14:30 `werkstatt` (untersucht alte Gläser und misst Marrens Puls bei Besuch) · 14:30–18:00 `zahnradplatz` (mischt Weißmeer-Ankerwasser & notiert Traumprotokolle).
- **Beziehungen:** Früherer Bekannter aus Marrens Ratszeit; sorgt sich heimlich um sie; fürchtet seine eigenen Träume vom Sturz.
- **Wunsch / Angst / Bogen:** *Wunsch:* verstehen, warum er jede Nacht vom Fallen träumt. *Angst:* den Verstand zu verlieren. *Bogen:* vom ängstlichen Zweifler zum Hüter von Marrens Erinnerung (braut **Ankerwasser**).
- **Krise (Nachmittag):** *Vorher:* leugnet seine Träume. *Nachher:* bemerkt bei Marren das Schwinden der „inneren Wärme“ und schützt ihre Erinnerungen mit Ankerwasser.
- **10 Stimmzeilen:**
  1. „Faszinierend. Ich habe das geträumt. Nein, vergessen Sie das, ich habe nichts geträumt.“
  2. „Ihre Pupillen reagieren auf das Zifferblatt, als sähen sie Licht, das noch gar nicht brennt.“
  3. „Etwas Warmes verlässt Sie jede Nacht, Marren. Medizinisch ergibt das keinen Sinn.“
  4. „Sie haben vor Jahren doch selbst eine Uhr für die Ewigkeit skizziert – nicht wahr?“
  5. „Mein Weißmeer-Ankerwasser schützt keinen Körper, nur die dünne Haut um ein Bild im Kopf.“
  6. „Ich notiere sechzehn Patienten mit demselben Namenlosen Verlust. Als leckte ein Sieb.“
  7. „Herr Vesper bestellte gestern Beruhigungstropfen für ein Kind… nein, verzeihen Sie, für sich selbst.“
  8. „Der Nebel riecht heute nach Ozon wie kurz vor einem Gewitter ohne Wolken.“
  9. „Nehmen Sie die kleine Phiole. Und fragen Sie mich nicht, warum ich drei vorbereitet habe.“
  10. „Falls ich verrückt werde, nennen Sie mir bitte morgen meinen Namen.“
- **Ahnungszeilen (Vertrauen 1–5):**
  - *Stufe 1:* „Mein Traum hatte heute Ihre Stimme, seltsam klar.“
  - *Stufe 2:* „Ich greife nach meinem Rezeptbuch, als hätten Sie mir die Formel schon diktiert.“
  - *Stufe 3:* „Sie tragen die Müdigkeit von hundert Nächten, auch wenn erst Morgen ist.“
  - *Stufe 4:* „Wenn ich Ankerwasser abfülle, denke ich zuerst an Ihren Namen.“
  - *Stufe 5:* „Ich fürchte den Absturz nicht mehr ganz so sehr, seit ich weiß, dass jemand wach bleibt.“

### 4.5 `grau` – Wachtmeister Teodor Grau (Wächter, Zahnradgassen)
- **Zeitplan-Anker:** 06:00–10:00 `zahnradplatz` (Wache Nr. 4 & Seilbahntor) · 10:00–13:00 `giesserei` (Kontrolle von Bruns Schmiede; **11:15 Überforderung beim Brand**) · 13:00–16:00 `zahnradplatz` (Stempel-Schalter an der Kettenhalle Z07) · 16:00–18:00 `vorhalle_uhrwerk` (Wachdienst am Zentralaufzug).
- **Beziehungen:** Steht unter Bürgermeister Roths Fuchtel; scheut die Gräfin; achtet insgeheim Marrens alten Rang.
- **Wunsch / Angst / Bogen:** *Wunsch:* ordentliche Pflichterfüllung ohne Blut an den Händen. *Angst:* Befehle zu vollziehen, die er vor seinem Gewissen nicht mehr begründen kann. *Bogen:* vom steifen Befehlsempfänger zum verlässlichen Zeugen und Verbündeten.
- **Krise (11:15 Brand & Finale):** *Vorher:* pocht auf Formulare. *Nachher:* gibt Passierschein aus; hilft im *Abrechnung*-Pfad beim Stellen Vespers.
- **10 Stimmzeilen:**
  1. „Ich verwalte das hier nur. Ich bin nicht verantwortlich. Ich sage es zur Sicherheit noch einmal.“
  2. „Kein Passierschein, kein Zutritt zum Glasviertel. Die Verordnung liegt in dreifacher Ausfertigung vor.“
  3. „Zwölf Tonnen Fracht an Kai 3 ohne Wiegezettel? Das steht so nicht im Wachbuch!“
  4. „Bei dem Qualm in der Schmiede hätte ein Funke gereicht… gut, dass Sie eingegriffen haben.“
  5. „Vor drei Jahren sagte man uns, Ihre Entlassung diene der öffentlichen Ruhe.“
  6. „Nehmen Sie diesen Schein. Ich trage ihn unter ‚Wartungsinspektion‘ ein.“
  7. „Der Zeitrat hat zwei Wachposten von den Ketten abgezogen – für goldene Kordeln beim Ball.“
  8. „Wenn ich eine Handschelle trage, dann für Diebe, nicht für unbequeme Rechner.“
  9. „Ich habe die Aussage der Schmiedin zu Protokoll genommen. Schwarz auf Weiß.“
  10. „Auf Schlag sechs steh ich auf meinem Posten, ob die Glocke hält oder nicht.“
- **Ahnungszeilen (Vertrauen 1–5):**
  - *Stufe 1:* „Komisch, ich wollte Ihnen den Schein fast ohne Rückfrage abstempeln.“
  - *Stufe 2:* „Mein Dienstbuch fühlt sich heute leichter an, sobald Sie neben dem Pult stehen.“
  - *Stufe 3:* „Ich habe Sie schon einmal durchgelassen, oder? Nein… meine Feder zögert nur nicht mehr.“
  - *Stufe 4:* „Wenn Sie einen Zeugen mit Uniform brauchen, rufen Sie meinen Namen.“
  - *Stufe 5:* „Das Gesetz gehört der Stadt, nicht dem Maskenball. Ich stehe zu meinem Wort.“

### 4.6 `seraphine` – Gräfin Seraphine von Aurel (Finanzrätin, Glasviertel)
- **Zeitplan-Anker:** 06:00–11:00 `glashalle` (Finanzprüfung & Audienzen im Rathaus) · 11:00–14:00 `salon_vermilion` (Vorbereitung des Maskenballs im Aurel-Palais) · 14:00–17:00 `salon_vermilion` (**14:20 Prismen-Trick**; Gastgeberin des Maskenballs) · 17:00–18:00 `vorhalle_uhrwerk` (Jubiläums-Prozession im Zeitratssaal).
- **Beziehungen:** Verachtet Casimirs Spielsucht, fürchtet aber seine Indiskretion; nutzte Roth als Stempelkissen; fürchtete einst Marrens Unbestechlichkeit; verlässt sich blind auf Vesper.
- **Wunsch / Angst / Bogen:** *Wunsch:* Glanz, Anerkennung, makellose Kontrolle. *Angst:* öffentliche Bloßstellung und Verarmung ihres Hauses. *Bogen:* von eisiger Taktik zu fassungslosem Zusammenbruch (wenn entlarvt) und später Reue.
- **Krise (14:20 Prismen-Trick):** *Vorher:* arrogant, unantastbar. *Nachher (entlarvt):* verliert die Fassung über die gestrichenen Wartungsgelder, bricht ihren Stolz.
- **10 Stimmzeilen:**
  1. „Natürlich dürfen Sie fragen. Es kostet nur etwas, die Antwort zu hören.“
  2. „Ein Jubiläum schenkt Meridian Zuversicht. Rostige Ketten lassen keine Banner wehen.“
  3. „Vor drei Jahren haben Sie zu viel Lärm um ein paar Haarrisse gemacht, Marren.“
  4. „Mein Neffe Casimir redet gern zu laut, wenn ihm die Kredite ausgehen.“
  5. „Wartungsgelder? Umschichtungen sind das tägliche Brot jeder großen Verwaltung.“
  6. „Halten Sie sich vom Licht am Südglas fern, das ist kein Platz für neugierige Linsen.“
  7. „Wie kommen Sie an die Zahlen aus dem gesperrten Hauptbuch?!“
  8. „Anselm sagte mir, die Glocke werde alles überstrahlen… er sagte nicht, um welchen Preis.“
  9. „Ich wollte nie, dass Menschen fallen. Ich wollte nur, dass unser Name stehen bleibt.“
  10. „Nehmen Sie das Geständnis. Wenn sechs Uhr schlägt, wiegt kein Titel mehr ein Gramm.“
- **Ahnungszeilen (Vertrauen 1–5):**
  - *Stufe 1:* „Ihr Blick hat mich gestern – nein, vor Jahren – schon einmal frieren lassen.“
  - *Stufe 2:* „Seltsam, vor Ihnen fallen mir alle Ausflüchte plötzlich schwerer.“
  - *Stufe 3:* „Sie sind nicht gekommen, um mich zu demütigen, glaube ich langsam.“
  - *Stufe 4:* „Wenn die Zahlen sprechen, will ich wenigstens vor Ihnen keine Maske mehr.“
  - *Stufe 5:* „Ich stelle meinen letzten Besitz für die Evakuierung – und stehe dafür ein.“

### 4.7 `casimir` – Lord Casimir Dray (Neffe & Spieler, Glasviertel)
- **Zeitplan-Anker:** 06:00–11:30 `salon_vermilion` (schläft den Rausch im Seitenflügel aus) · 11:30–14:30 `untergrund_taverne` (verhandelt mit Pell über Schuldscheine) · 14:30–17:30 `salon_vermilion` (charmant auf dem Maskenball) · 17:30–18:00 `nebeldock` (versucht heimlich, sich einen Platz Richtung Hafen zu sichern, oder steht zu Meridian).
- **Beziehungen:** Tante Seraphine zahlt widerwillig seine Wechsel; schuldet Mordecai Pell Geld; neckt Isolde; respektiert ehrlich Mags Strand.
- **Wunsch / Angst / Bogen:** *Wunsch:* geliebt zu werden, ohne etwas leisten zu müssen. *Angst:* dass man durch seinen Witz hindurchsieht und nur Leere findet. *Bogen:* komische Entlastung mit einem unerwartet ehrlichen Kern ab Vertrauen 3.
- **Krise (Nachmittag):** *Vorher:* zynische Pointen. *Nachher (bei Vertrauen 3):* gibt seinen Schuldschein als Schlüssel heraus und gesteht seine eigene Angst.
- **10 Stimmzeilen:**
  1. „Ich bin nicht betrunken, ich bin nur sehr gut gelaunt, und das ist ein Zustand, den man pflegen muss.“
  2. „Meine Tante nennt es Leichtsinn. Ich nenne es Vertrauen in die Schwerkraft anderer Leute.“
  3. „Der Nebel hat mich ein wenig, meine Teure – oder ist dieser Saal heute schief gebaut?“
  4. „Pell unten an den Kais hortet keine Münzen, er hortet vergessene Namen in Glas.“
  5. „Mags Strand hat mehr Rückgrat in ihrem kleinen Finger als der halbe Zeitrat zusammen.“
  6. „Zahnrad noch mal, alle lächeln unter Goldpapier und niemand atmet richtig.“
  7. „Wenn man nichts kann, lernt man früh, wenigstens witzig über den Abgrund zu plaudern.“
  8. „Hier – mein Schuldschein mit dem Kamm-Stempel. Unten in den Kais öffnet er mehr Türen als ein Name.“
  9. „Ich weiß, ich bin ein hohler Kelch, Marren. Aber heute möchte ich einmal kein Feigling sein.“
  10. „Falls auf dem Kutter zwölf Plätze sind, zähle mich als Letzten. Ich meine es ernst.“
- **Ahnungszeilen (Vertrauen 1–5):**
  - *Stufe 1:* „Du lachst genau an der Stelle, wo sonst alle weghören.“
  - *Stufe 2:* „Wir haben schon mal auf demselben Balkon gescherzt, nicht wahr?“
  - *Stufe 3:* „Bei dir muss ich ausnahmsweise nicht den Hofnarren spielen.“
  - *Stufe 4:* „Wenn die Tante zerbricht, halt du sie bitte fest – sie hört nur auf dich.“
  - *Stufe 5:* „Zwölf Sitze sind knapp, Marren. Nimm erst die Kinder und die Schmiede.“

### 4.8 `isolde` – Isolde Vaux (Maskenmacherin & Spionin, Glasviertel)
- **Zeitplan-Anker:** 06:00–13:00 `salon_vermilion` (Maskenladen „Zweites Gesicht“ / Atelier am Palais) · 13:00–16:30 `salon_vermilion` (**Maskenball**, Zugang Hinterzimmer mit Rabenfrau-Maske & „Dritter Takt“) · 16:30–18:00 `glashalle` (ordnet verdeckte Akten im Rathaus).
- **Beziehungen:** Kennt jedes Geheimnis zwischen Glasviertel und Tiefenkais; liefert Pell verdeckte Hinweise; beobachtet Vesper misstrauisch.
- **Wunsch / Angst / Bogen:** *Wunsch:* Sicherheit durch Wissen. *Angst:* dass ein Geheimnis sie selbst überflüssig oder angreifbar macht. *Bogen:* von käuflicher Neutralität zur bewussten Entscheidung für Marren.
- **Krise (Schlüsselszene „Das Dritte Gesicht“):** *Vorher:* verkauft Wissen gegen Wissen. *Nachher:* zeigt das Protokoll des 17. Mondes (`F062`) mit Vespers Unterschrift im Hinterzimmer.
- **10 Stimmzeilen:**
  1. „Alles hat seinen Preis, mein Lieber. Meist ist er ein anderes Geheimnis.“
  2. „Wer eine Rabenfrau-Maske trägt, will nichts verbergen – er will nicht angesprochen werden.“
  3. „Das Passwort für das Hinterzimmer wechselt selten: ‚Dritter Takt‘, geflüstert, nicht gerufen.“
  4. „Manche Gesichter in Meridian tragen ihre Maske sogar im Schlaf.“
  5. „Du suchst die Wahrheit, als ließe sie sich wie Messing polieren, bis sie glänzt.“
  6. „Sieh dir die Abstimmungsliste vom siebzehnten Mond an. Nicht oben – ganz unten.“
  7. „Anselm Vespers Unterschrift. Keine Fälschung, kein Druckfehler.“
  8. „Der Mann schützt etwas, das größer ist als sein Ruf. Und kleiner als eine Stadt.“
  9. „Ich handle nicht mit Gefühlen, eigentlich. Aber dein Blick erinnert mich an jemanden, der nicht log.“
  10. „Nimm die Kopie. Ich habe sie heute aus einem Impuls schon zweimal abgeschrieben.“
- **Ahnungszeilen (Vertrauen 1–5):**
  - *Stufe 1:* „Deine Stimme passt zu einer Notiz, die ich mir offenbar selbst ohne Namen gelegt habe.“
  - *Stufe 2:* „Normalerweise verlange ich Vorkasse. Bei dir vergesse ich die Bedingung.“
  - *Stufe 3:* „Ich habe das Gefühl, wir beide haben diese Akte schon einmal gemeinsam aufgeschlagen.“
  - *Stufe 4:* „Wenn alle Masken fallen, will ich auf deiner Seite des Tisches stehen.“
  - *Stufe 5:* „Ich schließe mein Archiv für die anderen – nur deine Tür bleibt offen.“

### 4.9 `cato` – Cato Lindqvist (Pianist, Glasviertel / Uhrwerk)
- **Zeitplan-Anker:** 06:00–13:00 `salon_vermilion` (stimmt den Flügel im Konservatorium / Palais-Flügel) · 13:00–16:00 `salon_vermilion` (spielt Walzer und prüft **Ticks Werkbank-Lied**) · 16:00–18:00 `vorhalle_uhrwerk` (steht unter den Glockenpfeilern und stimmt den **Gegenton**).
- **Beziehungen:** Hört als Echo-Träger den tiefer werdenden Grundton des Chronarchen; erinnert sich an die junge Lenore am Flügel; schätzt Eddas Mathematik.
- **Wunsch / Angst / Bogen:** *Wunsch:* dass die Welt wieder in reiner Stimmung klingt. *Angst:* verrückt zu werden, weil er die Chronarch-Frequenz tiefer und schmerzhafter hört als jeder andere. *Bogen:* vom flüsternden Sonderling zum Musiker, der im Finale den Gegenton spielt.
- **Krise (Akt 2 Melodie / Akt 5):** *Vorher:* flüstert von verstimmten Tönen. *Nachher:* erkennt Ticks Melodie als Lenores Lied und hilft im wahren Ende *Neunzehn Uhr*.
- **10 Stimmzeilen:**
  1. „Das war kein Fis. Das war ein Fis, das sich entschuldigt hat.“
  2. „Hörst du es? Der Chronarch sinkt jeden Tag um ein Achtelkomma tiefer. Die Feder spannt sich.“
  3. „Still! Dein kleiner Messingvogel… wer hat dir diese vier Takte beigebracht?“
  4. „Das ist Lenores Werkbank-Lied! Sie summte es immer, wenn ein Unruh-Zapfen passte.“
  5. „Die Jubiläumsglocke klingt wie Bronze, aber ihr Nachhall beißt in den Zähnen.“
  6. „Ich bin kein Spion, Marren. Ich bin nur ein Mann mit zu dünnen Trommelfellen.“
  7. „Wenn Eddas Dämpfer den Ausschlag halbiert, brauche ich einen Gegenakkord auf Schlag sechs.“
  8. „Spürst du das? Um siebzehn Uhr fünfzig zittert sogar das Glas unter meinen Schuhen.“
  9. „Ich habe die Partitur umgeschrieben – drei Stimmgabeln gegen eine Stadtglocke.“
  10. „Auf Schlag, Marren. Wenn du nickst, schlage ich an.“
- **Ahnungszeilen (Vertrauen 1–5):**
  - *Stufe 1:* „Deine Schritte gehen exakt im Dreivierteltakt meines Schlafs.“
  - *Stufe 2:* „Sobald dein Vogel pfeift, hört das Klingeln in meinem Ohr für drei Atemzüge auf.“
  - *Stufe 3:* „Ich glaube fast, wir haben diesen Gegenton schon einmal geprobt.“
  - *Stufe 4:* „Ich spiele bis mir die Finger bluten, wenn du mir nur den Einsatz gibst.“
  - *Stufe 5:* „Kein verstimmt-trauriges Fis heute Abend. Nur noch reine Oktave.“

### 4.10 `roth` – Bürgermeister Halvard Roth (Verwalter, Glasviertel)
- **Zeitplan-Anker:** 06:00–13:30 `glashalle` (versteckt sich hinter Aktenbergen im Rathaus) · 13:30–16:30 `salon_vermilion` (nickt höflich am Rand des Maskenballs) · 16:30–18:00 `vorhalle_uhrwerk` (steht nervös vor dem Zeitratssaal).
- **Beziehungen:** Fürchtet Gräfin Seraphine; lässt Grau die unpopulären Sperren durchsetzen; meidet Anselm Vespers wissende Augen.
- **Wunsch / Angst / Bogen:** *Wunsch:* Ruhe, dass alles exakt so bleibt, wie es auf dem Papier steht. *Angst:* persönliche Verantwortung für eine Katastrophe zu tragen. *Bogen:* feiger Verwalter, der mit den richtigen Beweisen doch ein entscheidendes Siegel durchsetzt.
- **Krise (Später Nachmittag):** *Vorher:* verschiebt jede Zuständigkeit. *Nachher (konfrontiert mit S02 + S04/S05):* drückt zitternd sein Bürgermeister-Siegel für den Turmzugang auf.
- **10 Stimmzeilen:**
  1. „Das fällt nicht in meine Zuständigkeit. Ich kann es aber gern in Ihre verschieben.“
  2. „Wir feiern zweihundertvierzehn Jahre Kielweihe, keine Untergangspropheten.“
  3. „Wenn ich jedem Gerücht über Risse nachgehe, steht bis Mittag keine Seilbahn mehr.“
  4. „Ihre Entlassung vor drei Jahren war ein Verwaltungsakt zum Wohl der Ruhe.“
  5. „Die Gräfin sagte, die Kassen seien gedeckt. Wer widerspricht schon dem Haus Aurel?“
  6. „Sprechen Sie bitte leiser – die Schreiber haben sehr lange Ohren.“
  7. „Diese Zahlen aus dem Observatorium… die sind ja vom Frühjahr! Warum hab ich sie nie gesehen?“
  8. „Anselm versicherte mir, er kümmere sich persönlich um die Uhr.“
  9. „Hier… mein Amtssiegel für den Zentralturm. Sagen Sie niemandem, dass ich nicht gezittert habe.“
  10. „Falls die Glocke heute nicht läutet, reiche ich morgen meinen Rücktritt ein.“
- **Ahnungszeilen (Vertrauen 1–5):**
  - *Stufe 1:* „Mein Stempel liegt seltsamerweise schon griffbereit, kaum dass Sie eintreten.“
  - *Stufe 2:* „Sie reden wie die alte Uhrmeisterin, vor der sogar meine Vorgänger Respekt hatten.“
  - *Stufe 3:* „Ich bin feige, ja – aber nicht blind für jemanden, der reinen Tisch macht.“
  - *Stufe 4:* „Mein Siegel gilt für jedes Tor, das Sie mir nennen.“
  - *Stufe 5:* „Ich bleibe im Rathaus bis zum Schlag. Zum ersten Mal lauf ich nicht weg.“

### 4.11 `mags` – Kapitänin Margarethe „Mags“ Strand (Schmugglerin, Tiefenkais)
- **Zeitplan-Anker:** 06:00–11:00 `nebeldock` (prüft Ladung und Rumpf der „Weißen Witwe“ an Kai 3) · 11:00–14:30 `untergrund_taverne` (trinkt schwarzen Kaffee in „Zum Ertrunkenen Mond“) · 14:30–18:00 `nebeldock` (**17:50–17:58 Überfahrt-Wahl am Kutter**).
- **Beziehungen:** Achtet Barnabas als Nebel-Lotse; liefert sich Wortgefechte mit Casimir und Pell; fühlt sich schuldig für die unkontrollierte Bronze-Fracht.
- **Wunsch / Angst / Bogen:** *Wunsch:* ihre eigene Kapitänsehre wiederherstellen. *Angst:* dass ihre blinde Frachtübernahme Menschen das Leben gekostet hat. *Bogen:* vom rauen Profi zur Kapitänin, die das letzte Schiff durch den Nebel steuert.
- **Krise (17:50–17:58 Überfahrt-Wahl):** *Vorher:* zynisch, lässt niemanden an Bord. *Nachher:* rechnet gnadenlos 12 Plätze ab – Namen statt Zahlen.
- **10 Stimmzeilen:**
  1. „Eine Fracht fragt nicht, wohin. Ein Kapitän schon. Und er antwortet.“
  2. „Zwölf Tonnen Glockenerz ohne Waage. ‚Befehl vom Rat‘, hieß es. Ich hätte nein sagen sollen.“
  3. „Meine ‚Weiße Witwe‘ trägt zwölf Seelen durch die Suppe. Bei dreizehn saufen wir gemeinsam ab.“
  4. „Wer mir mit Adelsbriefen vor den Bug läuft, geht schwimmen.“
  5. „Barnabas riecht einen Nebelzug drei Stunden bevor mein Kompass wackelt.“
  6. „Du willst wissen, was unten am Ausleger hängt? Schau in Schacht neun – Grauzinn.“
  7. „Die kleine Botin und die Alte aus dem Backhaus sitzen zuerst an Bord, ob es dir passt oder nicht.“
  8. „Ich hab zu oft weggesehen, wenn das Gold stimmte. Heute zählt jedes Gesicht.“
  9. „Es ist spät, Uhrmacherin. Um siebzehn Uhr fünfzig werfe ich die Leinen los.“
  10. „Falls wir drüben Gras sehen, geb ich dir ein Zeichen über den Nebel.“
- **Ahnungszeilen (Vertrauen 1–5):**
  - *Stufe 1:* „Du gehst über meine Planken, als kanntest du jeden lockeren Nagel.“
  - *Stufe 2:* „Ich hab für eine Frau wie dich immer einen alten Mantel an Deck hängen. Komisch.“
  - *Stufe 3:* „Wenn du sagst, die Kette bricht, zweifle ich keine Sekunde mehr.“
  - *Stufe 4:* „Platz eins auf meiner Liste gehört dir – ob du ihn nimmst oder anderen schenkst.“
  - *Stufe 5:* „Ich halt das Ruder auf Kurs, bis deine Uhren oben ruhig stehen.“

### 4.12 `barnabas` – Barnabas der Fährmann (Lotse, Tiefenkais)
- **Zeitplan-Anker:** 06:00–13:00 `nebeldock` (flickt Laternen und misst Wind am Fährhaus T04) · 13:00–15:30 `untergrund_taverne` (sitzt still am Eckfenster mit Blick ins Weißmeer) · 15:30–18:00 `nebeldock` (beobachtet den Nebelatem am Laternensteg).
- **Beziehungen:** Uralter Freund von Mags; hört auf Yaras Messungen; kennt die alte Seekarte zum Gestade.
- **Wunsch / Angst / Bogen:** *Wunsch:* dass jemand wirklich zuhört, bevor der Nebel schließt. *Angst:* dass alle seine Weisheit für seniles Gerede halten. *Bogen:* vom dunklen Rätselmund zum ruhigen Lotsen des letzten Fensters.
- **Krise (Später Nachmittag):** *Vorher:* spricht in Nebel-Gleichnissen. *Nachher:* teilt sein genaues Windfenster für die Überfahrt (und beweist, dass die Gezeiten exakt wiederholt laufen).
- **10 Stimmzeilen:**
  1. „Der Nebel atmet. Wer nicht auf sein Einatmen wartet, ertrinkt im Ausatmen.“
  2. „Dreimal täglich weicht die Wand im Südosten für acht Minuten. Nicht eine Sekunde mehr.“
  3. „Seit wann richtet sich die See nach dem Stundenzeiger einer Turmuhr? Das ist nicht natürlich.“
  4. „Dort drüben liegt das Gestade – ich hab die Salzkruste auf altem Gras gerochen.“
  5. „Manche nennen mich geschwätzig. Dabei sag ich nur, was das Tauwerk sowieso singt.“
  6. „Deine Füße gehen schnell, Uhrmacherin. Aber das Weißmeer wartet auf niemanden.“
  7. „Zwölf Laternen brennen am Steg. Eine für jeden Platz in der Witwe.“
  8. „Die Gezeit heute ist auf den Tropfen dieselbe wie die vor hundert Tagen – ich fühl’s im Knie.“
  9. „Wenn die Glocke fällt, atmet das Darunter tief ein.“
  10. „Steig ein, oder bleib am Turm. Aber entscheide mit offenem Herzen.“
- **Ahnungszeilen (Vertrauen 1–5):**
  - *Stufe 1:* „Du kennst meine Antwort auf das Einatmen, noch ehe ich Luft hole.“
  - *Stufe 2:* „Der Nebel zieht einen Bogen um deine Laterne, als hätte er dich schon oft getragen.“
  - *Stufe 3:* „Ich spar mir die Rätsel bei dir. Die Wahrheit hat heute keine Zeit für Nebel.“
  - *Stufe 4:* „Ich lotse Mags durch jede Wand, solange du uns das Zeichen gibst.“
  - *Stufe 5:* „Möge dein letzter Atemzug ein Ausatmen sein, Kind.“

### 4.13 `yara` – Yara Selk (Flüchtige Assistentin, Tiefenkais)
- **Zeitplan-Anker:** 06:00–12:30 `untergrund_taverne` (versteckt sich im Hinterzimmer von T02 mit Quarzpendeln) · 12:30–16:00 `nebeldock` (misst Fallzeit und Luftdruck am Kai-Rand) · 16:00–18:00 `untergrund_taverne` (sortiert Messstreifen zur Beweissicherung).
- **Beziehungen:** Frühere Gehilfin unter Edda/dem Observatorium; floh vor den Wachen nach unten; misstraut Fenwick, schätzt Barnabass’ Beobachtungsgabe.
- **Wunsch / Angst / Bogen:** *Wunsch:* beweisen, dass sie nicht paranoid ist. *Angst:* von Ratswachen zum Schweigen gebracht zu werden. *Bogen:* von gereizter Verfolgung zu mutiger Kronzeugin.
- **Krise (Nachmittag):** *Vorher:* verweigert jede Auskunft ohne Vertrauenszeichen. *Nachher:* legt die Messdaten der **43.200 Sekunden** (`F048`) offen auf den Tisch.
- **10 Stimmzeilen:**
  1. „Ich hab es dreimal nachgemessen. Das ist nicht Paranoia, das ist Statistik.“
  2. „Dreizehn Quarzpendel, unabhängig geeicht. Tag für Tag exakt dreiundvierzigtausendzweihundert Sekunden.“
  3. „Abweichung: null Komma null null. Kein Wetter der Welt läuft so präzise.“
  4. „Wer mir mit Ratsstempeln kommt, bekommt eine leere Tür zu sehen.“
  5. „Edda oben will den großen Ruhm. Ich will bloß, dass morgen die Zahlen noch zählen.“
  6. „Die Schleife ist keine Magie, keine Strafe – sie ist eine verdammte Maschine!“
  7. „Wenn du aus dem Glasviertel kommst, sag mir erst, warum das Siegel auf meinen Daten klebt.“
  8. „Pell wollte meine ersten Rollen abkaufen. Angeblich für einen ‚Sammler im Turm‘.“
  9. „Hier – nimm die Duplikate. Falls ich morgen wieder flüchte, weiß wenigstens eine Bescheid.“
  10. „Ich gehe mit Edda hoch in den Rat, wenn du dich davorstellst.“
- **Ahnungszeilen (Vertrauen 1–5):**
  - *Stufe 1:* „Du schaust auf meine Tabelle, als hättest du den Fehler in Zeile vier schon markiert.“
  - *Stufe 2:* „Seltsam… vor zehn Minuten wollte ich vor dir weglaufen, jetzt leg ich dir meinen Stift hin.“
  - *Stufe 3:* „Ich glaube dir schneller als meinen eigenen Augen. Wahrscheinlich wegen deiner Ruhe.“
  - *Stufe 4:* „Wenn du die Zahlen brauchst, gehören sie dir. Ohne Misstrauen.“
  - *Stufe 5:* „Statistisch gesehen hätten wir längst aufgeben müssen. Gut, dass du nicht rechnest wie alle.“

### 4.14 `pell` – Mordecai Pell (Pfandleiher, Tiefenkais)
- **Zeitplan-Anker:** 06:00–13:00 `untergrund_taverne` (Pfandhaus „Pell & Söhne“ / Eckbank in T02) · 13:00–16:30 `nebeldock` (nimmt Pfandkisten an der Treppe entgegen) · 16:30–18:00 `untergrund_taverne` (schließt seine Vitrinen vor der Glocke ab).
- **Beziehungen:** Hält Casimirs Schuldschein; kauft vergessene Splitter für einen anonymen Sammler (Vesper!); scheut Marrens scharfen Blick.
- **Wunsch / Angst / Bogen:** *Wunsch:* nichts verlieren, was sich zu Wert machen lässt. *Angst:* eines Tages das eigene Gewissen eintauschen zu müssen. *Bogen:* vom kühlen Händler zum Mann, der freiwillig eine echte Erinnerungs-Phiole zurückgibt.
- **Krise (Später Nachmittag):** *Vorher:* verkauft echte und gefälschte Phiolen gegen Bezahlung oder Schuldschein. *Nachher:* gibt freiwillig Marrens echte Phiole zurück, sobald er Vespers Handschrift erkennt.
- **10 Stimmzeilen:**
  1. „Erinnerungen sind das einzige Kapital, das mit dem Alter wertvoller wird. Und mit dem Verlust.“
  2. „Jeder gibt etwas ab, um zu vergessen. Ich hebe es bloß ordentlich in Glas auf.“
  3. „Dieser Schuldschein von Lord Casimir ist Gold wert – vorausgesetzt, die Stadt steht morgen noch.“
  4. „Zwei dieser Phiolen sind gefälscht. Ein Mann im feinen Mantel brachte mir leere Worte in schönem Wachs.“
  5. „Zahnrad noch mal, wer verkauft denn bitte gefälschte Vergangenheit?“
  6. „Ich hab deine Handschrift schon gesehen, Marren. Auf Pfandscheinen von vor dreihundert – nein, Quatsch, von vor einem Monat.“
  7. „Die Phiole hier summt, wenn dein Blechspatz daneben sitzt. Die ist echt.“
  8. „Nimm sie. Ohne Aufpreis. Sogar ein Pfandleiher kriegt manchmal Sodbrennen vor sechs Uhr.“
  9. „Wenn die Glocke läutet, taugt mein ganzes Regal keinen Pfifferling mehr.“
  10. „Sag Casimir, seine Schulden gelten heute nicht mehr. Es ist spät.“
- **Ahnungszeilen (Vertrauen 1–5):**
  - *Stufe 1:* „Du feilschst gar nicht mehr, oder? Irgendwie kenn ich diesen Blick.“
  - *Stufe 2:* „Eine der Phiolen wandert immer automatisch nach vorn, wenn du den Laden betrittst.“
  - *Stufe 3:* „Ich behalte nichts von dir zurück. Wäre irgendwie ein schlechtes Geschäft.“
  - *Stufe 4:* „Nimm mein Archivschlüsselchen, wenn es dir beim Rechnen hilft.“
  - *Stufe 5:* „Falls wir beide morgen noch zählen, streiche ich jedes Soll aus meinem Buch.“

### 4.15 `edda` – Prof. Edda Lindgren-Voss (Astronomin, Observatorium)
- **Zeitplan-Anker:** 06:00–12:30 `kuppel` (Orrery-Berechnungen & Resonanz-Tafel) · 12:30–16:00 `archivturm` (durchwühlt alte Protokolle vom 17. Mond) · 16:00–18:00 `kuppel` (berechnet im Wettlauf mit der Zeit den **Dämpfer** nach Lenores Skizze).
- **Beziehungen:** Verletzt durch Vespers Verrat am 17. Mond; schroff gegenüber ihrem Assistenten Fenwick; bewundert insgeheim Lenores Handwerkstalent.
- **Wunsch / Angst / Bogen:** *Wunsch:* recht zu behalten, bevor alles zu spät ist. *Angst:* recht zu haben, während niemand zuhört. *Bogen:* von verbitterter Eitelkeit zu echter Zusammenarbeit – berechnet den rettenden Dämpfer.
- **Krise (Akt 4 / 5):** *Vorher:* abweisend, gekränkt. *Nachher (mit S02 & Lenores Skizze):* verwandelt ihren Zorn in Präzision und liefert die rettenden Dämpferwerte.
- **10 Stimmzeilen:**
  1. „Resonanz, Marren. Nicht Magie. Physik. Fragmente reichen: Glied, Glocke, Ton.“
  2. „Am siebzehnten Mond lagen meine Berechnungen auf dem Ratstisch. Man hat gelacht.“
  3. „Dass die Gräfin wegschaut, ist Eitelkeit. Aber dass Anselm Vesper dagegen stimmt – das verzeihe ich ihm nie.“
  4. „Fenwick? Der Junge schreibt Zahlen sauber ab, aber seine Finger zittern immer vor dem Mittagessen.“
  5. „Sieh dir das Orrery an: Sobald die Jubiläumsglocke schwingt, reißt das Siebte Glied bei Punkt sechs.“
  6. „Deine Entlassung vor drei Jahren hätte meine Warnung verhindert – wären wir beide nicht so stur gewesen.“
  7. „Woher stammt diese halbe Dämpfer-Skizze?! Die Striche sind genial – und viel zu jung für dich.“
  8. „Lenore? Das Mädchen im Turm hat meinen halben Lebensabend in zehn Bleistiftstrichen gelöst.“
  9. „Gib mir dreißig Minuten und Catos Stimmmaß. Dann rechne ich dir die Welle tot.“
  10. „Auf Schlag sechs, Marren. Zeigen wir den Herren im Zeitrat, was Rechnen heißt.“
- **Ahnungszeilen (Vertrauen 1–5):**
  - *Stufe 1:* „Du unterbrichst meine Gleichung genau an der Stelle, wo sie stimmt.“
  - *Stufe 2:* „Eigenartig. Ich erkläre dir die Resonanz erst seit zwei Minuten, und du nickst bereits im Takt.“
  - *Stufe 3:* „Ich bin es gewohnt, allein recht zu haben. Mit dir ist es… erträglicher.“
  - *Stufe 4:* „Nimm meinen Originalsatz Tafeln. Wenn ich scheitere, sollst du nicht stolpern.“
  - *Stufe 5:* „Zusammen, Marren. Nicht für meinen Ruhm – für jede Zahl, die nach sechs noch bleibt.“

### 4.16 `fenwick` – Fenwick Aldous (Assistent, Observatorium)
- **Zeitplan-Anker:** 06:00–11:30 `kuppel` (ordnet Tafeln in O01/O02 und schreibt Berichte) · 11:30–14:00 `glashalle` (übergibt heimlich Abschriften an Vespers Boten) · 14:00–18:00 `kuppel` (putzt Linsen und ringt mit seinem Gewissen).
- **Beziehungen:** Fürchtet Eddas Enttäuschung; ließ sich von Vesper als „harmloser Protokollant“ einspannen.
- **Wunsch / Angst / Bogen:** *Wunsch:* endlich bewundert zu werden und dazuzugehören. *Angst:* Edda bitter zu enttäuschen. *Bogen:* vom ängstlichen Spitzel zum mutigen Verbündeten, wenn Marren ihn stützt.
- **Krise (Akt 4):** *Vorher:* beteuert Unschuld. *Nachher (gestützt statt verurteilt):* offenbart Vespers Meldezettel und übergibt Zugang zum Archivturm.
- **10 Stimmzeilen:**
  1. „Ich schreibe nur auf! Ich tue nichts, ich schreibe nur auf! Das ist doch kein Verbrechen.“
  2. „Meister Vesper hat gefragt, wie weit Professorin Edda mit dem Resonanzgutachten ist – mehr nicht!“
  3. „Sie hat nie ‚Danke, Fenwick‘ gesagt. Herr Vesper nennt mich immer bei meinem vollen Namen.“
  4. „Bitte, sagen Sie Edda nichts von den Abschriften. Sie würde mich vor die Tür setzen.“
  5. „Ja, das Paket ging direkt an den Vorsitzenden persönlich, jeden zweiten Tag um zwölf.“
  6. „Ich wollte niemandem schaden! Ich dachte, er beschützt uns vor Panik!“
  7. „In den alten Mappen im Archivturm liegt noch ein Entwurf mit denselben Zeichen wie auf Ihrem Werkzeug.“
  8. „Wenn Sie mich nicht verraten, gebe ich Ihnen meinen Schlüssel zum Nebenarchiv.“
  9. „Ich habe die letzte Meldung heute zurückgehalten. Zum ersten Mal überhaupt.“
  10. „Vielleicht… vielleicht bin ich heute für einmal auf der richtigen Seite.“
- **Ahnungszeilen (Vertrauen 1–5):**
  - *Stufe 1:* „Sie schreien mich gar nicht an? Sonderbar, ich hatte schon die Ausrede parat.“
  - *Stufe 2:* „Ihre Stimme beruhigt meine Hände mehr als jeder Vorwurf.“
  - *Stufe 3:* „Ich habe das Gefühl, Sie hätten mir schon einmal verziehen, bevor ich gestanden habe.“
  - *Stufe 4:* „Ich schreibe heute nichts mehr für das Rathaus auf – nur noch für Sie und Edda.“
  - *Stufe 5:* „Falls Wachen kommen, halt ich die Tür vom Archiv so lange zu, wie ich kann.“

### 4.17 `marta` – Schwester Marta Wend (Ordensschwester, Observatorium / Uhrwerk)
- **Zeitplan-Anker:** 06:00–13:00 `archivturm` (betet und pflegt Chroniken in der Kapelle der Stunde O04) · 13:00–15:30 `kuppel` (spricht still mit dem Wind oben auf der Plattform) · 15:30–18:00 `vorhalle_uhrwerk` (wartet bei den Glockenpfeilern auf die Stunde).
- **Beziehungen:** Hört als Echo-Trägerin Stimmen aus vergangenen Schleifen; schützt die stille Erinnerung an die Verlorenen; widersetzt sich Vesper innerlich, deutet den Fall aber anfangs als Erlösung.
- **Wunsch / Angst / Bogen:** *Wunsch:* Sinn in ihren inneren Bildern zu finden. *Angst:* dass ihre Visionen bloß Wahn sind. *Bogen:* von sanfter Schicksalsgewissheit zu Zweifel und echtem Mut – oder im Ordens-Ende zur Vollendung.
- **Krise (Akt 4 / 5):** *Vorher:* predigt geduldig *„Die Stunde richtet nicht, sie erinnert“*. *Nachher:* erkennt, dass ihre Visionen echte Nachbilder aus 1.213 Schleifen sind.
- **10 Stimmzeilen:**
  1. „Wir fallen nicht, Kind. Wir werden erinnert. Es ist ein Unterschied, auch wenn er sich gleich anfühlt.“
  2. „Das alte Wort des Ordens steht am Tor: Die Stunde richtet nicht, sie erinnert.“
  3. „In meinen Träumen brennen tausend Morgenröten übereinander. Immer derselbe dritte Nebelmond.“
  4. „Dein kleiner Vogel trägt den Namen einer Toten nicht umsonst auf seiner Melodie.“
  5. „Ich dachte lange, das Weißmeer sei unsere Gnade. Nun sehe ich die Tränen in seinen Wolken.“
  6. „Der Vorsitzende betet nie. Er zählt nur die Atemzüge eines einzigen Kindes.“
  7. „Wenn die Glocke die Schuld der Stadt ausspricht, bricht nicht der Himmel, sondern ein Herz.“
  8. „Auch Vergebung braucht Mut, Marren – mehr als das Ziehen eines Glockenseils.“
  9. „Manchmal sehe ich im Traum nur einen einzigen Vogel, der nach oben fliegt statt in den Nebel.“
  10. „Was auch immer um sechs geschieht: Ich halte Wache bei dir.“
- **Ahnungszeilen (Vertrauen 1–5):**
  - *Stufe 1:* „Du warst in meinem Morgengebet, ohne dass mein Verstand deinen Namen kannte.“
  - *Stufe 2:* „Wenn du schweigst, höre ich dieselben Glockenechos wie hinter meinen geschlossenen Augen.“
  - *Stufe 3:* „Deine Geduld trägt das Gewicht vieler alter Tage – ich erkenne sie wieder.“
  - *Stufe 4:* „Ich erzwinge keine Gnade mehr. Ich vertraue deinem Schritt.“
  - *Stufe 5:* „Gehe hinauf ins Herz. Die Stunde erinnert sich an uns beide.“

### 4.18 `vesper` – Meister Anselm Vesper (Vorsitzender des Zeitrats, Gegenspieler)
- **Zeitplan-Anker:** 06:00–07:30 `zahnradplatz` (spaziert wie zufällig am Morgen an Marrens Weg vorbei, `F045`) · 07:30–10:30 `glashalle` (führt ruhig die Ratsgeschäfte) · 10:30–16:00 `vorhalle_uhrwerk` (überwacht das Räderwerk und empfängt Fenwicks Notizen) · 16:00–18:00 `herz_chronarch` (wartet bei Lenore und der Herzfeder in der Herzkammer).
- **Beziehungen:** Marrens alter Lehrmeister und einstiger engster Freund; Lenores Vater; manipuliert Gräfin, Roth und Fenwick ohne Gewalt, allein über Höflichkeit und Weglenkung.
- **Wunsch / Angst / Bogen:** *Wunsch:* Lenore im lebendigen Tag zu bewahren. *Angst:* dass Lenore erkennt, wie sehr er sie in eine Maschine sperrt – und ihn bittet loszulassen. *Bogen:* väterliche Wärme weicht schmerzhafter Offenlegung; kein Bösewicht, sondern ein gebrochener Freund.
- **Krise (Finale in der Herzkammer):** *Vorher:* charmante Ablenkungen („Wir wissen beide…“). *Nachher:* zerbricht erst, wenn Lenore (Vertrauen 5) ihn selbst bittet loszulassen, oder wenn ihm `F062` / `F061` entgegengehalten werden.
- **10 Stimmzeilen:**
  1. „Marren! Wie lange ist das her, drei Jahre? Du siehst aus, als hättest du dich selbst im Keller vergessen.“
  2. „Ein Mann in meinem Alter hat nur Geheimnisse. Das sind die einzigen Dinge, die mit den Jahren nicht schlecht werden.“
  3. „Ich habe dich nie belogen, Marren. Ich habe nur ausgewählt, welche Wahrheit du heute brauchst.“
  4. „Damals im Jahr zweihundertelf musste ich dich entlassen – sonst hätte der Rat dich gebrochen.“
  5. „Wir wissen beide, wie wenig Gnade diese Stadt für Warner übrig hat.“
  6. „Schau sie dir an an ihrer Werkbank. Sechzehn Jahre alt, lebendig, lachend – wer hat das Recht, ihr die sechste Stunde zu schenken?“
  7. „Seite eins? Es gibt nur eine Feder, Marren. Was nützt eine Kette, wenn sie ohne uns reißt?“
  8. „Am siebzehnten Mond stimmte ich gegen Edda, ja. Weil ich Angst vor dem Umbau hatte. Ich hab den Preis mit jeder Sekunde bezahlt.“
  9. „Du hast die Herzfeder damals genauso gewollt wie ich. Vergiss das nicht, wenn du mich richtest.“
  10. „Lenore… wenn du selbst es verlangst, lasse ich die Feder los. Nicht eher.“
- **Ahnungszeilen (Vertrauen 1–5 — bei Vesper als tragische Erkennung der eigenen Schuld):**
  - *Stufe 1:* „Du fragst heute mit genau jener Neigung des Kopfes wie vor vierhundert Tagen…“
  - *Stufe 2:* „Wie schön, dich wieder lächeln zu sehen. Gestern warst du so still um diese Stunde.“
  - *Stufe 3:* „Glaub mir, manchmal beneide ich dich um das Vergessen.“
  - *Stufe 4:* „Wenn du alles weißt, Marren – wirst du mich dann immer noch einen Freund nennen?“
  - *Stufe 5:* „Ich bin müde vom Bewahren, alte Freundin. Vielleicht war es schon lange genug.“

### 4.19 `lenore` – Lenore Vesper (16, Uhrmacher-Lehrling, Uhrwerk)
- **Zeitplan-Anker:** 06:00–14:30 `vorhalle_uhrwerk` (arbeitet an ihrer Werkbank in der Zahnradkathedrale, entwirft die Dämpfer-Skizze) · 14:30–18:00 `herz_chronarch` (prüft Zahnräder in der Herzkammer; **16:50 Gefahrenmoment, falls ihr die Wahrheit zu früh gesagt wird**).
- **Beziehungen:** Liebt ihren Vater, ahnt aber seine Überkontrolle; liebt ihre Patin Marren instinktiv ohne sich an die Schleifen zu erinnern; summt ihr Werkbank-Lied (`F064`).
- **Wunsch / Angst / Bogen:** *Wunsch:* etwas Eigenes bauen, das Meridian wirklich rettet (der Dämpfer!). *Angst:* dass Vater sie nur wie ein kostbares Uhrwerk unter Glas hält. *Bogen:* von spöttischem Lehrlingsstolz zu tragischer Größe, wenn sie mit Vertrauen 5 ihren Vater bittet loszulassen.
- **Krise (16:50 Zu frühe Wahrheit):** *Vorher:* fröhlich, erfinderisch. *Nachher (falls `F051` zu früh / unter Vertrauen 4 offenbart wird):* bricht in Panik aus, flieht tiefer in die Herzkammer, die Schleife flackert instabil.
- **10 Stimmzeilen:**
  1. „Papa sagt, Zahnräder lügen nicht. Ich glaube, er hat noch nie ein kaputtes gesehen.“
  2. „Warte mal – warum kenne ich diese alte Werkbank-Melodie? Dein Spatz pfeift sie ja ganz richtig!“
  3. „Du fasst die Pinzette genauso an wie ich. Wer hat es dir beigebracht – oder du mir?“
  4. „Ich baue an einem Resonanzdämpfer. Papa hält mich klein mit Routine, aber ich kann rechnen!“
  5. „Welches Datum haben wir? Den dritten Nebelmond, natürlich. Morgen kommt doch der vierte… oder?“
  6. „Komisch, in dem großen Messingspiegel hier drüben sehe ich manchmal nur Schatten statt meiner selbst.“
  7. „Wenn Papa mich ansieht, wirkt er immer, als wollte er mich mit Lack überziehen, damit kein Staub fällt.“
  8. „Nimm meine Skizze mit zu Professorin Edda, wenn du denkst, sie taugt etwas!“
  9. „Was sagst du da?! Dass ich um sechs… nein, das ist ein schlechter Scherz! Geh weg!“ *(16:50-Krise)*
  10. „Papa, schau mich an. Kein Uhrwerk bleibt ewig auf demselben Schlag stehen. Lass mich gehen.“ *(Vertrauen 5)*
- **Ahnungszeilen (Vertrauen 1–5):**
  - *Stufe 1:* „Bei dir ist es sofort warm, als hätte ich keine Angst vor Fehlern mehr.“
  - *Stufe 2:* „Ich habe plötzlich das Gefühl, du hättest mir versprochen: ‚Morgen reparieren wir es zusammen.‘“
  - *Stufe 3:* „Wenn du meine Hand führst, weiß mein Handgelenk den Weg von allein.“
  - *Stufe 4:* „Egal was Papa verschweigt – dir glaub ich jedes Wort.“
  - *Stufe 5:* „Ich hab keine Angst vor morgen, Patin. Halt nur meine Hand, wenn wir es Papa sagen.“

### 4.20 `fruehere` – Die Frühere (Echo-Automat von Marren, Uhrwerk)
- **Zeitplan-Anker:** 06:00–18:00 `vorhalle_uhrwerk` / `herz_chronarch` (aktiviert ab Erreichen des Uhrwerks und der eigenen Vergangenheit).
- **Beziehungen:** Ist Marren selbst aus älteren Iterationen der 1.213 Schleifen. Baute **Tick**, versteckte die Notizen und schuf den Tresor.
- **Wunsch / Angst / Bogen:** *Wunsch:* dass die nächste Marren sich nicht mehr allein fühlt und endlich wählt. *Angst:* dass erneut alles verblasst und Schleife 1.214 sinnlos beginnt. *Bogen:* Übergabe der eigenen Verantwortung.
- **10 Stimmzeilen:**
  1. „Wenn du das liest, hast du mich schon wieder vergessen. Das ist in Ordnung.“
  2. „Du hast mich nicht gebaut, um zu entkommen. Du hast mich gebaut, um nicht allein zu sein.“
  3. „Tag vierhundertzwölf: Brun lachte um elf Uhr vierzehn. Ich habe nicht gewusst, dass sie lachen kann.“
  4. „Tag siebenhundertachtundachtzig: Ich habe Tick das ‚M.‘ ins Gehäuse geritzt. So bleibst du mir nahe.“
  5. „Tag neunhundertfünf: Seite eins lag plötzlich verändert im Tresor. Jemand streicht meine Spur.“
  6. „Der Zähler unter der Hauptplatte lügt nicht. Sieh nach der Zahl hinter der zwölften Rippe.“
  7. „Du hast Lenore versprochen: ‚Morgen reparieren wir es zusammen.‘ Deshalb tickt der Vogel noch.“
  8. „Hasse Vesper nicht zu schnell. Schau in den Spiegel der Herzkammer – dort standen wir zu zweit.“
  9. „Ich lege dir meinen Rest an Erinnerung in die Hand. Mehr konnte ich durch das Vergessen nicht retten.“
  10. „Dieses Mal muss keine nächste Marren alles von vorn beginnen. Wähle jetzt.“
- **Ahnungszeilen (Vertrauen 1–5):**
  - *Stufe 1:* „Der Phonograph knistert wärmer, sobald deine Hand das Messing berührt.“
  - *Stufe 2:* „Aufnahme ergänzt: ‚Sie steht wieder vor mir – müde, aber entschlossen.‘“
  - *Stufe 3:* „Die Nadel springt auf meine beste Erinnerung: ‚Pips Lachen am Brunnen.‘“
  - *Stufe 4:* „Kein Echo mehr – du bist mir endlich eingeholt.“
  - *Stufe 5:* „Alles ist bereit. Vergib dir selbst zuerst.“

---

## 5. Szenenpläne für alle fünf Akte (inkl. Gefühlskurve 1–10 pro 15-Minuten-Tag)

Jeder Akt korrespondiert mit einem Bezirk, einer Leitfrage, einer Pflichtroute und optionalen Vertiefungen. Die Gefühlskurve (1–10) bildet den emotionalen Verlauf eines 15-Minuten-Schleifentags ab.

| Echtzeit / Spielzeit | Akt-Phase | Gefühl (1–10) | Kernereignis |
|---|---|---|---|
| 00:00–02:00 (06:00–07:36) | Erwachen & Taktfindung | 3 (Geborgenheit / Müdigkeit) | Aufwachen in Dachkammer, Tick aufziehen, Vesper-Zufall (`F045`) |
| 02:00–05:00 (07:36–10:00) | Spuraufnahme & Lieferung | 5 (Neugier) | Bruns 09:40-Lieferung, Tresor öffnen, Pip & Fenn befragen |
| 05:00–08:30 (10:00–12:48) | Erste Krise & Intrige | 7 (Anspannung) | **11:15 Funkenbrand bei Brun**, Passierschein, Aufstieg ins Glasviertel |
| 08:30–11:30 (12:48–15:12) | Maskenspiel & Gewissensdruck | 6 → 8 (Ironie → Schwere) | **14:00 Maskenball**, **14:20 Prismen-Trick**, Das Dritte Gesicht (`F062`), Kais |
| 11:30–14:00 (15:12–17:12) | Große Enthüllung | 9 (Schwindel / Schock) | Observatorium, **Handschrift-Test (`S04`)**, **16:50 Lenore-Gefahr** |
| 14:00–15:00 (17:12–18:00) | Finale & Entscheidung | 10 (Katharsis / Grauen) | Zeitratssaal, Die Frühere, **17:50–17:58 Überfahrt-Wahl**, Herzkammer |

- **AKT 1 – Die Zahnradgassen (`zahnradgassen`) · „Wer bin ich, und warum erinnere ich mich?“**
  - *Schlüsselszene:* **Der Funkenbrand bei Brun (11:15)** – Eingreifen über `giesserei` rettet Brun und Lehrlinge; Welt reagiert spürbar auf Handlung.
  - *Pflichtgespräche:* Pip (Morgen-Bote), Brun (Siebtes Glied & 09:40-Lieferung), Wachtmeister Grau (Passierschein).
  - *Optionale Gespräche:* Mathilde (Hinterausgang & Brot), Dr. Fenn (Traumprotokolle & Ankerwasser), Anselm Vesper (harmloser Morgen-Zufall 06:15–07:30).
  - *Rätsel:* Werkbank-Spiegel & Tick (`F003`), Tresor-Code `0940` aus Bruns Lieferzeit, Verknüpfung **`S01`** (Grauzinn im Siebten Glied).
  - *Tor zu Akt 2:* `S01` + Graus Passierschein (`fakt_passierschein_glasviertel`).

- **AKT 2 – Das Glasviertel (`glasviertel`) · „Wer hat Interesse an diesem Absturz?“**
  - *Schlüsselszene:* **Das Dritte Gesicht (Hinterzimmer im Maskenball)** – Mit Rabenfrau-Maske & Passwort „Dritter Takt“ zeigt Isolde das Protokoll des 17. Mondes (`F062` mit Vespers Gegenstimme).
  - *Pflichtgespräche:* Gräfin Seraphine, Isolde Vaux (Maske & Hinterzimmer), Cato Lindqvist (erkennt Lenores Lied in Tick).
  - *Optionale Gespräche:* Lord Casimir Dray (Schulden & ehrlicher Moment), Bürgermeister Roth (Siegel).
  - *Rätsel:* **14:20 Prismen-Trick** am Rathaus-Bleiglas enthüllt umgeschichtete Wartungsgelder (`F026`) und die Fälschung „Kette“ (`F061`); Verknüpfung **`S02`**.
  - *Tor zu Akt 3:* `S02` + Casimirs Schuldschein oder Isoldes Spur (`fakt_tiefenkais_weg`).

- **AKT 3 – Die Tiefenkais (`tiefenkais`) · „Was bin ich bereit zu opfern?“**
  - *Schlüsselszene:* **Die Überfahrt-Wahl (17:50–17:58)** – Zwölf Plätze auf der *„Weißen Witwe“*, mehr Menschen als Bänke. Jede Entscheidung trägt Namen und Gesicht.
  - *Pflichtgespräche:* Kapitänin Mags Strand (Frachtkontrolle & Boot), Yara Selk (43.200-Sekunden-Beweis `F048`).
  - *Optionale Gespräche:* Barnabas (Nebelgezeiten & Land-Seekarte), Mordecai Pell (Phiolen & freiwillige Rückgabe).
  - *Rätsel:* Kielkammer-Inspektion an Glied 7, Abgleich von echten vs. gefälschten Erinnerungsphiolen, Verknüpfung **`S03`**.
  - *Tor zu Akt 4:* `S03` + Yaras Messdaten (`fakt_observatorium_einladung`).

- **AKT 4 – Das Observatorium (`observatorium`) · „Wer hat den Chronarch gebaut?“**
  - *Schlüsselszene:* **Die Handschrift** – Marren legt Seite 1 neben die Chronarch-Konstruktionspläne im Archiv der Messungen: identische eigene Handschrift (`S04`). Schwarzblende, Tick schweigt.
  - *Pflichtgespräche:* Prof. Edda Lindgren-Voss (Resonanz & Dämpfer), Fenwick Aldous (Geständnis der Meldungen an Vesper).
  - *Optionale Gespräche:* Schwester Marta Wend (Echo-Visionen & Motto des Ordens).
  - *Rätsel:* Orrery-Resonanztest (`F065`), Radierspur-Analyse (`S06`: „Kette“ statt „Feder“), Entlarvung Vespers (`S05`).
  - *Tor zu Akt 5:* `S05` + Roths Amtssiegel (oder Pips Schleichroute im Schacht -> `fakt_zugang_uhrwerk`).

- **AKT 5 – Das Uhrwerk (`uhrwerk`) · „Was tue ich mit dem, was ich weiß?“**
  - *Schlüsselszene:* **Das Gespräch mit der Früheren** am Automaten (*„Du hast mich gebaut, um nicht allein zu sein“*) und die Begegnung mit Vesper & Lenore in der Herzkammer.
  - *Pflichtgespräche:* Die Frühere, Lenore Vesper (Werkbank & Spiegel-Glitch bei früher Wahrheit 16:50), Anselm Vesper.
  - *Rätsel:* Verborgenes Zählwerk im Chronarch (**1.213 Tage**, `F063`), Resonanz-Dämpfer + Catos Gegenton (`S08`), Entscheidung über eines der sechs Enden.

---

## 6. Foreshadowing-Matrix & Faktengraph (155 Fakten, 62 Schlussfolgerungen)

Jede der zentralen Twist-Schlussfolgerungen (`S01`–`S08` plus `S09` für `F051`) besitzt mindestens **drei frühere Vorzeichen**:

| Schlussfolgerung | Kanonisches Ziel | Mindestens 3 frühe Vorzeichen (vor der Enthüllung) |
|---|---|---|
| **S01** Grauzinn-Pfusch im Siebten Glied | `F094` | `F004` (09:40 Lieferung), `F006` (Grauzinn-Späne), `F013` (überhitzter Blasbalg), `F007` (Bote in grauer Livree) |
| **S02** Das Dritte Gesicht (Zeitrat wusste alles) | `F095` | `F025` (gekürzter Wartungsetat), `F026` (14:20 Prismen-Trick), `F030` (Protokoll 17. Mond), `F034` (Kai-3-Befehl) |
| **S03** Die Schleife ist eine exakte Maschine | `F096` | `F046` (12t Glockenerz), `F047` (gleiche Nebelgezeiten), `F048` (43.200 Sek. ohne Abweichung), `F055` (Gestade-Karte) |
| **S04** Ich habe den Chronarch gebaut | `F097` | `F003` (Tick „M.“), `F004` (Tresor-Code 0940), `F011` (Fenn: „Uhr für Ewigkeit“), `F012` (Pip: „Schultern wie die Frau im Turm“), `F067` (gleiches Uhrmacherzeichen auf Werkzeug & Chronarch) |
| **S05** Anselm Vesper ist der Gegenspieler | `F098` | `F045` (Morgen-Zufälle), `F033` (Abdruck seiner Taschenuhrkette am Protokoll), `F072` (Fenwicks Meldungen an Vesper), `F062` (Gegenstimme 17. Mond), `F073` („Ich habe sie nie gehen lassen“) |
| **S06** Seite 1 ist eine Fälschung („Kette“ statt „Feder“) | `F099` | `F005` (steife Schrift auf Seite 1), `F061` (Prismen-Radierspur „Kette“), `F068` (Abkürzungen echter Marren-Seiten vs ausgeschrieben auf Seite 1), `F074` (gleiche Tintenstärke, falsche Strichführung) |
| **S07** Marrens Erinnerung ist der Treibstoff | `F052` | `F057` (Fenn: „Etwas Warmes verlässt Sie“), `F058` (Standuhr „Die Heimkehr“ flackert), `F059` (Tick klickt heller bei Verlust), `F049` (Pells Erinnerungsphiolen) |
| **S08** Die Schleife ist ein Werkzeug / Dämpfer-Ausweg | `F054` | `F048` (43.200 Sek. Takt), `F047` (planbare Gezeiten), `F040` (Cato hört sinkenden Grundton), `F069` (halbfertige Dämpfer-Skizze in Lenores Bank) |
| **S09** Lenore starb am Tag Null (`F051`) | `F051` | `F070` (fehlendes Spiegelbild in Kathedrale), `F071` (Vespers Tisch immer für zwei gedeckt), `F075` (Lenore kennt kein Datum nach dem 3. Nebelmond), `F076` (Tick pfeift in ihrer Nähe leiser) |

*(Die vollständige Liste aller 155 Fakten `F001–F155` und 62 Schlussfolgerungen `S01–S62` ist maschinenlesbar in `src/data/factsAndDeductions.json` hinterlegt und wird automatisch gegen diese Tabelle geprüft.)*

---

## 7. Alle sechs vollständigen Enden & Epilog-Bausteine

### Ende 1: „Der Letzte Schlag“ *(Schleife brechen)*
- **Bedingung:** Zugang zur Herzkammer (`F097` + `F052` oder Entschluss an der Herzfeder).
- **Ton:** Friedlicher, schmerzhafter Abschied.
- **Schlussszene:** Marren löst und zerschlägt die überzogene Herzfeder. Die Stadt neigt sich um 18:00 wirklich ins Weißmeer – kein Reset schneidet die Sekunde mehr ab. Unten an den Gassen und Stegen schenkt die gewonnene Zeit jedem Vertrauten noch einen echten letzten Augenblick: Brun hält Marrens Hand, Pip singt gegen das Dröhnen an, Mathilde teilt das letzte warme Brot.
- **Personalisierter Epilog-Baustein:** Alle NPCs mit **Vertrauen ≥ 3** erscheinen namentlich mit ihrem letzten ruhigen Satz im Abspann.

### Ende 2: „Das Ewige Heute“ *(Schleife reparieren)*
- **Bedingung:** Bruns neues/stabilisiertes Ersatzglied oder Stabilisierung der Feder bei Vesper.
- **Ton:** Süßer Horror.
- **Schlussszene:** Marren speist den Rest ihrer Erinnerungen freiwillig in das Federwerk ein. Der Riss schließt sich. Am nächsten Morgen um 06:00 scheint freundliches Licht durch die Werkstatt. Marren lächelt ohne jede Last – sie weiß nicht mehr, wer sie war. Der Vogelständer auf der Werkbank ist leer; Tick ist fort. Im letzten Bild des Abspanns pfeift allein Lenore im Turm ihre Werkbank-Melodie.

### Ende 3: „Die Überfahrt“ *(Flucht über den Nebel)*
- **Bedingung:** Mags’ Kutter *„Weiße Witwe“* klar (`F050`), Barnabas’ Gezeitenfenster (`F047`) & `S03` / Evakuierungsentscheidung bis 17:58.
- **Ton:** Hoffnung mit hohem moralischem Preis.
- **Schlussszene:** Um 17:50 legen die Taue ab. Höchstens zwölf Passagiere passen an Bord der *„Weißen Witwe“*; alle anderen bleiben hinter der Nebelwand zurück. Hinter dem Heck dröhnt der letzte Schlag Meridians. Nach langer Fahrt lichtet sich das Weißmeer – vor dem Bug liegt kein goldener Triumph, nur graues Wasser, Salz und echtes Gras an einem fremden Gestade.
- **Personalisierter Epilog-Baustein:** Zeigt explizit die Geretteten an Bord (*„Dabei: …“*, bis zu 12 Namen) und die Zurückgebliebenen (*„Nicht dabei: …“*).

### Ende 4: „Das Heilige Fallen“ *(Orden der Letzten Stunde)*
- **Bedingung:** Schwester Martas Vertrauen (`≥ 3`) + Wissen um Martas Visionen & das Motto des Ordens (`F053` + Ordens-Spur).
- **Ton:** Düster, erhaben, still.
- **Schlussszene:** Marren steigt selbst in die Glockenstube und zieht das schwere Seil der Jubiläumsglocke. Unten lächelt Schwester Marta im Wissen, dass ihre inneren Bilder kein Wahn waren – nur falsch gedeutet als Aufschub statt Vollendung. Meridian fällt als Gnade in das Weißmeer. Letztes Bild: Ein einziger Vogel steigt senkrecht in den freien Himmel auf.

### Ende 5: „Neunzehn Uhr“ *(Wahres Ende)*
- **Bedingung:** Wahrheit aufgedeckt (`S04`, `S05`, `S08`, `F051`, `F054`), Eddas Dämpfer (`flag_daempfer_bereit`), Catos Gegenton (`flag_gegenton_bereit`), vertrauensvolle Verbündete (`minTrustedCount ≥ 3`).
- **Ton:** Reife Katharsis. Nicht „alles wird gut“, sondern „es geht weiter“.
- **Schlussszene:** Der Perfekte Tag greift ineinander: Das Siebte Glied wird abgefangen, Eddas Dämpfer teilt die Schwingung, Catos Akkord fängt den Schlag ab. Die Uhr zeigt **18:01** – zum ersten Mal seit 1.213 Tagen. Alle gestohlenen Erinnerungen stürzen zurück in Marrens Brust, einschließlich **Lenores Tod am Tag Null**. Drei Varianten des Abschlusses:
  - *Vergebung:* Vesper tritt von der Maschine zurück; Tage später sitzen Marren und Anselm still nebeneinander an Lenores Grab.
  - *Abrechnung:* Mit Wachtmeister Grau und den Protokollen des 17. Mondes wird Vesper gestellt – kurz, bitter, gerecht.
  - *Opfer (erfordert Lenore-Vertrauen 5 + `F051`):* Lenore bittet ihren Vater zu gehen; im letzten Moment hält Vesper selbst die Splitterfeder allein an der Bruchstelle, damit Lenore noch einen einzigen echten Abend erleben darf.

### Ende 6: „Ausschlafen“ *(Geheimes Ende)*
- **Bedingung:** Marren bleibt in **drei verschiedenen Schleifen** im Bett liegen und verschläft bewusst den gesamten Tag.
- **Ton:** Warm-absurd, versöhnlich komisch.
- **Schlussszene:** Kein Klopfen von Brun, keine Hektik am Marktplatz. Tick sitzt auf dem Pfosten und pfeift ein leises Schlaflied. Draußen fällt die Stadt im Nebel, doch Marren zieht die Decke bis ans Kinn und murmelt: *„Dann eben morgen.“* Im Abspann schlägt eine kleine Standuhr nicht zwölf Uhr, sondern sanft *„Gute Nacht“*.
