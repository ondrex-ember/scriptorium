const TechTree = [
  // TIER 1
  { id: "tech_candle", name: "Zpracování Tuku", name_en: "Fat Rendering", cost: 2, desc: "Odemkne: Svíčky (tuková — nejhorší, čadí — i lojová), Klíh", desc_en: "Unlocks: Candles (fat — worst, smoky — and tallow), Glue", unlocks: ["candle", "candle_tallow", "glue"] },
  { id: "tech_meteorologica", name: "Meteorologica — Živly a Oheň", name_en: "Meteorologica — Elements and Fire", cost: 20, desc: "Aristotelovo pojednání o povětří a živlech. Oheň jako horký a suchý element stoupající k nebi. Odemkne: správu paliva v krbu, subtab Ohniště.", desc_en: "Aristotle's treatise on weather and the elements. Fire as a hot, dry element rising toward heaven. Unlocks: hearth fuel management, the Foculus subtab.", unlocks: ["fireplace_fuel"], requires: ["tech_candle"] },
  { id: "tech_backpack", name: "Organizace Batohu", name_en: "Satchel Organisation", cost: 3, desc: "Odemkne: Třídění předmětů", desc_en: "Unlocks: Item sorting", unlocks: [] },
  { id: "tech_backpack_ii", name: "Registrum Cellarii — Katalog Zásob", name_en: "Registrum Cellarii — Stock Catalogue", cost: 10, desc: "Cellarius sestavil podrobný rejstřík, kde má každá věc své místo — od nástrojů po nalezené drobnosti. Odemkne: filtrování podle kategorií v Inventariu (Cellarium → Zásoby). Vše, co nemá jasné zařazení, spadne do kategorie Ostatní.", desc_en: "The cellarius compiled a detailed register where every item has its place — from tools to found trinkets. Unlocks: category filtering in the Inventarium (Cellarium → Stores). Anything without a clear place falls under Miscellaneous.", unlocks: [], requires: ["tech_backpack"] },
  { id: "tech_scriptorium_ars", name: "Umění opisu", name_en: "Art of the Copy", cost: 5, desc: "Základní řemeslo skriptoria — jak správně vést brk a řadit řádky. Odemyká: opisování rukopisů v sekci Skriptorium.", desc_en: "The scriptorium's basic craft — how to properly guide a quill and set lines straight. Unlocks: manuscript copying in the Scriptorium section.", unlocks: [], requires: [] },
  { id: "tech_bibliotheca_catalogus", name: "Katalog Knihovny", name_en: "Library Catalogue", cost: 10, desc: "Armarius sestavil katalog — signatura, obsah a secundo folio pro každý svazek. Odemyká: filtrování (Přečteno / Ke čtení / Bez akvizice) a sbalovací kategorie v Knihovně.", desc_en: "The armarius compiled a catalogue — shelf-mark, contents, and secundo folio for every volume. Unlocks: filtering (Read / To Read / Unacquired) and collapsible categories in the Library.", unlocks: [] },
  { id: "tech_anathema", name: "Knižní Kletba", name_en: "Book Curse", cost: 6, desc: "Písař vepíše do desek kletbu proti zlodějům — hrozbu zežloutlé krve a pekelného ohně. Odemyká: výrobu Kletebného inkoustu (Výroba).", desc_en: "The scribe inscribes a curse against thieves into the boards — a threat of blackened blood and hellfire. Unlocks: crafting Anathema Ink (Production).", unlocks: ["anathema_ink"], requires: ["tech_bibliotheca_catalogus"] },
  { id: "tech_catena", name: "Přikované Knihy", name_en: "Chained Books", cost: 12, desc: "Nejvzácnější svazky se přikovávají řetězem k pultu — čtou se na místě, neodnáší se. Odemyká: výrobu Řetězu a zámku (Výroba).", desc_en: "The rarest volumes are chained to the lectern — read in place, never carried off. Unlocks: crafting Chain and Lock (Production).", unlocks: ["chain_lock"], requires: ["tech_anathema"] },
  { id: "tech_libraria_secreta", name: "Libraria Secreta", name_en: "Libraria Secreta", cost: 20, desc: "Uzamykatelná komora pro nejnebezpečnější svazky, dvojí klíč — opat a celerář. Odemyká: zakázku trezorového okování u Kováře. Vyžaduje hodnost Armaria.", desc_en: "A lockable chamber for the most dangerous volumes, a double key — abbot and cellarer. Unlocks: a commission for vault fittings from the Blacksmith. Requires the rank of Armarius.", unlocks: [], requires: ["tech_catena"] },
  { id: "tech_conservatio", name: "Knižní Nemocnice", name_en: "Book Infirmary", cost: 10, desc: "Vlhkost a prach jsou nepřítelem pergamenu — Armarius zavádí pravidelnou údržbu fondu proti plísni a červotoči, nejhorší v zimě. Odemyká: údržbu a opravu poškozených svazků.", desc_en: "Damp and dust are the enemy of parchment — the armarius introduces regular upkeep against mould and bookworm, worst in winter. Unlocks: maintenance and repair of damaged volumes.", unlocks: [], requires: ["tech_bookbinding"] },
  { id: "tech_liber_domesticus", name: "Kronika našeho kláštera", name_en: "Chronicle of Our Monastery", cost: 12, desc: "Armarius založí vlastní klášterní kroniku — vázaný svazek, do kterého se v čase vpisuje skutečná historie tohoto domu. Kniha se odemkne až se nasbírá dost let a událostí.", desc_en: "The armarius founds the monastery's own chronicle — a bound volume into which this house's real history is inscribed over time. The book unlocks once enough years and events have accumulated.", unlocks: [], requires: ["tech_bibliotheca_catalogus"] },
  { id: "tech_ars_moriendi", name: "Ars Moriendi", name_en: "Ars Moriendi", cost: 10, desc: "Skriptorium pořizuje opis traktátu Ars Moriendi — umění dobré smrti s obrazy pokušení u lůžka umírajícího. Armarius při té příležitosti založí nekrologium kláštera: jmenný soupis zemřelých, za které se konvent modlí.", desc_en: "The scriptorium copies the Ars Moriendi — the art of dying well, with images of the temptations at the deathbed. On this occasion the armarius begins the monastery's necrology: a list by name of the dead for whom the convent prays.", unlocks: [], requires: ["tech_bibliotheca_catalogus"] },
  { id: "tech_absentee_lending", name: "Výpůjčka Mimo Klášter", name_en: "Absentee Lending", cost: 15, desc: "Kniha smí opustit zdi kláštera proti zástavě — třetina nad její hodnotu, jak velela dobová praxe. Riziko nenávratnosti neseš ty. Vyžaduje hodnost Priora.", desc_en: "A book may leave the monastery walls against a pledge — a third above its worth, as period practice demanded. The risk of non-return is thine to bear. Requires the rank of Prior.", unlocks: [], requires: ["tech_studovna"] },
  { id: "tech_marc", name: "Řád bratra Marka (M.A.R.C.)", name_en: "Brother Marek's Order (M.A.R.C.)", cost: 60, desc: "Bratr Marek sestavil vlastní metodu — Modus Archivandi Recte Catalogandi (\"způsob správného archivování a katalogizace\") — jak měřit formát, ověřovat autorské záhlaví, třídit obor a ukládat svazek do správného regálu. Zvláštně systematické na jednoho bratra. Odemyká: katalogizační zkoušku a formátové regály.", desc_en: "Brother Marek devised his own method — Modus Archivandi Recte Catalogandi (\"the way of rightly archiving and cataloguing\") — for measuring format, verifying authorial heading, classifying subject, and shelving the volume correctly. Oddly systematic for one brother. Unlocks: the cataloguing examination and format shelving.", unlocks: [], requires: ["tech_bibliotheca_catalogus"] },
  { id: "tech_scriptorium_catalogus", name: "Rejstřík Bádání", name_en: "Research Index", cost: 6, desc: "Armarius sestavil rejstřík bádání — odemyká filtrování (Vše / Vyzkoumané / Nevyzkoumané) v sekci Scriptorium.", desc_en: "The armarius compiled a research index — unlocks filtering (All / Researched / Unresearched) in the Scriptorium section.", unlocks: [] },
  { id: "tech_alchemy_1", name: "Základy Bylinkářství", name_en: "Herbalism Basics", cost: 3, desc: "Odemkne: Hojivá mast, Hřejivá mast", desc_en: "Unlocks: Healing salve, Warming salve", unlocks: ["potion_heal", "unguentum_calidum"] },

  // TIER 2 - cooking
  { id: "tech_cooking_1", name: "Vaření", name_en: "Cooking", cost: 4, desc: "Odemkne: Hrnec, pečení", desc_en: "Unlocks: Cooking pot, roasting", unlocks: ["cooking_pot", "cooked_meat", "cooked_fish", "bread", "bread_fine", "bread_fine_1", "berry_pie_fine", "berry_pie_fine_1"] },
  { id: "tech_fishing", name: "Rybolov", name_en: "Fishing", cost: 3, desc: "Odemkne: Udice", desc_en: "Unlocks: Fishing rod", unlocks: ["fishing_rod"] },
  { id: "tech_foraging", name: "Sběr Potravy", name_en: "Foraging", cost: 3, desc: "Odemkne: Koš, houby", desc_en: "Unlocks: Basket, mushrooms", unlocks: ["basket"] },
  { id: "tech_cooking_2", name: "Pokročilé Vaření", name_en: "Advanced Cooking", cost: 5, desc: "Odemkne: Guláš, polévky", desc_en: "Unlocks: Stew, pottages", unlocks: ["stew", "mushroom_soup", "fish_soup", "berry_pie", "tea_kettle", "herbal_tea", "herbal_tea_alt", "acorn_brew", "chicory_drink", "linden_tea", "acorn_roasted", "chicory_roasted"], requires: ["tech_cooking_1"] },
  {
    id: "tech_ars_coquinaria", name: "Ars Coquinaria", name_en: "Ars Coquinaria", cost: 8,
    desc: "Umění vařit raky, hlemýždě a žabí stehýnka podle italského mistra Martina de Rossi. Rychleji se odemyká přečtením jeho knihy v Knihovně.",
    desc_en: "The art of preparing crayfish, snails, and frog legs after the Italian master Martino de Rossi. Unlocks faster by reading his book in the Library.",
    unlocks: ["crayfish_boiled", "snails_black_sauce", "frog_legs_prep", "frog_legs_fried"], requires: ["tech_cooking_2"]
  },
  {
    id: "tech_cultus_herbarum", name: "Cultus Herbarum", name_en: "Cultus Herbarum", cost: 10,
    desc: "Lidová znalost divokých bylin, kořenů a hub — z klášterního herbáře. Rychleji se odemyká přečtením knihy v Knihovně.",
    desc_en: "Folk knowledge of wild herbs, roots and mushrooms — from the monastery's herbal manuscript. Unlocks faster by reading the book in the Library.",
    unlocks: ["spring_herb_porridge", "burdock_root_baked", "couch_grass_flour", "cattail_root_flour", "rosehip_sauce", "famine_bread", "dried_wild_fruit", "sloe_jam", "morel_stuffed", "pickled_mushrooms"], requires: ["tech_de_re_rustica"]
  },

  // TIER 2 - horticulture
  { id: "tech_garden_expand", name: "Rozšíření Zahrady", name_en: "Garden Expansion", cost: 4, desc: "Odemkne: 4 políčka zahrady.", desc_en: "Unlocks: 4 garden plots.", unlocks: [] },
  { id: "tech_garden_expand_2", name: "Větší Zahrada", name_en: "Larger Garden", cost: 7, desc: "Klášterní zahrada v Břevnově měla přes 200 druhů rostlin. Odemkne: 6 políček.", desc_en: "The Břevnov monastery garden held over 200 plant species. Unlocks: 6 plots.", unlocks: [], requires: ["tech_garden_expand"] },
  { id: "tech_piscina", name: "De Piscibus", name_en: "De Piscibus", cost: 8, desc: "Středověké kláštery chovaly kapry v rybníce pro dny půstu. Odemkne: Rybník (Piscina).", desc_en: "Medieval monasteries raised carp in ponds for fast days. Unlocks: Pond (Piscina).", unlocks: [], requires: ["tech_garden_expand"] },
  { id: "tech_piscina_administratio", name: "Piscina — Přehled Hejna", name_en: "Piscina — Overview of the Shoal", cost: 45, desc: "Kapr od štiky, mladý od dospělého — bez pořádku v evidenci splyne hejno v beztvarou masu. Cellarius navrhuje totéž, co pro dílny: jeden přehled místo dohadování od oka. Odemyká: druhovou evidenci, chov štiky, a možnost ulovit konkrétní kus podle druhu.", desc_en: "Carp from pike, young from grown — without order in the ledger the shoal blurs into a shapeless mass. The cellarer proposes the same as for the workshops: one overview instead of guessing by eye. Unlocks: species tracking, pike husbandry, and the ability to catch a specific fish by species.", unlocks: [], requires: ["tech_piscina"] },
  { id: "tech_piscina_expansio", name: "Piscina — Vyzí tah", name_en: "Piscina — The Sturgeon Run", cost: 60, unfinished: true, desc: "Na jaře táhnou od moře obří vyzy vzhůru po řece k výtěru — kdysi až k samotné Olomouci. Zátaras na řece z nich vyloví jednu jedinou, živou, do sádek — čeká, dokud nepřijde chvíle ji zpracovat. Odemyká: jarní tah vyz, vyzí maso, jikry a klih.", desc_en: "In spring, great sturgeon run upriver from the sea to spawn — once as far as Olomouc itself. A weir on the river catches one, alive, into the holding tank — it waits until the time comes to process it. Unlocks: the spring sturgeon run, sturgeon meat, roe, and isinglass.", unlocks: [], requires: ["tech_piscina_administratio"] },
  { id: "tech_garden_expand_3", name: "Zahrada sv. Hildegardy", name_en: "Hildegard's Garden", cost: 10, desc: "Hildegarda z Bingenu popsala 230 rostlin ve Physica. Odemkne: 8 políček.", desc_en: "Hildegard of Bingen described 230 plants in Physica. Unlocks: 8 plots.", unlocks: [], requires: ["tech_garden_expand_2"] },
  { id: "tech_hortus_conclusus", name: "Hortus Conclusus", name_en: "Hortus Conclusus", cost: 25, desc: "Uzavřená zahrada — symbol středověké dokonalosti. Podle plánu ze Sankt Gallenu: Herbularius a Hortus jako oddělené části. Odemkne: 2 nové záhony (byliny + speciál) a možnost zasadit a vykořenit libovolnou plodinu na všech záhonech.", desc_en: "The enclosed garden — symbol of medieval perfection. Following the St Gallen plan: Herbularius and Hortus as separate sections. Unlocks: 2 new plots (herb + special) and the ability to plant and uproot any crop on all plots.", unlocks: ["cannabis_poultice"], requires: ["tech_garden_expand_3"] },
  // winter-garden-mrd-2026-12-26.md — GAME FICTION: pots overwintered in a cellar and set out in the sun by day are documented
  // for Paris (Le Ménagier de Paris, c. 1393), glazed cloister walks for Durham (early 15th c.); herbs grown behind the windows
  // of a Moravian monastery in 1465 are not. "Herbularius" is the physic garden of the St Gall plan. Never present it as common practice.
  { id: "tech_herbularius_ii", name: "Herbularius II — Hibernaculum", name_en: "Herbularius II — Hibernaculum", cost: 20, desc: "Kolem roku 1393 radí pařížská domácí kniha přesadit fialky před mrazem do nádob, uložit je do sklepa a ve dne je vynášet na slunce. Zda takto zimovali byliny i moravští mniši, není doloženo — ve hře je to náhoda: pár nádob odstavených pod jižními okny chodby u kuchyně zimu přečkalo. Odemkne: stavbu Herbularius II a v ní pět bylinných záhonů, kde se roste i v zimě.", desc_en: "Around 1393 a Parisian household book advises moving violets into pots before the frost, keeping them in a cellar and setting them out in the sun by day. Whether Moravian monks wintered herbs this way is not documented — in the game it is an accident: a few pots left under the south windows of the kitchen corridor lived through the winter. Unlocks: the Herbularius II building with five herb beds that grow in winter too.", unlocks: [], requires: ["tech_hortus_conclusus"] },
  { id: "tech_susarna", name: "Susarna — Sušárna", name_en: "Drying Rack", cost: 15, desc: "Sušení na vzduchu a ve stínu — žádná zvláštní budova, jen čas a trpělivost. Odemkne: sušení konopí ve Foculu (24 h), základ pro budoucí sušené suroviny.", desc_en: "Air-drying in the shade — no special building, just time and patience. Unlocks: hemp drying at the Foculus (24h), foundation for future dried goods.", unlocks: ["dried_cannabis"], requires: ["tech_hortus_conclusus"] },

  { id: "tech_susarna_industria", name: "Susarna Industria — Průmyslová Sušárna", name_en: "Industrial Drying Shed", cost: 25, desc: "Foculus stačí na hrst konopí, ne na dubové klády. Vlastní sušárenská plocha v Pracovně — víc surovin, víc najednou, ve větším měřítku. Odemkne: Sušárna tab v Pracovně, sušení dubu na stavbu vodního mlýna.", desc_en: "The Foculus suffices for a handful of hemp, not oak logs. A dedicated drying yard in the Workshop — more materials, more at once, at scale. Unlocks: the Drying Shed tab in the Workshop, oak drying for the water mill.", unlocks: ["cannabis", "oak"], requires: ["tech_susarna"] },
  { id: "tech_herbalism_2", name: "Pokročilé Bylinkářství", name_en: "Advanced Herbalism", cost: 4, desc: "Bylina roste na svém místě a ve svůj čas — kdo obojí zná, nevrací se s prázdnou. Odemkne: o polovinu vyšší šanci najít při sběru šalvěj, fenykl, pelyněk, řebříček, yzop, kostival, jalovec, rozmarýn a tymián.", desc_en: "Every herb has its place and its season — he who knows both does not come home empty-handed. Unlocks: half again the chance of finding sage, fennel, wormwood, yarrow, hyssop, comfrey, juniper, rosemary and thyme when gathering.", unlocks: [] },
  { id: "tech_composting", name: "Kompostování", name_en: "Composting", cost: 3, desc: "Odemkne: Kompost", desc_en: "Unlocks: Compost", unlocks: ["compost"] },

  // TIER 3 - alchemy
  { id: "tech_alchemy_2", name: "Alchymie Úrovně 2", name_en: "Alchemy Level 2", cost: 5, desc: "Odemkne: Protijed, popel", desc_en: "Unlocks: Antidote, ash", unlocks: ["antidote", "ash", "ash_from_sticks", "ash_from_log"], requires: ["tech_alchemy_1"] },
  { id: "tech_destillatio", name: "Destillatio — Destilace", name_en: "Destillatio — Distillation", cost: 7, desc: "Arabská alchymie přinesla destilaci do Evropy ve 12. století. Oddělují se čisté esence od nečistot. Základní operace pro výrobu lektvaru a léčiv.", desc_en: "Arabian alchemy brought distillation to Europe in the 12th century. Pure essences are separated from impurities. Essential for potions and medicine.", unlocks: [], requires: ["tech_alchemy_2"] },
  { id: "tech_calcinatio", name: "Calcinatio — Žíhání", name_en: "Calcinatio — Calcination", cost: 6, desc: "Žíhání v silném ohni spaluje těkavé složky a zanechává čistou zemi. Základní alchymistická operace pro práci s popelem a minerály.", desc_en: "Calcination in intense fire burns off volatile parts, leaving pure earth. Fundamental for ash and mineral work.", unlocks: [], requires: ["tech_alchemy_3"] },
  { id: "tech_alchemy_3", name: "Alchymie Úrovně 3", name_en: "Alchemy Level 3", cost: 6, desc: "Odemkne: Tonikum, olej", desc_en: "Unlocks: Tonic, preservation oil", unlocks: ["stamina_tonic", "preservation_oil"], requires: ["tech_alchemy_2"] },
  { id: "tech_alchemy_4", name: "Mistrovská Alchymie", name_en: "Master Alchemy", cost: 8, desc: "Odemkne: Lektvar spánku", desc_en: "Unlocks: Sleep draught", unlocks: ["sleep_potion"], requires: ["tech_alchemy_3"] },

  // TIER 4 - Klášterní tradice
  { id: "tech_monastery_wisdom", name: "Klášterní Moudrost", name_en: "Monastic Wisdom", cost: 10, desc: "Hradisko u Olomouce stojí od roku 1078. Řehole dává každému dni hodiny práce i čtení.", desc_en: "Hradisko near Olomouc has stood since 1078. The Rule gives every day its hours of work and of reading.", unlocks: [] },
  // B6 (eating-noop-guard-spec-25-8-2026) — smart no-op guard schváleno
  // 9.8.2026 v memory, čeká za tímhle techem. requiresBook vzor mirror
  // tech_liber_apium (book_ruralia_apibus).
  { id: "tech_mensura_ciborum", name: "Míra v jídle", name_en: "Measure in Food", cost: 30, desc: "Regula Benedicti, Caput XXXIX (De mensura ciborum) — Benedikt radí mírnost ve stravě. Klášter se učí nejíst nazmar.", desc_en: "Rule of St. Benedict, Chapter XXXIX (De mensura ciborum) — Benedict counsels moderation in food. The monastery learns not to waste what it eats.", unlocks: [], requires: ["tech_monastery_wisdom"], requiresBook: "book_regula_mensura_ciborum" },
  { id: "tech_ars_recreationis", name: "Ars Recreationis", name_en: "Ars Recreationis", cost: 30, desc: "Statuta o pouštění žilou a tridenním zotavení bratří (Melčké zvyklosti) — únava se odbourává rychleji, jak triduum po minuci učí.", desc_en: "Statutes on bloodletting and the brethren's three-day recovery (Melk customs) — fatigue recovers faster, as the triduum after bloodletting teaches.", unlocks: [], requires: ["tech_monastery_wisdom"], requiresBook: "liber_de_recreatione" },
  { id: "tech_czech_herbs", name: "České Bylinkářství", name_en: "Bohemian Herbalism", cost: 8, desc: "První latinský herbář českého původu sepsal mistr Křišťan z Prachatic († 1439).", desc_en: "The first Latin herbal of Bohemian origin was written by master Christian of Prachatice († 1439).", unlocks: [], requires: ["tech_alchemy_2"] },
  { id: "tech_advanced_farming", name: "Pokročilé Farmaření", name_en: "Advanced Farming", cost: 9, desc: "Crescenziho kniha má kalendář prací na celý rok. Odemkne: záhony rostou dvakrát rychleji a přibudou 4 zeleninové.", desc_en: "Crescenzi's book holds a calendar of work for the whole year. Unlocks: beds grow twice as fast, and 4 more vegetable beds.", unlocks: [], requires: ["tech_garden_expand"] },
  { id: "tech_preservation", name: "Konzervace Potravin", name_en: "Food Preservation", cost: 7, desc: "Nakládat, sušit, solit: takové rady dává Columella ve dvanácté knize svého spisu o hospodářství. Odemkne: sušené bobule a houby (Vaření); hotová jídla, pečivo, sýry, vejce a nápoje se kazí o polovinu pomaleji. Syrovému masu, rybám, zelenině a ovoci to nepomůže.", desc_en: "Pickle, dry, salt: such is Columella's counsel in the twelfth book of his work on husbandry. Unlocks: dried berries and mushrooms (Cooking); cooked dishes, baked goods, cheese, eggs and drinks spoil at half the rate. It does nothing for raw meat, fish, vegetables or fruit.", unlocks: ["dried_berries", "dried_mushrooms", "mushroom_soup_dried"], requires: ["tech_cooking_2"] },

  // TIER 5 - Mistrovské umění
  { id: "tech_master_alchemist", name: "Mistr Alchymista", name_en: "Master Alchemist", cost: 12, desc: "Nejstarší česky psaná alchymická kniha nese rok 1457: Cesta spravedlivá.", desc_en: "The oldest alchemical book written in Czech bears the year 1457: The Righteous Way.", unlocks: [], requires: ["tech_alchemy_4"] },
  { id: "tech_athanor_quaternio", name: "Athanor Quaternio", name_en: "Athanor Quaternio", cost: 15, desc: "Rozšířený kelímek s druhým hrdlem pojme čtvrtou přísadu najednou — složitější Velké dílo vyžaduje složitější nádobu. Odemyká: čtvrtý slot v Athanoru.", desc_en: "A widened crucible with a second neck holds a fourth ingredient at once — a more complex Great Work demands a more complex vessel. Unlocks: a fourth Athanor slot.", unlocks: [], requires: ["tech_master_alchemist"], requiresBook: "book_pseudo_geber_fornacum" },
  { id: "tech_athanor_ars_magna", name: "Ars Magna", name_en: "Ars Magna", cost: 18, desc: "Ramon Llull v Ars generalis ultima (počátek 14. stol.) popsal otočná kola popsaná vlastnostmi věcí — mechanicky se jimi procházely možné kombinace pravd, místo aby se hádaly naslepo. Odemyká: Circulus Lullianus a Výzkum v Athanoru.", desc_en: "Ramon Llull's Ars generalis ultima (early 14th century) described rotating wheels inscribed with the properties of things — mechanically working through possible combinations of truths instead of guessing blindly. Unlocks: the Circulus Lullianus and Research at the Athanor.", unlocks: ["circulus_lullianus"], requires: ["tech_athanor_quaternio"], requiresBook: "book_ars_magna" },
  { id: "tech_athanor_confectio", name: "Ars Conservandi", name_en: "The Art of Preserving", cost: 10, desc: "Platina v De Honesta Voluptate et Valetudine popsal ovocné pasty a zavařeniny — kdoulovou marmeladu především. Odemyká v Athoru: 7 zavařeninových receptur z ovoce sadu i divokého sběru.", desc_en: "Platina's De Honesta Voluptate et Valetudine described fruit pastes and preserves — quince marmalade above all. Unlocks in the Athanor: 7 preserve recipes from both orchard and wild fruit.", unlocks: ["berry_jam", "apple_jam", "quince_marmalade", "plum_jam", "cornel_cherry_jam", "wild_fruit_jam", "spiced_marmalade"], requires: ["tech_athanor_ars_magna"], requiresBook: "book_platina_honesta" },
  { id: "tech_illumination", name: "Iluminace Rukopisů", name_en: "Manuscript Illumination", cost: 10, desc: "Iluminovat znamená rozsvítit. Bible olomoucká vznikla roku 1417.", desc_en: "To illuminate means to light up. The Olomouc Bible was made in 1417.", unlocks: [], requires: ["tech_monastery_wisdom"] },
  { id: "tech_astrology", name: "Astrologie", name_en: "Astrology", cost: 11, desc: "Hvězdy ovlivňují osudy i alchymii. Pražský orloj (1410) sleduje postavení nebeských těles. Odemkne: lunární bonusy Athanoru, věštění.", desc_en: "Stars influence fate and alchemy alike. The Prague Orloj (1410) tracks celestial bodies. Unlocks: Athanor lunar bonuses, divination.", unlocks: [], requires: ["tech_monastery_wisdom"] },
  { id: "tech_astronomy", name: "Computus — Nebeská Mechanika", name_en: "Computus — Celestial Mechanics", cost: 10, desc: "Benediktini vynalezli computus — přesný výpočet data Velikonoc z lunisolárního cyklu. Bez tohoto umění nelze sestavit klášterní kalendář. Odemkne: Perpetuum Calendarium.", desc_en: "Benedictines invented computus — precise calculation of Easter from the lunisolar cycle. Without this art, no monastic calendar can be made. Unlocks: Perpetuum Calendarium.", unlocks: ["perpetuum_calendarium"], requires: ["tech_astrology"] },
  { id: "tech_czech_glass", name: "České Sklářství", name_en: "Bohemian Glasswork", cost: 10, desc: "Lesní sklárna: dřevo pod pecí, popel do taveniny.", desc_en: "The forest glasshouse: wood beneath the furnace, ash into the melt.", unlocks: [], requires: ["tech_master_alchemist"] },

  // GAMES
  { id: "tech_games", name: "Aula Ludi", name_en: "Aula Ludi", cost: 8, desc: "Středověké hry a zábava.", desc_en: "Medieval games and entertainment.", unlocks: ["playing_cards"], requires: [] },
  { id: "tech_iching", name: "Starověká Moudrost", name_en: "Ancient Wisdom", cost: 8, desc: "Prostudoval jsi záhadné texty z Dálného východu. Kniha Proměn odhaluje skrytý řád věcí.", desc_en: "Thou hast studied strange texts from the Far East. The Book of Changes revealeth a hidden order.", unlocks: ["recipe_iching_book"], requires: ["tech_alchemy_2"] },
  { id: "tech_ur_game", name: "Starobylé Hry", name_en: "Ancient Games", cost: 6, desc: "Královská hra z Uru (2600 př.n.l.) — starší než pyramidy!", desc_en: "The Royal Game of Ur (2600 BC) — older than the pyramids!", unlocks: ["ur_board"], requires: ["tech_games"] },
  { id: "tech_primero", name: "Primero", name_en: "Primero", cost: 10, desc: "Předchůdce pokeru. Jindřich VIII prohrál jmění! (1530)", desc_en: "Ancestor of poker. Henry VIII lost a fortune at it! (1530)", unlocks: ["primero_deck"], requires: ["tech_games"] },
  { id: "tech_karnoffel", name: "Karnöffel", name_en: "Karnöffel", cost: 12, desc: "Nejstarší evropská karetní hra, která se dodnes hraje. Nördlingen ji roku 1426 povolil o městské slavnosti.", desc_en: "The oldest European card game still played. Nördlingen allowed it at the town fair in 1426.", unlocks: ["karnoffel_deck"], requires: ["tech_primero"] },
  { id: "tech_freecell", name: "Solitér Mistryně", name_en: "Master Solitaire", cost: 15, desc: "Logické karetní hádanky. Trénink paměti a strategie pro mnichy.", desc_en: "Logical card puzzles. Memory and strategy training for monks.", unlocks: ["french_deck"], requires: ["tech_karnoffel"] },
  { id: "tech_rithmomachia", name: "Filozofická Matematika", name_en: "Philosophical Mathematics", cost: 20, desc: "Rithmomachia — Bitva čísel (1030). Vyučováno na univerzitách! Pythagorejská harmonie.", desc_en: "Rithmomachia — Battle of Numbers (1030). Taught at universities! Pythagorean harmony.", unlocks: ["rithmomachia_board"], requires: ["tech_freecell"] },
  { id: "tech_senet", name: "Senet — Hra Faraonů", name_en: "Senet — Game of Pharaohs", cost: 6, desc: "Nejstarší desková hra světa (3100 př.n.l.). Egyptští faraoni ji hráli na cestu do záhrobí.", desc_en: "The world's oldest board game (3100 BC). Egyptian pharaohs played it for their journey to the afterlife.", unlocks: ["senet_board"], requires: ["tech_games"] },
  { id: "tech_backgammon", name: "Tables — Cesta Kamenů", name_en: "Tables — Journey of Stones", cost: 8, desc: "Předchůdce vrhcábů. Kostky + strategie. Oblíbené v klášterech i v krčmách.", desc_en: "Ancestor of backgammon. Dice + strategy. Beloved in monasteries and taverns alike.", unlocks: ["backgammon_board"], requires: ["tech_senet"] },
  { id: "tech_draughts", name: "Dáma — Hra Dam a Pánů", name_en: "Draughts — Game of Ladies", cost: 10, desc: "Jednoduchá pravidla, hluboká strategie. Z arabské hry Alquerque (10. stol.).", desc_en: "Simple rules, deep strategy. From the Arabic game Alquerque (10th cent.).", unlocks: ["draughts_board"], requires: ["tech_backgammon"] },
  {
    id: "tech_sokoban",
    name: "Knihovní uspořádání",
    name_en: "Monastic Cataloguing",
    cost: 8,
    desc: "Sokoban — skladnické a knihovní hlavolamy. Uspořádej svazky v klášterní knihovně podle témat.",
    desc_en: "Sokoban — cataloguing and shelving puzzles. Organize sacred codices by subject in the monastery library.",
    unlocks: ["sokoban_scroll"],
    requires: ["tech_games"]
  },
  { id: "tech_hnefatafl", name: "Hnefatafl — Královská Hra", name_en: "Hnefatafl — King's Game", cost: 14, desc: "Hra Vikingů (400–1100 n.l.). Asymetrická — král prchá, útočníci loví. Zmizel s příchodem šachů.", desc_en: "Viking game (400–1100 AD). Asymmetric — the king flees, warriors hunt. Vanished with the arrival of chess.", unlocks: ["hnefatafl_board"], requires: ["tech_draughts"] },

  // WELL
  { id: "tech_well_basic", name: "Studnařství", name_en: "Well Digging", cost: 5, desc: "Naučíš se hloubit studnu. Přístup k čisté vodě.", desc_en: "Learn to dig a well. Access to clean water.", unlocks: ["well_basic"], requires: [] },
  { id: "tech_water_bucket", name: "Větší Nádoby", name_en: "Larger Vessels", cost: 4, desc: "Vylepšené vědro přináší více vody najednou.", desc_en: "A larger bucket draws more water at once.", unlocks: ["bucket"], requires: ["tech_well_basic"] },
  { id: "tech_well_maintenance", name: "Údržba Studny", name_en: "Well Maintenance", cost: 6, desc: "Naučíš se rozpoznat znečištění a opravit poškození.", desc_en: "Learn to detect contamination and repair damage.", unlocks: ["purification_powder", "repair_kit"], requires: ["tech_well_basic", "tech_alchemy_2"] },
  { id: "tech_well_stone", name: "Kamenná Studna", name_en: "Stone Well", cost: 8, desc: "Vyzdít studnu kamenem — vydrží déle, dává čistší vodu.", desc_en: "Line the well with stone — lasts longer, yields cleaner water.", unlocks: ["well_upgrade_stone"], requires: ["tech_well_basic", "tech_well_maintenance"] },
  { id: "tech_well_blessed", name: "Posvěcená Studna", name_en: "Blessed Well", cost: 12, desc: "Rituál posvěcení vody. Studna odolá mrazu, téměř bez údržby, dává svěcenou vodu.", desc_en: "A ritual blessing of the water. The well resists frost, needs almost no upkeep, and yields holy water.", unlocks: ["well_upgrade_blessed"], requires: ["tech_well_stone"] },

  // NOTEBOOKS
  { id: "tech_writing_basics", name: "Základy Psaní", name_en: "Writing Basics", cost: 3, desc: "Voskové destičky pro dočasné poznámky.", desc_en: "Wax tablets for temporary notes.", unlocks: ["tabula"], requires: [] },
  { id: "tech_commonplace", name: "Pracovní Zápisníky", name_en: "Commonplace Books", cost: 5, desc: "Trvalé poznámky v kožených sešitech.", desc_en: "Permanent notes in leather notebooks.", unlocks: ["adversaria"], requires: ["tech_writing_basics"] },
  { id: "tech_portable_wisdom", name: "Kapesní Moudrost", name_en: "Portable Wisdom", cost: 6, desc: "Vademecum s přenosnými poznámkami.", desc_en: "A vademecum of portable notes.", unlocks: ["vademecum"], requires: ["tech_commonplace"] },
  { id: "tech_lore_collection", name: "Sbírání Moudrosti", name_en: "Collecting Wisdom", cost: 7, desc: "Florilegium pro sběr citátů z knihovny.", desc_en: "A florilegium for gathering library quotes.", unlocks: ["florilegium"], requires: ["tech_commonplace", "tech_monastery_wisdom"] },
  { id: "tech_master_manual", name: "Mistrovský Manuál", name_en: "Master Manual", cost: 8, desc: "Enchiridion — ultimate notebook systém.", desc_en: "Enchiridion — the ultimate notebook system.", unlocks: ["enchiridion"], requires: ["tech_portable_wisdom", "tech_lore_collection"] },
  { id: "tech_ars_chronicae", name: "Ars Chronicae", name_en: "Ars Chronicae", cost: 6, desc: "Kosmas psal Kroniku Čechů na sklonku života (†1125). Dalimil veršoval česky (1314). Hájek lhal okouzlující latinou (1541). Prostudoval jsi umění svědectví — nyní zapiš vlastní příběh. Odemkne: Kroniku.", desc_en: "Cosmas wrote his Chronicle of Bohemia on his deathbed (†1125). Dalimil versified in Czech (1314). Hájek spun enchanting lies in Latin (1541). Thou hast studied the art of witness — now write thine own story. Unlocks: The Chronicle.", unlocks: [], requires: ["tech_commonplace", "tech_monastery_wisdom"] },

  // VELLUM
  { id: "tech_vellum_prep", name: "Příprava Pergamenu", name_en: "Vellum Preparation", cost: 5, desc: "Loužení kůže ve vápenné lázni. Historicky 3–4 dny.", desc_en: "Soaking hide in lime water. Historically 3–4 days.", unlocks: ["raw_hide", "soaked_hide", "stretched_hide", "ash_water", "wild_leather"], requires: [] },
  { id: "tech_tanning", name: "Koželužství", name_en: "Tanning", cost: 6, desc: "Třísloviny z duběnek zpevní kůži. Základ každého skriptoria.", desc_en: "Gall nut tannins harden the hide. The foundation of every scriptorium.", unlocks: ["tanned_leather", "tanned_leather_bark", "bellows", "scrinium_case", "water_pouch", "ink_pouch"], requires: ["tech_vellum_prep"] },
  { id: "tech_bookbinding", name: "Vazba Knih", name_en: "Book Binding", cost: 8, desc: "Kožená vazba, deska a pouzdra. Z volných listů se stává kodex.", desc_en: "Leather binding, boards and cases. Loose leaves become a codex.", unlocks: ["book_binding", "book_cover", "quill_case", "scribes_belt", "cushion", "linen_thread", "leather_cords", "quires", "sewn_block", "unfitted_codex", "fitted_codex"], requires: ["tech_tanning"] },
  { id: "tech_vellum_mastery", name: "Mistrovství Pergamenu", name_en: "Vellum Mastery", cost: 7, desc: "Leštění pemzou, bělení křídou. 1 kodex = kůže 3 ovcí. Jak Olomoucký misál (1488).", desc_en: "Smoothing with pumice, whitening with chalk. 1 codex = 3 sheepskins. As the Olomouc Missal (1488).", unlocks: ["vellum", "pumice"], requires: ["tech_vellum_prep"] },

  // SCRIBE TOOLS & INK
  { id: "tech_scribe_tools", name: "Nástroje Písaře", name_en: "Scribe's Tools", cost: 4, desc: "Husí brko, nástroj písaře. Opíše 10 folií, každé páté bez inkoustu.", desc_en: "The goose quill, the scribe's tool. Copies 10 folios, every fifth without ink.", unlocks: ["quill"], requires: [] },
  { id: "tech_gallic_ink", name: "Železitoduběnkový Inkoust", name_en: "Iron Gall Ink", cost: 6, desc: "Duběnky + vitriol + arabská guma. Standard 15. století. Permanentní, ale prožírá po 80 letech.", desc_en: "Oak galls + vitriol + gum arabic. 15th-century standard. Permanent, but eats through vellum after 80 years.", unlocks: ["ink_gallic", "iron_sulfate", "gum_arabic"], requires: ["tech_alchemy_2"] },

  // CODEX
  { id: "tech_codex_basic", name: "Prostý Opis", name_en: "Plain Copy", cost: 8, desc: "'Nižší typografie' (Voit) — rychlé ruční opisování na papír.", desc_en: "'Lower typography' (Voit) — fast hand-copying onto paper.", unlocks: ["common_codex"], requires: [] },
  { id: "tech_codex_luxury", name: "Zdobný Opis", name_en: "Ornate Copy", cost: 10, desc: "Individuálně pořizované iniciály, kvalitní inkoust. Pro šlechtu a kláštery.", desc_en: "Individual initials, quality ink. For nobility and monasteries.", unlocks: ["luxury_codex"], requires: ["tech_codex_basic", "tech_gallic_ink"] },
  { id: "tech_codex_vellum", name: "Pergamenové Kodexy", name_en: "Vellum Codices", cost: 12, desc: "Na pergamenu. Jak 20 z 420 výtisků Olomouckého misálu. Věčné, ale drahé.", desc_en: "On vellum. Like 20 of the 420 copies of the Olomouc Missal. Eternal, but costly.", unlocks: ["vellum_codex"], requires: ["tech_vellum_mastery", "tech_codex_luxury"] },

  // CANONICAL HOURS
  { id: "tech_canonical_hours", name: "Kanonické Hodiny", name_en: "Canonical Hours", cost: 10, desc: "Benediktinský denní řád: Vigilie, Laudes, Prima, Sexta, Nona, Vesperae, Completorium. Odemkne systém časových buffů.", desc_en: "The Benedictine daily order: Vigils, Lauds, Prime, Sext, None, Vespers, Compline. Unlocks time-based buffs.", unlocks: ["book_of_hours", "hostia"], requires: ["tech_monastery_wisdom", "tech_codex_luxury"] },

  // CELLARIUM
  { id: "tech_lenten_reading", name: "Postní čtení", name_en: "Lenten Reading", cost: 8, desc: "Regula Benedicti, Caput XLVIII (48:14–16) — na Popeleční středu dostane každý bratr jednu knihu z knihovny a musí ji celou přečíst do Velikonoc.", desc_en: "Rule of St. Benedict, Chapter XLVIII (48:14–16) — on Ash Wednesday each brother receives one book from the library and must read it whole before Easter.", unlocks: [], requires: ["tech_monastery_wisdom"] },
  { id: "tech_cellarium", name: "Celerář — Skladník Kláštera", name_en: "Cellarer — Monastic Steward", cost: 8, desc: "Bratr Celerář pečoval z pověření opata o zásoby a majetek kláštera. Automatická organizace zásob.", desc_en: "The Brother Cellarer tended the monastery's stores and goods at the abbot's command. Automatic supply organisation.", unlocks: [], requires: ["tech_monastery_wisdom"] },

  // ECONOMY
  { id: "tech_commercium", name: "Commercium — Stezky Kupců", name_en: "Commercium — Merchant Routes", cost: 6, desc: "Klášter není ostrovem. Za hradbami prochází svět — a s ním i ti, kdo nesou zboží z daleké Benátky, z Říma, z Levanty. Nauč se rozpoznat příchod kupce, otevři bránu a naslouchej. Někdy přiveze surovinu, jindy příběh — a oboje má svou cenu.", desc_en: "The monastery is no island. Beyond its walls the world passes by — and with it those who carry goods from distant Venice, from Rome, from the Levant. Learn to recognise the merchant's arrival, open the gate and listen. Sometimes he brings a raw material, sometimes a story — and both have their price.", unlocks: [], requires: [] },

  { id: "tech_ius_terrae", name: "Ius Terrae — Zemské Právo", name_en: "Ius Terrae — Law of the Land", cost: 40, desc: "Klášterní pozemky podléhaly právu kanonickému, ale prodej přebytků za hradbami už zákonům města a jeho cechů. S touto znalostí může klášter požádat opata o formální jednání s cechy — o výjimku z mílového práva, o právo prodávat, co si sám vyrobí. Odemkne: žádost o Privilegium u cechů.", desc_en: "Monastery land answered to canon law, but selling surplus beyond the walls answered to the law of the town and its guilds. With this knowledge the monastery may petition the Abbot for formal dealings with the guilds — an exemption from the mile-right, the right to sell what it makes. Unlocks: petitioning guilds for a Privilege.", unlocks: ["pravo_privilegium"], requires: ["tech_commercium"] },

  { id: "tech_regalia", name: "Regálie — Královská Práva", name_en: "Regalia — Rights of the Crown", cost: 50, desc: "Regál — výsostné právo vrchnosti k lovu, těžbě, mlýnům a várce, propůjčitelné klášteru donací nebo koupí. Bez znalosti, jak takovou listinu formulovat a u koho ji vymoct, zůstane sebelepší pozemek jen snem. S touto znalostí může opat začít u Zemského pána jednat o rozšíření klášterního panství.", desc_en: "The regale — the crown's exclusive right to hunting, mining, milling and brewing, grantable to a monastery by donation or purchase. Without knowing how to draft such a charter, and with whom to press it, even the best plot of land remains a dream. With this knowledge the Abbot may open negotiations with the Lord of the Manor to expand the monastery's estate.", unlocks: ["pozemky_regalia"], requires: ["tech_commercium"] },
  { id: "tech_cellarium_rd2", name: "Cellarium — Řád Sklepa", name_en: "Cellarium — Order of the Cellar", cost: 8, desc: "Každý klášter má své srdce v kapli, ale své střevo ve sklepě. Cellarius není jen správce sudů a pytlů — je to muž, který ví, co klášter potřebuje, co může prodat a za kolik. Bez něj jsi jen mnichem s plnýma rukama a prázdnou kapsou.", desc_en: "Every monastery has its heart in the chapel, but its belly in the cellar. The Cellarius is no mere keeper of barrels and sacks — he is the man who knows what the monastery needs, what it can sell, and for how much. Without him thou art but a monk with full hands and an empty purse.", unlocks: [], requires: ["tech_commercium"] },
  { id: "tech_conventual_spaces", name: "Konventní prostory — Ztracená Sklepení", name_en: "Conventual Spaces — The Lost Vaults", cost: 10, desc: "Nyní, když je ve sklepě řád, opat nařizuje systematický průzkum jeho nejzazších koutů. Staré plány kláštera hovoří o klenbách, které dnešní bratři nikdy nespatřili — zazděné, zapomenuté, čekající. Odemyká: Staré sklepy v Cellariu.", desc_en: "Now that order reigns in the cellar, the abbot orders a systematic search of its farthest corners. Old plans of the monastery speak of vaults today's brothers have never seen — walled up, forgotten, waiting. Unlocks: Old Cellars in the Cellarium.", unlocks: [], requires: ["tech_cellarium_rd2"] },
  { id: "tech_manufactura_overview", name: "Dílny — Přehled Práce", name_en: "Officinae — Workforce Overview", cost: 45, desc: "Cellarius navrhl, aby se výkazy práce ze všech dílen scházely na jednom místě — kdo kde pracuje, jak je zkušený, co čeká na sebrání — místo obcházení každé dílny zvlášť. Odemyká: Dílny v Cellariu (přístupné až po postavení Dormitoria).", desc_en: "The cellarer proposed that work reports from every workshop converge in one place — who works where, how skilled they are, what awaits collection — instead of checking each workshop separately. Unlocks: Officinae (the workshops overview) in the Cellarium (accessible once the Dormitory is built).", unlocks: [], requires: ["tech_cellarium_rd2"] },
  { id: "tech_manufactura_consilium", name: "Dílny — Rada Cellaria", name_en: "Officinae — The Cellarer's Counsel", cost: 60, desc: "Cellarius zná zásoby i lidi. Když mu bratři a konvrši hlásí, co kde chybí, umí poradit, koho kam postavit a proč právě teď. Odemyká: rady Cellaria v Dílnách (proč teď, kam přidělit).", desc_en: "The cellarer knows both the stores and the people. When brothers and lay brothers report what is missing where, he can say whom to place where, and why now. Unlocks: the Cellarer's counsel in the Officinae (why now, where to assign).", unlocks: [], requires: ["tech_manufactura_overview"] },
  { id: "tech_numismatica", name: "Numismatica — Věda o Groších", name_en: "Numismatica — The Science of Groschen", cost: 10, desc: "Pražský groš je malý, ale těžký. Nese na sobě korunu, lva i latinský nápis — a v pravých rukou otevírá více dveří než modlitba. Nauč se počítat, nakupovat, prodávat. Hospoda, obchod, trh — každé místo má svůj rytmus a svou cenu.", desc_en: "The Prague groschen is small, but heavy. It bears a crown, a lion and a Latin inscription — and in the right hands it opens more doors than prayer. Learn to count, to buy, to sell. The tavern, the shop, the market — each place has its own rhythm and its own price.", unlocks: [], requires: ["tech_cellarium_rd2"] },

  // MUSIC SYSTEM
  { id: "tech_neuma_notation", name: "Neumatická Notace", name_en: "Neuma Notation", cost: 5, desc: "Kantor tě pozval na zkoušku chorálu. Tajemné značky na pergamenu — neumata — ukrývají melodie starší než klášter sám.", desc_en: "The cantor invited thee to choir practice. Mysterious marks on parchment — neumes — conceal melodies older than the monastery itself.", unlocks: [], requires: ["tech_writing_basics"] },
  { id: "tech_schola_cantorum", name: "Schola Cantorum", name_en: "Schola Cantorum", cost: 15, desc: "Škola zpěvců. Gregoriánský chorál zní skripturiem od Matutina do Completoria. Hudba jako modlitba, modlitba jako hudba.", desc_en: "The school of singers. Gregorian chant fills the scriptorium from Matins to Compline. Music as prayer, prayer as music.", unlocks: ["sheet_music"], requires: ["tech_neuma_notation"] },
  { id: "tech_organum_hydraulicum", name: "Organum Hydraulicum", name_en: "Hydraulic Organ", cost: 20, desc: "Theophilus Presbyter popsal v Schedula Diversarum Artium tajemství varhan. Vzduch, kůže a dřevo — a z toho se rodí hlas Boží.", desc_en: "Theophilus Presbyter described the secrets of the organ in Schedula Diversarum Artium. Air, leather and wood — and from these the voice of God is born.", unlocks: ["organ"], requires: ["tech_schola_cantorum", "tech_cellarium_rd2"] },
  { id: "tech_polyphonia", name: "Polyphonia", name_en: "Polyphony", cost: 12, desc: "Více hlasů, jeden Bůh. Ars Nova přichází z Francie — Guillaume de Machaut píše pro krále. Hudba se mění navždy.", desc_en: "Many voices, one God. Ars Nova arrives from France — Guillaume de Machaut writes for kings. Music changes forever.", unlocks: [], requires: ["tech_organum_hydraulicum"] },

  // THE ROAD TO THE PRESS (letterpress-road-skills-endgame-2026-12-31.md; costs [hypotéza], approved 31.12.2026)
  // veiled = not shown until everything it requires is known. needs = goods and deeds, see TechNeeds.js.
  // The texts of these steps do not name printing.
  { id: "tech_xylographia", name: "Xylographia — Dřevořez", name_en: "Xylographia — The Woodcut", cost: 45, desc: "Dva obrázky téhož světce se stejným škrábancem. Nikdo je nekreslil dvakrát: někdo vyřezal desku. Zkusíš to také.", desc_en: "Two pictures of one saint with the same scratch. No one drew them twice: someone cut a block. Thou shalt try it too.", unlocks: [], veiled: true, requires: ["tech_carpentaria", "tech_illumination"], needs: [{ clues: 3 }, { item: "pear_block", qty: 1 }] },
  { id: "tech_oil_ink", name: "Atramentum Pingue — Mastná barva", name_en: "Atramentum Pingue — The Fat Ink", cost: 50, desc: "Písařský inkoust se na kovu sbalí do kapek a steče. Něco, co na něm udrží, znají spíš malíři než písaři.", desc_en: "Scribe's ink gathers into beads on metal and runs off. What will cling to it, painters know better than scribes.", unlocks: [], veiled: true, requires: ["tech_prelum_olei", "tech_alchemy_2", "tech_xylographia"], needs: [{ item: "varnish", qty: 2 }] },
  { id: "tech_punch_cutting", name: "Punctum — Razidla", name_en: "Punctum — The Punches", cost: 75, desc: "Dřevěná písmena se lámou. Ocelová by vydržela, ale vyřezat je umí jen ten, kdo dělá pečeti a klenoty.", desc_en: "Letters of wood break. Letters of steel would last, but only a man who cuts seals and jewels can make them.", unlocks: [], veiled: true, requires: ["tech_klenotnictvi", "tech_kovarina", "tech_xylographia"], needs: [{ item: "punch_set", qty: 1 }] },
  { id: "tech_matrix", name: "Matrix — Matrice", name_en: "Matrix — The Matrix", cost: 80, desc: "Ocelové razidlo udeří do mědi a zůstane v ní důlek ve tvaru písmene. Z jednoho důlku jich může být tisíc.", desc_en: "The steel punch strikes copper and leaves a hollow in the shape of a letter. From one hollow a thousand may come.", unlocks: [], veiled: true, requires: ["tech_punch_cutting", "tech_metallurgia_rara"], needs: [{ item: "copper", qty: 4 }] },
  { id: "tech_type_casting", name: "Fusio — Lití liter", name_en: "Fusio — Casting the Letters", cost: 95, desc: "Slitina z Athanoru zateče do důlku a za okamžik drží tvar. Písmeno jako písmeno, jedno od druhého nepoznáš.", desc_en: "The alloy from the Athanor runs into the hollow and in a moment it holds. Letter by letter, none can be told from another.", unlocks: [], veiled: true, requires: ["tech_matrix"], needs: [{ item: "tiskarska_slitina", qty: 10 }] },
  { id: "tech_type_setting", name: "Compositio — Sazba", name_en: "Compositio — Setting the Lines", cost: 60, desc: "Písmena se skládají pozpátku, řádek po řádku. Kolik se jich na řádek vejde, ví jen ruka, která už opisovala.", desc_en: "The letters are laid backwards, line by line. How many a line will bear, only a hand that has copied can tell.", unlocks: [], veiled: true, requires: ["tech_type_casting", "tech_codex_luxury"], needs: [{ copies: 5 }] },
  { id: "tech_damp_paper", name: "Charta Humida — Vlhčený papír", name_en: "Charta Humida — Damped Paper", cost: 50, desc: "Suchý arch barvu odmítá, navlhčený ji přijme. Kolik vody je dost a kolik už moc, stojí dva rysy zkažených archů.", desc_en: "A dry sheet refuses the ink, a damped one takes it. How much water is enough costs two reams of spoiled sheets.", unlocks: [], veiled: true, requires: ["tech_carting", "tech_xylographia"], needs: [{ item: "paper", qty: 40 }] },
  { id: "tech_book_press", name: "Prelum Novum — Od vína ke knize", name_en: "Prelum Novum — From Wine to Book", cost: 110, desc: "Lis po vinobraní zahálí. Co když pod desku místo hroznů vložíš něco jiného?", desc_en: "After the vintage the press stands idle. What if something other than grapes were laid beneath its board?", unlocks: [], veiled: true, requires: ["tech_vinohrad", "tech_carpentaria", "tech_xylographia"], needs: [{ vintage: 1 }, { item: "press_spindle", qty: 1 }] },
  // PRINTING ENDGAME — the last step stays shut until the press exists (version 8.0).
  { id: "tech_printing_basics", name: "Základy Knihtisku", name_en: "Printing Basics", cost: 140, desc: "Tavení olova na litery. Gutenbergův vynález (1450). Revoluce.", desc_en: "Casting lead into type. Gutenberg's invention (1450). A revolution.", unlocks: ["lead_alloy", "printing_type"], requires: ["tech_oil_ink", "tech_type_setting", "tech_damp_paper", "tech_book_press"], unfinished: true },
  // The seal is a gift for ten vellum and twenty luxury codices and opens the rank of Stationarius, so it does not wait for the press.
  { id: "tech_privilegium", name: "Přízeň biskupa", name_en: "The Bishop's Favour", cost: 20, desc: "Kdo biskupovi daruje mistrovské kodexy, dostane jeho pečeť. Odemkne: Biskupskou pečeť, bez níž se nikdo nestane Stationariem.", desc_en: "He who gives the bishop masterly codices receives his seal. Unlocks: the Bishop's Seal, without which no one becomes a Stationarius.", unlocks: ["bishop_seal"], requires: ["tech_codex_luxury", "tech_codex_vellum"] },
  // ═══════════════════════════════════════════════════════════════════════════
  // ZAHRADA — SAD, DVŮR, VČELÍN (v8.x)
  // ═══════════════════════════════════════════════════════════════════════════

  // SAD (Pomarium) — odemkne záložku Sad v Zahradě
  {
    id: "tech_tractatus_arboribus", name: "Tractatus de Arboribus", name_en: "Tractatus de Arboribus",
    cost: 10,
    desc: "Pojednání o stromech. Klášterní sady nesloužily jen k jídlu — hrušně stály na hřbitovech, lípy kryly studny, ořešáky dávaly pigment i léky. Odemkne: Sad (Pomarium) s 10 stromy.",
    desc_en: "A treatise on trees. Monastic orchards served not only as food — pear trees stood in cemeteries, lindens sheltered wells, walnuts gave pigment and medicine. Unlocks: Orchard (Pomarium) with 10 trees.",
    unlocks: [], requires: ["tech_writing_basics"]
  },

  // CHLÉV (Ovile) — odemkne stavbu chléva ve Dvoře
  {
    id: "tech_de_re_rustica", name: "De Re Rustica", name_en: "De Re Rustica",
    cost: 15,
    desc: "Columellův spis o zemědělství. Mniši jej opisovali od 8. století — v něm se skrývalo vše o ovcích, kravách a obilí. Odemkne: Chlév (Ovile) — chov ovcí pro vlnu, mléko a pergamen.",
    desc_en: "Columella's treatise on agriculture. Monks copied it from the 8th century onward — within lay everything about sheep, cattle and grain. Unlocks: Sheepfold (Ovile) — raising sheep for wool, milk and vellum.",
    unlocks: ["sulci", "feed_meal_rye", "feed_meal_rye_1", "feed_meal_rye_2", "feed_meal_wheat", "feed_meal_wheat_1", "feed_meal_wheat_2", "feed_meal_barley", "feed_meal_oats", "feed_meal_millet", "feed_meal_peas", "feed_meal_vikev", "feed_meal_scraps", "rye_to_seed", "rye_to_seed_1", "rye_to_seed_2", "wheat_to_seed", "wheat_to_seed_1", "wheat_to_seed_2", "barley_to_seed", "oats_to_seed", "millet_to_seed", "peas_to_seed", "vikev_to_seed"], requires: ["tech_garden_expand"]
  },

  // VČELÍN (Apiarium) — odemkne záložku Apiarium v Zahradě
  {
    id: "tech_liber_apium", name: "Liber Apium", name_en: "Liber Apium",
    cost: 12,
    desc: "Kniha o včelách. Columella, Isidor ze Sevilly i Hildegarda z Bingenu psali o včelách s úctou. Med léčil rány, vosk svítil při večerních modlitbách. Odemkne: Včelín (Apiarium) — med a vosk.",
    desc_en: "The Book of Bees. Columella, Isidore of Seville and Hildegard of Bingen all wrote of bees with reverence. Honey healed wounds, wax lit the evening prayers. Unlocks: Apiary (Apiarium) — honey and wax.",
    unlocks: ["candle_wax"], requires: ["tech_monastery_wisdom"]
  },

  // VČELAŘINA II (Custos Apium) — odemkne Velký úl v Buildings, vyžaduje přečtenou knihu Ruralia Commoda
  {
    id: "tech_custos_apium", name: "Custos Apium", name_en: "Custos Apium",
    cost: 25,
    desc: "Strážce, ne dobyvatel. Crescenziho Ruralia Commoda učí, že úl si žádá službu, ne pouhé využívání — kdo se o včely stará pozorně a trpělivě, z mála za krátký čas získá mnoho. Odemkne: Velký úl (Buildings) a pokročilou péči o včelstvo.",
    desc_en: "A guardian, not a conqueror. Crescenzi's Ruralia Commoda teaches that the hive asks for service, not mere use — a keeper who tends the bees attentively and patiently gains much from little in a short time. Unlocks: the Great Hive (Buildings) and advanced apiary care.",
    unlocks: ["velky_ul_1", "velky_ul_2"], requires: ["tech_liber_apium"], requiresBook: "book_ruralia_apibus"
  },

  // APIUM MEDICINA — pyl-prepracovani-mrd (18.8.2026): Hippokratés, Plinius
  // a staří Egypťané chválili včelí chléb jako posilující — mniši věří
  // témuž, byť neznají příčinu. Odemyká Athanor combo (bee_bread+honey).
  {
    id: "tech_apium_medicina", name: "Apium Medicina", name_en: "Apium Medicina",
    cost: 15,
    desc: "Hippokratés, Plinius i staří Egypťané chválili včelí chléb z plástve jako 'prach dávající život'. Bratr lékárník neví proč to funguje — jen že funguje. Odemkne: Athanor recept na Brtnické tonikum.",
    desc_en: "Hippocrates, Pliny, and the ancient Egyptians praised bee bread from the comb as a 'life-giving dust'. The apothecary brother knows not why it works — only that it does. Unlocks: an Athanor recipe for the Beeman's Tonic.",
    unlocks: [], requires: ["tech_custos_apium"]
  },

  // SKLADOVÉ HOSPODÁŘSTVÍ
  {
    id: "tech_carpentaria", name: "Carpentaria — Tesařství", name_en: "Carpentaria — Carpentry",
    cost: 8,
    desc: "Klášterní tesař byl nepostradatelný. Sekera, dláto a pila — z větví dělal fošny, z kamene tesané kvádry. Bez tesaře nestojí ani studna, ani sýpka, ani sklep. Odemkne: Fošna (plank) a Tesaný kámen (cut_stone).",
    desc_en: "The monastic carpenter was indispensable. Axe, chisel, and saw — from branches he made planks, from stone he cut blocks. Without the carpenter, neither well nor granary nor cellar stands. Unlocks: Plank and Cut Stone.",
    unlocks: ["plank", "plank_from_log", "cut_stone", "log", "stone_saw", "wooden_bowl"], requires: ["tech_writing_basics"]
  },

  {
    id: "tech_almarium", name: "Almarium — Klášterní Skříň", name_en: "Almarium — Monastic Cupboard",
    cost: 6,
    desc: "Každý klášter měl své almarium — uzamčenou skříň či komoru na suché zásoby, pergamen a cenné suroviny. Bez pořádku ve skříni není pořádek v díle. Odemkne: stavbu Almarium (kapacita 200 jednotek).",
    desc_en: "Every monastery had its almarium — a locked cupboard or storeroom for dry goods, parchment and precious materials. Without order in the cupboard there is no order in the work. Unlocks: Almarium building (capacity 200 units).",
    unlocks: [], requires: ["tech_carpentaria"]
  },

  {
    id: "tech_cella", name: "Tacuinum Sanitatis — Cella", name_en: "Tacuinum Sanitatis — Cella",
    cost: 10,
    desc: "Ibn Butlanova tabulka zdraví: chlad a tma prodlužují život potravin. Klášterní cella — chladný klenutý sklep — byl vědomou zbraní proti hladu. Odemkne: stavbu Cella (kapacita 600j, decay organických 2–3× pomalejší).",
    desc_en: "Ibn Butlan's table of health: cold and darkness prolong the life of foodstuffs. The monastic cella — a cool vaulted cellar — was a conscious weapon against hunger. Unlocks: Cella building (capacity 600 units, organic decay 2–3× slower).",
    unlocks: [], requires: ["tech_almarium", "tech_cellarium"], requiresBook: "book_tacuinum_sanitatis"
  },

  {
    id: "tech_horreum", name: "Liber Ruralium — Horreum", name_en: "Liber Ruralium — Horreum",
    cost: 14,
    desc: "Crescenziho encyklopedie hospodářství: sýpka musí stát na suchém místě, chráněna od myší i vlhkosti. Karel IV. si ho dal přeložit do češtiny. Odemkne: Horreum (kapacita 1600j) + krmivo jako denní nutnost pro zvířata.",
    desc_en: "Crescenzi's encyclopaedia of agriculture: the granary must stand on dry ground, protected from mice and damp. Charles IV had it translated into Czech. Unlocks: Horreum (capacity 1600 units) + fodder as a daily necessity for animals.",
    unlocks: ["hay"], requires: ["tech_cella", "tech_de_re_rustica"]
  },

  {
    id: "tech_cura_felium", name: "Cura Felium — Péče o kočky", name_en: "Cura Felium — Care of Cats",
    cost: 8,
    desc: "„Já lovím slova, on loví myši“ — psal irský mnich v 9. století o svém kocouru Pangur Bánovi. Kočka chrání zásoby i rukopisy před myšmi; v nejednom kodexu zůstaly otisky jejích tlapek v inkoustu. Odemkne: Felis — péče o klášterní kočku (krmení, přízeň, lov myší).",
    desc_en: "\u201CI hunt words, he hunts mice\u201D — wrote a 9th-century Irish monk of his cat Pangur Bán. The cat guards stores and manuscripts from mice; more than one codex bears her inky paw prints. Unlocks: Felis — care of the monastery cat (feeding, affection, mousing).",
    unlocks: [], requires: ["tech_de_re_rustica"]
  },

  {
    id: "tech_de_animalibus", name: "De Animalibus — Pozorování přírody", name_en: "De Animalibus — Observation of Nature",
    cost: 20,
    desc: "Albert Veliký rozlišil druhy hlodavců, popsal jejich chování a nory. Kdo zná nepřítele spíže, dokáže ho počítat a předvídat. Odemkne: Myší panel na Dvoře — přesný počet myší, trend populace, ztráty zásob a vliv na kažení.",
    desc_en: "Albertus Magnus distinguished rodent species, described their behaviour and burrows. He who knows the enemy of the larder can count it and predict it. Unlocks: Mouse panel in the Farmyard — exact mouse count, population trend, store losses, and decay impact.",
    unlocks: ["mice_panel"], requires: ["tech_cura_felium"]
  },

  {
    id: "tech_cuniculi", name: "Cuniculi — Chov králíků", name_en: "Cuniculi — Rabbit Keeping",
    cost: 6,
    desc: "Králíci v ohradách (leporaria) byli známí už Římanům; kláštery je chovaly pro maso i kožky. Množí se rychle a žerou skoro cokoliv. Odemkne: Králíkárna na Dvoře.",
    desc_en: "Rabbits in enclosures (leporaria) were known to the Romans; monasteries kept them for meat and pelts. They breed fast and eat almost anything. Unlocks: the Rabbit Hutch in the Farmyard.",
    unlocks: [], requires: ["tech_de_re_rustica"]
  },

  {
    id: "tech_caprile", name: "Caprile — Chov koz", name_en: "Caprile — Goat Keeping",
    cost: 12,
    desc: "Koza — kráva chudých. Nenáročná, mléko dává i v zimě, spase i to, co ovce odmítne. Odemkne: Kozí chlívek na Dvoře.",
    desc_en: "The goat — the poor man's cow. Undemanding, gives milk even in winter, grazes what sheep refuse. Unlocks: the Goat Pen in the Farmyard.",
    unlocks: [], requires: ["tech_de_re_rustica"]
  },

  {
    id: "tech_armentum", name: "Armentum — Chov skotu", name_en: "Armentum — Cattle Husbandry",
    cost: 14,
    desc: "Kráva dává pětkrát víc mléka než koza, ale žere víc a stojí víc. Velké kláštery chovaly desítky kusů — na mléko, máslo, sýr i vellum z telecí kůže. Odemkne: Kravín na Dvoře.",
    desc_en: "A cow gives five times the milk of a goat, but eats more and costs more. Great monasteries kept dozens of head — for milk, butter, cheese and vellum from calfskin. Unlocks: the Cow Byre in the Farmyard.",
    unlocks: [], requires: ["tech_caprile"]
  },

  {
    id: "tech_suile", name: "Suile — Chov prasat", name_en: "Suile — Pig Keeping",
    cost: 18,
    desc: "Prase — živá spižírna kláštera. Na podzim žaludy v lese, v zimě zabijačka: sádlo, špek, maso. Vyžaduje pevný chlév a pevné nervy. Odemkne: Chlév na Dvoře.",
    desc_en: "The pig — the monastery's living larder. Acorns in the woods in autumn, slaughter in winter: lard, cured meat, fresh meat. Requires a sturdy sty and steady nerves. Unlocks: the Pigsty in the Farmyard.",
    unlocks: [], requires: ["tech_de_re_rustica"]
  },

  {
    id: "tech_stabulum", name: "Stabulum — Stáj", name_en: "Stabulum — The Stable",
    cost: 30,
    desc: "Kůň byl ve středověku majetek jako dnes povoz s erbem. Tažná síla pro pole i cesty na trh — ale žere oves, potřebuje podkováře a stáj z tesaného kamene. Odemkne: Stáj na Dvoře.",
    desc_en: "In the Middle Ages a horse was property like a carriage with a coat of arms. Draught power for fields and market roads — but it eats oats, needs a farrier and a stable of cut stone. Unlocks: the Stable in the Farmyard.",
    unlocks: [], requires: ["tech_de_re_rustica"]
  },

  {
    id: "tech_asinus", name: "Asinus — Osel", name_en: "Asinus — The Donkey",
    cost: 11,
    desc: "Osel byl ve středověkém klášteře nejspolehlivějším pomocníkem: mlýn, studna, pole. Nevybíravý co žere, nikdy nestávkuje — většinou. Odemkne: Oslárna, osel Ouško a bonus výnosu na Poli.",
    desc_en: "The donkey was the medieval monastery's most reliable helper: mill, well, fields. Undemanding in diet, never strikes — mostly. Unlocks: the Donkey Stall, Ouško the donkey, and a field yield bonus.",
    unlocks: [], requires: ["tech_de_re_rustica"]
  },

  {
    id: "tech_lactaria", name: "Lactaria — Zpracování mléka", name_en: "Lactaria — Dairy Craft",
    cost: 15,
    desc: "Mléko vydrží den, máslo týdny, sýr měsíce. Klášterní mlékárna proměňuje pomíjivé v trvanlivé. Při stloukání másla zbude podmáslí — nic nepřijde nazmar. Odemkne: Máselnice, recepty Smetana a Máslo.",
    desc_en: "Milk keeps a day, butter for weeks, cheese for months. The monastic dairy turns the perishable into the lasting. Churning butter leaves buttermilk — nothing goes to waste. Unlocks: the Churn, Cream and Butter recipes.",
    unlocks: ["churn", "cream", "butter"], requires: ["tech_caprile"]
  },

  {
    id: "tech_caseus", name: "Caseus — Sýření mléka", name_en: "Caseus — Cheesemaking",
    cost: 20,
    desc: "Mléko samo zkysne, ale syřidlo dělá z tvarohu sýr. Slez z jehněte, výluh ze svízelu, nebo jen čas a teplo — tři cesty k téže hroudě. Odemkne: Syřidlo, čtyři druhy sýra.",
    desc_en: "Milk sours on its own, but rennet turns curd into cheese. A lamb's stomach, an extract of bedstraw, or simply time and warmth — three paths to the same wheel. Unlocks: Rennet, four kinds of cheese.",
    unlocks: ["rennet_galium", "cheese_mold", "goat_cheese", "sheep_cheese", "cow_cheese", "syrecky", "tvaroh"], requires: ["tech_lactaria"]
  },

  {
    id: "tech_inventarium", name: "Inventarium — Soupis Zásob", name_en: "Inventarium — Inventory of Stores",
    cost: 8,
    desc: "Klášterní cellarius vedl přesný soupis každého pytle mouky a každého sudu piva. Bez inventáře se zásoby ztrácejí samy od sebe. Odemkne: subtab Inventarium v Cellariu — přehled zásob. POZOR: Kdo vede soupis, vidí i ztráty. Od této chvíle se zásoby kazí — mléko kysne, maso plesniví, myši žerou zrní. Připrav se na hospodaření se zásobami.",
    desc_en: "The monastic cellarius kept an exact inventory of every sack of flour and every barrel of ale. Without an inventory, stores disappear of their own accord. Unlocks: Inventarium subtab in the Cellarium — stock overview. BEWARE: He who keeps the ledger also sees the losses. From now on stores decay — milk sours, meat moulds, mice eat the grain. Prepare to manage your stores.",
    unlocks: ["mousetrap", "fly_trap_paper"], requires: ["tech_almarium"]
  },

  // vyroba-stavby-mrd (5.9.2026) — Dílenský ponk, Krok 2 (MVP vizuál).
  {
    id: "tech_officina_ordinata", name: "Officina Ordinata — Uspořádaná Dílna", name_en: "Officina Ordinata — The Ordered Workshop",
    cost: 31,
    desc: "De Diversis Artibus — traktát mnicha Theophila Presbytera (~1100), popis řemeslných postupů v klášterní dílně od kovu po sklo. Kdo má nářadí rozházené po lavici, ztrácí čas hledáním, ne prací. Odemkne: Dílenský ponk.",
    desc_en: "De Diversis Artibus — a treatise by the monk Theophilus Presbyter (~1100), describing craft techniques in the monastic workshop, from metal to glass. A workbench with scattered tools wastes time searching, not working. Unlocks: the Workbench.",
    unlocks: ["craft_bench"], requires: ["tech_inventarium"]
  },

  // vyroba-stavby-mrd navazuje (6.9.2026) — equip základ pro Lapkovou
  // patrolu. Kořen budoucího zbraňového stromu — sekera/meč/luk techy
  // (postupovka, budoucí rozvoj) na tenhle tech později navážou jako prereq.
  {
    id: "tech_prima_arma", name: "Prima Arma — První Zbraně", name_en: "Prima Arma — First Weapons",
    cost: 18,
    desc: "Dýka není zbraň pro válku, ale pro cestu — schová se do rukávu, poslouží při obraně na saeculumské stezce. Odemkne: Dýka.",
    desc_en: "A dagger is no weapon of war, but of the road — hidden in a sleeve, it serves in defence on the saeculum trail. Unlocks: Dagger.",
    unlocks: ["dagger"], requires: ["tech_inventarium"]
  },

  // pivovar-varecne-pravo-mrd.md / sladovna-mrd.md v0.2 (7.9.2026) —
  // barley→slad mezistupeň, první krok velkovýroby piva (Pivovar tab).
  {
    id: "tech_maltatio", name: "Maltatio — Sladovnictví", name_en: "Maltatio — Malting",
    cost: 20,
    desc: "Ječmen namočený, naklíčený a usušený na hvozdu — bez sladu se dá vařit jen v malém, alchymisticky. Odemkne: Sladování (v Pivovaru).",
    desc_en: "Barley steeped, sprouted and dried on the kiln floor — without malt, brewing stays a small, alchemical shortcut. Unlocks: Malting (in the Brewery).",
    unlocks: ["malt_barley"], requires: ["tech_regalia"]
  },

  // pivovar-velkovyroba-mrd.md v0.7 (7.9.2026) — kvasnice/kvas, tři
  // nezávislé cesty k odemčení (race, viz §1.1): kniha (data/library.js
  // libro_de_arte_coquinaria), náhoda (DecaySystem hook na wort/mustum),
  // praxe (5× uvařená Athanor prima_cervisia, systems/athanor.js). Tenhle
  // záznam v TechTree existuje i pro normální placenou cestu (4. možnost,
  // nikdo neztrácí, kdyby chtěl prostě zaplatit) — requires tech_regalia,
  // stejně jako ostatní tři cesty.
  {
    id: "tech_fermentum", name: "Fermentum — Kvas", name_en: "Fermentum — Leaven",
    cost: 15,
    desc: "Pěna z kvasícího díla, co se předává várka od várky — nikdo neví proč funguje, jen že funguje. Odemkne: kvasnice, lepší pivo v Athoru, cestu k opravdové velkovýrobě.",
    desc_en: "The foam from a working brew, passed on batch to batch — no one knows why it works, only that it does. Unlocks: yeast, better ale in the Athanor, the path to true brewing at scale.",
    unlocks: [], requires: ["tech_regalia"]
  },

  // slad + kvas dohromady → velkovýroba (Pivovar). requires OBOJE, mirror
  // MRD §3 tech řetěz.
  {
    id: "tech_braxatio", name: "Braxatio — Vaření ve velkém", name_en: "Braxatio — Brewing at Scale",
    cost: 25,
    desc: "Slad, chmel, voda a kvas, ve velkém sudu, ne v alchymistické baňce. Odemkne: Var (v Pivovaru).",
    desc_en: "Malt, hops, water and yeast, in a great vat, not an alchemist's flask. Unlocks: Brewing (in the Brewery).",
    unlocks: ["brew_prima_cervisia"], requires: ["tech_maltatio", "tech_fermentum"]
  },

  // Dvojité pivo — praxí gated (viz InventoryManager.researchTech, mirror
  // knižní gate výš), navíc k normální tech_braxatio prerekvizitě.
  {
    id: "tech_braxatio_nigra", name: "Braxatio Nigra — Dvojité pivo", name_en: "Braxatio Nigra — Double Beer",
    cost: 15,
    desc: "Dvojnásobná dávka sladu, delší var, delší zrání. Tekutý chléb pro dobu půstu — ale sládek se k němu musí propracovat vařením, ne jen zaplatit. Vyžaduje aspoň 5 uvařených Prima Cervisia.",
    desc_en: "A double measure of malt, a longer boil, a longer aging. Liquid bread for the fasting season — but a brewer must earn it by brewing, not merely pay for it. Requires at least 5 brewed Prima Cervisia.",
    unlocks: ["brew_cervisia_nigra"], requires: ["tech_braxatio"]
  },

  // ── COQUINA TIER 1 — Dymná jizba, pasivní uzení (Ruralia Commoda) ───────
  // coquina-tier1-mrd (7.8.2026): brzy dostupný, existující Ohniště, žádná
  // nová stavba. Ne plná imunita rozkladu — jen prodloužená (smoked_meat_home).
  {
    id: "tech_ruralia_meat", name: "Ruralia Commoda — O uchování masa", name_en: "Ruralia Commoda — On Preserving Meat",
    cost: 10,
    desc: "Pietro de' Crescenzi, hospodářský manuál z počátku 14. století, nejopisovanější svého druhu. \"Maso budiž hrubou solí posypáno a v jizbě pod střechou zavěšeno, by kouřem z ohniště pomalu vysychalo.\" Odemkne: solení a pasivní uzení nad Ohništěm.",
    desc_en: "Pietro de' Crescenzi's agricultural manual from the early 14th century, the most widely copied of its kind. \"Let the meat be strewn with coarse salt and hung in the chamber beneath the roof, that it may slowly dry in the hearth's smoke.\" Unlocks: salting and passive smoking over the Hearth.",
    unlocks: ["smoked_meat_home", "pohanka_s_cesnekem", "sauerkraut", "zelnacka_s_kroupami", "pucalka", "ovesna_kase", "cibulova_jicha", "placky_z_popela", "vajecna_jicha", "stika_s_maslem", "salted_pork", "salted_beef", "smoked_home_pork", "smoked_home_beef", "pecena_slanecka", "repny_prejt", "raci_s_koprem", "tvarohove_tasticky"], requires: ["tech_writing_basics"], requiresBook: "book_ruralia_meat"
  },

  // ── COQUINA TIER 2 — Černá kuchyně, Soplouch (Tacuinum Sanitatis) ────────
  // coquina-tier2-mrd (7.8.2026): humorální medicína — vepřové "studené a
  // vlhké" musí kouř+sůl napravit. Mezistupeň mezi Ohništěm a Udírnou.
  {
    id: "tech_tacuinum_sanitatis", name: "Tacuinum Sanitatis — Tabulky zdraví", name_en: "Tacuinum Sanitatis — Tables of Health",
    cost: 17,
    desc: "Ibn Butlánův lékařský spis, přeložený z arabštiny na sicilském dvoře. Vepřové je svou přirozeností studené a vlhké — jen silný kouř a sůl je napraví, než ho tělo ochutná. Odemkne: stavbu Černé kuchyně se Soplouchem, vylepšené solné kádě.",
    desc_en: "Ibn Butlan's medical treatise, translated from Arabic at the Sicilian court. Pork is by nature cold and wet — only strong smoke and salt can correct it before the body tastes it. Unlocks: building the Black Kitchen with its Smoke-Hood, improved salting vats.",
    unlocks: ["cerna_kuchyne", "smoked_chimney_pork", "smoked_chimney_beef"], requires: ["tech_ruralia_meat"], requiresBook: "book_tacuinum_carnium"
  },

  // ── UDÍRNA (Ars Fumandi) — Coquina Tier 3 ────────────────────────────────
  {
    id: "tech_udirna", name: "Tractatus de Conservatione Carnium", name_en: "Tractatus de Conservatione Carnium",
    cost: 31,
    desc: "Traktát o konzervaci masa. Sůl vytáhne vodu, studený kouř z tvrdého dřeva dokoná zbytek — nikdy ne ze smrku či borovice, ty maso znahořknou a otráví. Odemkne: stavbu Udírny, solení a uzení masa (subtab Vaření).",
    desc_en: "A treatise on preserving meat. Salt draws out the water; cold smoke from hardwood finishes the work — never spruce or pine, which turn meat bitter and poisonous. Unlocks: building the Smokehouse, salting and smoking meat (Cooking subtab).",
    unlocks: ["udirna", "cured_meat", "cured_beef"], requires: ["tech_inventarium", "tech_tacuinum_sanitatis"], requiresBook: "book_buch_guter_speise"
  },

  // ── COQUINA TIER 4 — Panská kuchyně (Platina, 1465) ──────────────────────
  // coquina-tier4-mrd (7.8.2026): Hmoždíř + Rožeň, elitní recepty s vlivem
  // na Ecclesia. Poslední vrstva Coquina stromu — vazba na Visitatio
  // scoring zatím jen přímý addInfluence, hlubší napojení later.
  {
    id: "tech_platina_honesta", name: "De honesta voluptate et valetudine", name_en: "De honesta voluptate et valetudine",
    cost: 45,
    desc: "Platina, papežský sekretář, sepsal letos deset knih o počestném požitku ze stolu. Recepty mistra Martina da Como, ospravedlněné humanistickým perem. Odemkne: Hmoždíř, Rožeň, elitní recepty pro vzácné hosty.",
    desc_en: "Platina, the Pope's secretary, wrote ten books this very year on honest pleasure at table. Recipes by master Martino da Como, justified by a humanist's pen. Unlocks: the Mortar, the Spit, elite recipes for honoured guests.",
    unlocks: ["velky_hmozdir", "rozen", "almond_paste", "ground_spice", "pork_pie_abbot"], requires: ["tech_udirna"], requiresBook: "book_platina_honesta"
  },

  {
    id: "tech_horrea_minora", name: "Horrea Minora — Malé sklady", name_en: "Horrea Minora — Small Stores",
    cost: 12,
    desc: "Ne každý poklad potřebuje sýpku. Bedny a přestavěné sudy dají další místo k uskladnění, kus po kuse. Odemkne: craft Bedny + přestavbu Sudu na skladovací kontejner — obojí přičítá kapacitu v Inventariu.",
    desc_en: "Not every store needs a granary. Crates and rebuilt barrels give extra room, piece by piece. Unlocks: crafting the Crate + converting a Barrel into a storage container — both add capacity in the Inventarium.",
    unlocks: ["bedna", "convert_barrel_to_container"], requires: ["tech_horticulture", "tech_inventarium"]
  },

  {
    id: "tech_liber_rationum", name: "Pratica della Mercatura — Liber Rationum", name_en: "Pratica della Mercatura — Liber Rationum",
    cost: 12,
    desc: "Pegolottiho zápisník: každý groš má cenu a každá transakce má příběh. Florentský agent znal ceny od Londýna po Caffu. Odemkne: subtab Liber Rationum v Cellariu — účetní kniha všech transakcí.",
    desc_en: "Pegolotti's notebook: every groschen has a value and every transaction has a story. The Florentine agent knew prices from London to Caffa. Unlocks: Liber Rationum subtab in the Cellarium — account book of all transactions.",
    unlocks: [], requires: ["tech_commercium", "tech_inventarium"]
  },

  // NÁSTROJE
  {
    id: "tech_kovarina", name: "Kovářina — Kovářské řemeslo", name_en: "Smithcraft — Blacksmithing",
    cost: 35,
    desc: "Klášterní kovář byl nepostradatelný. Z rozžhaveného železa tvaroval sekerky, rýče i kosy. Bez kováře nezaoralo žádné pole. Odemkne: železné nástroje (sekerka, rýč, kosa, srp, cep, lopata, pila).",
    desc_en: "The monastic blacksmith was indispensable. He shaped axes, spades and scythes from heated iron. Without a smith no field could be ploughed. Unlocks: iron tools (axe, spade, scythe, sickle, flail, shovel, saw).",
    unlocks: ["iron_axe", "iron_spade", "iron_scythe", "scythe", "iron_sickle", "iron_flail", "iron_shovel", "iron_saw", "iron_bucket", "iron_pickaxe", "iron_knife", "iron_tongs", "iron_ingot", "repair_iron_axe", "repair_iron_spade", "repair_iron_scythe", "repair_iron_sickle", "repair_iron_flail", "repair_iron_shovel", "repair_iron_saw", "repair_iron_bucket", "repair_iron_pickaxe", "repair_iron_knife", "repair_iron_axe_whetstone", "repair_iron_knife_whetstone", "repair_iron_spade_whetstone", "repair_iron_scythe_whetstone", "repair_iron_sickle_whetstone", "repair_iron_flail_whetstone", "repair_iron_shovel_whetstone", "repair_iron_saw_whetstone", "repair_iron_pickaxe_whetstone", "metal_clasps", "metal_bosses", "hrebiky", "repair_sada_podkov", "sada_podkov", "sada_podkov_premium"], requires: ["tech_horticulture"]
  },

  {
    id: "tech_fodina", name: "Fodina — Umění Těžby", name_en: "Fodina — Art of Mining",
    cost: 25,
    desc: "Těžba železné rudy si žádá více než jen krumpáč — vyžaduje znalost žil, výdřevy štol a horního práva. S tímto věděním může klášter požádat opata o právo otevřít důl. Odemkne: akce Těžba rudy (s krumpáčem).",
    desc_en: "Mining iron ore demands more than a pickaxe — it requires knowledge of veins, shaft timbering and mining law. With this knowledge the monastery may petition the Abbot to open a mine. Unlocks: Mine Iron Ore action (with pickaxe).",
    unlocks: ["fodina", "palice_kamenna", "palice_zelezna"], requires: ["tech_kovarina"]
  },

  {
    id: "tech_fornax", name: "Fornax Ferraria — Tavba Železa", name_en: "Fornax Ferraria — Smelting Iron",
    cost: 35,
    desc: "Tavení rudy v peci s měchy dosahuje teploty, při které hlušina odtéká a čisté železo zůstává. Saští hutníci přinesli toto tajemství do Čech ve 13. století. S tímto věděním lze požádat opata o stavbu hutě. Odemkne: Fornax Ferraria, výroba ingotů.",
    desc_en: "Smelting ore in a bellows furnace reaches temperatures at which slag flows away and pure iron remains. Saxon smelters brought this knowledge to Bohemia in the 13th century. With this knowledge the monastery may petition the Abbot to build a furnace. Unlocks: Fornax Ferraria, iron ingot crafting.",
    unlocks: ["fornax_ferraria"], requires: ["tech_fodina"]
  },

  {
    // dilny-pozemky-mrd.md v0.3, Furnus (Pekárna) — první ze čtyř dílen.
    // NENÍ totéž co tech_fornax výš (ten je pro Fornax Ferraria, kovářskou
    // huť — jiná stavba, jiný účel, jen sdílený latinský kořen "fornax").
    // Recept bread_fine je viditelný už z tech_cooking_1 — tenhle tech
    // odemyká jen možnost žádat opata o samotnou stavbu.
    id: "tech_furnus", name: "Furnus — Umění Pečení", name_en: "Furnus — The Art of Baking",
    cost: 20,
    desc: "Postavit pořádnou pec na chléb chce víc než jámu v zemi — hliněnou klenbu, co drží žár rovnoměrně po celou várku. S tímto věděním lze požádat opata o stavbu Furnusu. Odemkne: možnost žádat opata o stavbu Furnusu (pekárny).",
    desc_en: "Building a proper bread oven takes more than a pit in the ground — a clay vault that holds heat evenly through the whole batch. With this knowledge the monastery may petition the Abbot to build a Furnus. Unlocks: the ability to petition the Abbot for the Furnus (bakery oven).",
    unlocks: ["furnus", "pernik", "preclik", "postni_chleb"], requires: ["tech_cooking_1"]
  },

  {
    // kovarna-dilna-mrd.md v0.5 (30.8.2026) — druhá dílna, mirror
    // tech_furnus přesně. NENÍ totéž co tech_kovarina (ta odemyká
    // samotný kovářský řemeslo/recepty, dávno existuje) — tenhle tech
    // odemyká jen petici o STAVBU Kovárny jako budovy.
    id: "tech_kovarna", name: "Kovárna — Řemeslo Podkováře", name_en: "The Smithy — The Farrier's Craft",
    cost: 30,
    desc: "Okovat koně nestačí kladivem od ohniště — pořádná kovárna s pevnou kovadlinou a stálým žárem umožní i opravu opotřebených podkov, ne jen jejich nákup. S tímto věděním lze požádat opata o stavbu Kovárny. Odemkne: možnost žádat opata o stavbu Kovárny.",
    desc_en: "Shoeing a horse takes more than a hammer by the hearth — a proper smithy with a firm anvil and steady heat allows worn horseshoes to be repaired, not merely bought anew. With this knowledge the monastery may petition the Abbot to build a Smithy. Unlocks: the ability to petition the Abbot for the Kovárna.",
    unlocks: ["kovarna"], requires: ["tech_kovarina"]
  },

  {
    id: "tech_malleatura", name: "Malleatura — Hamernické Řemeslo", name_en: "Malleatura — The Hammer Craft",
    cost: 45,
    desc: "Vodní hamr buší na žhavou lupu tak dlouho, dokud struska nevyteče a nevznikne pevný ingot vyšší čistoty. Odemkne: při každém tavení rudy ve Fornaxu 50% šanci na jeden ingot navíc.",
    desc_en: "The water hammer pounds the hot bloom until slag is expelled and a purer ingot remains. Unlocks: a 50% chance of one extra ingot at every smelting in the Fornax.",
    unlocks: ["malleatura"], requires: ["tech_fornax"]
  },

  {
    // metallurgia-rara-mrd (21.9.2026) — navazuje na Malleaturu, poslední
    // krok hornického řetězu. Cíleně zavádí těžbu antimonitu, rumělky a
    // barevných kovů (měď/cín/olovo) místo dosavadního spoléhání na náhodu
    // (Doly u Konvršů). Bronz/Athanor combo (copper+tin:calcinatio) i
    // dosavadní zdroje rtuti/rumělky (trade/scavenge) zůstávají beze změny.
    id: "tech_metallurgia_rara", name: "Metallurgia Rara — Vzácné Rudy", name_en: "Metallurgia Rara — Rare Ores",
    cost: 50,
    desc: "Hamr zvládne železo, ale antimonit a rumělka leží v jiných žilách a chtějí jiné oko. S touto znalostí lze v dole cíleně těžit vzácné rudy — antimon, rumělku i barevné kovy — místo spoléhání na náhodný nález. Odemkne: těžbu antimonu, rumělky a barevných kovů (měď/cín/olovo), rozšířenou nabídku u Kováře.",
    desc_en: "The hammer masters iron, but stibnite and cinnabar lie in different veins and want a different eye. With this knowledge the mine can be worked deliberately for rare ores — antimony, cinnabar and base metals — instead of relying on chance finds. Unlocks: mining of antimony, cinnabar and base metals (copper/tin/lead), an expanded offer from the Blacksmith.",
    unlocks: ["mine_antimony_ore", "mine_cinnabar", "mine_base_metal_ore"], requires: ["tech_malleatura"]
  },

  {
    // bell-casting-mrd v0.1 (21.9.2026) — navazuje na Metallurgia Rara
    // (bronz už teče). Odemyká jen ŽÁDOST o rozšíření Kovárny na tier 2
    // (petition_type 'kovarna_ii'), ne samotnou stavbu — mirror tech_kovarna
    // vzor přesně (unlocks nese petition-type string, ne recept).
    id: "tech_ars_campanaria", name: "Ars Campanaria — Umění lití zvonů", name_en: "Ars Campanaria — The Art of Bell-Casting",
    cost: 45,
    desc: "Bronz už teče z Athanoru, ale odlít z něj zvon chce jiné umění než kovat podkovu — hliněnou formu, přesný poměr slitiny, trpělivost s chladnutím. S touto znalostí lze požádat opata o rozšíření Kovárny o zvonařskou výhrň.",
    desc_en: "Bronze already flows from the Athanor, but casting a bell from it demands a different art than forging a horseshoe — a clay mould, a precise alloy, patience with the cooling. With this knowledge, the Abbot may be petitioned to expand the Smithy with a bell-casting hearth.",
    unlocks: ["kovarna_ii"], requires: ["tech_metallurgia_rara"]
  },

  {
    id: "tech_horticulture", name: "Horticultura — Zahradní umění", name_en: "Horticultura — Art of the Garden",
    cost: 10,
    desc: "Klášterní zahradník byl vzdělán v bylinářství, pěstování i závlaze. Odemkne: kamenné nástroje (sekerka, rýč, kosa, srp, cep, lopata), vědro, konev, sud.",
    desc_en: "The monastic gardener was learned in herbalism, cultivation and irrigation. Unlocks: stone tools (axe, spade, scythe, sickle, flail, shovel), bucket, watering can, barrel.",
    unlocks: ["stone_axe", "stone_spade", "stone_scythe", "stone_sickle", "stone_flail", "wooden_flail", "stone_shovel", "stone_pickaxe", "bucket", "watering_can", "barrel_tool", "smola"], requires: ["tech_writing_basics"]
  },

  {
    id: "tech_materia_prima", name: "Materia Prima — Poznání Suroviny", name_en: "Materia Prima — Knowledge of Materials",
    cost: 34,
    desc: "Středověký lékárník a písař věděl o každé surovině vše — odkud pochází, jak se kazí, k čemu slouží. Toto vědění se nezíská náhodou, ale pečlivým studiem a zápisky. Odemkne: kliknutí na item → podrobný modal s historií, vlastnostmi a použitím.",
    desc_en: "The medieval apothecary and scribe knew everything about every material — where it came from, how it spoiled, what it was used for. This knowledge is not gained by chance, but by careful study and annotation. Unlocks: click on any item → detailed modal with history, properties and uses.",
    unlocks: [], requires: ["tech_inventarium"]
  },

  // ── POLE (Ager) — tech chain ──────────────────────────────────────────────
  {
    id: "tech_crop_rotation", name: "Trojpolní systém", name_en: "Three-Field System",
    cost: 20,
    desc: "Středověká revoluce: první pole ozimé obilí, druhé jarní plodiny, třetí ladem. Půda si odpočine, výnosy stoupnou. Historicky nejdůležitější agrární inovace 12. století. Odemkne: +25% výnos Pole.",
    desc_en: "Medieval revolution: first field winter grain, second spring crops, third fallow. The soil rests, yields increase. Historically the most important agrarian innovation of the 12th century. Unlocks: +25% field yield.",
    unlocks: ["humno"], requires: ["tech_de_re_rustica"]
  },

  {
    id: "tech_polnosti_ii", name: "Polnosti II — Rozšíření", name_en: "Fields II — Expansion",
    cost: 30,
    desc: "Klučení lesa a odvodnění mokřin rozšíří klášterní pole na 11 běžných záhonů — a tři z nich, vyhrazené jako trvalý úhor, přijmou jen půdu šetřící plodiny jako vikev. Odemkne: 8 nových polních slotů (5 běžných + 3 úhorné).",
    desc_en: "Clearing forest and draining marshland expands the monastery's fields to 11 regular plots — with three set aside as permanent fallow ground, accepting only soil-sparing crops like vetch. Unlocks: 8 new field slots (5 regular + 3 fallow).",
    unlocks: [], requires: ["tech_crop_rotation"]
  },

  {
    id: "tech_polnosti_iii", name: "Polnosti III — Velké rozšíření", name_en: "Fields III — Great Expansion",
    cost: 40,
    desc: "Další klučení a rozorání pastvin za humny. Čtyři nová pole se sejí volným množstvím osiva, ne pevnou dávkou — méně plýtvání, víc kontroly nad tím, co si klášter může dovolit zasadit. Odemkne: 4 nové pružné polní sloty (5–20 semen).",
    desc_en: "Further clearing and ploughing of the pastures beyond the walls. Four new fields are sown with a free amount of seed, not a fixed measure — less waste, more control over what the monastery can afford to plant. Unlocks: 4 new flexible field slots (5–20 seeds).",
    unlocks: [], requires: ["tech_polnosti_ii"]
  },

  {
    id: "tech_kolarstvi", name: "Kolářství", name_en: "Wheelwrighting",
    cost: 18,
    desc: "Kolo, náprava, korba — řemeslo, které teprve dá polím smysl vozit úrodu dál než na dvůr. Vyžaduje tesařskou zručnost i vlastní, rozšířená pole — bez přebytku není co vozit. Odemkne: Kolárnu a Vozový park (Cellarium → Budovy).",
    desc_en: "Wheel, axle, bed — the craft that finally gives fields a reason to carry the harvest further than the yard. Requires both carpentry skill and expanded fields of one's own — without surplus, there is nothing to haul. Unlocks: the Wheelwright's Workshop and its wagon tiers (Cellarium → Buildings).",
    unlocks: ["kolarna"], requires: ["tech_carpentaria", "tech_polnosti_iii"]
  },

  {
    // wagons-haulage-mrd-2026-12-24 (P-1) — opens the journeys in HaulageSystem.js.
    id: "tech_carting", name: "Formanství", name_en: "Carting",
    cost: 20,
    desc: "Vůz v kolně nic nevydělá. Kdo ví, jak rozložit náklad, jak nakrmit potah a kdy je kde trh, ten doveze přebytek k lidem, kteří o něj stojí. Odemkne: cesty káry, žebřiňáku a kupeckého vozu na trh do blízkého města (Pracovna → Kolárna).",
    desc_en: "A wagon in the shed earns nothing. He who knows how to balance a load, how to feed the team and when each market is held can bring the surplus to those who want it. Unlocks: journeys of the handcart, the hay wagon and the merchant's wagon to the market of a nearby town (Workshop → Wheelwright's Workshop).",
    unlocks: [], requires: ["tech_kolarstvi", "tech_commercium"]
  },

  {
    // kocarnictvi-mrd (19.9.2026) — Kočárnictví, druhý tier Kolárny/Vozového
    // parku. requires jen tech_kolarstvi — dokončený Vozový park na stupni 3
    // (Kupecký vůz) je DALŠÍ, runtime gate (Game.craft, InventoryManager.js,
    // cat:"kolarna"), ne tech-požadavek; hráč tech prostuduje dřív, recepty
    // ale zůstanou nedostupné, dokud tier 3 nestojí. Žádný nový specialista —
    // Kolář na tomhle stupni dílnu vede sám (Bouvard, 19.9.2026).
    id: "tech_kocarnictvi", name: "Kočárnictví", name_en: "Coach-Building",
    cost: 55,
    desc: "Vozy vozí náklad; kočár vozí jméno. Kolář, který dovede sestavit Kupecký vůz, umí i tohle — jen z dražšího dřeva, s pečlivější prací a bez spěchu. Vyžaduje dokončený Vozový park na stupni 3 (Kupecký vůz). Odemkne: stavbu kočáru v Kolárně — pro opata, nebo na prodej vrchnosti.",
    desc_en: "Wagons carry cargo; a carriage carries a name. The wheelwright who can build the Merchant's Wagon can build this too — only from costlier wood, with more careful work, unhurried. Requires the wagon-tier workshop completed at Tier 3 (Merchant's Wagon). Unlocks: carriage-building in the Wheelwright's Workshop — for the abbot, or for sale to nobility.",
    unlocks: ["carriage_wheel", "carriage_axle", "carriage_frame", "carriage_upholstery", "carriage"],
    requires: ["tech_kolarstvi"]
  },

  {
    id: "tech_field_drainage", name: "Odvodňování polí", name_en: "Field Drainage",
    cost: 18,
    desc: "Zamokřená pole se nedají orat. Benediktini a cisterciáci odvodňovali bažiny a proměňovali je v úrodnou půdu — historicky jedna z největších krajinných proměn středověku.",
    desc_en: "Waterlogged fields cannot be ploughed. Benedictines and Cistercians drained marshes and transformed them into fertile land — historically one of the greatest landscape transformations of the Middle Ages.",
    unlocks: [], requires: ["tech_crop_rotation"]
  },

  {
    id: "tech_field_irrigation", name: "Závlahový systém", name_en: "Irrigation System",
    cost: 22,
    desc: "Strouhy a kanálky od studny k poli. Méně vody na závlahu, větší odolnost při suchu. Columella o tom psal v 1. století, mniši to znovu objevili.",
    desc_en: "Channels and ditches from the well to the field. Less water for irrigation, greater drought resistance. Columella wrote about this in the 1st century; monks rediscovered it.",
    unlocks: [], requires: ["tech_field_drainage"]
  },

  // ── VINOHRAD (Vinea) ─────────────────────────────────────────────────────
  {
    id: "tech_vinohrad", name: "Vinea — Réva Vinná", name_en: "Vinea — The Vine",
    cost: 18,
    desc: "Liber de Cultura Vitis. Réva se množí řízky, ne semínkem. Odemkne: záložku Vinohrad. Pro výsadbu révy nejdříve postav Vinohrad (Vinea) v Cellarium → Budovy.",
    desc_en: "Liber de Cultura Vitis. Vines propagate by cutting, not by seed. Unlocks: Vineyard tab. To plant vines, first build the Vineyard (Vinea) in Cellarium → Buildings.",
    unlocks: [], requires: ["tech_de_re_rustica"]
  },

  // ── CHMELNICE (Hop Yard) — chmelnice-mrd v0.3, 3 tiers (4 / 10 / 20 slots) ──
  // Costs 15/28/42 are proposals [hypotéza]. Historical wording hedged on purpose:
  // the 1088 Vyšehrad charter and the Charles IV. seedling-export measures are
  // repeated by hop-industry sites without an archival reference (checked 6.12.2026).
  {
    id: "tech_humulus", name: "Humulus — Chmel", name_en: "Humulus — The Hop",
    cost: 15,
    desc: "Chmel se v českých zemích pěstoval už v době románské, u klášterů i na dvorech vrchnosti; vyšehradská listina, tradičně datovaná do roku 1088, ukládá odvádět chmelový desátek. Odemkne: záložku Chmelnice v Zahradě (první úroveň, 4 záhony — chmelnici musí nejdřív povolit opat).",
    desc_en: "Hops were grown in the Czech lands as early as the Romanesque period, at monasteries and on lordly estates; the Vyšehrad charter, traditionally dated 1088, orders a hop tithe. Unlocks: the Hop Yard tab in the Garden (first tier, 4 plots — the Abbot must first allow the yard).",
    unlocks: [], requires: ["tech_de_re_rustica"]
  },

  {
    id: "tech_humulus_maior", name: "Humulus Maior — Řady na tyčích", name_en: "Humulus Maior — Rows on Poles",
    cost: 28,
    desc: "Chmel se vede po vysokých tyčích v dlouhých řadách; keř má víc slunce a větru a sklízí se snáz. Odemkne: druhou úroveň Chmelnice (10 záhonů) — vyžaduje vlastní pozemek.",
    desc_en: "Hops are trained up tall poles in long rows; each bine gets more sun and air and is easier to pick. Unlocks: the second Hop Yard tier (10 plots) — requires a parcel of its own.",
    unlocks: [], requires: ["tech_humulus"]
  },

  {
    id: "tech_humulus_magnus", name: "Humulus Magnus — Velká chmelnice", name_en: "Humulus Magnus — The Great Hop Yard",
    cost: 42,
    desc: "Hospodaření ve velkém: řezání, tyčování i sklizeň na desítkách záhonů najednou. Klášter může zásobovat chmelem i okolí. Odemkne: třetí úroveň Chmelnice (20 záhonů) — vyžaduje vlastní pozemek.",
    desc_en: "Farming at scale: pruning, poling and picking across dozens of plots at once. The monastery can supply hops to the neighbourhood too. Unlocks: the third Hop Yard tier (20 plots) — requires a parcel of its own.",
    unlocks: [], requires: ["tech_humulus_maior"]
  },

  {
    id: "tech_vinifikace", name: "Ars Vinificandi", name_en: "Ars Vinificandi",
    cost: 22,
    desc: "Umění přeměny moštu ve víno. Fermentace, filtrace, stáčení. Odemkne: Cella fermentaria — výroba Vinum a Vinum Rubrum.",
    desc_en: "The art of turning must into wine. Fermentation, filtration, racking. Unlocks: Cella fermentaria — producing Vinum and Vinum Rubrum.",
    unlocks: [], requires: ["tech_vinohrad"]
  },

  {
    id: "tech_tonnellerie", name: "Ars Tonnellaria", name_en: "Ars Tonnellaria",
    cost: 28,
    desc: "Výroba sudů z dubového dřeva. Víno zrající v sudu získá jantarovou barvu a hlubší chuť. Odemkne: Foudres + Bednářská dílna.",
    desc_en: "Cooperage — crafting oak barrels. Wine aged in the barrel gains amber colour and deeper flavour. Unlocks: Foudres + Cooperage.",
    unlocks: [], requires: ["tech_vinifikace"]
  },

  {
    id: "tech_uvarium", name: "Uvarium — Sušárna hroznů", name_en: "Uvarium — Drying House",
    cost: 22,
    desc: "Umění sušení hroznů na slunci a ve stínu. Giacomo přivezl znalost z Benátek. Odemkne: Uvarium — výroba hrozinek.",
    desc_en: "The art of drying grapes in sun and shade. Giacomo brought the knowledge from Venice. Unlocks: Uvarium — raisin production.",
    unlocks: [], requires: ["tech_tonnellerie"]
  },

  {
    id: "tech_prelum_olei", name: "Prelum Olei — Lisovna oleje", name_en: "Prelum Olei — Oil Press",
    cost: 20,
    desc: "Lněný olej z pole lisovaný dřevěným klínem. Propojení Pole → Skriptorium. Odemkne: Prelum Olei — výroba lněného oleje.",
    desc_en: "Linseed oil from the field, pressed with a wooden wedge. Links Field → Scriptorium. Unlocks: Prelum Olei — linseed oil production.",
    unlocks: ["linseed_oil"], requires: ["tech_de_re_rustica", "tech_vinohrad"]
  },

];
// ── KADIDLO (Thuribulum) ─────────────────────────────────────────────────
TechTree.push({
  id: "tech_thuribulum",
  name: "Thuribulum — Umění vykuřování",
  name_en: "Thuribulum — Art of Incense",
  cost: 12,
  desc: "Antická medicína i mnišská liturgie znají sílu dýmu. Dioscorides psal o pryskyřicích Pitys a Peuce i o pravém Olibanu z Arábie. Odemkne: výrobu a pálení kadidla v Ohništi pro regeneraci Vigoru.",
  desc_en: "Ancient medicine and monastic liturgy alike know the power of smoke. Dioscorides wrote of Pitys and Peuce resins and of true Olibanum from Arabia. Unlocks: crafting and burning incense at the Hearth for Vigor regeneration.",
  unlocks: ["incense_spruce", "incense_pine", "incense_styrax", "incense_olibanum"],
  requires: ["tech_meteorologica"]
});
// ── FOCARIUS ──────────────────────────────────────────────────────────────
TechTree.push({
  id: "tech_focarius",
  name: "Focarius",
  name_en: "Focarius",
  cost: 12,
  desc: "Focarius, doloženě \"hearthman\" středověkých panství — staral se o oheň ve velké síni od Michaelmas (29. září) do Velikonoc. Odemyká: konvrší úkol Focarius, který automaticky přiživuje Krb ve Foculu, když palivo klesne pod 10 % (doplní do 90 %, ve skladu nechá 10% rezervu paliva). Pořadí spotřeby: větev → uhlí → kulatina → dřevo.",
  desc_en: "Focarius, the attested \"hearthman\" of medieval households — tended the hall fire from Michaelmas (29 September) to Easter. Unlocks: the Focarius lay-brother task, which automatically feeds the Foculus hearth when fuel drops below 10% (refuels to 90%, leaves a 10% reserve in fuel stores). Consumption order: branch → charcoal → log → wood.",
  unlocks: [],
  requires: ["tech_meteorologica"]
});
// ── ČERVEC (Karmín) ──────────────────────────────────────────────────────
TechTree.push({
  id: "tech_cervec",
  name: "Ars Coccinea — Umění karmínu",
  name_en: "Ars Coccinea — The Art of Cochineal",
  cost: 40,
  desc: "Polský červec (Porphyrophora polonica) se sbírá u kořenů luk kolem svatojánské noci a drtí na karmínově rudý pigment — cennou barvu pro purpurové iniciály, dostupnou střední Evropě dávno před dovozem mexického košenilu. Odemkne: recept karmínu z červce.",
  desc_en: "Polish cochineal (Porphyrophora polonica) is gathered from meadow roots around Midsummer and crushed into a crimson pigment — a prized colour for purple initials, available to Central Europe long before Mexican cochineal was imported. Unlocks: the cochineal dye recipe from grubs.",
  unlocks: ["karmin"],
  requires: ["tech_meteorologica"]
});
// ── MAGISTER CONVERSORUM ─────────────────────────────────────────────────
TechTree.push({
  id: "tech_magister",
  name: "Magister conversorum",
  name_en: "Magister conversorum",
  cost: 35,
  desc: "Dosud každou při na Kapitule soudíš sám a každý konvrš je najatý natrvalo, nebo vůbec. Magister conversorum spory urovná sám, a otevře dveře i těm, co nechtějí zůstat navždy — famulům na sezónu, oblátům na vyrůstání. Odemyká: najímání Famula a Obláta, automatické řešení Kapituly.",
  desc_en: "Until now you alone judge every dispute at Chapter, and every lay brother is hired for life or not at all. The Magister conversorum settles disputes himself, and opens the door to those who won't stay forever — seasonal famuli, growing oblates. Unlocks: hiring Famulus and Oblate, automatic resolution of Chapter disputes.",
  unlocks: [],
  requires: []
});
// ── INFIRMARIUM — Ošetřovna ───────────────────────────────────────────────
TechTree.push({
  id: "tech_infirmarium",
  name: "Infirmarium",
  name_en: "Infirmarium",
  cost: 30,
  desc: "Nemocní dosud leží tam, kde je nemoc zastihla. Infirmarium jim dá vlastní síň, oddělenou od zdravého společenství. Odemyká: budovu Infirmarium a přístup k jejím čtyřem stanovištím péče.",
  desc_en: "The sick still lie wherever illness finds them. The Infirmarium gives them their own hall, set apart from the healthy community. Unlocks: the Infirmarium building and access to its four stations of care.",
  unlocks: [],
  requires: []
});
TechTree.push({
  id: "tech_infirmarium_servitor",
  name: "Servitor infirmariae",
  name_en: "Servitor infirmariae",
  cost: 12,
  desc: "Fyzická obsluha nemocných — převlékání lůžek, podávání léků, hygiena sálu. Odemyká: konvrší úkol Ošetřovatel.",
  desc_en: "Physical care of the sick — changing linens, giving medicine, keeping the hall clean. Unlocks: the Servitor lay-brother task.",
  unlocks: [],
  requires: ["tech_infirmarium"]
});
TechTree.push({
  id: "tech_infirmarium_coquus",
  name: "Coquus infirmariae",
  name_en: "Coquus infirmariae",
  cost: 12,
  desc: "Vlastní kuchyně ošetřovny — maso a bílý chléb povolené i mimo půst, k posílení nemocných. Odemyká: konvrší úkol Kuchař infirmaria.",
  desc_en: "The infirmary's own kitchen — meat and white bread allowed even outside fast days, to strengthen the sick. Unlocks: the Coquus lay-brother task.",
  unlocks: [],
  requires: ["tech_infirmarium"]
});
TechTree.push({
  id: "tech_infirmarium_hortulanus",
  name: "Hortulanus medicus",
  name_en: "Hortulanus medicus",
  cost: 12,
  desc: "Zahrádka léčivek při ošetřovně — šalvěj, meduňka, mandragora. Odemyká: konvrší úkol Bylinář.",
  desc_en: "A physic garden by the infirmary — sage, lemon balm, mandrake. Unlocks: the Hortulanus lay-brother task.",
  unlocks: [],
  requires: ["tech_infirmarium"]
});
TechTree.push({
  id: "tech_infirmarium_balneator",
  name: "Balneator",
  name_en: "Balneator",
  cost: 12,
  desc: "Koupelník — připravuje teplou vodu pro léčebné koupele. Odemyká: konvrší úkol Topič.",
  desc_en: "The bath-keeper — prepares warm water for healing baths. Unlocks: the Balneator lay-brother task.",
  unlocks: [],
  requires: ["tech_infirmarium"]
});
TechTree.push({
  id: "tech_infirmarium_apothecarius",
  name: "Ars Apothecaria",
  name_en: "Ars Apothecaria",
  cost: 12,
  desc: "Contraria contrariis curantur — nemocný humor se léčí opačnou kvalitou. Odemyká: první léčivé recepty pro Athanor (Odvar z duběnek, Mast ze lněného oleje).",
  desc_en: "Contraria contrariis curantur — an unbalanced humor is cured by its opposite quality. Unlocks: first medicinal recipes for the Athanor (Oak Gall Decoction, Linseed Oil Salve).",
  unlocks: ["odvar_z_dubenek", "mast_ze_lneneho_oleje", "odvar_z_vrby"],
  requires: ["tech_infirmarium"]
});
// Strangers in the infirmary (dead-ends-audit-2026-12-30, item 6): ChroniconSystem asks for this tech before a sick guest can be taken in.
// Sources: Rule of St Benedict, ch. 36 (care of the sick before all else) and ch. 53 (guests as Christ, most care for the poor and pilgrims).
// The Rule speaks of sick brethren; opening the beds to outsiders is the game's step. Cost 12 as the sibling techs.
TechTree.push({
  id: "tech_infirmarium_hospitalitas",
  name: "Hospitalitas — Cizí nemocní",
  name_en: "Hospitalitas — Sick Strangers",
  cost: 12,
  desc: "Řehole sv. Benedikta staví péči o nemocné před všechno ostatní (kap. 36) a hosty velí přijímat jako Krista, nejpečlivěji chudé a poutníky (kap. 53). Infirmarium dosud sloužilo jen vlastním. Odemkne: přijímání cizích nemocných, které přivede mor nebo bída. Nemocný zabere jedno lůžko, uzdraví se za tři až šest dní a zanechá klášteru dar.",
  desc_en: "The Rule of St Benedict sets the care of the sick before all else (ch. 36) and bids that guests be received as Christ, the poor and pilgrims with the greatest care (ch. 53). Until now the infirmary has served only our own. Unlocks: taking in sick strangers driven here by plague or poverty. The patient fills one bed, recovers in three to six days and leaves the monastery a gift.",
  unlocks: [],
  requires: ["tech_infirmarium"]
});
TechTree.push({
  id: "tech_chirurgus",
  name: "Chirurgia Magna",
  name_en: "Chirurgia Magna",
  cost: 15,
  desc: "Guy de Chauliac, 1365. Nejmodernější chirurgický spis doby — ošetřování ran, zlomenin, a spongia somnifera: mořská houba napuštěná opiem, blínem a mandragorou k utlumení bolesti před řezáním. Odemyká: Uspávací houbu.",
  desc_en: "Guy de Chauliac, 1365. The most advanced surgical treatise of the age — wound care, fractures, and the spongia somnifera: a sea sponge soaked with opium, henbane and mandrake to dull pain before cutting. Unlocks: the Sleeping Sponge.",
  unlocks: ["spongia_somnifera"],
  requires: ["tech_infirmarium"]
});
TechTree.push({
  id: "tech_studovna",
  name: "Studovna",
  name_en: "Studiolum",
  cost: 18,
  desc: "Šlechta odedávna hledala v klášterních archivech doklady k pozemkovým sporům, rodokmenům i závětem. Vlastní studovna při knihovně nabídne světskému hostu klid a soukromí, aniž naruší řád kláštera. Odemyká: přijímání žádostí Vrchnosti o přístup ke klášterním listinám.",
  desc_en: "Nobility had long sought in monastery archives the proof needed for land disputes, lineage claims, and testaments. A private study room by the library offers a secular guest quiet and privacy without disrupting the monastery's order. Unlocks: receiving the Lord's requests for access to the monastery's charters.",
  unlocks: [],
  requires: []
});
TechTree.push({
  id: "tech_klenotnictvi",
  name: "Klenotnictví",
  name_en: "Goldsmith's Art",
  cost: 22,
  desc: "Zlatnictví je cech oddělený od kamenictví — jiný výcvik, jiná pravidla, jiná čtvrť města. Skrze Kameníkovy styky se otevírá cesta ke klenotníkovi ve městě, který obchoduje se stříbrem a zlatem.",
  desc_en: "Goldsmithing is a guild apart from stonemasonry — different training, different rules, a different quarter of the city. Through the Stonemason's connections, a path opens to a goldsmith in the city who trades in silver and gold.",
  unlocks: [],
  requires: []
});
// ── PORTA — Holubí pošta ─────────────────────────────────────────────────
TechTree.push({
  id: "tech_porta",
  name: "Porta — Holubí pošta",
  name_en: "Porta — Pigeon Post",
  cost: 15,
  desc: "Opat žije daleko a jezdí jen na návštěvu. Nabízí hejno holubů pro výcvik a spojení. Odemkne: budovu Porta a recept Ptačího papíru — bez něj holubí pošta nedoletí.",
  desc_en: "The Abbot lives far away and visits only occasionally. He offers a flock of pigeons for training and connection. Unlocks: the Porta building and the Bird Paper recipe — without it, the pigeon post cannot fly.",
  unlocks: ["bird_paper"],
  requires: []
});
// Dovecote capacity 40 (dead-ends-audit-2026-12-30, item 5): the building step has been waiting in FarmyardSystem for this tech.
// Sources: Palladius, Opus agriculturae I.24 (a turret with smooth whitened walls, the nests shaped inside) and I.33 (pigeon dung is the
// hottest). The book itself is opened by tech_porta. Cost 12 and the numbers are game parameters.
TechTree.push({
  id: "tech_columbaria_interna",
  name: "Columbaria Interna — Vnitřní kolumbária",
  name_en: "Columbaria Interna — Inner Nesting Niches",
  cost: 12,
  desc: "Palladius radí postavit holubům věžičku s hladkými, vybílenými stěnami a hnízda vytvarovat uvnitř; holubí trus má za nejprudší ze všech. Odemkne: přestavbu holubníku na Dvoře (tesaný kámen, fošny a odležené vápno). Vejde se do něj 40 holubů místo 20 a početné hejno dá až 6 kusů trusu denně místo 3.",
  desc_en: "Palladius advises a turret with smooth, whitened walls for the pigeons, their nests shaped on the inside; pigeon dung he holds to be the hottest of all. Unlocks: rebuilding the dovecote in the Farmyard (cut stone, planks and matured lime). It then houses 40 pigeons instead of 20, and a large flock gives up to 6 pieces of dung a day instead of 3.",
  unlocks: [],
  requires: ["tech_porta"],
  requiresBook: "book_palladius_columbaria"
});
// ── VÁPENICE (Calcaria) ──────────────────────────────────────────────────
TechTree.push({
  id: "tech_calcaria",
  name: "Calcaria — Vápenice",
  name_en: "Calcaria — Lime Kiln",
  cost: 25,
  desc: "Vápenec sám o sobě k ničemu není. Teprve dny a noci ohně ve vápenici z něj udělají pálené vápno, a hašení s trpělivým zráním v jámě dá maltu, omítku i pergamen. Odemkne: budovu Vápenice, pálení a hašení vápna.",
  desc_en: "Limestone alone is worth nothing. Only days and nights of fire in the kiln turn it into quicklime, and slaking with patient maturation in the pit yields mortar, plaster, and parchment. Unlocks: the Lime Kiln building, lime burning and slaking.",
  unlocks: ["burn_lime", "slake_lime", "soaked_hide_lime", "premium_soaked_hide", "premium_soaked_hide_goat", "premium_stretched_hide", "premium_vellum"],
  requires: ["tech_fodina"]
});
// ── ZIMNÍ ROZŠÍŘENÍ (winter transition, S1-4, 8.10.2026) ──────────────────
// Rybolov pod ledem: historická opora = štika píchaná přes led (Prusko c. 1453,
// Hoffmann, Internet Archaeology 3); sekera na vysekání otvoru je herní logika.
TechTree.push({
  id: "tech_ice_fishing",
  name: "Piscatio sub Glacie — Rybolov pod ledem",
  name_en: "Piscatio sub Glacie — Fishing Through the Ice",
  cost: 6,
  desc: "Když rybník zamrzne, rybáři nezahálejí: v ledu vysekají otvor a ryba se vytáhne i v zimě. Potřebuješ sekeru a pořádný mráz. Odemkne: rybolov pod ledem (jen v zimě, když led unese).",
  desc_en: "When the pond freezes, fishermen do not idle: a hole is cut in the ice and fish are drawn out even in winter. Thou needest an axe and a hard frost. Unlocks: ice fishing (winter only, when the ice bears).",
  unlocks: [],
  requires: ["tech_fishing"]
});
// Ice Pit (winter-decay-ice-cellar-mrd v0.3, I1) — GAME FICTION. Snow pits under straw are
// documented for Rome (3rd c.) and for Navarre / Valencia (14th c.) [secondary sources, MRD §2];
// nothing documents an ice store at a Moravian monastery in 1465. Never present it as common practice.
TechTree.push({
  id: "tech_ice_storage",
  name: "Glacies Conservata — Uložení ledu",
  name_en: "Glacies Conservata — Keeping Ice",
  cost: 8,
  desc: "Sněhové jámy pod slámou znal už starověký Řím a ve 14. století jsou doloženy v Navarře a ve Valencii. Zda je znali moravští mniši, není doloženo — ve hře je to nápad bratra celeráře: led z rybníka uložený v jámě pod slámou vydrží do léta. Odemkne: stavbu Jáma na led a těžbu ledu (jen v zimě, když led unese).",
  desc_en: "Snow pits under straw were known to ancient Rome and are attested in Navarre and Valencia in the 14th century. Whether Moravian monks knew them is not documented — in the game it is the cellarer's notion: pond ice stored in a pit under straw lasts into the summer. Unlocks: the Ice Pit building and ice cutting (winter only, when the ice bears).",
  unlocks: [],
  requires: ["tech_cella"]
});
// Právo lovu: HERNÍ FIKCE (rozhodnutí Bouvarda 8.10.2026 — klášter má právo lovu).
// Pozor: pro kláštery jsem v historických zdrojích lovecké privilegium nenašel
// (lov jako výsada vrchnosti: dekret Václava IV. 1388 [ověřeno, sekundární];
// klerikům lov a odchyt ptáků zakazoval IV. lateránský koncil 1215, kán. 15
// [ověřeno, Fordham Sourcebooks]). Nepoužívat jako historické tvrzení.
TechTree.push({
  id: "tech_ius_venandi",
  name: "Ius Venandi — Právo lovu",
  name_en: "Ius Venandi — The Right of the Chase",
  cost: 12,
  desc: "Klášter smí lovit ve svých lesích. Kdo čte stopy ve sněhu a smí lovit i v zimě, přinese víc masa, tuku i kožešin než kdokoli jiný. Odemkne: plný zimní lov a oka v zimě; v zimě je lov výnosnější.",
  desc_en: "The monastery may hunt in its own woods. He who reads tracks in the snow and may hunt in winter brings home more meat, fat and pelts than any other. Unlocks: full winter hunting and winter snares; winter hunts are richer.",
  unlocks: [],
  requires: []
});
// Trapline level 1 (hunting-ladder-catalog-mrd v0.3, L2). GAME FICTION: lay brothers
// (Konvrši) tending snares on monastery land has no historical source (MRD §2, H5).
// Requires tech_ius_venandi (audit decision O9): without the right of the chase the
// line loses money in winter. Cost 10 is a [hypotéza], tuned in L5a.
TechTree.push({
  id: "tech_laquei",
  name: "Laquei — Oka na zvěř",
  name_en: "Laquei — Snares",
  cost: 10,
  desc: "Oko z provazu nastražené na stezce drobné zvěře — kdo umí uplést smyčku a ohnout větev, nemusí oka kupovat od Lovce. Na pozemku Hvozd je může obcházet Konvrš. Odemkne: výrobu oka (provaz + větev) a úkol Linie pastí (5 ok) pro Konvrše. Potřebuješ: pozemek Hvozd (Cellarium — Pozemky), Konvrše a právo lovu.",
  desc_en: "A rope snare laid on a small-game trail — he who can plait a noose and bend a branch need not buy snares from the Hunter. On the Hvozd parcel a lay brother may tend them. Unlocks: crafting the snare (rope + branch) and the Trapline task (5 snares) for a lay brother. Thou needest: the Hvozd parcel (Cellarium — Land), a lay brother, and the right of the chase.",
  unlocks: ["snare"],
  requires: ["tech_de_animalibus", "tech_ius_venandi"]
});
// Trapline level 2 + wire snare (hunting-ladder-catalog-mrd v0.6, L3a + L3b): the line grows from
// 5 to 8 snares and the Kovárna can draw iron wire for a snare that breaks less often.
// GAME FICTION (as tech_laquei): a wire snare in 1465 is not sourced (MRD H17).
// tech_ius_venandi is inherited through tech_laquei (O9); tech_kovarina is needed for the wire.
// Cost 16 is a [hypotéza], tuned in L5.
TechTree.push({
  id: "tech_laquei_2",
  name: "Laquei Ferrei — Drátěná oka",
  name_en: "Laquei Ferrei — Wire Snares",
  cost: 16,
  desc: "Delší linie a pevnější oka. Konvrš na Hvozdu obejde místo pěti ok osm a drátěné oko se rozbíjí méně často než provazové. Odemkne: Linii pastí úrovně 2 (8 ok), výrobu železného drátu (Kovárna stupně 2, kleště, ingot a uhlí) a drátěného oka (drát + větev; koupíš ho i u Lovce od vztahu 50). Konvrš líčí nejdřív drátěná oka, pak provazová. Potřebuješ: Laquei a Kovářinu.",
  desc_en: "A longer line and sturdier snares. On the Hvozd the lay brother tends eight snares instead of five, and a wire snare breaks less often than a rope one. Unlocks: Trapline level 2 (8 snares), making iron wire (Smithy tier 2, tongs, an ingot and charcoal) and the wire snare (wire + branch; the Hunter sells it too, from relation 50). The lay brother sets wire snares first, then rope ones. Thou needest: Laquei and Smithcraft.",
  unlocks: ["iron_wire", "wire_snare"],
  requires: ["tech_laquei", "tech_kovarina"]
});

