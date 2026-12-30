// ─────────────────────────────────────────────────────────────
// GuildsDB — Cechy: městská regulace mimo klášterní zdi
// MRD: cechy-a-prava-mrd.md v0.1-v0.9 (v0.9, 25.8.2026)
// Cechmistři, Fáze 0 (Opatova brána PER cech×věc — matters[]), Fáze 1
// (Cechmistr), Fáze 2 (Privilegium + 10% poplatek), Sparkline + Trend.
// v0.9: Typ B (stavební povolení) ZRUŠEN úplně — stavba dílny vždy
// přes opata (mirror Fornax Ferraria, dilny-pozemky-mrd.md §3), cech
// řeší JEN prodej hotovýho výstupu. Všechny matters teď Typ A.
// Pekařský ztratil matter 'furnus' (stavba přes opata), zůstal jen
// 'chleba' (prodej).
// ─────────────────────────────────────────────────────────────

const GUILDS_BASE_ACTIVE = ['mlynarsky', 'truhlarsky', 'kolarsky', 'kovarsky'];

function getActiveGuilds() {
    if (typeof GameState !== 'undefined') {
        if (!GameState.activeGuilds || !Array.isArray(GameState.activeGuilds)) {
            GameState.activeGuilds = [...GUILDS_BASE_ACTIVE];
        }
        return GameState.activeGuilds;
    }
    return GUILDS_BASE_ACTIVE;
}

