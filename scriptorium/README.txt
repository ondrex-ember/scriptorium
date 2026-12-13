SCRIPTORIUM — Illuminated Bibliotheca / Studovna v1.2

Instalace (VS Code, bez patchovacího skriptu):
1. Zálohuj původní src/systems/StudovnaSystem.js a public/styles/illuminated-library-study.css.
2. Složky src a public z tohoto ZIPu zkopíruj do kořene scriptorium/ a potvrď přepsání.
3. V src/shell.html nahraď dosavadní odkaz na illuminated-library-study.css jediným řádkem:
   <link rel="stylesheet" href="/styles/illuminated-library-study.css?v=1.2">
   Nepřidávej druhý odkaz. Ostatní styly a navigaci neměň.
4. Proveď běžný build projektu (node build.js ze složky scriptorium/). Ověř v dist/ přítomnost nového JS v index.html a nových assetů v ui/illuminated/library/study/.
5. Při nasazení PWA zvyš verzi CACHE_NAME v public/sw.js dle stávajícího pravidla projektu a znovu sestav. Pro lokální test lze použít Ctrl+Shift+R nebo DevTools Application > Service Workers > Bypass for network. Nemaž localStorage ani data uložené hry.

Obsah: kompletní StudovnaSystem.js, CSS a 12 WebP souborů (včetně původních grafik obsazených míst a stavů dveří/stavby). Výpůjčky a jiné záložky nejsou součástí tohoto patche.

Desktop: jedna společná scéna 2:1, HTML jmenovky, při obsazení malé grafické portréty v jmenovkách. Na mobilu se při vnitřní šířce do 740 px zobrazí kompaktní horizontální karty s plnou odpovídající ilustrací a registr pod nimi. V mimořádně úzkém prostoru do 230 px karty přejdou na vertikální layout. Registr na desktopu vykresluje max. pět záznamů na dvě strany knihy, na mobilu ve svislém čitelném seznamu. Žádné popisky nejsou součástí grafiky. Datum a logika zůstávají shodné s předchozí verzí.

Ověření: node --check; samostatná komponenta v Chromiu s modelovými daty a třemi testovacími paletami, šířky viewportu 230–1200 px, 0/5 záznamů, obsazení, odpočet a expirace hosta, oba stavy stavby, CZ/EN. Ilustrace načteny v testu přes data URI. Kompletní živý build Scriptorium ani PWA cache nebyly ověřeny v tomto prostředí. Žádný zápis do veřejného repozitáře.