// L6 (hunting-ladder-catalog-mrd v0.8): nets. A third trap type for the Trapline. Double gate as the
// Sklář (O2): the tech needs the read book (requiresBook), so there is a single, cheaper recipe (D1).
// GAME FICTION (as tech_laquei): lay brothers setting nets on monastery land has no source (MRD §2, H5);
// the book's contents are sourced in the MRD §17 (Wikipedia, Arrigoni Martelli 2015, Lateran IV c.15).
// Cost 22 is a [hypotéza], tuned in L5b.
TechTree.push({
  id: "tech_retia",
  name: "Retia — Sítě",
  name_en: "Retia — Nets",
  cost: 22,
  desc: "Podle desáté knihy Crescenziho Ruralia Commoda se ptáci chytají i do sítí. Konvrš na Hvozdu pak nasadí do linie sítě, které se rozbíjejí méně často než oka z drátu i z provazu. Odemkne: lovecké sítě (provaz, proutí a větve; koupíš je i u Lovce od vztahu 50). Konvrš líčí nejdřív sítě, pak drátěná oka, pak provazová. Potřebuješ: Laquei Ferrei a přečtenou knihu Ruralia Commoda o lovu a odchytu ptáků.",
  desc_en: "The tenth book of Crescenzi's Ruralia Commoda tells how birds are caught, among other means in nets. On the Hvozd the lay brother then sets nets in the line; they break less often than wire or rope snares. Unlocks: hunting nets (rope, wicker and sticks; the Hunter sells them too, from relation 50). The lay brother sets nets first, then wire snares, then rope ones. Thou needest: Laquei Ferrei and the read book Ruralia Commoda on hunting and the catching of birds.",
  unlocks: ["hunting_net"],
  requires: ["tech_laquei_2"],
  requiresBook: "book_ruralia_aucupium"
});