const GuildsDB = {
    mlynarsky: {
        id: 'mlynarsky',
        name: 'Mlynářský cech',
        name_en: "The Millers' Guild",
        masterName: 'Vavřinec Otrubka',
        masterIcon: '🌾',
        desc: 'Vychytralejší než liška, počítá každý zrno. Podezírá klášter, že mele pro sebe a šidí ho na mlecím poplatku.',
        desc_en: 'Sharper than a fox, counts every grain. Suspects the monastery grinds for itself and cheats on milling fees.',
        matters: [
            {
                key: 'mlynarsky:mouka',
                label: 'Povolení k jednání o prodeji mouky',
                label_en: 'Permission to negotiate flour sales',
                privilegeType: 'A',
                privilegeLabel: 'Právo prodeje mouky na Trhu bez fušerství (průběžný poplatek 10%)',
                privilegeLabel_en: 'Licensed right to sell flour at Market (10% ongoing fee)',
                affectedGoods: ['flour', 'flour_1', 'flour_2'],
            },
        ],
    },
    truhlarsky: {
        id: 'truhlarsky',
        name: 'Truhlářský cech',
        name_en: "The Cabinetmakers' Guild",
        masterName: 'Ondřej Hoblina',
        masterIcon: '🪑',
        desc: 'Hrdej na jemnou práci, dívá se skrz prsty na hrubé řemeslníky. Rád mluví o kvalitě dřeva a poctivém čepování.',
        desc_en: 'Proud of fine work, looks down on coarse crafts. Loves talking about wood quality and honest joinery.',
        matters: [
            {
                // v0.9 (25.8.2026) — Typ B zrušen napříč všemi cechy. Stavba
                // (Truhlárna) jde vždy přes opata (mirror Fornax Ferraria,
                // dilny-pozemky-mrd.md §3) — cech řeší JEN prodej výstupu.
                key: 'truhlarsky:truhlarna',
                label: 'Povolení k jednání o prodeji truhlářského zboží',
                label_en: 'Permission to negotiate cabinetry sales',
                privilegeType: 'A',
                privilegeLabel: 'Právo prodeje truhlářského zboží na Trhu bez fušerství (průběžný poplatek 10%)',
                privilegeLabel_en: 'Licensed right to sell cabinetry goods at Market (10% ongoing fee)',
                // truhla_ii OPRAVENO na truhla_i (v0.8 audit 25.8.2026) — truhla_ii
                // je dle vlastního popisu "dílo zlatníka nebo dovoz z trhu" (1700g),
                // NENÍ truhlářský produkt. truhla_i (plank+iron_ingot+kovani+leather+
                // rope, NEzamčený, craftovatelný už dnes) je skutečná truhlářská
                // práce a patří sem místo toho.
                affectedGoods: ['plank', 'truhla_i'],
            },
        ],
    },
    kolarsky: {
        id: 'kolarsky',
        name: 'Kolářský cech',
        name_en: "The Wheelwrights' Guild",
        masterName: 'Šimon Loukoť',
        masterIcon: '🐎',
        desc: 'Praktik, nesnáší Hoblinovu parádu — dřevo má sloužit, ne se lesknout. Otevřený rival Truhlářského cechmistra.',
        desc_en: 'Practical, hates Hoblina\'s showiness — wood must serve. Open rival of the Cabinetmakers\' master.',
        matters: [
            {
                key: 'kolarsky:kolarna',
                label: 'Povolení k jednání o prodeji kol a vozů',
                label_en: 'Permission to negotiate wheel and cart sales',
                privilegeType: 'A',
                privilegeLabel: 'Právo prodeje kol a vozů na Trhu bez fušerství (průběžný poplatek 10%)',
                privilegeLabel_en: 'Licensed right to sell wheels and carts at Market (10% ongoing fee)',
                // polnosti-iii-vozovy-park-mrd.md v0.1 (18.9.2026): tiery
                // Vozového parku samy (Dvoukolá kára → Kupecký vůz) jsou
                // stavební akce (KolarnaManager.upgradeVozovyParkTier),
                // ne craft recept, a nevytvářejí sellable inventory item —
                // mirror Mlýna, žádná regulace pro ně.
                // kocarnictvi-mrd (19.9.2026): Kočárnictví (Tier 3+) ale
                // *je* craft recept a *je* sellable ("carriage") — poprvé
                // má tenhle cech skutečně co regulovat.
                affectedGoods: ['carriage'],
            },
        ],
    },
    kovarsky: {
        id: 'kovarsky',
        name: 'Kovářský a hamernický cech',
        name_en: "The Smiths' and Forgemasters' Guild",
        masterName: 'Matouš Kladivo',
        masterIcon: '🔨',
        desc: 'Přímej, fyzicky drsnej, netrpělivej na řeči. Chce vidět uhlí a rudu, ne poklony. Respektuje dodržené slovo.',
        desc_en: 'Direct, tough, impatient with talk. Wants to see coal and ore, not bows. Respects a kept word.',
        matters: [
            {
                key: 'kovarsky:hamr',
                label: 'Povolení k jednání o prodeji kovářských výrobků',
                label_en: 'Permission to negotiate smithy goods sales',
                privilegeType: 'A',
                privilegeLabel: 'Právo prodeje kovářských výrobků na Trhu bez fušerství (průběžný poplatek 10%)',
                privilegeLabel_en: 'Licensed right to sell smithy goods at Market (10% ongoing fee)',
                affectedGoods: ['iron_ingot', 'iron_pickaxe', 'iron_knife', 'hrebiky', 'scythe', 'worn_iron_pickaxe'],
            },
        ],
    },
    pekarsky: {
        id: 'pekarsky',
        name: 'Pekařský cech',
        name_en: "The Bakers' Guild",
        masterName: 'Prokop Muka',
        masterIcon: '🥖',
        desc: 'Přísný na váhu chleba a čistotu mouky. Klášterní pec a prodej pečiva hlídá ostřížím zrakem.',
        desc_en: 'Strict on bread weight and flour purity. Watches the monastery oven and pastry sales like a hawk.',
        // v0.9 (25.8.2026) — matter 'pekarsky:furnus' ZRUŠEN. Furnus se staví
        // přes opata (mirror Fornax Ferraria), ne přes cech — Pekařský cech
        // řeší jen prodej hotovýho chleba/pečiva ven, jedinej matter.
        matters: [
            {
                key: 'pekarsky:chleba',
                label: 'Povolení k jednání o prodeji chleba',
                label_en: 'Permission to negotiate bread sales',
                privilegeType: 'A',
                privilegeLabel: 'Právo prodeje chleba na Trhu bez fušerství (průběžný poplatek 10%)',
                privilegeLabel_en: 'Licensed right to sell bread at Market (10% ongoing fee)',
                affectedGoods: ['bread', 'bread_fine', 'bread_fine_1', 'berry_pie', 'berry_pie_koreni', 'berry_pie_fine', 'berry_pie_fine_1', 'hostia'],
            },
        ],
    },
    reznicky: {
        id: 'reznicky',
        name: 'Řeznický cech',
        name_en: "The Butchers' Guild",
        masterName: 'Bohuslav Sekera',
        masterIcon: '🥩',
        desc: 'Obávaný a vlivný měšťan. Přísně střeží městské masné krámy a porážky zvířat.',
        desc_en: 'Feared and influential burgher. Strictly guards town meat stalls and animal slaughtering.',
        matters: [
            {
                key: 'reznicky:maso',
                label: 'Povolení k jednání o prodeji masa',
                label_en: 'Permission to negotiate meat sales',
                privilegeType: 'A',
                privilegeLabel: 'Právo prodeje masa na Trhu bez fušerství (průběžný poplatek 10%)',
                privilegeLabel_en: 'Licensed right to sell meat at Market (10% ongoing fee)',
                affectedGoods: ['meat', 'cured_meat', 'lard'],
            },
        ],
    },
    zlatnicky: {
        id: 'zlatnicky',
        name: 'Zlatnický cech',
        name_en: "The Goldsmiths' Guild",
        masterName: 'Krištof Pozlátko',
        masterIcon: '👑',
        desc: 'Precizní zlatník, vyžaduje ryzost kovů a dohliží na exkluzivní klenotové desky vzácných knih.',
        desc_en: 'Precise goldsmith, demands metal purity and oversees exclusive jeweled book covers.',
        matters: [
            {
                key: 'zlatnicky:klenot',
                label: 'Povolení k jednání o prodeji klenotové vazby',
                label_en: 'Permission to negotiate jeweled binding sales',
                privilegeType: 'A',
                privilegeLabel: 'Právo prodeje klenotových vazeb na Trhu (průběžný poplatek 10%)',
                privilegeLabel_en: 'Right to sell jeweled bindings at Market (10% ongoing fee)',
                // gold_leaf/silver_ingot mapovány na reálné existující itemy
                // (v0.7 audit itemů 24.8.2026). jeweled_binding vypuštěno —
                // Knihvazba systém zatím neexistuje (0 kódu), nic takového
                // hráč nemůže vlastnit, přidá se až s reálnou vazební dílnou.
                affectedGoods: ['aurum_musicum', 'stribrny_prut'],
            },
        ],
    },
    kozeluzsky: {
        id: 'kozeluzsky',
        name: 'Koželužský cech',
        name_en: "The Tanners' Guild",
        masterName: 'Václav Tříska',
        masterIcon: '📜',
        desc: 'Cítit po třísle a mořidle. Hlídá, kdo ve městě prodává kůži a pergamen, a klášterní dílnu má v merku.',
        desc_en: 'Smells of tanbark and mordant. Keeps watch over who sells leather and parchment in town, and has an eye on the monastery workshop.',
        matters: [
            {
                key: 'kozeluzsky:kuze',
                label: 'Povolení k jednání o prodeji kůže a pergamenu',
                label_en: 'Permission to negotiate leather and parchment sales',
                privilegeType: 'A',
                privilegeLabel: 'Právo prodeje kůže a pergamenu na Trhu bez fušerství (průběžný poplatek 10%)',
                privilegeLabel_en: 'Licensed right to sell leather and parchment at Market (10% ongoing fee)',
                // tanned_leather vypuštěno — 'leather' item už JE vydělaná
                // kůže (desc_en: "Cured animal hide"), duplicitní ID
                // (v0.7 audit itemů 24.8.2026).
                affectedGoods: ['leather', 'vellum'],
            },
        ],
    },
    // pivovar-varecne-pravo-mrd.md v0.3 (7.9.2026) — Pivovarnický cech,
    // mirror kozeluzsky přesně. Desc-flavor navázán na historickej nález
    // (Unger): kláštery vařily pivo dřív, než vznikly městský pivovary —
    // Cibichův strach je historicky podloženej, ne z fleku.
    pivovarsky: {
        id: 'pivovarsky',
        name: 'Pivovarnický cech',
        name_en: "The Brewers' Guild",
        masterName: 'Viktor Cibich',
        masterIcon: '🍺',
        desc: 'Zavalitý sládek s vousy od pěny, hlasitý a přímý. Nejvíc ze všech cechmistrů se bojí, že klášterní pivo vypije jeho zákazníky — dobře ví, že mniši vařili pivo dřív, než městské pivovary vůbec vznikly.',
        desc_en: "A stout brewmaster with a foam-flecked beard, loud and blunt. More than any other guildmaster, he fears the monastery's ale will steal his customers — he knows well that monks were brewing beer before the town breweries ever existed.",
        matters: [
            {
                key: 'pivovarsky:pivo',
                label: 'Povolení k jednání o prodeji piva',
                label_en: 'Permission to negotiate beer sales',
                privilegeType: 'A',
                privilegeLabel: 'Právo prodeje piva na Trhu bez fušerství (průběžný poplatek 10%)',
                privilegeLabel_en: 'Licensed right to sell beer at Market (10% ongoing fee)',
                affectedGoods: ['prima_cervisia', 'prima_cervisia_lepsi', 'cervisia_nigra'],
            },
        ],
    },
    // bell-casting-mrd v0.1 (21.9.2026) — Zvonařský cech, mirror pivovarsky
    // přesně. Nový cech (ne rozšíření Kovářského) — reguluje prodej zvonů,
    // ne kovářské zboží; klášter zvony neodlévá ve velkém, jen po jednom.
    zvonarsky: {
        id: 'zvonarsky',
        name: 'Zvonařský cech',
        name_en: "The Bellfounders' Guild",
        masterName: 'Ambrož Zvonař',
        masterIcon: '🔔',
        desc: 'Hubený, nedoslýchavý stařec s rukama plnýma jizev od horkého kovu. Poslouchá zvon při odlévání, ne oko — dobrej odliv prej slyší, špatnej taky. Žárlivě střeží formu slitiny a nerad vidí, že klášter odlévá zvony sám.',
        desc_en: "A thin, hard-of-hearing old man with hands scarred from hot metal. He listens to a bell as it's cast, not watching it — he claims he can hear a good casting, and a bad one too. He jealously guards the alloy's formula and dislikes seeing the monastery cast bells of its own.",
        matters: [
            {
                key: 'zvonarsky:zvon',
                label: 'Povolení k jednání o prodeji zvonů',
                label_en: 'Permission to negotiate bell sales',
                privilegeType: 'A',
                privilegeLabel: 'Právo prodeje zvonů na Trhu bez fušerství (průběžný poplatek 10%)',
                privilegeLabel_en: 'Licensed right to sell bells at Market (10% ongoing fee)',
                affectedGoods: ['small_bell'],
            },
        ],
    },
    // pivo-vino-tri-kanaly-prodej-mrd v0.4 (PV-3, 18.10.2026) — Vinařský cech,
    // mirror pivovarsky přesně. [HERNÍ FIKCE]: pro vinařský cech ani právo
    // vinného šenku v Olomouci před 1500 není doklad (ověřeno 18.10.2026,
    // sekundární zdroje). Cech je rámovaný jako držitel městského práva
    // vinného čepu, NE pěstitel (pěstování cech nemá — chmelnice-mrd §3).
    // Mešní víno je z jeho zájmu vyňaté (kláštery měly víno pro vlastní
    // potřebu a mši). Jméno i popis cechmistra schválil Bouvard 18.10.2026.
    vintners: {
        id: 'vintners',
        name: 'Vinařský cech',
        name_en: "The Vintners' Guild",
        masterName: 'Jošt Sudek',
        masterIcon: '🍷',
        desc: 'Kulatý, rudolící muž, který víno nejdřív přivoní a teprve potom pozdraví. Drží městské právo vinného čepu a hlídá, aby se víno nepouštělo do světa mimo jeho sklep. Mešní víno klášteru nezávidí — ale co se prodává za groše, to chce vidět na své váze.',
        desc_en: "A round, ruddy man who smells the wine before he greets you. He holds the town's right to tap wine and watches that no cask leaves for the world past his cellar. He does not begrudge the monastery its mass wine — but what is sold for groats, he wants to see on his own scales.",
        matters: [
            {
                key: 'vintners:wine',
                label: 'Povolení k jednání o prodeji vína',
                label_en: 'Permission to negotiate wine sales',
                privilegeType: 'A',
                privilegeLabel: 'Právo prodeje vína na Trhu bez fušerství (průběžný poplatek 10%)',
                privilegeLabel_en: 'Licensed right to sell wine at Market (10% ongoing fee)',
                affectedGoods: ['vinum', 'vinum_rubrum', 'vinum_praeclarum', 'vinum_obscurum', 'vinum_baci'],
            },
        ],
    },
};

