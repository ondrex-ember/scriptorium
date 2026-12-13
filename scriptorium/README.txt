SCRIPTORIUM — Illuminated Bibliotheca / Fáze 2: Studovna v1.0

Základ: GitHub main, scriptorium/src/systems/StudovnaSystem.js
Blob: ac0c76b4e448a838a4ccd0353a0cd0cdfb363a5a

RUČNÍ INSTALACE (VS Code)
1. Zkopíruj složky src a public do kořene scriptorium/ (sloučit adresáře).
   Nahraď pouze src/systems/StudovnaSystem.js, ostatní soubory jsou nové.
2. V src/shell.html přidej mezi ostatní illuminated odkazy, ideálně za
   illuminated-library-loans.css (pokud už je nainstalovaný), nebo za
   illuminated-theme-tint.css:
   <link rel="stylesheet" href="/styles/illuminated-library-study.css">
3. Standardní build hry (node build.js ze složky scriptorium), otevři
   localhost, případně obnov cache/PWA. Dist se nemění ručně.

Fáze 2 je nezávislá na fázi 1 a nepřepisuje ji.

ASSETY (8 WebP, každý 508 × 380 px): player, lector-vacant, lector-reading,
guest-vacant, guest-reading, locked, construction, register. Výběr je řízený
existujícími stavy. Výtvarné postavy jsou obecné reprezentace rolí, ne
portréty konkrétních NPC. Texty a jména jsou živé HTML, nikoli součást obrazu.

ZACHOVANÉ CHOVÁNÍ
- tech_studovna, knihovna_grade_i.built, všechny původní podmínky a pořadí.
- Hráč vždy přítomen po odemčení a postavení; Lector podle assignedTab.
- Host podle studovnaGuest, výpočet hodin přes Math.ceil, původní lazy
  odstranění vypršelého hosta včetně Game.save(). Není přidán žádný časovač.
- Registr: posledních pět záznamů, nejnovější první, původní formát data.
- Nově je vidět i prázdný registr; přidány CZ/EN popisky stejným způsobem
  jako ve stávajícím StudovnaSystem. Žádné nové klíče/stavy ani akce.
- Základní layout ve všech tématech, zdobný rám pouze design-iluminovana.
- Barvy CSS z existujících proměnných, ilustrace mají vlastní pigmenty.
- Na úzkém kontejneru <= 660 px jeden sloupec, obrázek vlevo a text vpravo;
  na velmi úzkém <= 235 px obrázek nahoře. Žádná změna globální navigace.

OVĚŘENÍ
- node --check: úspěch.
- Izolovaný Chromium test s modelovými daty: oba zamčené stavy, tři sloty,
  obsazeno/volno, odpočet, vypršení + save, pořadí a limit registru, CZ/EN,
  dekódování všech aktivních assetů, bez horizontálního přetečení při
  šířkách 320, 375, 768, 1280 px a třech zkušebních barevných paletách.
- Celý herní build, skutečné téma/modré proměnné a živá integrace nebyly
  ověřeny; testovací náhledy neobsahují skutečné globální menu a herní fonty.
- Do veřejného repozitáře nebylo zapisováno.
