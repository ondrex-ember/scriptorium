// ─────────────────────────────────────────────────────────────
// LandParcelsDB — Pozemky: rozšíření panství
// MRD: pozemky-mrd.md (v1.5, 16.8.2026)
// K1: infrastruktura. Hra tento soubor zatím NEČTE mimo rozhovor s
// opatem (Game.askAbbotAboutLand) a nákup samotnej (Game.buyLandParcel).
// Stavba budov NA parcele = další krok, dosud nikde neimplementováno.
//
// Statická definice, mirror GuildsDB (data/guilds.js) — mutable stav
// (owned/status) půjde do GameState.landParcels, NE sem.
//
// slotsCapacity (přejmenováno ze `slots` 16.8.2026, pozemky-mrd.md §3.1):
// KAPACITA, ne obsazení. Parcela nenese konkrétní budovy — jen tag +
// kolik slotů unese. Který budovy tam půjdou, řeší katalog nároků
// budov (pozemky-mrd.md §3.2, zatím jen v MRD, ne v kódu — čeká, až
// se bude řešit skutečná stavba).
// ─────────────────────────────────────────────────────────────

const LandParcelsDB = {
    mlynsky_nahon: {
        name: 'Mlýnský náhon', name_en: 'The Mill Race',
        tags: ['voda'],
        slotsCapacity: 1,
        price: 250,
        phase: 1,
        desc: 'Úzký pruh země podél odbočky z potoka, s náhonem už napůl vyhloubeným — někdejší majetek souseda, co ho klášteru nabídl k prodeji. Stačí pár úprav a voda potáhne kolo.',
        desc_en: "A narrow strip of land along a stream's offshoot, its race already half-dug — once a neighbour's land, now offered to the monastery for sale. A little adjustment, and the water will turn a wheel.",
    },
    navrsi: {
        name: 'Návrší', name_en: 'The Rise',
        tags: ['kopec'],
        slotsCapacity: 2,
        price: 250,
        phase: 2,
        desc: 'Holý hřeben nad klášterem, otevřený všem větrům — pastviny nahoře řídké, ale vítr tu nikdy neustává. Přesně to místo, kde by se otáčela mlýnská křídla.',
        desc_en: "A bare ridge above the monastery, open to every wind — the pasture up top is thin, but the wind never stops. Just the place for a mill's sails to turn.",
    },
    // trap-ladder-mrd v0.2 §5 + hunting-ladder-catalog-mrd v0.3 (L1, 16.10.2026).
    // General parcel, mirror of navrsi: gated only by flags.pozemky_active
    // (tech_regalia), no own abbot petition, 24h Land Register after purchase.
    // Slot 1 = Konvrš trapline (L2); slot 2 = reserve (timber / brickyard, or
    // phase-B nets) — still open (MRD §10 point 3). Price 220 and phase 2 are
    // [hypotéza], to be tuned by the economy simulation (L5a).
    hvozd: {
        name: 'Hvozd', name_en: 'The Deep Wood',
        tags: ['les'],
        slotsCapacity: 2,
        price: 220,
        phase: 2,
        desc: 'Hustý les nad klášterními poli, kde se duby a buky tísní tak těsně, že slunce dopadá na zem jen místy. Houby, dřevo a stopy v listí — a pod kmeny stezky vyšlapané drobnou zvěří. Dobré místo pro oka na drobnou zvěř, kdyby se našel, kdo je bude obcházet.',
        desc_en: "A dense wood above the monastery's fields, where oaks and beeches crowd so close that the sun reaches the ground only in patches. Mushrooms, timber, and tracks in the leaves — and, beneath the trunks, paths worn by small game. A good place for snares set for small game, if someone could be found to tend them.",
    },
    // Nový tag `slunce` (pozemky-mrd.md §3.2, 16.8.2026) — žádnej z
    // předchozích pěti neseděl na "sluneční svah" z historickýho
    // podkladu o vinařství. Přesná shoda, ne kompromis na existujícím.
    vinice: {
        name: 'Vinice', name_en: 'The Vineyard Slope',
        tags: ['slunce'],
        slotsCapacity: 2,
        price: 300,
        phase: 3,
        desc: 'Jižní svah nad řekou, kam slunce dopadá od rána do večera. Réva by se tu držela dobře — je jen otázka, kdo ji vysadí a jak dlouho počká na první úrodu.',
        desc_en: 'A south-facing slope above the river, where the sun falls from morning to evening. Vines would hold well here — only a question of who plants them, and how long they wait for the first harvest.',
    },
    // dilny-pozemky-mrd.md v0.3 — dílny (25.8.2026). Klášter praská ve
    // švech, každá nová dílna potřebuje vlastní parcelu, ne sdílený slot.
    // Přístup je PŘÍSNĚJŠÍ než u parcel výš — nestačí obecné otevření
    // jednání (pozemky_active), každá vyžaduje SAMOSTATNOU opatovu petici
    // (abbotPetition.land_<id>), teprve pak jde koupit.
    dvur_pekarsky: {
        name: 'Pekařský dvůr', name_en: "The Bakers' Yard",
        tags: [],
        slotsCapacity: 1,
        price: 150,
        phase: 4,
        desc: 'Klidný dvorek při zadní zdi, dost daleko od skriptoria, aby kouř z pece nevadil opisovačům, a dost blízko kuchyně, aby se mouka nemusela nosit přes půl kláštera.',
        desc_en: "A quiet yard by the back wall, far enough from the scriptorium that oven smoke won't trouble the copyists, close enough to the kitchen that flour needn't be carried across half the monastery.",
    },
    // kovarna-dilna-mrd.md v0.5 (30.8.2026) — druhá dílna, mirror
    // dvur_pekarsky, ale 2 sloty. Sousedí popisem s Pekařským dvorem
    // (kouř a rány kladiva stejně daleko od skriptoria), 2. slot je
    // rezerva na budoucí dílnu, žádná mechanická vazba na Furnus.
    u_hradby: {
        name: 'Dvůr u hradební zdi', name_en: 'The Wall-side Yard',
        tags: [],
        slotsCapacity: 2,
        price: 225,
        phase: 4,
        desc: 'Dvorek při hradební zdi, kousek od pekařského dvora — kouř a rány kladiva sem nedolehnou k opisovačům, a dvě dílny blízko sebe šetří cestu s materiálem.',
        desc_en: "A yard by the outer wall, close to the bakers' yard — smoke and hammer-blows stay far from the copyists, and two workshops side by side save a trip with materials.",
    },
    // pivovar-varecne-pravo-mrd.md v0.3 (7.9.2026) — Prazdroj, mirror
    // dvur_pekarsky/u_hradby přesně (vlastní abbotPetition.land_prazdroj,
    // dražší než ostatní — várečné právo si žádá vlastní pramen).
    prazdroj: {
        name: 'Prazdroj', name_en: 'The Wellspring',
        tags: ['voda'],
        slotsCapacity: 1,
        price: 350,
        phase: 4,
        desc: 'Chladný pramen vyvěrající z úpatí kopce, dost silný, aby unesl várku — jenže dosud patří sousednímu dvoru. Se správnou listinou by tekl pro klášter.',
        desc_en: "A cold spring rising at the foot of the hill, strong enough to fill a mash tun — but it still belongs to the neighbouring farmstead. With the right deed, it could run for the monastery.",
    },
    // polnosti-iii-vozovy-park-mrd.md v0.1 (18.9.2026) — Kolárna/Vozový
    // park, mirror dvur_pekarsky/u_hradby přesně (vlastní abbotPetition.
    // land_kolarensky_dvur, samostatná petice před koupí). Fáze 4 jako
    // ostatní dílenské parcely — Kolárna je poslední, nejdražší z nich,
    // gate je hlouběji ve stromu (tech_polnosti_iii, cost 40).
    kolarensky_dvur: {
        name: 'Kolárenský dvůr', name_en: "The Wheelwright's Yard",
        tags: [],
        slotsCapacity: 1,
        price: 300,
        phase: 4,
        desc: 'Prostorný dvůr s náspem na sušení dřeva a místem pro kola opřená o zeď k vyschnutí — dost daleko od skriptoria, aby sem nedolehlo bušení palice, dost blízko cesty k bráně, aby hotový vůz nemusel táhnout přes půl kláštera.',
        desc_en: "A spacious yard with a rack for seasoning timber and room for wheels leaning against the wall to dry — far enough from the scriptorium that the mallet's blows don't carry, close enough to the gate road that a finished wagon needn't be hauled across half the monastery.",
    },
    // bell-casting-mrd v0.1 (21.9.2026) — Zvonařský dvůr, mirror u_hradby/
    // kolarensky_dvur přesně (vlastní abbotPetition.land_zvonarsky_dvur,
    // samostatná petice před koupí). Fáze 4, cena mezi u_hradby (225) a
    // prazdroj/kolarensky_dvur (300-350) — rozšíření existující Kovárny,
    // ne úplně nová dílna od nuly.
    zvonarsky_dvur: {
        name: 'Zvonařský dvůr', name_en: "The Bellfounders' Yard",
        tags: [],
        slotsCapacity: 1,
        price: 275,
        phase: 4,
        desc: 'Přístavek k Dvoru u hradební zdi, s jámou pro hliněné formy a místem, kam se zvon po odlití uloží chladnout — beze spěchu, týdny, ne dny.',
        desc_en: "An annex to the Wall-side Yard, with a pit for clay moulds and a place to set the bell to cool after casting — unhurried, weeks rather than days.",
    },
    // chmelnice-mrd v0.3 (22.9.2026), scope approved 6.12.2026 — Hop Yard tiers
    // 2 and 3, mirror prazdroj/zvonarsky_dvur (own abbotPetition.land_<id>
    // before purchase). Price/phase are MRD proposals [hypotéza], to be tuned.
    // No tags: the `slunce` tag text is about vine slopes, not hop poles.
    chmelnice_ii: {
        name: 'Chmelnice u potoka', name_en: 'The Brookside Hop Yard',
        tags: [],
        slotsCapacity: 1,
        price: 150,
        phase: 3,
        desc: 'Úrodná půda při potoku nad klášterními poli, dost místa na dlouhé řady tyčí. Keře tu mají vlhko u kořenů a vítr jim neláme šlahouny.',
        desc_en: 'Rich soil beside a brook above the monastery fields, room enough for long rows of poles. The bines keep damp roots here, and the wind does not tear them.',
    },
    chmelnice_iii: {
        name: 'Velká chmelnice', name_en: 'The Great Hop Yard',
        tags: [],
        slotsCapacity: 1,
        price: 300,
        phase: 5,
        desc: 'Rozlehlý svah s hlubokou půdou, kde se vejdou stovky tyčí a sušárna při cestě. Z takové chmelnice se dá zásobovat víc než jeden pivovar.',
        desc_en: 'A broad slope of deep soil with room for hundreds of poles and a drying loft by the road. A yard like this can supply more than one brewery.',
    },
};