// Najde { guild, matter } podle ID položky — jedna položka spadá vždy
// nejvýš pod jednu "věc" jednoho cechu (v0.6 — matter-level granularita).
function getItemGuildMatter(itemId) {
    if (!itemId) return null;
    for (const g of Object.values(GuildsDB)) {
        if (!g.matters) continue;
        for (const m of g.matters) {
            if (m.affectedGoods && m.affectedGoods.includes(itemId)) {
                return { guild: g, matter: m };
            }
        }
    }
    return null;
}

// Zpětně kompatibilní helper — jen cech (bez matter), pro místa, co matter
// nepotřebují.
function getItemGuild(itemId) {
    const found = getItemGuildMatter(itemId);
    return found ? found.guild : null;
}

// Sparklines helper (` ▂▃▄▅▆▇█`)
function getGuildSparkline(guildId) {
    if (typeof GameState === 'undefined' || !GameState.guildRelationHistory) return '──────';
    const history = GameState.guildRelationHistory[guildId];
    if (!history || !Array.isArray(history) || history.length === 0) return '──────';

    const SPARK_CHARS = [' ', '▂', '▃', '▄', '▅', '▆', '▇', '█'];
    const values = history.slice(-14).map(h => (typeof h === 'object' ? h.value : h));

    return values.map(v => {
        const clamped = Math.max(0, Math.min(100, v));
        const idx = Math.min(7, Math.floor((clamped / 100) * 8));
        return SPARK_CHARS[idx];
    }).join('');
}

