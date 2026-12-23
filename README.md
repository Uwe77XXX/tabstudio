# TabStudio 1.0.6 – Noten & Gitarre

Eine statische, deutschsprachige Progressive Web App (PWA) ohne Server, Abonnements, API-Schlüssel oder externe Bibliotheken. Für E-Gitarre in Standardstimmung (E A D G H e). Eigene Musikstücke und Entwurf werden im lokalen Browser-Speicher gespeichert.

## GitHub Pages – Veröffentlichung

1. ZIP entpacken. In GitHub ein neues Repository erstellen, z. B. `tabstudio` (für GitHub Pages mit kostenlosem Konto öffentlich).
2. **Den Inhalt des entpackten GitHub-Pakets** (nicht die ZIP-Datei) ins Hauptverzeichnis des Repositorys hochladen; `index.html`, `app.js`, `music.js`, `styles.css`, `manifest.json`, `sw.js`, `icons/` und die Beispieldatei müssen zusammenbleiben. Auch die leere `.nojekyll`-Datei hochladen, sofern sichtbar.
3. Repository → Settings → Pages → Build and deployment → Deploy from a branch. Branch `main`, Ordner `/ (root)`, speichern.
4. Sobald GitHub Pages bereit ist, die dort angezeigte Website öffnen. Übliche Adresse: `https://<GitHub-Name>.github.io/tabstudio/`.
5. Android (Chrome): Browser-Menü → „App installieren“ oder „Zum Startbildschirm hinzufügen“. Auf Windows (Chrome/Edge): Installationssymbol in der Adressleiste oder im Menü. Die App funktioniert auch normal im Browser. Nach dem ersten vollständigen Laden über HTTPS kann sie offline geöffnet werden.

Zum rein lokalen Test: in diesem Verzeichnis einen Webserver starten, z. B. `python -m http.server 8000`, dann http://localhost:8000 öffnen. Die HTML-Datei kann auch direkt geöffnet werden, dabei stehen PWA-Installation und Offline-Cache nicht zur Verfügung.

## Module

- **Noten & Griffbrett:** Note anklicken → identische klingende Positionen werden markiert. Saite/Bund anklicken → passende Note leuchtet auf. Standardstimmung, bis 24 Bünde, Stammtöne/Chromatik, Kreuz-/Be-Variante, Notennamen ein-/ausblenden, Ton an/aus. Die Gitarrennotation zeigt den Ton eine Oktave höher als er klingt; die Bezeichnung unter dem Notensystem ist ausdrücklich klingend.
- **Lernmodi:** Freies Entdecken, Note → Griffbrett, Griffbrett → Note sowie 60-Sekunden-Challenge mit lokalem Rekord. Gleich klingende Griffpositionen werden bei der Zuordnung akzeptiert.
- **Noteneditor:** einstimmige Noten und Pausen eingeben, ändern, einfügen, löschen. Tonlängen, Tempo und Taktart. Automatische Tabulatur darunter. Die Griffwahl optimiert einfache Lage-/Bundwechsel (Anfänger, Rock/Metal, Solo, eigene bevorzugte Lage). Eine nicht spielbare Note im gewählten Bundbereich wird als × markiert.
- **Bibliothek:** Stücke lokal speichern, öffnen, üben, löschen. JSON-Export für Datensicherung und Austausch.
- **Übungsstudio:** synthetische Tonwiedergabe mit Noten-/Tab-/Griffbrettmarkierung; Tempo 30–240 BPM, Endlosschleife.
- **Notenblatt:** Noten, TAB oder beides; Zoom mit automatischem Zeilenumbruch, automatische Scroll-Verfolgung, Lesemodus über „Leiste ausblenden“ und schwarzer Hintergrund über „Dunkel“. Im Lesemodus bleiben Leiste, Wiedergabe und Stopp erreichbar. Beide Ansichtsoptionen werden lokal gespeichert. **Rhythmus:** zusätzliche zeitproportionale TAB-Ansicht mit den Zählzeiten des gewählten Takts, Unterteilungen, größeren Dauerzahlen und Haltebalken. Pausen sind P mit gestricheltem Balken; Halte- und freie Felder haben keine Bundzahl. Die Dauer ist hier in Zählzeiten (Nenner der Taktart) angegeben. Je nach Zoom können lange Takte auf mehrere Zeilen umgebrochen werden, ohne zusätzliche Taktstriche zu setzen.
- **Import:** TabStudio-JSON (Datei oder eingefügter Text) und begrenztes, unkomprimiertes MusicXML mit einer einzelnen Melodiestimme. MusicXML-Import prüft die gewünschte Oktavkonvention.
- **Noten scannen:** Bild-/Kameraauswahl und Vorschau bzw. PDF-Dateiauswahl. Noch **keine integrierte optische Notenerkennung (OMR)**. Als Übergang: Vorlage in der App kopieren, Notenblatt in ChatGPT hochladen, Noten in TabStudio-JSON erzeugen lassen, die Datei importieren und gegen das Blatt prüfen.

## Dateiformat

Siehe `Erste-Schritte.tabstudio.json`. MIDI-Werte sind klingend: E2 = 40, A2 = 45, D3 = 50, G3 = 55, H3 = 59, e4 = 64. Bis E6 = 88 (24. Bund). `duration` gibt die Dauer in Viertelschlägen an: 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4. `midi: null` ist eine Pause. `flat: true` bevorzugt die Be-Schreibweise. `beats` und `beatType` beschreiben die Taktart. `tempo` ist Viertelschläge pro Minute.

Beispiel:
```json
{"format":"tabstudio","version":1,"title":"Meine Melodie","tempo":80,"beats":4,"beatType":4,"events":[{"midi":64,"duration":1},{"midi":67,"duration":0.5},{"midi":null,"duration":0.5},{"midi":64,"duration":2}]}
```

## Grenzen dieser Version / nächste Schritte

- Keine automatische Erkennung aus Bildern oder PDFs, keine Akkorde, Mehrstimmigkeit, Triolen, Haltebögen, automatische Wiederholungen, vollständige Notensatz-/Tonartlogik oder Gitarristen-spezifische Artikulationen. Einfache MusicXML-Dateien werden akzeptiert; anspruchsvollere Dateien können abgelehnt werden. Taktgrenzen werden bei passenden Dauern gezeichnet; über Taktgrenzen reichende Noten erfordern manuelle Korrektur.
- MIDI-/REAPER-Anbindung, alternative Stimmungen, Audio-/Spielanalyse und Schlagzeug folgen später.
- Die akustische Wiedergabe dient als Lernhilfe und nicht als präzises Aufnahme- oder Timing-Messinstrument.
- Browserdaten sind geräte- und installationsbezogen. Das Löschen von Website-Daten entfernt Bibliothek und Rekord. Stücke daher regelmäßig als JSON exportieren. Keine Synchronisation.
- Foto-/PDF-Auswahl lädt die Datei nicht zu einem Server hoch; der optionale ChatGPT-Workflow erfolgt außerhalb der App.
- GitHub Pages ist öffentlich. Deine lokal gespeicherten Stücke werden nicht automatisch veröffentlicht.

## Dateien

- index.html: App-Grundgerüst
- styles.css: responsives Design
- music.js: Ton-/Tab-Logik, Validierung und MusicXML-Import
- app.js: Modulansichten und Interaktion
- manifest.json, sw.js, icons/: Installation und Offline-Modus
- Erste-Schritte.tabstudio.json: originale Beispielmelodie