// L8 (hunting-pelts-l8-mrd v0.1): furrier's work. A label of this game, not a claim about period terminology;
// no furriers' guild and no monastic rule on fur linings are sourced (MRD §4, Q7-Q9 pending), so the lining is
// sold to a lay Weaver. The wool cloth comes from the Weaver, who opens with tech_de_re_rustica.
// Cost 10 is a [hypotéza], tuned in L5b.
TechTree.push({
  id: "tech_pellicia",
  name: "Pellicia — Kožešnictví",
  name_en: "Pellicia — Furrier's Work",
  cost: 10,
  desc: "Z kožek, které zbydou po lovu, se dá ušít podšívka. Čtyři kožky přišité na kus sukna koupí Tkadlec. Odemkne: výrobu kožešinové podšívky (4 králičí nebo 4 veverčí kožky a sukno). Potřebuješ: právo lovu a Tkadlece, u něhož sukno koupíš.",
  desc_en: "The pelts left over from the hunt can be sewn into a lining. The Weaver buys four pelts sewn onto a piece of cloth. Unlocks: making a fur lining (4 rabbit or 4 squirrel pelts and wool cloth). Thou needest: the right of the chase and the Weaver, from whom thou buyest the cloth.",
  unlocks: ["fur_lining_squirrel", "fur_lining_rabbit"],
  requires: ["tech_ius_venandi"]
});