// Trend helper (porovnání dneška s hodnotou před 7 dny)
function getGuildTrend(guildId) {
    if (typeof GameState === 'undefined' || !GameState.guildRelationHistory) {
        return { arrow: '→', delta: 0, color: 'opacity:0.6;' };
    }
    const history = GameState.guildRelationHistory[guildId];
    if (!history || !Array.isArray(history) || history.length === 0) {
        return { arrow: '→', delta: 0, color: 'opacity:0.6;' };
    }

    const currentRel = (GameState.guildRelation && GameState.guildRelation[guildId]) || 0;
    const pastEntry = history.length >= 7 ? history[history.length - 7] : history[0];
    const pastVal = typeof pastEntry === 'object' ? pastEntry.value : pastEntry;

    const delta = currentRel - pastVal;
    if (delta > 0) {
        return { arrow: '▲', delta: `+${delta}`, color: 'color:#4CAF50; font-weight:bold;' };
    } else if (delta < 0) {
        return { arrow: '▼', delta: `${delta}`, color: 'color:#F44336; font-weight:bold;' };
    } else {
        return { arrow: '→', delta: '0', color: 'opacity:0.6;' };
    }
}

// Záznam denního snapshotu vztahu
function recordGuildRelationSnapshot(gameDay) {
    if (typeof GameState === 'undefined') return;
    if (!GameState.guildRelationHistory) GameState.guildRelationHistory = {};

    const active = getActiveGuilds();
    active.forEach(id => {
        if (!GameState.guildRelationHistory[id]) GameState.guildRelationHistory[id] = [];
        const curRel = (GameState.guildRelation && GameState.guildRelation[id]) || 0;
        const list = GameState.guildRelationHistory[id];

        // Zamezit duplicitu v ten samý den
        const last = list[list.length - 1];
        if (last && last.day === gameDay) {
            last.value = curRel;
        } else {
            list.push({ day: gameDay, value: curRel });
            if (list.length > 14) list.shift();
        }
    });
}