// Wolf pit: content ahead of the wolf season (wolves-audit-and-mrd 2026-11-29, O-W10; Bouvard 29.11.2026).
// The tech opens the pit itself (WolfSystem.digPit, in the Farmyard overview), not a recipe, so `unlocks` stays empty. Double gate as tech_retia: the read book (requiresBook).
// Sourced: the pit with carrion in Fébus's book (Mainz, Animaliter, Wolf D.1). GAME FICTION: a copy of the book in a
// monastery near Olomouc; the use of wolf pits in 1465 Moravia is not documented, and the 1268 chronicle order is
// secondary and awaits the historian (Q-W2), so the text does not cite it. Cost 20 is a [hypotéza].
TechTree.push({
  id: "tech_fovea_lupina",
  name: "Fovea Lupina — Vlčí jáma",
  name_en: "Fovea Lupina — The Wolf Pit",
  cost: 20,
  desc: "Jáma na vlčí stezce: mršina hozená dolů a zakrytá, jak ji popisuje Fébusova kniha o lovu. Odemkne: vlčí jámu, kterou v zimě vykopeš a nalíčíš na Dvoře. Potřebuješ: právo lovu a přečtenou knihu Livre de chasse.",
  desc_en: "A pit on a wolf trail: carrion dropped in and covered over, as Fébus's book of the chase describes it. Unlocks: the wolf pit, which thou diggest and baitest in the Farmyard in winter. Thou needest: the right of the chase and the read book Livre de chasse.",
  unlocks: [],
  requires: ["tech_ius_venandi"],
  requiresBook: "book_livre_de_chasse"
});
