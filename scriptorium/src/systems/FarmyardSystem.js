// ═══════════════════════════════════════════════════════════════════════════
// FARMYARD SYSTEM — Dvůr v3
// Extrahováno z GardenSystem.js, rozšířeno o:
//   • Animal object v2 (sex, age, mood, lastCleaned)
//   • Mood systém (decay, UKLIDIT, produkční multiplikátor)
//   • Manure produkce
//   • Donkey/Osel (Oslárna)
//   • Loan males (Beran/Kanec/Kozel via Cellarium — Kontakt se vsí)
//   • Pohlavní systém — základ pro Dvůr v3+
// ═══════════════════════════════════════════════════════════════════════════

const FarmyardSystem = {

    DAY_MS: 24 * 60 * 60 * 1000,

    // ── Animal config ─────────────────────────────────────────────────────
    ANIMAL_CFG: {
        rabbitry: {
            itemId: ['rabbit_m', 'rabbit_f'], cap: 6,
            build: { plank: 10, stick: 5, rope: 2 },
            breedMs: 7 * 24 * 60 * 60 * 1000
        },
        goatpen: {
            itemId: 'goat', cap: 3,
            build: { plank: 12, rock: 8, rope: 3 },
            milkMs: 12 * 60 * 60 * 1000,
            breedMs: 30 * 24 * 60 * 60 * 1000  // březost kozy (goat-mrd, mirror prase/kráva)
        },
        cowbyre: {
            itemId: ['tele_f', 'tele_m', 'cow', 'byk', 'vul'], cap: 4,
            build: { cut_stone: 50, plank: 30, rope: 15, hrebiky: 12 }, // kovani-rozsireni-mrd v2, 7.8.2026
            milkMs: 12 * 60 * 60 * 1000,
            growMs: 45 * 24 * 60 * 60 * 1000,   // 45 d (bull-ox-breeding-mrd, 29.11.2026); tele → kráva (krava-mrd, 26.7.2026)
            breedMs: 30 * 24 * 60 * 60 * 1000,  // 30 d (bull-ox-breeding-mrd, 29.11.2026); kráva + býk → nové tele
        },
        pigsty: {
            itemId: 'piglet', cap: 3,
            build: { cut_stone: 15, plank: 10 },
            growMs: 200 * 24 * 60 * 60 * 1000,  // historicky-podklad-mrd (9.8.2026): fallback pro staré save bez growTargetMs — reálná hodnota je per sele, viz growTargetMs v placeAnimal, rozmezí 180-240 dní (6-8 měsíců)
            acornBoostMs: 5 * 24 * 60 * 60 * 1000,
            breedMs: 33 * 24 * 60 * 60 * 1000  // historicky-podklad-mrd (9.8.2026): vědomá herní zkratka (reálná březost prasnice ~114 dní), zkráceno pro hratelnost
        },
        stable: {
            itemId: 'horse', cap: 4,
            build: { cut_stone: 20, plank: 15, rope: 6, hrebiky: 6 }, // kovani-rozsireni-mrd v2, 7.8.2026
            milkMs: 0
        },   // koně: tažná síla, žádná produkce v1
        donkeyStall: {
            itemId: 'donkey', cap: 2,
            build: { plank: 10, rock: 8, rope: 3 },
            fieldBonus: 0.15
        },   // +15% pole yield
    },

    // ── Columbarium config ──────────────────────────────────────────────
    // VĚDOMĚ MIMO ANIMAL_CFG/ALL_PENS — Columbarium nemá individuální
    // zvířata (žádné animals[] pole, žádný mood/breeding tick). Jen
    // agregovaný count. Nikdy nepřidávat 'columbarium' do ALL_PENS ani
    // do ANIMAL_CFG — moodTick/buildAnimalPen/placeAnimal počítají
    // s jiným state shape a Columbarium by je rozbilo.
    COLUMBARIUM_CFG: {
        build: { cut_stone: 60, plank: 25, log: 15, wicker: 20, rope: 10, hrebiky: 10 }, // kovani-rozsireni-mrd v2, 7.8.2026
        startCount: 20,
        eggIntervalMs: 24 * 60 * 60 * 1000,
        featherIntervalMs: 24 * 60 * 60 * 1000,
        eggYield: 5,   // fixní strop, nezávislé na count
        featherYield: 3,  // fixní strop, nezávislé na count
    },

    // MRD Columbarium II — kapacita podle capacityTier (level 1 = start, level 2 = Columbaria Interna)
    // POZOR: samostatné pole od `level` (to znamená vybílení vápnem, viz whitewashColumbarium)
    COLUMBARIUM_CAPACITY_BY_LEVEL: { 1: 20, 2: 40 },
    COLUMBARIUM_UPGRADE_COST: { cut_stone: 30, plank: 10, vapno_hasene_mature: 5 },

    columbariumCapacity: function () {
        const tier = (GameState.columbarium && GameState.columbarium.capacityTier) || 1;
        return this.COLUMBARIUM_CAPACITY_BY_LEVEL[tier] || 20;
    },

    // Mood thresholds → produkční multiplikátor
    MOOD_MULT: function (mood) {
        if (mood >= 70) return 1.0;
        if (mood >= 50) return 0.8;
        if (mood >= 30) return 0.6;
        return 0.3;
    },

    MOOD_ICON: function (mood) {
        if (mood >= 70) return '😊';
        if (mood >= 50) return '😐';
        if (mood >= 30) return '😟';
        return '😤';
    },

    // ── Nálada v2 — odvozená z hladu (lastFedAt) + hygieny (lastCleanMs) ───
    // Nahrazuje starý mutovaný a.mood. Sdílená za celý výběh (zvířata v něm
    // se dnes stejně vždy krmí/uklízí společně). Self-healing: pokud
    // lastFedAt/lastCleanMs chybí nebo je 0 (staré save, nebo čerstvě
    // postavený výběh), nastaví se na "teď" — dá grace period místo
    // okamžitého propadu na 0.
    // Rozsah v2: rabbitry, henhouse, sheepfold, goatpen, cowbyre, pigsty.
    // Jen hlad (0-100) — pro disabled-guard na Feed tlačítku. Self-healing
    // stejně jako getMood.
    // historicky-podklad-mrd (9.8.2026): kolik z hladové potřeby kryje
    // přirozená pastva, 0 (žádná, plná závislost na senu) až 1 (plná,
    // žádné krmení netřeba). Jaro/léto = vždy 1. Zima = vždy 0. Podzim =
    // křivka (první půlka skoro bez dopadu, pak prudčeji), + první sníh
    // v cyklu ji urychlí o 0.25. Reset firstSnowAt mimo podzim/zimu, ať je
    // připravený na příští rok.
    GRAZING_PENS: ['goatpen', 'cowbyre', 'pigsty', 'stable', 'donkeyStall', 'henhouse', 'sheepfold'],
    grazeCoverage: function () {
        const season = (typeof Game !== 'undefined' && Game._getApiarySeason) ? Game._getApiarySeason() : 'summer';
        if (!GameState.weather) GameState.weather = {};
        if (season !== 'autumn' && season !== 'winter') { GameState.weather.firstSnowAt = null; }
        if (season === 'spring' || season === 'summer') return 1;
        if (season === 'winter') return 0;
        // autumn
        let progress = (typeof Game !== 'undefined' && Game.seasonProgress) ? Game.seasonProgress() : 0.5;
        if (GameState.weather.firstSnowAt) progress = Math.min(1, progress + 0.25);
        return Math.max(0, 1 - Math.pow(progress, 3));
    },

    // winter transition S1-5: hens lay half as many eggs in winter (Dec–Feb, same
    // season split as Game._getApiarySeason). Eggs only — feathers are unaffected.
    HEN_WINTER_EGG_MULT: 0.5,
    henWinterEggMult: function () {
        const season = (typeof Game !== 'undefined' && Game._getApiarySeason) ? Game._getApiarySeason() : 'summer';
        return season === 'winter' ? this.HEN_WINTER_EGG_MULT : 1;
    },

    getHunger: function (pen) {
        const penKey = pen === 'kurnik' ? 'henhouse' : pen === 'kosar' ? 'sheepfold' : pen;
        const st = GameState[penKey];
        if (!st || !st.built) return 100;
        const now = Date.now();
        if (!st.lastFedAt) st.lastFedAt = now;
        const hoursSinceFed = (now - st.lastFedAt) / 3600000;
        const grazeMult = this.GRAZING_PENS.includes(penKey) ? (1 - this.grazeCoverage()) : 1;
        return Math.max(0, Math.min(100, 100 - hoursSinceFed * (100 / 72) * grazeMult));
    },

    getMood: function (pen) {
        const penKey = pen === 'kurnik' ? 'henhouse' : pen === 'kosar' ? 'sheepfold' : pen;
        const st = GameState[penKey];
        if (!st || !st.built) return 80;

        let count, cap;
        if (penKey === 'henhouse') {
            count = Array.isArray(st.hens) ? st.hens.length : 0;
            cap = 10;
        } else if (penKey === 'sheepfold') {
            count = typeof st.sheep === 'number' ? st.sheep : 0;
            cap = 8;
        } else {
            count = Array.isArray(st.animals) ? st.animals.length : 0;
            cap = (this.ANIMAL_CFG[penKey] && this.ANIMAL_CFG[penKey].cap) || 6;
        }
        if (count === 0) return 80;

        const hunger = this.getHunger(penKey);

        const now = Date.now();
        if (!st.lastCleanMs) st.lastCleanMs = now;
        const hoursSinceClean = (now - st.lastCleanMs) / 3600000;
        const overcrowded = count > cap * 0.75;
        const hygiene = Math.max(0, Math.min(100, 100 - hoursSinceClean * (100 / 96) - (overcrowded ? 20 : 0)));

        return Math.round(hunger * 0.6 + hygiene * 0.4);
    },

    // Všechna zvířata ve všech výbězích pro mood tick
    // historicky-podklad-mrd (9.8.2026): stable doplněno — jen kvůli
    // shoeDurability decay v moodTick (nálada samotná jde přes v2/getMood,
    // viz restrukturovaný moodTick níž).
    ALL_PENS: ['rabbitry', 'goatpen', 'pigsty', 'donkeyStall', 'cowbyre', 'stable'],
    // v2 mood systém (hunger+hygiene přes getMood) — tyhle výběhy už nemají
    // pasivní decay mutující a.mood. historicky-podklad-mrd (9.8.2026):
    // stable+donkeyStall doplněny pro konzistenci (dřív mimo v2 úplně).
    MOOD_V2_PENS: ['rabbitry', 'henhouse', 'sheepfold', 'goatpen', 'cowbyre', 'pigsty', 'stable', 'donkeyStall'],

    // ── Lazy init ─────────────────────────────────────────────────────────
    _ensureAnimals: function () {
        if (!GameState.rabbitry) GameState.rabbitry = { built: false, animals: [], lastBreed: 0 };
        if (!GameState.goatpen) GameState.goatpen = { built: false, animals: [] };
        if (!GameState.cowbyre) GameState.cowbyre = { built: false, animals: [] };
        if (!GameState.pigsty) GameState.pigsty = { built: false, animals: [] };
        if (!GameState.donkeyStall) GameState.donkeyStall = { built: false, animals: [], lastCleanMs: 0 };
        if (!GameState.stable) GameState.stable = { built: false, animals: [], lastCleanMs: 0 };
        if (!GameState.columbarium) GameState.columbarium = { built: false, count: 0, lastEggAt: 0, lastFeatherAt: 0, lastCleanMs: 0, level: 1, lastPredatorTick: 0, nesting: null, squabPool: 0, capacityTier: 1, trainedCount: 0, training: null, lastRegrowTick: 0, lastWildArrivalTick: 0 };
        if (GameState.columbarium.level === undefined) GameState.columbarium.level = 1;
        if (GameState.columbarium.lastPredatorTick === undefined) GameState.columbarium.lastPredatorTick = 0;
        if (GameState.columbarium.nesting === undefined) GameState.columbarium.nesting = null;
        if (GameState.columbarium.squabPool === undefined) GameState.columbarium.squabPool = 0;
        if (GameState.columbarium.capacityTier === undefined) GameState.columbarium.capacityTier = 1;
        // Dodatek 27.7.2026 — výcvik + auto-doplňování populace (holubnik-mrd)
        if (GameState.columbarium.trainedCount === undefined) GameState.columbarium.trainedCount = 0;
        if (GameState.columbarium.training === undefined) GameState.columbarium.training = null;
        if (GameState.columbarium.lastRegrowTick === undefined) GameState.columbarium.lastRegrowTick = 0;
        if (GameState.columbarium.lastWildArrivalTick === undefined) GameState.columbarium.lastWildArrivalTick = 0;
        if (!GameState.loanMale) GameState.loanMale = {};  // {type, returnsAt}
        this._migrateCattle();
    },

    // bull-ox-breeding-mrd (29.11.2026): jednorázová, idempotentní migrace skotu.
    // 1) generické 'tele' v inventáři → 'tele_f' (dřív se vždy umístilo jako samice);
    // 2) zvíře v kravíně bez a.type (starý save před krava-mrd) → kráva;
    // 3) býk se sex:'f' (bug před opravou 7.8.2026) → sex:'m' (plemenitbu povoloval i dřív).
    _migrateCattle: function () {
        const inv = GameState.inventory;
        if (inv && inv.tele > 0) { inv.tele_f = (inv.tele_f || 0) + inv.tele; inv.tele = 0; }
        const cb = GameState.cowbyre;
        if (cb && Array.isArray(cb.animals)) {
            cb.animals.forEach(a => {
                if (!a.type) { a.type = 'cow'; if (a.sex === undefined) a.sex = 'f'; }
                else if (a.type === 'byk' && a.sex !== 'm') a.sex = 'm';
            });
        }
    },

    // Lazy-upgrade starých animal objektů na v2
    _ensureAnimalFields: function (a) {
        if (a.sex === undefined) a.sex = 'f';
        if (a.mood === undefined) a.mood = 80;
        if (a.lastCleaned === undefined) a.lastCleaned = 0;
        if (a.mature === undefined) a.mature = true;
        if (a.bornAt === undefined) a.bornAt = a.placedAt || Date.now();
        // historicky-podklad-mrd (9.8.2026): staré/dosud nikdy neumístěné
        // save prasat neměly a.placedAt vůbec (bug — _pigMature() proto
        // vždy vracelo false). Self-heal na bornAt, ať se nezaseknou navždy.
        if (a.placedAt === undefined) a.placedAt = a.bornAt || Date.now();
        if (a.shoeDurability === undefined) a.shoeDurability = 0;
        return a;
    },

    _upgradePenAnimals: function (pen) {
        const st = GameState[pen];
        if (st && Array.isArray(st.animals)) st.animals.forEach(a => this._ensureAnimalFields(a));
    },

    // ── Volné stádo (loose-herd-mrd, 9.8.2026) ──────────────────────────────
    // Zvířata v syrovém inventáři (mimo konkrétní chlévy — koupě/chov nad
    // kapacitu, odkudkoliv) = "volné stádo kolem kláštera", bez pořádného
    // ohrazení. Denně ubývá — vlci/medvěd, nemoc, zaběhnutí, krádež. Vážená
    // ztráta škáluje s odmocninou počtu (0.15×√n) — malý přebytek ubývá
    // pomalu (pár kusů se snáz pohlídá), velký rychleji, ale ne lineárně
    // (jeden vlk nesežere 2× víc, jen protože je stádo 2× větší).
    // Holubi/včely VYNECHÁNI — mají vlastní systémy (Kolumbárium/Apiarium,
    // včetně vlastního predátorího ticku).
    LOOSE_HERD_SPECIES: ['hen_white', 'hen_black', 'hen_colored', 'rooster', 'chick',
        'sheep', 'lamb', 'rabbit_m', 'rabbit_f', 'goat', 'piglet', 'pig',
        'cow', 'tele', 'tele_m', 'tele_f', 'byk', 'vul', 'donkey', 'horse', 'mule'],

    _pickLooseHerdReason: function () {
        const r = Math.random();
        if (r < 0.35) return 'predator';
        if (r < 0.65) return 'disease';
        if (r < 0.85) return 'stray';
        return 'theft';
    },

    looseHerdDailyTick: function () {
        if (!GameState.looseHerd) GameState.looseHerd = { lastTick: 0, lastLosses: [] };
        const lh = GameState.looseHerd;
        const now = Date.now();
        if (now - (lh.lastTick || 0) < this.DAY_MS) return;
        lh.lastTick = now;

        const losses = [];
        this.LOOSE_HERD_SPECIES.forEach(id => {
            const count = GameState.inventory[id] || 0;
            if (count <= 0) return;
            const expected = 0.15 * Math.sqrt(count);
            let lost = Math.floor(expected);
            if (Math.random() < (expected - lost)) lost += 1;
            lost = Math.min(lost, count);
            if (lost <= 0) return;
            GameState.inventory[id] = count - lost;
            for (let i = 0; i < lost; i++) {
                losses.push({ id, reason: this._pickLooseHerdReason() });
            }
        });

        lh.lastLosses = losses;
        if (losses.length && typeof this._notifyLooseHerdLosses === 'function') this._notifyLooseHerdLosses(losses);
        if (losses.some(l => l.reason === 'predator')) HouseVoices.deed('wolf');
        if (typeof Game !== 'undefined' && Game.save) Game.save();
    },

    _notifyLooseHerdLosses: function (losses) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const reasonLabels = {
            predator: lang === 'en' ? 'wolves/bear' : 'vlci/medvěd',
            disease: lang === 'en' ? 'disease' : 'nemoc',
            stray: lang === 'en' ? 'strayed off' : 'zaběhnutí',
            theft: lang === 'en' ? 'theft' : 'krádež',
        };
        // agregace podle id (počet) — reasony sečíst do závorky za druhem
        const bySpecies = {};
        losses.forEach(l => {
            if (!bySpecies[l.id]) bySpecies[l.id] = { count: 0, reasons: {} };
            bySpecies[l.id].count++;
            bySpecies[l.id].reasons[l.reason] = (bySpecies[l.id].reasons[l.reason] || 0) + 1;
        });
        const parts = Object.entries(bySpecies).map(([id, info]) => {
            const nm = (typeof iName === 'function') ? iName(id) : id;
            const reasonStr = Object.entries(info.reasons).map(([r, n]) => `${n}× ${reasonLabels[r]}`).join(', ');
            return `${info.count}× ${nm} (${reasonStr})`;
        });
        const msg = (lang === 'en' ? 'Loose herd: ' : 'Volné stádo: ') + '−' + losses.length + ' — ' + parts.join('; ');
        if (typeof NotificationSystem !== 'undefined' && NotificationSystem.panel) {
            NotificationSystem.panel('🐑 ' + msg, 'warning');
        } else if (typeof UI !== 'undefined' && UI.notify) {
            UI.notify('🐑 ' + msg, true);
        }
    },

    // ── Mood denní tick (voláno z DecaySystem/game.js) ───────────────────
    moodTick: function () {
        if (!GameState._farmyardMoodTick) GameState._farmyardMoodTick = 0;
        const now = Date.now();
        if (now - GameState._farmyardMoodTick < this.DAY_MS) return;
        GameState._farmyardMoodTick = now;
        this._ensureAnimals();
        this.ALL_PENS.forEach(pen => {
            const st = GameState[pen];
            if (!st || !st.built) return;
            const isV2Mood = this.MOOD_V2_PENS.includes(pen);
            st.animals.forEach(a => {
                this._ensureAnimalFields(a);
                // historicky-podklad-mrd (9.8.2026): podkovy musí opotřebovávat
                // NEZÁVISLE na tom, jestli pen používá starý nebo v2 mood —
                // dřív byla tahle větev za "if MOOD_V2_PENS return", takže se
                // pro 'stable' nikdy nespustila (mrtvý kód, 'stable' navíc
                // chybělo v ALL_PENS vůbec).
                if (pen === 'stable') FarmyardSystem.applyShoeWear(a, 1);
                if (isV2Mood) return; // v2: nálada z getMood(), ne z pasivního decay
                // Pasivní decay −5/den; přeplněný výběh −10 navíc
                let decay = 5;
                const cap = this.ANIMAL_CFG[pen] ? this.ANIMAL_CFG[pen].cap : 6;
                if (st.animals.length > cap * 0.75) decay += 10;
                a.mood = Math.max(0, a.mood - decay);
            });
        });
        if (typeof Game !== 'undefined' && Game.save) Game.save();
    },

    // ── UKLIDIT ───────────────────────────────────────────────────────────
    cleanPen: function (pen) {
        this._ensureAnimals();
        const penKey = pen === 'kurnik' ? 'henhouse' : pen === 'kosar' ? 'sheepfold' : pen;
        const st = GameState[penKey] || GameState[pen];
        const now = Date.now();

        // cooldown 24h
        const lastCleaned = st.lastCleanMs || 0;
        if (now - lastCleaned < this.DAY_MS) {
            if (typeof UI !== 'undefined' && UI.notify) UI.notify(t('farmyard.cleanCooldown'), true);
            return;
        }
        st.lastCleanMs = now;
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);

        // Mood +30 všem zvířatům — jen pro chlévy MIMO v2 (donkeyStall/stable).
        // v2 pens (rabbitry/henhouse/sheepfold/goatpen/cowbyre/pigsty) mají
        // náladu odvozenou z lastCleanMs přes getMood() — lastCleanMs výše
        // už je nastaven, žádná další mutace potřeba.
        // Ovčinec (sheepfold) drží jen POČET (st.sheep = číslo), ne pole —
        // Array.isArray hlídá, aby (číslo).forEach nespadlo (bug: shazovalo
        // celou checkConversiChores() a s ní i Zahony/Sad/atd. za Dvorem).
        const animalsRaw = st.animals || st.hens;
        const animals = Array.isArray(animalsRaw) ? animalsRaw : [];
        if (!this.MOOD_V2_PENS.includes(penKey)) {
            animals.forEach(a => {
                if (typeof a === 'object') {
                    this._ensureAnimalFields(a);
                    a.mood = Math.min(100, a.mood + 30);
                }
            });
        }

        // Generovat hnůj: 1–3 ks dle počtu zvířat (pole → .length, sheepfold → st.sheep)
        const animalCount = Array.isArray(animalsRaw) ? animalsRaw.length : (typeof st.sheep === 'number' ? st.sheep : 0);
        const n = Math.max(1, Math.min(3, Math.ceil(animalCount / 2)));
        const inv = GameState.inventory;
        inv['manure'] = (inv['manure'] || 0) + n;

        // Bestiář — Acedia. Nález vázaný na skutečné zanedbání: čím déle
        // tenhle chlév ležel neuklizený a čím víc dalšího je taky
        // zanedbáno (nízký Vigor, zaseklé Manufaktura taby), tím vyšší
        // šance najít spis přímo ve chvíli, kdy z toho zanedbání vylézáš.
        {
            const neglectDays = (now - lastCleaned) / this.DAY_MS;
            if (neglectDays >= 3) {
                const alreadyFolio = GameState.scrinium && GameState.scrinium.folios
                    && GameState.scrinium.folios['folio_acedia_bestiar'] && GameState.scrinium.folios['folio_acedia_bestiar'].found;
                const alreadyHeld = (GameState.inventory['acedia_spis'] || 0) > 0;
                if (!alreadyFolio && !alreadyHeld) {
                    let chance = 0.03;
                    if (typeof VigorSystem !== 'undefined' && VigorSystem.getVigorPct && VigorSystem.getVigorPct() < 30) chance += 0.05;
                    const staleFields = ['conversiGardenLastTick', 'conversiOrchardLastTick', 'conversiApiaryLastTick',
                        'conversiPiscinaLastTick', 'conversiFieldLastTick', 'conversiVineaLastTick',
                        'conversiAthanorLastTick', 'conversiScriptoriumLastTick'];
                    const DAY2 = 2 * this.DAY_MS;
                    const staleCount = staleFields.filter(f => GameState[f] > 0 && (now - GameState[f]) >= DAY2).length;
                    chance = Math.min(0.25, chance + staleCount * 0.02);
                    if (Math.random() < chance) {
                        if (typeof Game !== 'undefined' && Game.addItem) Game.addItem('acedia_spis', 1);
                        if (typeof Game !== 'undefined' && Game.showAcediaSpisModal) setTimeout(function () { Game.showAcediaSpisModal(); }, 300);
                    }
                }
            }
        }

        if (typeof UI !== 'undefined' && UI.notify) UI.notify('💩 ' + t('farmyard.cleanDone').replace('{n}', n));
        if (typeof Game !== 'undefined' && Game.save) Game.save();
        this.renderFarmyard();
    },

    // ── Opotřebení a ztráta podkov — centralizovaná funkce
    // (kovarna-dilna-mrd.md v0.5, 30.8.2026). VŠECHNY místa, co dnes nebo
    // v budoucnu opotřebovávaj podkovy koně, volaj TOHLE, ne vlastní inline
    // Math.max(0, shoeDurability - N) — jedno místo pravdy, žádná duplikace
    // při budoucích akcích s koňmi (Forman/kočár apod.).
    //
    // Zóna rizika: JEN pod 75 % durability. Nad tím žádnej roll. Pod 75 %
    // hází se kostka NA KAŽDÝ volání — 1:88 běžná sada, 1:220 (×0,4)
    // prémiová (animal.shoePremium). Úspěch = sada upadla a je ztracená
    // navždy (žádnej worn_sada_podkov). Běžný doopotřebení na 0 (bez
    // ztráty) vygeneruje worn_sada_podkov — repair v Kovárně T1.
    applyShoeWear: function (animal, wearAmount) {
        if (!animal) return;
        if (animal.shoeDurability === undefined) animal.shoeDurability = 0;
        const before = animal.shoeDurability;
        if (before <= 0 || !wearAmount) return; // bosý kůň, nic k opotřebení

        animal.shoeDurability = Math.max(0, before - wearAmount);

        if (animal.shoeDurability > 0 && animal.shoeDurability < 75) {
            const lossChance = animal.shoePremium ? (1 / 220) : (1 / 88);
            if (Math.random() < lossChance) {
                animal.shoeDurability = 0;
                return; // upadla za jízdy, ztracena — žádnej item
            }
        }

        if (before > 0 && animal.shoeDurability === 0) {
            if (!GameState.inventory) GameState.inventory = {};
            GameState.inventory['worn_sada_podkov'] = (GameState.inventory['worn_sada_podkov'] || 0) + 1;
        }
    },

    // ── Okování koní (Kovář-reference MRD, 2.8.2026) ────────────────────
    // kovarna-dilna-mrd.md v0.6 (30.8.2026) — setType volitelnej param,
    // 'sada_podkov' (default) nebo 'sada_podkov_premium'. Zpětně kompatibilní,
    // stará volání bez druhýho argumentu se chovaj přesně jako dřív.
    shoeHorse: function (idx, setType) {
        this._ensureAnimals();
        const st = GameState.stable;
        if (!st || !st.animals || !st.animals[idx]) return;
        const type = setType || 'sada_podkov';
        if ((GameState.inventory[type] || 0) < 1) {
            if (typeof UI !== 'undefined' && UI.notify) UI.notify(t('farmyard.needShoes'), true);
            return;
        }
        GameState.inventory[type] -= 1;
        st.animals[idx].shoeDurability = 100;
        st.animals[idx].shoePremium = (type === 'sada_podkov_premium');
        if (typeof UI !== 'undefined' && UI.notify) UI.notify('🧲 ' + t('farmyard.shoeHorseDone'));
        if (typeof Game !== 'undefined' && Game.save) Game.save();
        this.renderFarmyard();
    },

    cleanColumbarium: function () {
        this._ensureAnimals();
        const c = GameState.columbarium;
        if (!c || !c.built || c.count <= 0) return;
        const now = Date.now();

        // cooldown 24h
        const lastCleaned = c.lastCleanMs || 0;
        if (now - lastCleaned < this.DAY_MS) {
            if (typeof UI !== 'undefined' && UI.notify) UI.notify(t('farmyard.cleanCooldown'), true);
            return;
        }
        c.lastCleanMs = now;
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);

        // Generovat hnůj: stejný vzorec jako cleanPen, 1–3 ks dle počtu ptáků
        // MRD Columbarium II — specificky pigeon_dung (guáno), ne obecný manure
        const n = Math.max(1, Math.min(3, Math.ceil(c.count / 2)));
        const inv = GameState.inventory;
        inv['pigeon_dung'] = (inv['pigeon_dung'] || 0) + n;

        if (typeof UI !== 'undefined' && UI.notify) UI.notify('💩 ' + t('farmyard.cleanDone').replace('{n}', n));
        if (typeof Game !== 'undefined' && Game.save) Game.save();
        this.renderFarmyard();
    },

    // columbarium-worker-mrd v0.4 (17.12.2026): one working pass of the assigned dovecote worker, called by
    // ConversiManager.checkConversiChores. Own logic on purpose — the manual functions above stay untouched
    // (they toast, re-render and add fatigue to the player). It shares only the state fields with them.
    // Order: eggs (eggYield − 1, one stays in the nest) → feathers (all) → nesting (uses vetch when owned) →
    // surplus squabs (all but 1) → cleaning (shared cooldown with the manual button). Adults are never slaughtered.
    // Returns a summary; the caller saves, adds fatigue/XP and reports. Does not save or render.
    workerTickColumbarium: function () {
        this._ensureAnimals();
        const out = { eggs: 0, feathers: 0, nestingStarted: false, vetchUsed: false, slaughtered: 0, dung: 0, worked: false };
        const c = GameState.columbarium;
        if (!c || !c.built || (c.count || 0) <= 0) return out;
        const cfg = this.COLUMBARIUM_CFG;
        const now = Date.now();

        if (now >= (c.lastEggAt || 0) + cfg.eggIntervalMs) {
            out.eggs = Math.max(0, cfg.eggYield - 1);
            if (out.eggs > 0) Game.addItem('pigeon_egg', out.eggs);
            c.lastEggAt = now;
        }
        if (now >= (c.lastFeatherAt || 0) + cfg.featherIntervalMs) {
            out.feathers = cfg.featherYield;
            Game.addItem('feather_hen', out.feathers);
            c.lastFeatherAt = now;
        }

        if (!c.nesting && (c.count || 0) >= 2) {
            let hatchMs = 72 * 60 * 60 * 1000; // same base as startNestingColumbarium
            if (this.useVetchForNesting()) {
                hatchMs = Math.round(hatchMs * 0.75);
                out.vetchUsed = true;
            }
            c.nesting = { state: 'nesting', startedAt: now, hatchAt: now + hatchMs };
            out.nestingStarted = true;
        }

        if ((c.squabPool || 0) >= 2) {
            out.slaughtered = c.squabPool - 1; // one squab always stays in the pool for the player
            c.squabPool -= out.slaughtered;
            Game.addItem('pigeon_squab', out.slaughtered);
        }

        if (now - (c.lastCleanMs || 0) >= this.DAY_MS) {
            c.lastCleanMs = now;
            out.dung = Math.max(1, Math.min(3, Math.ceil(c.count / 2))); // same formula as cleanColumbarium
            GameState.inventory['pigeon_dung'] = (GameState.inventory['pigeon_dung'] || 0) + out.dung;
        }

        out.worked = out.eggs > 0 || out.feathers > 0 || out.nestingStarted || out.slaughtered > 0 || out.dung > 0;
        return out;
    },

    // ── Výpůjčka samce ────────────────────────────────────────────────────
    // Voláno z CellariumSystem "Kontakt se Vsí"
    borrowMale: function (type, costG) {
        if (!GameState.loanMale) GameState.loanMale = {};
        if (GameState.loanMale.type && Date.now() < GameState.loanMale.returnsAt) {
            if (typeof UI !== 'undefined' && UI.notify) UI.notify(t('farmyard.borrowActive'), true);
            return false;
        }
        // Odečíst groše (vzor CellariumSystem)
        if (typeof CellariumSystem !== 'undefined' && CellariumSystem.getGrose) {
            const have = CellariumSystem.getGrose();
            if (have < costG) { if (typeof UI !== 'undefined') UI.notify(t('farmyard.borrowNoGold'), true); return false; }
            CellariumSystem.addGrose(-costG, { title: 'Půjčka samce', source: type, source_en: type });
        }
        GameState.loanMale = { type, returnsAt: Date.now() + 3 * this.DAY_MS, cost: costG };
        if (typeof UI !== 'undefined' && UI.notify) UI.notify('🐏 ' + t('farmyard.borrowDone_' + type));
        if (typeof Game !== 'undefined' && Game.addKronikaEntry) {
            const _dest = { ram: ['Ovile', 'Ovile'], billy_goat: ['Caprile', 'Caprile'], boar: ['Suile', 'Suile'] }[type] || ['', ''];
            Game.addKronikaEntry('important',
                '🐑 Forum Pecuarium: ' + t('farmyard.borrowDone_' + type) + ' Zamiř do ' + _dest[0] + ' a začni s plemenitbou, dokud výpůjčka trvá (3 dny).',
                '🐑 Forum Pecuarium: ' + t('farmyard.borrowDone_' + type) + ' Head to the ' + _dest[1] + ' and start breeding while the loan lasts (3 days).',
                '🐑 Forum Pecuarium: animal mutuo acceptum.'
            );
        }
        if (typeof Game !== 'undefined' && Game.save) Game.save();
        return true;
    },

    loanMaleActive: function (type) {
        const l = GameState.loanMale;
        return !!(l && l.type === type && Date.now() < l.returnsAt);
    },

    loanMaleRemainingH: function () {
        const l = GameState.loanMale;
        if (!l || Date.now() >= l.returnsAt) return 0;
        return Math.ceil((l.returnsAt - Date.now()) / (60 * 60 * 1000));
    },

    // ── Osel (Oslárna) ────────────────────────────────────────────────────
    _ensureDonkey: function () {
        if (!GameState.donkeyStall) GameState.donkeyStall = { built: false, animals: [], lastCleanMs: 0 };
    },

    buildDonkeyStall: function () {
        this._ensureDonkey();
        const cfg = this.ANIMAL_CFG.donkeyStall;
        const inv = GameState.inventory;
        if (!this._animalCanBuild(cfg.build)) { if (typeof UI !== 'undefined') UI.notify(t('dvur.notEnough'), true); return; }
        if (GameState.donkeyStall.built) return;
        Object.entries(cfg.build).forEach(([id, n]) => { inv[id] -= n; });
        GameState.donkeyStall.built = true;
        if (typeof UI !== 'undefined') UI.notify('🏗️ ' + t('farmyard.donkeyStallBuilt'));
        if (typeof Game !== 'undefined') Game.save();
        this.renderFarmyard();
    },

    placeDonkey: function () {
        this._ensureDonkey();
        const st = GameState.donkeyStall;
        const cfg = this.ANIMAL_CFG.donkeyStall;
        if (!st.built) return;
        if (st.animals.length >= cfg.cap) { if (typeof UI !== 'undefined') UI.notify(t('dvur.penFull'), true); return; }
        if ((GameState.inventory['donkey'] || 0) < 1) { if (typeof UI !== 'undefined') UI.notify(t('dvur.noAnimal'), true); return; }
        GameState.inventory['donkey'] -= 1;
        const a = { sex: 'n', mood: 80, bornAt: Date.now(), mature: true, lastCleaned: 0, name: null };
        // Default jméno Ouško pro prvního osla
        if (st.animals.length === 0) a.name = 'Ouško';
        st.animals.push(a);
        if (typeof UI !== 'undefined') UI.notify('🫏 ' + t('farmyard.donkeyPlaced'));
        if (typeof Game !== 'undefined') Game.save();
        this.renderFarmyard();
    },

    renameDonkey: function (idx) {
        this._ensureDonkey();
        const a = GameState.donkeyStall.animals[idx];
        if (!a) return;
        const newName = prompt(t('farmyard.donkeyRename'), a.name || 'Ouško');
        if (newName && newName.trim()) {
            a.name = newName.trim();
            if (typeof Game !== 'undefined') Game.save();
            this.renderFarmyard();
        }
    },

    // Stubborn check — 10% šance odmítnutí
    donkeyWorking: function () {
        const st = GameState.donkeyStall;
        if (!st || !st.built || !st.animals.length) return false;
        const donkey = st.animals[0];
        if (!donkey || donkey.mood < 20) return false;
        // Stubborn flag resets daily
        const today = new Date().setHours(0, 0, 0, 0);
        if (!st._stubbornDay || st._stubbornDay !== today) {
            st._stubbornDay = today;
            st._stubbornRefused = Math.random() < 0.10;
            if (st._stubbornRefused && typeof UI !== 'undefined') {
                UI.notify('🫏 ' + t('farmyard.donkeyStubborn').replace('{name}', donkey.name || 'Osel'));
            }
        }
        return !st._stubbornRefused;
    },

    // Field bonus — +15% pokud osel pracuje
    getFieldBonus: function () {
        return this.donkeyWorking() ? this.ANIMAL_CFG.donkeyStall.fieldBonus : 0;
    },

    // ── Render Oslárna ────────────────────────────────────────────────────
    renderDonkeyStall: function () {
        this._ensureDonkey();
        const st = GameState.donkeyStall;
        const cfg = this.ANIMAL_CFG.donkeyStall;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        let h = `<div style="padding:16px; background:rgba(197,160,89,0.06); border-radius:10px; border-left:4px solid var(--accent-gold);">`;
        h += `<h3 style="margin:0 0 12px 0; font-size:1rem;">🫏 ${t('farmyard.donkeyStallTitle')}</h3>`;

        if (!st.built) {
            const can = this._animalCanBuild(cfg.build);
            const costTxt = Object.entries(cfg.build).map(([id, n]) => `${n}× ${typeof iName === 'function' ? iName(id) : id}`).join(', ');
            h += `<p style="font-size:0.82rem; opacity:0.7; margin-bottom:10px;">${t('farmyard.donkeyBuildDesc')}</p>`;
            h += `<div style="font-size:0.8rem; opacity:0.7; font-style:italic; margin-bottom:8px;">🏗️ ${t('dvur.buildInCellarium')}</div>`;
            h += `</div>`;
            return h;
        }

        h += `<div style="font-size:0.82rem; margin-bottom:10px;">${t('dvur.occupancy')}: <strong>${st.animals.length} / ${cfg.cap}</strong></div>`;

        // historicky-podklad-mrd (9.8.2026): stejný hay-feed vzor jako
        // goatpen/cowbyre/pigsty/stable (renderAnimalPen) — dřív žádný.
        if (st.animals.length > 0) {
            const fedAgoD = st.lastFedAt ? Math.floor((Date.now() - st.lastFedAt) / 3600000) : null;
            const fedTxtD = fedAgoD === null ? (lang === 'en' ? 'Never' : 'Nikdy') : fedAgoD < 1 ? (lang === 'en' ? '< 1h ago' : 'před < 1h') : (lang === 'en' ? '~' + fedAgoD + 'h ago' : 'před ~' + fedAgoD + 'h');
            const hayNeededD = st.animals.length;
            const canFeedD = (GameState.inventory['hay'] || 0) >= hayNeededD && this.getHunger('donkeyStall') < 90;
            h += `<div style="font-size:0.82rem; margin-bottom:6px;">🌾 ${lang === 'en' ? 'Last fed' : 'Krmeno'}: <strong>${fedTxtD}</strong></div>`;
            h += '<button class="craft-btn" style="margin-bottom:10px;" onclick="FarmyardSystem.feedPen(\'donkeyStall\')" ' + (canFeedD ? '' : 'disabled') + '>🌾 ' + t('farmyard.feed') + ' (' + (lang === 'en' ? 'have' : 'máš') + ' ' + (GameState.inventory['hay'] || 0) + '/' + hayNeededD + ')</button>';
        }
        const haveD = GameState.inventory['donkey'] || 0;
        h += `<button class="craft-btn" style="margin-bottom:10px;" onclick="FarmyardSystem.placeDonkey()"
            ${haveD > 0 && st.animals.length < cfg.cap ? '' : 'disabled'}>➕ ${t('farmyard.addDonkey')} (${t('dvur.have')}: ${haveD})</button>`;
        if (haveD === 0 && st.animals.length < cfg.cap) {
            h += `<div style="font-size:0.74rem; opacity:0.6; font-style:italic; margin-bottom:10px;">${t('dvur.buyAtMarket')}</div>`;
        }

        if (st.animals.length) {
            const working = this.donkeyWorking();
            const donkeyMood = this.getMood('donkeyStall');
            h += `<div style="margin-top:10px; padding:10px; background:rgba(0,0,0,0.04); border-radius:8px;">`;
            h += `<div style="font-size:0.88rem; font-weight:bold; margin-bottom:6px;">`;
            st.animals.forEach((a, i) => {
                this._ensureAnimalFields(a);
                const mIcon = this.MOOD_ICON(donkeyMood);
                h += `<div style="display:flex; align-items:center; gap:8px; margin-bottom:6px;">
                    <span style="font-size:1.4rem;">🫏</span>
                    <div style="flex:1;">
                        <span style="font-weight:bold;">${a.name || t('farmyard.donkeyDefault')}</span>
                        <span style="font-size:0.75rem; opacity:0.6; margin-left:6px;">${mIcon} ${donkeyMood}/100</span>
                        ${working ? `<span style="font-size:0.72rem; color:#5a9a5a; margin-left:4px;">⚡ +${Math.round(cfg.fieldBonus * 100)}% ${lang === 'en' ? 'field yield' : 'výnos pole'}</span>` : `<span style="font-size:0.72rem; color:#a0722d; margin-left:4px;">${t('farmyard.donkeyStubborn').replace('{name}', '')}</span>`}
                    </div>
                    <button class="craft-btn" style="padding:3px 7px; font-size:0.7rem;" onclick="FarmyardSystem.renameDonkey(${i})">✏️</button>
                </div>`;
            });
            h += `</div>`;

            // UKLIDIT
            const canClean = Date.now() - (st.lastCleanMs || 0) >= this.DAY_MS;
            h += `<button class="craft-btn" style="margin-top:6px;" onclick="FarmyardSystem.cleanPen('donkeyStall')" ${canClean ? '' : 'disabled'}>
                🧹 ${t('farmyard.clean')} ${canClean ? '' : `(${t('farmyard.cleanCooldown')})`}
            </button>`;
            h += `</div>`;
        }

        h += `</div>`;
        return h;
    },

    // ── Shared helpers (moved from GardenSystem) ──────────────────────────
    _animalCanBuild: function (cost) {
        const inv = GameState.inventory || {};
        return Object.entries(cost).every(([id, n]) => (inv[id] || 0) >= n);
    },

    // Tvrdý blok (dojení kozy/krávy, rozmnožování králíků) jen při kriticky
    // nízké náladě. Nad tím produkci škáluje MOOD_MULT samo.
    _penHungry: function (key) {
        return this.getMood(key) < 20;
    },

    // Starvation gate (autumn-winter-audit F4): unfed animals (hunger below
    // 5) give no yield at all. Checked on top of _penHungry for the
    // collect actions only. Horreum auto-feeding refreshes lastFedAt, so it
    // keeps pens out of starvation.
    _isStarved: function (key) {
        return this.getHunger(key) < 5;
    },

    // ── Krmná voda — užitková primárně, pramenitá jako záloha ────────────────
    // Vrací {ok, fromWater, fromSpring} bez konzumace (dry-run), pokud consume=false.
    _checkFeedWater: function (needed, consume) {
        const haveWater = GameState.inventory['water'] || 0;
        const fromWater = Math.min(needed, haveWater);
        const remaining = needed - fromWater;
        const haveSpring = GameState.inventory['spring_water'] || 0;
        const fromSpring = Math.min(remaining, haveSpring);
        const ok = (fromWater + fromSpring) >= needed;
        if (ok && consume) {
            if (fromWater > 0) Game.removeItem('water', fromWater);
            if (fromSpring > 0) Game.removeItem('spring_water', fromSpring);
        }
        return { ok: ok, fromWater: fromWater, fromSpring: fromSpring };
    },

    // ── Krátký údaj o zdrojích vody pro popisek u tlačítka Krmit ─────────────
    _feedWaterHint: function (needed, lang) {
        const haveWater = GameState.inventory['water'] || 0;
        const haveSpring = GameState.inventory['spring_water'] || 0;
        const low = haveWater < needed;
        const color = low ? '#c0392b' : 'inherit';
        return `<span style="color:${color};">💧${haveWater}${haveSpring > 0 ? ' 🫧' + haveSpring : ''}</span>`;
    },

    _pigMature: function (a) {
        return Date.now() - a.placedAt >= (a.growTargetMs || this.ANIMAL_CFG.pigsty.growMs);
    },

    // Tele → kráva (krava-mrd, 26.7.2026), mirror _pigMature
    _calfMature: function (a) {
        return Date.now() - (a.placedAt || a.bornAt) >= this.ANIMAL_CFG.cowbyre.growMs;
    },

    // ── Columbarium (holubník) — bespoke build, mimo ANIMAL_CFG pattern ──
    buildColumbarium: function () {
        this._ensureAnimals();
        if (GameState.columbarium.built) return;
        if (!(GameState.researchedTechs && GameState.researchedTechs.includes('tech_porta'))) {
            if (typeof UI !== 'undefined') UI.notify(t('dvur.lockedPrefix') + ' Porta', true);
            return;
        }
        const cfg = this.COLUMBARIUM_CFG;
        const can = Object.entries(cfg.build).every(([id, n]) => (GameState.inventory[id] || 0) >= n);
        if (!can) { if (typeof UI !== 'undefined') UI.notify(t('dvur.notEnough'), true); return; }
        Object.entries(cfg.build).forEach(([id, n]) => { GameState.inventory[id] -= n; });
        GameState.columbarium.built = true;
        // count zůstává 0 — holubi dorazí teprve po schválené petition 'columbarium'
        if (typeof UI !== 'undefined') UI.notify('🏗️ ' + t('farmyard.columbariumBuilt'));
        if (typeof Game !== 'undefined') Game.save();
        this.renderFarmyard();
    },

    collectColumbarium: function () {
        const c = GameState.columbarium;
        if (!c || !c.built || c.count <= 0) return;
        const cfg = this.COLUMBARIUM_CFG;
        const now = Date.now();
        let collected = false;
        if (now >= (c.lastEggAt || 0) + cfg.eggIntervalMs) {
            Game.addItem('pigeon_egg', cfg.eggYield);
            c.lastEggAt = now;
            collected = true;
        }
        if (now >= (c.lastFeatherAt || 0) + cfg.featherIntervalMs) {
            Game.addItem('feather_hen', cfg.featherYield);
            c.lastFeatherAt = now;
            collected = true;
        }
        if (collected) { if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5); Game.save(); FarmyardSystem.renderFarmyard(); UI.notify('🥚 ' + t('farmyard.columbariumCollected')); }
        else UI.notify(t('game.penNotReady'), true);
    },

    // Vetch speeds nesting only in winter: Palladius I, 24 gives ervum to pigeons "mensibus hibernis" (fetus gratia).
    // The -25 % (72 h -> 54 h) is a game number, not from the source. Returns true when one vetch was consumed.
    useVetchForNesting: function () {
        if (Game._getApiarySeason() !== 'winter') return false;
        if ((GameState.inventory['vikev'] || 0) <= 0) return false;
        GameState.inventory['vikev']--;
        return true;
    },

    // MRD Columbarium II — líheň. Mirror startNesting()/startBreeding() vzoru (Kurník/Chlév).
    startNestingColumbarium: function () {
        this._ensureAnimals();
        const c = GameState.columbarium;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (!c || !c.built || (c.count || 0) < 2) {
            if (typeof UI !== 'undefined') UI.notify(lang === 'en' ? 'Needs at least 2 pigeons to nest.' : 'Ke hnízdění je potřeba aspoň pár holubů.', true);
            return;
        }
        if (c.nesting) {
            if (typeof UI !== 'undefined') UI.notify(t('game.nestingActive'), true);
            return;
        }
        const now = Date.now();
        let hatchMs = 72 * 60 * 60 * 1000; // 72h základ
        // Vetch — only in winter (see useVetchForNesting): consumed, -25 % time
        let usedVetch = false;
        if (this.useVetchForNesting()) {
            hatchMs = Math.round(hatchMs * 0.75);
            usedVetch = true;
        }
        c.nesting = { state: 'nesting', startedAt: now, hatchAt: now + hatchMs };
        Game.save();
        this.renderFarmyard();
        UI.notify('🕊️ ' + (lang === 'en'
            ? `Nesting begun.${usedVetch ? ' Vetch feed speeds the brood.' : ''}`
            : `Hnízdění zahájeno.${usedVetch ? ' Vikev urychlí odchov.' : ''}`));
    },

    // Squab pool → tři cesty (MRD): doplnit hejno / porazit na maso / rovnou do inventáře k prodeji
    populateSquabsColumbarium: function (qty) {
        this._ensureAnimals();
        const c = GameState.columbarium;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (!c || (c.squabPool || 0) <= 0) return;
        const cap = this.columbariumCapacity();
        const space = Math.max(0, cap - (c.count || 0));
        const n = Math.max(0, Math.min(qty || c.squabPool, c.squabPool, space));
        if (n <= 0) {
            if (typeof UI !== 'undefined') UI.notify(lang === 'en' ? 'The dovecote is at full capacity.' : 'Holubník je na plné kapacitě.', true);
            return;
        }
        c.squabPool -= n;
        c.count = (c.count || 0) + n;
        Game.save();
        this.renderFarmyard();
        UI.notify('🕊️ ' + (lang === 'en' ? `+${n} pigeons joined the flock.` : `+${n} holubů přibylo do hejna.`));
    },

    slaughterSquabColumbarium: function (qty) {
        this._ensureAnimals();
        const c = GameState.columbarium;
        if (!c) return;
        const n = Math.max(0, Math.min(qty || 1, c.squabPool || 0));
        if (n <= 0) return;
        c.squabPool -= n;
        Game.addItem('pigeon_squab', n);
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        Game.save();
        this.renderFarmyard();
        UI.notify('🍗 +' + n + ' × ' + (typeof iName === 'function' ? iName('pigeon_squab') : 'pigeon_squab'));
    },

    slaughterAdultColumbarium: function (qty) {
        this._ensureAnimals();
        const c = GameState.columbarium;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (!c) return;
        const n = Math.max(0, Math.min(qty || 1, c.count || 0));
        if (n <= 0) return;
        if (typeof confirm === 'function' && !confirm(lang === 'en'
            ? `Slaughter ${n} pigeon(s) from the flock? This permanently reduces the population.`
            : `Porazit ${n} holuba/holubů z hejna? Trvale to sníží populaci.`)) return;
        c.count -= n;
        c.trainedCount = Math.min(c.trainedCount || 0, c.count);
        Game.addItem('pigeon_meat', n);
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        Game.save();
        this.renderFarmyard();
        UI.notify('🍖 +' + n + ' × ' + (typeof iName === 'function' ? iName('pigeon_meat') : 'pigeon_meat'));
    },

    // MRD Columbarium II — kapacita 40. Kniha (requiresBook přes tech) + tech + materiál + vápno.
    upgradeColumbariumCapacity: function () {
        this._ensureAnimals();
        const c = GameState.columbarium;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (!c || !c.built) return;
        if ((c.capacityTier || 1) >= 2) {
            if (typeof UI !== 'undefined') UI.notify(lang === 'en' ? 'Already upgraded.' : 'Už vylepšeno.', true);
            return;
        }
        if (!(GameState.researchedTechs && GameState.researchedTechs.includes('tech_columbaria_interna'))) {
            if (typeof UI !== 'undefined') UI.notify(t('dvur.lockedPrefix') + ' Columbaria Interna', true);
            return;
        }
        const cost = this.COLUMBARIUM_UPGRADE_COST;
        const can = Object.entries(cost).every(([id, n]) => (GameState.inventory[id] || 0) >= n);
        if (!can) { if (typeof UI !== 'undefined') UI.notify(t('dvur.notEnough'), true); return; }
        Object.entries(cost).forEach(([id, n]) => { GameState.inventory[id] -= n; });
        c.capacityTier = 2;
        Game.save();
        this.renderFarmyard();
        UI.notify('🏗️ ' + (lang === 'en' ? 'Columbaria Interna built — capacity 40.' : 'Vnitřní kolumbária postavena — kapacita 40.'));
    },

    // ── Level 2 — nabílení vápnem (tech_calcaria), odstraní riziko predátora ──
    WHITEWASH_COST: { vapno_hasene_mature: 3 },
    whitewashColumbarium: function () {
        this._ensureAnimals();
        const c = GameState.columbarium;
        if (!c.built || c.level >= 2) return;
        if (!(GameState.researchedTechs && GameState.researchedTechs.includes('tech_calcaria'))) {
            if (typeof UI !== 'undefined') UI.notify(t('dvur.lockedPrefix') + ' Calcaria', true);
            return;
        }
        const can = Object.entries(this.WHITEWASH_COST).every(([id, n]) => (GameState.inventory[id] || 0) >= n);
        if (!can) { if (typeof UI !== 'undefined') UI.notify(t('dvur.notEnough'), true); return; }
        Object.entries(this.WHITEWASH_COST).forEach(([id, n]) => { GameState.inventory[id] -= n; });
        c.level = 2;
        if (typeof UI !== 'undefined') UI.notify('⬜ ' + t('farmyard.columbariumWhitewashed'));
        if (typeof Game !== 'undefined') Game.save();
        this.renderFarmyard();
    },

    // ── Predátor — denní kontrola (self-guarded 24h, jen level 1) ───────────
    // Kuna/had loví jen dokud jsou zdi nenabílené (historicky doloženo —
    // hladké nabílené zdi znemožňovaly šplhání). Level 2 = imunita.
    PREDATOR_CHANCE: 0.08,
    PREDATOR_LOSS_MIN: 1,
    PREDATOR_LOSS_MAX: 2,
    // Dodatek 27.7.2026 (holubnik-mrd doplněk) — týdenní vzácný divoký
    // přírůstek NAD RÁMEC POPULATION_AUTO_CEILING (na rozdíl od
    // columbariumRegrowTick, ten strop respektuje). Bonus, ne nutnost.
    WILD_ARRIVAL_CHANCE: 0.07,
    // Dodatek 27.7.2026 (holubnik-mrd) — podlaha/strop populace, ať hejno
    // nemůže vymřít bez cesty zpět (chov vyžaduje ≥2 holuby, nákup byl
    // dřív jediná záchrana a ten dřív vůbec neexistoval).
    POPULATION_FLOOR: 5,
    POPULATION_AUTO_CEILING: 13,
    TRAINING_MS: 9 * 24 * 60 * 60 * 1000, // 9 dní
    columbariumPredatorTick: function () {
        this._ensureAnimals();
        const c = GameState.columbarium;
        if (!c.built || c.count <= 0 || c.level >= 2) return;
        const now = Date.now();
        if (now - (c.lastPredatorTick || 0) < this.DAY_MS) return;
        c.lastPredatorTick = now;
        if (Math.random() < this.PREDATOR_CHANCE) {
            const loss = this.PREDATOR_LOSS_MIN + Math.floor(Math.random() * (this.PREDATOR_LOSS_MAX - this.PREDATOR_LOSS_MIN + 1));
            // Podlaha — predátor nikdy nesrazí hejno pod POPULATION_FLOOR.
            const maxLoss = Math.max(0, c.count - this.POPULATION_FLOOR);
            const actualLoss = Math.min(loss, maxLoss);
            c.count -= actualLoss;
            c.trainedCount = Math.min(c.trainedCount || 0, c.count);
            if (actualLoss > 0 && typeof NotificationSystem !== 'undefined' && NotificationSystem.panel) {
                const lang = (GameState.settings && GameState.settings.language) || 'cs';
                NotificationSystem.panel('🦡 ' + (lang === 'en'
                    ? `A marten struck the dovecote — ${actualLoss} pigeon(s) lost.`
                    : `Kuna se dostala do holubníku — ztraceno ${actualLoss} holub(ů).`), 'warning');
            }
            if (typeof Game !== 'undefined') Game.save();
        }
    },

    // eventy-audit-mrd (04.09.2026) §4.3 Fáze 2 — stejný vzor jako
    // columbariumPredatorTick výš (liška/kuna/lasička loví přes ohrazení,
    // historicky doloženo). SMALL_PREDATOR_FLOOR nižší než u holubníku
    // (2, ne 5) — Kurník/Klec bývají menší chovy. Mitigace "level >= 2 =
    // imunita" je připravená v datech (stejné pole jako Columbarium), ale
    // tahle session nepřidává žádné tlačítko/tech na zvýšení levelu —
    // dokud nic level nezvýší, riziko běží pořád. Navazující krok, ne
    // teď: "vybílit Kurník/Klec" upgrade/tech, co level nastaví na 2.
    SMALL_PREDATOR_FLOOR: 2,
    henhousePredatorTick: function () {
        const h = GameState.henhouse;
        if (!h || !h.built || !Array.isArray(h.hens) || h.hens.length <= 0) return;
        if (h.level === undefined) h.level = 1;
        if (h.level >= 2) return;
        const now = Date.now();
        if (now - (h.lastPredatorTick || 0) < this.DAY_MS) return;
        h.lastPredatorTick = now;
        if (Math.random() < this.PREDATOR_CHANCE) {
            const loss = this.PREDATOR_LOSS_MIN + Math.floor(Math.random() * (this.PREDATOR_LOSS_MAX - this.PREDATOR_LOSS_MIN + 1));
            const maxLoss = Math.max(0, h.hens.length - this.SMALL_PREDATOR_FLOOR);
            const actualLoss = Math.min(loss, maxLoss);
            if (actualLoss > 0) {
                h.hens.splice(0, actualLoss);
                if (typeof NotificationSystem !== 'undefined' && NotificationSystem.panel) {
                    const lang = (GameState.settings && GameState.settings.language) || 'cs';
                    NotificationSystem.panel('🦊 ' + (lang === 'en'
                        ? `A fox got into the henhouse — ${actualLoss} hen(s) lost.`
                        : `Liška se dostala do kurníku — ztraceno ${actualLoss} slepic(e).`), 'warning');
                }
                if (typeof Game !== 'undefined') Game.save();
            }
        }
    },
    rabbitryPredatorTick: function () {
        const r = GameState.rabbitry;
        if (!r || !r.built || !Array.isArray(r.animals) || r.animals.length <= 0) return;
        if (r.level === undefined) r.level = 1;
        if (r.level >= 2) return;
        const now = Date.now();
        if (now - (r.lastPredatorTick || 0) < this.DAY_MS) return;
        r.lastPredatorTick = now;
        if (Math.random() < this.PREDATOR_CHANCE) {
            const loss = this.PREDATOR_LOSS_MIN + Math.floor(Math.random() * (this.PREDATOR_LOSS_MAX - this.PREDATOR_LOSS_MIN + 1));
            const maxLoss = Math.max(0, r.animals.length - this.SMALL_PREDATOR_FLOOR);
            const actualLoss = Math.min(loss, maxLoss);
            if (actualLoss > 0) {
                r.animals.splice(0, actualLoss);
                if (typeof NotificationSystem !== 'undefined' && NotificationSystem.panel) {
                    const lang = (GameState.settings && GameState.settings.language) || 'cs';
                    NotificationSystem.panel('🦡 ' + (lang === 'en'
                        ? `A weasel dug into the rabbit hutch — ${actualLoss} rabbit(s) lost.`
                        : `Lasička se prokopala do klece — ztraceno ${actualLoss} králík(ů).`), 'warning');
                }
                if (typeof Game !== 'undefined') Game.save();
            }
        }
    },

    // eventy-audit-mrd (04.09.2026) §4.2 Fáze 2 — vlk i pro ŘÁDNĚ USTÁJENÁ
    // zvířata, ne jen volné stádo (looseHerdDailyTick výš). Záměrně MNOHEM
    // vzácnější než liška/kuna (1 %, ne 8 %) — ohrada je skutečná
    // překážka, na rozdíl od kurníku/klece. Historicky: vlk byl na Moravě
    // v 15. stol. přítomný, ale řídký (vrchol výskytu až 17. stol. za
    // třicetileté války) — "malá šance" z zadání sedí. Ovčinec/kozinec:
    // libovolné zvíře. Chlév: JEN telata (a.mature===false) — dospělá
    // kráva/býk se vlkovi neberou, přesně jak žádáno. Žádná mitigace teď
    // (žoldnéř/hlídací pes — příště, dle dohody).
    WOLF_PEN_CHANCE: 0.01,
    WOLF_PEN_FLOOR: 2,
    wolfPenTick: function () {
        if (!GameState.wolfPen) GameState.wolfPen = { lastTick: 0 };
        const now = Date.now();
        if (now - (GameState.wolfPen.lastTick || 0) < this.DAY_MS) return;
        GameState.wolfPen.lastTick = now;

        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const notify = (pen) => {
            if (typeof NotificationSystem === 'undefined' || !NotificationSystem.panel) return;
            const names = {
                sheepfold: { cs: 'ovčince', en: 'the sheepfold' },
                goatpen:   { cs: 'kozince',  en: 'the goat pen' },
                cowbyre:   { cs: 'chléva',   en: 'the cow byre' },
            };
            const nm = names[pen] || { cs: pen, en: pen };
            NotificationSystem.panel('🐺 ' + (lang === 'en'
                ? `A wolf slipped past the fence at ${nm.en} — one animal lost.`
                : `Vlk se protáhl kolem ohrady u ${nm.cs} — ztraceno jedno zvíře.`), 'warning');
            HouseVoices.deed('wolf');
        };

        // Ovčinec — starý integer model (GameState.sheepfold.sheep), ne animals[].
        const sf = GameState.sheepfold;
        if (sf && sf.built && (sf.sheep || 0) > this.WOLF_PEN_FLOOR && Math.random() < this.WOLF_PEN_CHANCE) {
            sf.sheep -= 1;
            notify('sheepfold');
        }

        // Kozinec — libovolné zvíře z ohrady.
        const gp = GameState.goatpen;
        if (gp && gp.built && Array.isArray(gp.animals) && gp.animals.length > this.WOLF_PEN_FLOOR && Math.random() < this.WOLF_PEN_CHANCE) {
            gp.animals.splice(0, 1);
            notify('goatpen');
        }

        // Chlév — jen telata (mature === false). Dospělý dobytek vlk nebere.
        const cb = GameState.cowbyre;
        if (cb && cb.built && Array.isArray(cb.animals)) {
            const calfIdx = cb.animals.findIndex(a => a.mature === false);
            if (calfIdx >= 0 && cb.animals.length > this.WOLF_PEN_FLOOR && Math.random() < this.WOLF_PEN_CHANCE) {
                cb.animals.splice(calfIdx, 1);
                notify('cowbyre');
            }
        }

        if (typeof Game !== 'undefined') Game.save();
    },
    // manuálním hnízdění. Roste jen do POPULATION_AUTO_CEILING (13), bez
    // ohledu na tier kapacitu — zbytek do plné kapacity musí hráč doplnit
    // sám (hnízdění/nákup). Nově narozený kus je vždy nevycvičený.
    columbariumRegrowTick: function () {
        this._ensureAnimals();
        const c = GameState.columbarium;
        if (!c.built || c.count <= 0) return;
        const now = Date.now();
        if (now - (c.lastRegrowTick || 0) < this.DAY_MS) return;
        c.lastRegrowTick = now;
        if ((c.count || 0) < this.POPULATION_AUTO_CEILING) {
            c.count = Math.min(this.POPULATION_AUTO_CEILING, (c.count || 0) + 1);
            if (typeof Game !== 'undefined') Game.save();
        }
    },

    // Dodatek 27.7.2026 (holubnik-mrd doplněk) — týdenní vzácný divoký
    // holub, NEZÁVISLE na columbariumRegrowTick a jeho stropu (schváleno:
    // "navíc, nad rámec stropu 13"). Nový kus je vždy nevycvičený (mirror
    // regrow). Na rozdíl od predator/regrow ticků oznamuje se toastem
    // I kronikou — obě jim dosud chyběly.
    columbariumWildArrivalTick: function () {
        this._ensureAnimals();
        const c = GameState.columbarium;
        if (!c.built) return;
        const now = Date.now();
        const WEEK = 7 * 24 * 60 * 60 * 1000;
        if (now - (c.lastWildArrivalTick || 0) < WEEK) return;
        c.lastWildArrivalTick = now;
        if (Math.random() < this.WILD_ARRIVAL_CHANCE) {
            c.count = (c.count || 0) + 1;
            const lang = (GameState.settings && GameState.settings.language) || 'cs';
            if (typeof NotificationSystem !== 'undefined' && NotificationSystem.panel) {
                NotificationSystem.panel('🕊️ ' + (lang === 'en'
                    ? 'A wild pigeon strayed into the dovecote and stayed.'
                    : 'Divoký holub zabloudil do holubníku a zůstal.'));
            }
            if (typeof Game !== 'undefined' && Game.addKronikaEntry) Game.addKronikaEntry('minor',
                '🕊️ Divoký holub zabloudil do holubníku a zůstal.',
                '🕊️ A wild pigeon strayed into the dovecote and stayed.',
                '🕊️ Columba peregrina advenit.');
            if (typeof Game !== 'undefined') Game.save();
        }
    },

    // ── Výcvik — squab už dnes množí/dává vejce i maso bez výcviku, ale
    // nelítá pro Portu (viz PortaSystem.sendLetter — čte trainedCount).
    // V1: jediný obecný výcvik, 9 dní, žádný materiálový náklad, jeden
    // aktivní běh najednou (mirror nesting vzoru).
    startTrainingColumbarium: function (qty) {
        this._ensureAnimals();
        const c = GameState.columbarium;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (c.training) {
            if (typeof UI !== 'undefined') UI.notify(lang === 'en' ? 'Training already underway.' : 'Výcvik už probíhá.', true);
            return;
        }
        const untrained = Math.max(0, (c.count || 0) - (c.trainedCount || 0));
        const n = Math.max(0, Math.min(qty || untrained, untrained));
        if (n <= 0) {
            if (typeof UI !== 'undefined') UI.notify(lang === 'en' ? 'No untrained pigeons available.' : 'Žádní nevycvičení holubi k dispozici.', true);
            return;
        }
        c.training = { qty: n, startedAt: Date.now(), readyAt: Date.now() + this.TRAINING_MS };
        Game.save();
        this.renderFarmyard();
        UI.notify('🎯 ' + (lang === 'en' ? `Training begun for ${n} pigeon(s) — 9 days.` : `Výcvik zahájen pro ${n} holuba/holubů — 9 dní.`));
    },

    // Voláno z denního ticku (core/game.js) — self-guarded přes readyAt,
    // ne přes 24h interval (jednorázová událost, ne opakovaný check).
    checkTrainingColumbarium: function () {
        this._ensureAnimals();
        const c = GameState.columbarium;
        if (!c.training) return;
        if (Date.now() < c.training.readyAt) return;
        const n = c.training.qty;
        c.trainedCount = Math.min((c.trainedCount || 0) + n, c.count || 0);
        c.training = null;
        if (typeof Game !== 'undefined') Game.save();
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (typeof NotificationSystem !== 'undefined' && NotificationSystem.panel) {
            NotificationSystem.panel('🎯 ' + (lang === 'en'
                ? `${n} pigeon(s) finished training — ready to fly for Porta.`
                : `${n} holub(ů) dokončilo výcvik — připraveni létat pro Portu.`), 'info');
        }
    },

    // Most mezi Trhem (generický nákup do inventáře) a bespoke Columbarium
    // stavem — koupené holoubě jde do stejného squabPool jako z hnízdění,
    // takže projde stejným "Do hejna" krokem (stane se holubem).
    placePurchasedSquabColumbarium: function (qty) {
        this._ensureAnimals();
        const c = GameState.columbarium;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const have = GameState.inventory['pigeon_squab_live'] || 0;
        const n = Math.max(0, Math.min(qty || have, have));
        if (n <= 0) return;
        GameState.inventory['pigeon_squab_live'] -= n;
        c.squabPool = (c.squabPool || 0) + n;
        Game.save();
        this.renderFarmyard();
        UI.notify('🐣 ' + (lang === 'en' ? `+${n} squab(s) added to the pool.` : `+${n} holoubě do zásoby.`));
    },

    // ── Animal pen actions (delegated by GardenSystem stubs) ─────────────
    buildAnimalPen: function (pen) {
        this._ensureAnimals();
        const cfg = this.ANIMAL_CFG[pen];
        if (!cfg || GameState[pen].built) return;
        if (!this._animalCanBuild(cfg.build)) { if (typeof UI !== 'undefined') UI.notify(t('dvur.notEnough'), true); return; }
        Object.entries(cfg.build).forEach(([id, n]) => { GameState.inventory[id] -= n; });
        GameState[pen].built = true;
        if (typeof UI !== 'undefined') UI.notify('🏗️ ' + t('dvur.built_' + pen));
        if (typeof Game !== 'undefined') Game.save();
        this.renderFarmyard();
    },

    // Sex ze suffixu itemId: rabbit_m→m, rabbit_f→f, jinak default
    _sexFromItem: function (itemId, pen) {
        if (itemId && itemId.endsWith('_m')) return 'm';
        if (itemId && itemId.endsWith('_f')) return 'f';
        // krava-bug-fix (7.8.2026): 'byk' nemá _m/_f suffix, dřív spadal
        // na obecný default 'f' — býk se pak zobrazoval jako samice.
        if (itemId === 'byk' || itemId === 'vul') return 'm';
        if (pen === 'stable') return 'f';  // klisna default
        return 'f';
    },

    placeAnimal: function (pen, itemId) {
        this._ensureAnimals();
        const cfg = this.ANIMAL_CFG[pen];
        const st = GameState[pen];
        if (!cfg || !st.built) return;
        if (st.animals.length >= cfg.cap) { if (typeof UI !== 'undefined') UI.notify(t('dvur.penFull'), true); return; }
        // itemId může být string nebo přijít z parametru (pohlavní varianty)
        const useItemId = itemId || (Array.isArray(cfg.itemId) ? cfg.itemId[0] : cfg.itemId);
        if ((GameState.inventory[useItemId] || 0) < 1) { if (typeof UI !== 'undefined') UI.notify(t('dvur.noAnimal'), true); return; }
        GameState.inventory[useItemId] -= 1;
        const sex = this._sexFromItem(useItemId, pen);
        const a = { sex, mood: 80, mature: true, bornAt: Date.now(), lastCleaned: 0 };
        // Skot (cowbyre) — tři typy ve stejném chlévě, rozliš podle itemId (krava-mrd, 26.7.2026)
        if (pen === 'cowbyre') {
            // bull-ox-breeding-mrd (29.11.2026): 'tele_m' / 'tele_f' → typ 'tele', pohlaví ze suffixu (_sexFromItem)
            a.type = (useItemId === 'tele_m' || useItemId === 'tele_f') ? 'tele' : useItemId;   // 'tele' | 'cow' | 'byk'
            if (a.type === 'tele') { a.mature = false; a.placedAt = Date.now(); }
        }
        // historicky-podklad-mrd (9.8.2026): sele → dospělé prase, 180-240
        // dní (6-8 měsíců), vážené k nižšímu konci (pow 1.6 stáhne náhodu
        // k nule). Dřív tu chybělo a.placedAt úplně (bug, viz _pigMature).
        if (pen === 'pigsty') {
            a.mature = false;
            a.placedAt = Date.now();
            a.growTargetMs = 180 * 86400000 + Math.floor(Math.pow(Math.random(), 1.6) * 60 * 86400000);
        }
        if (pen === 'goatpen') a.lastMilk = Date.now();
        st.animals.push(a);
        if (typeof UI !== 'undefined') UI.notify(t('dvur.placed_' + pen));
        if (typeof Game !== 'undefined') Game.save();
        this.renderFarmyard();
    },

    _rabbitBreedCheck: function () {
        const st = GameState.rabbitry, cfg = this.ANIMAL_CFG.rabbitry;
        if (!st || !st.built || !st.animals.length) return;
        if (this._penHungry('rabbitry')) { st.lastBreed = Date.now(); return; }
        const males = st.animals.filter(a => a.sex === 'm');
        const females = st.animals.filter(a => a.sex === 'f' && a.mature);
        if (!males.length || !females.length || st.animals.length >= cfg.cap) return;
        const now = Date.now();
        if (!st.lastBreed) { st.lastBreed = now; return; }
        let births = 0;
        while (now - st.lastBreed >= cfg.breedMs && st.animals.length < cfg.cap) {
            st.lastBreed += cfg.breedMs;
            if (Math.random() < 0.6) {
                const sex = Math.random() < 0.5 ? 'm' : 'f';
                st.animals.push({ sex, mood: 80, mature: false, bornAt: now, lastCleaned: 0 });
                births++;
            }
        }
        if (now - st.lastBreed >= cfg.breedMs) st.lastBreed = now;
        if (births) {
            if (typeof UI !== 'undefined') UI.notify('🐇 ' + t('dvur.rabbitBorn'));
            if (typeof Game !== 'undefined' && Game.addKronikaEntry) Game.addKronikaEntry('event', '🐇 V králíkárně přibylo mládě.', '🐇 A kit was born in the rabbit hutch.', '🐇 Cuniculus natus est.');
            if (typeof Game !== 'undefined') Game.save();
        }
    },

    slaughterRabbit: function () {
        const st = GameState.rabbitry;
        if (!st || !st.built || !st.animals.length) return;
        st.animals.pop();
        GameState.inventory['rabbit_meat'] = (GameState.inventory['rabbit_meat'] || 0) + 1;
        GameState.inventory['rabbit_pelt'] = (GameState.inventory['rabbit_pelt'] || 0) + 1;
        // vigor-audit-mrd (7.8.2026): chybelo, jedina porazka bez fatigue
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        if (typeof UI !== 'undefined') UI.notify('🍖 ' + t('dvur.rabbitSlaughtered'));
        if (typeof Game !== 'undefined') Game.save();
        this.renderFarmyard();
    },

    collectGoatMilk: function () {
        const st = GameState.goatpen, cfg = this.ANIMAL_CFG.goatpen;
        if (!st || !st.built) return;
        if (this._penHungry('goatpen') || this._isStarved('goatpen')) { if (typeof UI !== 'undefined') UI.notify(t('dvur.goatsHungry'), true); return; }
        const now = Date.now();
        const moodMult = this.MOOD_MULT(this.getMood('goatpen'));
        let milk = 0;
        st.animals.forEach(a => {
            this._ensureAnimalFields(a);
            if (now - (a.lastMilk || a.bornAt) >= cfg.milkMs) {
                if (Math.random() < moodMult) { milk++; }
                a.lastMilk = now;
                if (Math.random() < 0.05) GameState.inventory['goat_hide'] = (GameState.inventory['goat_hide'] || 0) + 1;
            }
        });
        if (milk) {
            GameState.inventory['goat_milk'] = (GameState.inventory['goat_milk'] || 0) + milk;
            if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
            if (typeof UI !== 'undefined') UI.notify('🥛 ' + t('dvur.goatMilked').replace('{n}', milk));
            if (typeof Game !== 'undefined') Game.save();
            this.renderFarmyard();
        } else {
            if (typeof UI !== 'undefined') UI.notify(t('dvur.goatNotReady'), true);
        }
    },

    collectCowMilk: function () {
        const st = GameState.cowbyre, cfg = this.ANIMAL_CFG.cowbyre;
        if (!st || !st.built) return;
        if (this._penHungry('cowbyre') || this._isStarved('cowbyre')) { if (typeof UI !== 'undefined') UI.notify(t('dvur.cowsHungry'), true); return; }
        const now = Date.now();
        const moodMult = this.MOOD_MULT(this.getMood('cowbyre'));
        let milk = 0;
        st.animals.forEach(a => {
            this._ensureAnimalFields(a);
            if (a.type === 'byk' || a.type === 'tele' || a.type === 'vul') return;  // býk/tele/vůl nedojí (krava-mrd; vůl viz polnosti-iii-vozovy-park-mrd)
            if (now - (a.lastMilk || a.bornAt) >= cfg.milkMs) {
                if (Math.random() < moodMult) { milk += 4 + Math.floor(Math.random() * 3); } // 4-6
                a.lastMilk = now;
            }
        });
        if (milk) {
            GameState.inventory['cow_milk'] = (GameState.inventory['cow_milk'] || 0) + milk;
            if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
            if (typeof UI !== 'undefined') UI.notify('🥛 ' + t('dvur.cowMilked').replace('{n}', milk));
            if (typeof Game !== 'undefined') Game.save();
            this.renderFarmyard();
        } else {
            if (typeof UI !== 'undefined') UI.notify(t('dvur.cowNotReady'), true);
        }
    },

    // Pig feed: 1 portion per pig per feeding. Anything in the order list covers one portion,
    // taken in this order (kitchen waste first, hay last). An acorn also shortens growth (see
    // applyAcornBoost). Approved design: no herd-count model, an acorn simply replaces a portion.
    PIG_FEED_ORDER: ['scraps', 'beechnut', 'acorn', 'hay'],

    // Plan for `need` portions from `order` (default PIG_FEED_ORDER): { items: {id: qty}, have, short }.
    pigFeedPlan: function (need, order) {
        order = order || this.PIG_FEED_ORDER;
        let left = need, have = 0;
        const items = {};
        order.forEach(function (id) {
            const q = GameState.inventory[id] || 0;
            have += q;
            const take = Math.min(q, left);
            if (take > 0) { items[id] = take; left -= take; }
        });
        return { items: items, have: have, short: left > 0 };
    },

    // Shift growth of immature pigs by acornBoostMs per acorn eaten (round-robin over immature pigs).
    applyAcornBoost: function (n) {
        const st = GameState.pigsty, cfg = this.ANIMAL_CFG.pigsty;
        if (!st || !st.animals) return;
        const young = st.animals.filter(a => !this._pigMature(a));
        for (let i = 0; i < n && young.length; i++) {
            const a = young[i % young.length];
            a.placedAt = (a.placedAt || a.bornAt || Date.now()) - cfg.acornBoostMs;
        }
    },

    // Takes `need` portions from the inventory (see pigFeedPlan) and applies the acorn growth boost.
    // Returns a label of the used items ("scraps+acorn") or null when there is not enough feed.
    consumePigFeed: function (need, order) {
        const plan = this.pigFeedPlan(need, order);
        if (plan.short) return null;
        Object.keys(plan.items).forEach(function (id) { Game.removeItem(id, plan.items[id]); });
        if (plan.items.acorn) this.applyAcornBoost(plan.items.acorn);
        return Object.keys(plan.items).join('+');
    },

    feedAcorn: function (idx) {
        const st = GameState.pigsty, cfg = this.ANIMAL_CFG.pigsty;
        const a = st.animals[idx];
        if (!a) return;
        if ((GameState.inventory['acorn'] || 0) < 1) { if (typeof UI !== 'undefined') UI.notify(t('dvur.noAcorn'), true); return; }
        GameState.inventory['acorn'] -= 1;
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        a.placedAt = (a.placedAt || a.bornAt || Date.now()) - cfg.acornBoostMs;
        if (typeof UI !== 'undefined') UI.notify('🌰 ' + t('dvur.acornFed'));
        if (typeof Game !== 'undefined') Game.save();
        this.renderFarmyard();
    },

    slaughterPig: function (idx) {
        const st = GameState.pigsty;
        const a = st.animals[idx];
        if (!a || !this._pigMature(a)) return;
        st.animals.splice(idx, 1);
        const inv = GameState.inventory;
        // udirna-mrd (7.8.2026): pork nahrazuje generické 'meat' (dřív se
        // míchalo s divokým masem z lovu). cured_meat už není zdarma —
        // musí se nasolit a udit (subtab Vaření).
        inv['pork'] = (inv['pork'] || 0) + 4;
        inv['lard'] = (inv['lard'] || 0) + 3;
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(1.0);
        if (typeof UI !== 'undefined') UI.notify('🔪 ' + t('dvur.pigSlaughtered'));
        if (typeof Game !== 'undefined' && Game.addKronikaEntry) Game.addKronikaEntry('important', '🐖 Zabijačka! Klášterní spižírna se naplnila vepřovým masem a sádlem.', '🐖 Pig slaughter! The monastery larder filled with pork and lard.', '🐖 Porcus mactatus est.');
        HouseVoices.deed('slaughter');
        if (typeof Game !== 'undefined') Game.save();
        this.renderFarmyard();
    },

    slaughterCow: function (idx) {
        const st = GameState.cowbyre;
        // krava-mrd (26.7.2026): chlév teď drží i tele/býka — cílit jen na krávu,
        // ne slepě na poslední index (nezabít omylem plemenného býka)
        if (idx === undefined || (st.animals[idx] && st.animals[idx].type && st.animals[idx].type !== 'cow')) {
            idx = -1;
            for (let i = st.animals.length - 1; i >= 0; i--) {
                if (!st.animals[i].type || st.animals[i].type === 'cow') { idx = i; break; }
            }
        }
        const a = st.animals[idx];
        if (!a) { if (typeof UI !== 'undefined') UI.notify(t('farmyard.needMatureCow') || 'Žádná dospělá kráva k porážce.', true); return; }
        st.animals.splice(idx, 1);
        const inv = GameState.inventory;
        // udirna-mrd (7.8.2026): cured_beef už není zdarma — musí se
        // nasolit a udit (subtab Vaření), stejně jako vepřové.
        inv['beef'] = (inv['beef'] || 0) + 5;
        inv['raw_hide'] = (inv['raw_hide'] || 0) + 2;
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(1.0);
        if (typeof UI !== 'undefined') UI.notify('🔪 ' + t('dvur.cowSlaughtered'));
        if (typeof Game !== 'undefined' && Game.addKronikaEntry) Game.addKronikaEntry('important', '🐄 Zabijačka! Klášterní spižírna se naplnila hovězím masem.', '🐄 Cattle slaughter! The monastery larder filled with beef.', '🐄 Bos mactatus est.');
        HouseVoices.deed('slaughter');
        if (typeof Game !== 'undefined') Game.save();
        this.renderFarmyard();
    },

    // krava-bug-fix (7.8.2026): samostatná porážka býka, s potvrzovacím
    // modalem — je to plemenné zvíře, nechceme omylem přijít o něj.
    slaughterBull: function () {
        const st = GameState.cowbyre;
        const idx = st.animals.findIndex(a => a.type === 'byk');
        if (idx === -1) { if (typeof UI !== 'undefined') UI.notify(t('farmyard.noBullToSlaughter') || 'Žádný býk k porážce.', true); return; }
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const bullCount = st.animals.filter(b => b.type === 'byk').length;   // bull-ox-breeding-mrd (29.11.2026): víc býků je teď možné
        if (typeof NotificationSystem !== 'undefined' && NotificationSystem.modal) {
            NotificationSystem.modal({
                icon: '🐂',
                title: lang === 'en' ? 'Slaughter the bull?' : 'Porazit býka?',
                text: bullCount > 1
                    ? t('farmyard.slaughterSurplusBull')
                    : (lang === 'en' ? 'This is your breeding bull. Slaughtering it will end any breeding plans until you get another.' : 'Tohle je tvůj plemenný býk. Porážkou skončí možnost plemenitby, dokud nepořídíš dalšího.'),
                choices: [
                    { label: lang === 'en' ? 'Slaughter' : 'Porazit', type: 'primary', effect: function () { FarmyardSystem._confirmSlaughterBull(); } },
                    { label: lang === 'en' ? 'Cancel' : 'Zrušit', type: 'default', effect: function () { } },
                ],
            });
        } else {
            this._confirmSlaughterBull();
        }
    },

    _confirmSlaughterBull: function () {
        const st = GameState.cowbyre;
        const idx = st.animals.findIndex(a => a.type === 'byk');
        if (idx === -1) return;
        st.animals.splice(idx, 1);
        const inv = GameState.inventory;
        inv['beef'] = (inv['beef'] || 0) + 5;
        inv['raw_hide'] = (inv['raw_hide'] || 0) + 2;
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(1.0);
        if (typeof UI !== 'undefined') UI.notify('🔪 ' + (t('farmyard.bullSlaughtered') || 'Býk poražen.'));
        if (typeof Game !== 'undefined' && Game.addKronikaEntry) Game.addKronikaEntry('important', '🐂 Plemenný býk poražen.', '🐂 The breeding bull was slaughtered.', '🐂 Taurus mactatus est.');
        HouseVoices.deed('slaughter');
        if (typeof Game !== 'undefined') Game.save();
        this.renderFarmyard();
    },

    // krava-bug-fix (7.8.2026): porážka telete — dřív vůbec nešlo, jediná
    // možnost úklidu chlévu byla nechat dorůst. Sváteční maso + jemnější kůže.
    slaughterTele: function () {
        const st = GameState.cowbyre;
        const idx = st.animals.findIndex(a => a.type === 'tele');
        if (idx === -1) { if (typeof UI !== 'undefined') UI.notify(t('farmyard.noCalfToSlaughter') || 'Žádné tele k porážce.', true); return; }
        st.animals.splice(idx, 1);
        const inv = GameState.inventory;
        inv['veal'] = (inv['veal'] || 0) + 2;
        inv['calf_hide'] = (inv['calf_hide'] || 0) + 1;
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(1.0);
        if (typeof UI !== 'undefined') UI.notify('🔪 ' + (t('farmyard.calfSlaughtered') || 'Tele poraženo. +2 Telecí, +1 Telecí kůže.'));
        if (typeof Game !== 'undefined' && Game.addKronikaEntry) Game.addKronikaEntry('important', '🐮 Tele poraženo — sváteční telecí na stůl.', '🐮 A calf was slaughtered — festive veal for the table.', '🐮 Vitulus mactatus est.');
        HouseVoices.deed('slaughter');
        if (typeof Game !== 'undefined') Game.save();
        this.renderFarmyard();
    },

    // bull-ox-breeding-mrd (29.11.2026): kastrace samčího telete — hráč rozhoduje, zda z něj bude vůl
    // (tažné zvíře, Vozový park) místo býka. Jen dokud je tele nedospělé.
    castrateCalf: function (idx) {
        const st = GameState.cowbyre;
        const a = st && st.animals && st.animals[idx];
        if (!a || a.type !== 'tele' || a.sex !== 'm' || a.mature !== false || a.castrated) return;
        a.castrated = true;
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        if (typeof UI !== 'undefined') UI.notify('✂️ ' + t('farmyard.calfCastrated'));
        if (typeof Game !== 'undefined') Game.save();
        this.renderFarmyard();
    },

    // polnosti-iii-vozovy-park-mrd.md v0.1 (18.9.2026): porážka vola —
    // mirror slaughterTele (bez modalu, na rozdíl od slaughterBull není
    // co ztratit plemenně, vůl je kastrát). Dává víc masa/kůže než tele,
    // míň než dospělý plemenný býk (nikdy nebyl vykrmovaný na maso).
    slaughterOx: function () {
        const st = GameState.cowbyre;
        const idx = st.animals.findIndex(a => a.type === 'vul' && !HaulageSystem.isReserved(a)); // an ox on a journey stays
        if (idx === -1) { if (typeof UI !== 'undefined') UI.notify(t('farmyard.noOxToSlaughter') || 'Žádný vůl k porážce.', true); return; }
        st.animals.splice(idx, 1);
        const inv = GameState.inventory;
        inv['beef'] = (inv['beef'] || 0) + 4;
        inv['raw_hide'] = (inv['raw_hide'] || 0) + 2;
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(1.0);
        if (typeof UI !== 'undefined') UI.notify('🔪 ' + (t('farmyard.oxSlaughtered') || 'Vůl poražen.'));
        if (typeof Game !== 'undefined' && Game.addKronikaEntry) Game.addKronikaEntry('important', '🐂 Vůl poražen.', '🐂 An ox was slaughtered.', '🐂 Bos mactatus est.');
        HouseVoices.deed('slaughter');
        if (typeof Game !== 'undefined') Game.save();
        this.renderFarmyard();
    },

    // krava-bug-fix (7.8.2026): staré legacy zvíře bez a.type pole vůbec
    // (z doby před krava-mrd refaktorem) — slaughterCow() ho už uměl brát
    // jako krávu (fallback !a.type), ale UI to nezobrazovalo ani nepočítalo
    // do "má co porazit" — teď obojí sedí.
    _hasLegacyCow: function (st) {
        return st.animals.some(a => !a.type);
    },

    // ── Render animal pen (generic) ───────────────────────────────────────
    renderAnimalPen: function (pen) {
        this._ensureAnimals();
        const cfg = this.ANIMAL_CFG[pen];
        if (!cfg) return '';
        const st = GameState[pen];
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const icons = { rabbitry: '🐇', goatpen: '🐐', pigsty: '🐖', cowbyre: '🐄' };
        let h = `<div style="padding:16px; background:rgba(197,160,89,0.06); border-radius:10px; border-left:4px solid var(--accent-gold);">`;
        h += `<h3 style="margin:0 0 12px 0; font-size:1rem;">${icons[pen] || '🐾'} ${t('dvur.title_' + pen)}</h3>`;

        if (!st.built) {
            h += `<p style="font-size:0.82rem; opacity:0.7; margin-bottom:10px;">${t('dvur.buildDesc_' + pen)}</p>`;
            h += `<div style="font-size:0.8rem; opacity:0.7; font-style:italic;">🏗️ ${t('dvur.buildInCellarium')}</div>`;
            h += `</div>`;
            return h;
        }

        if (pen === 'rabbitry') this._rabbitBreedCheck();

        h += `<div style="font-size:0.82rem; margin-bottom:10px;">${t('dvur.occupancy')}: <strong>${st.animals.length} / ${cfg.cap}</strong></div>`;

        if (pen === 'rabbitry' && st.built) {
            const fedAgoR = st.lastFedAt ? Math.floor((Date.now() - st.lastFedAt) / 3600000) : null;
            const fedTxtR = fedAgoR === null ? (lang === 'en' ? 'Never' : 'Nikdy') : fedAgoR < 1 ? (lang === 'en' ? '< 1h ago' : 'před < 1h') : (lang === 'en' ? '~' + fedAgoR + 'h ago' : 'před ~' + fedAgoR + 'h');
            h += `<div style="font-size:0.82rem; margin-bottom:8px;">🌿 ${lang === 'en' ? 'Last fed' : 'Krmeno'}: <strong>${fedTxtR}</strong></div>`;
        }

        if (this._penHungry(pen) || this._isStarved(pen)) {
            h += `<div style="font-size:0.78rem; color:#c0392b; margin-bottom:8px;">⚠️ ${t('dvur.penHungry')}</div>`;
        }

        // historicky-podklad-mrd (9.8.2026): seno-krmení pro goatpen/
        // cowbyre/pigsty/stable — v teplé sezóně se zvěř pase sama zdarma
        // (sezónní gating přijde samostatně), tohle je jen samotné Feed
        // tlačítko + funkce, co dřív chyběly úplně (viz feedPen).
        if (['goatpen', 'cowbyre', 'pigsty', 'stable'].includes(pen) && st.animals.length > 0) {
            const fedAgoP = st.lastFedAt ? Math.floor((Date.now() - st.lastFedAt) / 3600000) : null;
            const fedTxtP = fedAgoP === null ? (lang === 'en' ? 'Never' : 'Nikdy') : fedAgoP < 1 ? (lang === 'en' ? '< 1h ago' : 'před < 1h') : (lang === 'en' ? '~' + fedAgoP + 'h ago' : 'před ~' + fedAgoP + 'h');
            const hayNeeded = st.animals.length;
            const feedHaveP = pen === 'pigsty' ? this.pigFeedPlan(hayNeeded).have : (GameState.inventory['hay'] || 0);
            const canFeedP = feedHaveP >= hayNeeded && this.getHunger(pen) < 90;
            h += `<div style="font-size:0.82rem; margin-bottom:6px;">🌾 ${lang === 'en' ? 'Last fed' : 'Krmeno'}: <strong>${fedTxtP}</strong></div>`;
            h += '<button class="craft-btn" style="margin-bottom:10px;" onclick="FarmyardSystem.feedPen(\'' + pen + '\')" ' + (canFeedP ? '' : 'disabled') + '>🌾 ' + t('farmyard.feed') + ' (' + (lang === 'en' ? 'have' : 'máš') + ' ' + feedHaveP + '/' + hayNeeded + ')</button>';
        }

        if (Array.isArray(cfg.itemId)) {
            // Pohlavní varianty — zobrazit tlačítko pro každý itemId
            let anyAvail = false;
            h += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">';
            cfg.itemId.forEach(function (iid) {
                var haveI = GameState.inventory[iid] || 0;
                var nm = typeof iName === 'function' ? iName(iid) : iid;
                var canAdd = haveI > 0 && st.animals.length < cfg.cap;
                if (haveI > 0) anyAvail = true;
                h += '<button class="craft-btn" style="margin-bottom:4px;" onclick="FarmyardSystem.placeAnimal(\'' + pen + '\',\'' + iid + '\')" ' + (canAdd ? '' : 'disabled') + '>➕ ' + nm + ' (' + (typeof t === 'function' ? t('dvur.have') : 'máš') + ': ' + haveI + ')</button>';
            });
            h += '</div>';
            if (!anyAvail && st.animals.length < cfg.cap) h += '<div style="font-size:0.74rem;opacity:0.6;font-style:italic;margin-bottom:10px;">' + t('dvur.buyAtMarket') + '</div>';
        } else {
            var haveItem = GameState.inventory[cfg.itemId] || 0;
            h += '<button class="craft-btn" style="margin-bottom:10px;" onclick="FarmyardSystem.placeAnimal(\'' + pen + '\')" ' + (haveItem > 0 && st.animals.length < cfg.cap ? '' : 'disabled') + '>➕ ' + t('dvur.place_' + pen) + ' (' + t('dvur.have') + ': ' + haveItem + ')</button>';
            if (haveItem === 0 && st.animals.length < cfg.cap) h += '<div style="font-size:0.74rem;opacity:0.6;font-style:italic;margin-bottom:10px;">' + t('dvur.buyAtMarket') + '</div>';
        }

        // Animals list with mood
        if (st.animals.length && pen !== 'stable' && pen !== 'pigsty') {
            const isV2Mood = this.MOOD_V2_PENS.includes(pen);
            const penMood = isV2Mood ? this.getMood(pen) : null;
            h += `<div style="display:flex; flex-direction:column; gap:6px; margin-bottom:10px;">`;
            st.animals.forEach((a, i) => {
                this._ensureAnimalFields(a);
                const moodVal = isV2Mood ? penMood : a.mood;
                const mIcon = this.MOOD_ICON(moodVal);
                const sexLabel = a.sex === 'm' ? (lang === 'en' ? '♂ male' : '♂ samec') : a.sex === 'f' ? (lang === 'en' ? '♀ female' : '♀ samice') : '';
                const isKid = a.mature === false;
                // krava-bug-fix (7.8.2026): jasný popisek typ+věk+stav, jen
                // tam kde a.type existuje (dnes cowbyre) — ostatní chlévy beze změny.
                let typeInfo = '';
                if (a.type) {
                    const typeName = (typeof iName === 'function') ? iName(a.type) : a.type;
                    const ageDays = Math.floor((Date.now() - (a.bornAt || a.placedAt || Date.now())) / 86400000);
                    const ageStr = lang === 'en' ? `${ageDays}d old` : `${ageDays} dní`;
                    const matureStr = a.mature === false
                        ? (lang === 'en' ? 'immature' : 'nedospělé')
                        : (lang === 'en' ? 'mature' : 'dospělé');
                    typeInfo = `<strong>${typeName}</strong> <span style="opacity:0.6;">(${ageStr}, ${matureStr})</span>`;
                } else if (pen === 'cowbyre') {
                    // krava-bug-fix (7.8.2026): legacy zvíře z doby před
                    // refaktorem (žádné a.type pole) — slaughterCow() ho bere
                    // jako krávu, tak to i UI teď jasně řekne.
                    typeInfo = `<strong>${(typeof iName === 'function') ? iName('cow') : 'Kráva'}</strong> <span style="opacity:0.6;">(${lang === 'en' ? 'legacy record' : 'starší záznam'})</span>`;
                }
                h += `<div style="padding:5px 8px; background:rgba(0,0,0,0.04); border-radius:5px; display:flex; align-items:center; gap:8px; font-size:0.78rem; flex-wrap:wrap;">
                    <span>${icons[pen] || '🐾'}${isKid ? '🐣' : ''}</span>
                    ${typeInfo}
                    <span style="opacity:0.7;">${sexLabel}</span>
                    <span>${mIcon} ${moodVal}/100</span>${HaulageSystem.animalTag(a)}
                </div>`;
            });
            h += `</div>`;
        }

        // ── Actions per pen ──────────────────────────────────────────────
        var _selfAct = this;
        if (pen === 'rabbitry' && st.animals.length) {
            var malesR = st.animals.filter(function (a) { return a.sex === 'm' && a.mature !== false; }).length;
            var femalesR = st.animals.filter(function (a) { return a.sex === 'f' && a.mature !== false; }).length;
            var kidsR = st.animals.filter(function (a) { return a.mature === false; }).length;
            h += '<div style="font-size:0.8rem;margin-bottom:8px;">♂ ' + malesR + ' · ♀ ' + femalesR + (kidsR ? ' · 🐣 ' + kidsR : '') + '</div>';
            if (malesR >= 1 && femalesR >= 1 && st.animals.length < cfg.cap && !this._penHungry('rabbitry')) {
                h += '<div style="font-size:0.78rem;opacity:0.7;margin-bottom:8px;">💕 ' + t('dvur.breeding') + '</div>';
            }
            var matureRabs = st.animals.filter(function (a) { return a.mature !== false; }).length;
            var canCleanR = Date.now() - (st.lastCleanMs || 0) >= 86400000;
            var cleanQR = Math.max(1, Math.ceil(st.animals.length / 3));
            var waterNeededR = st.animals.length;
            var canFeedR = this.getHunger('rabbitry') < 90;
            h += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">';
            h += '<button class="craft-btn" onclick="FarmyardSystem.feedRabbitry()" ' + (canFeedR ? '' : 'disabled') + ' style="background:#4a7c59;">🌿 ' + t('farmyard.feed') + '<br><span style="font-size:0.68rem;">' + this._feedWaterHint(waterNeededR, lang) + '</span></button>';
            h += '<button class="craft-btn" onclick="FarmyardSystem.slaughterRabbit()" ' + (matureRabs > 0 ? '' : 'disabled') + '>🔪 ' + t('dvur.slaughterRabbit') + '</button>';
            h += '<button class="craft-btn" onclick="FarmyardSystem.cleanPen(\'rabbitry\')" style="background:rgba(90,154,90,0.85);">' + (canCleanR ? '🧹 ' + t('farmyard.clean') + ' (💩 +' + cleanQR + ')' : '🧹 ' + t('farmyard.cleanTomorrow')) + '</button>';
            h += '</div>';
        }

        if (pen === 'goatpen' && st.animals.length) {
            var now2 = Date.now();
            var moodGAvg = this.getMood('goatpen');
            var moodGMul = this.MOOD_MULT(moodGAvg);
            var _billyActive = this.loanMaleActive('billy_goat');
            var _billyH = _billyActive ? this.loanMaleRemainingH() : 0;
            var readyG = st.animals.filter(function (a) { return a.mature !== false && now2 - (a.lastMilk || a.bornAt) >= cfg.milkMs; }).length;
            var milkYieldG = Math.floor(readyG * moodGMul);
            h += '<div style="font-size:0.8rem;margin-bottom:8px;">🐐 ' + this.MOOD_ICON(moodGAvg) + ' ' + moodGAvg + '/100 · 🐐♂ <strong style="color:' + (_billyActive ? '#5a9a5a' : '#c0392b') + ';">' + (_billyActive ? '✓ ' + _billyH + 'h' : (lang === 'en' ? 'No loan' : 'Výpůjčka')) + '</strong></div>';
            var canCleanG = Date.now() - (st.lastCleanMs || 0) >= 86400000;
            var cleanQG = Math.max(1, Math.ceil(st.animals.length / 2));
            h += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">';
            h += '<button class="craft-btn" onclick="FarmyardSystem.collectGoatMilk()" ' + (readyG ? '' : 'disabled') + '>🥛 ' + t('dvur.milkGoats') + ' (' + readyG + ' → ' + milkYieldG + ')</button>';
            h += '<button class="craft-btn" onclick="FarmyardSystem.cleanPen(\'goatpen\')" style="background:rgba(90,154,90,0.85);">' + (canCleanG ? '🧹 ' + t('farmyard.clean') + ' (💩 +' + cleanQG + ')' : '🧹 ' + t('farmyard.cleanTomorrow')) + '</button>';
            h += '</div>';
            // Plemenitba — mirror prasečího/kravího bloku (goat-mrd)
            var hasDoe = st.animals.some(function (a) { return a.mature !== false; });
            h += '<div style="margin-top:6px; padding:10px; background:rgba(0,0,0,0.06); border-radius:8px;">';
            h += '<strong style="font-size:0.85rem;">🐐 ' + (t('farmyard.goatBreeding') || 'Plemenitba') + '</strong><br>';
            if (!st.breeding) {
                var canBreedG = hasDoe && _billyActive;
                var breedLabelG = !hasDoe ? (t('farmyard.needDoe') || 'Potřebuješ dospělou kozu.') : !_billyActive ? (t('farmyard.needBilly') || 'Potřebuješ kozla (Forum Pecuarium).') : (t('farmyard.goatStartBreeding') || 'Zahájit odchov');
                h += '<button class="craft-btn" onclick="FarmyardSystem.startGoatBreeding()" ' + (canBreedG ? '' : 'disabled') + ' style="margin-top:6px;font-size:0.78rem;">' + breedLabelG + '</button>';
            } else if (st.breeding.state === 'gestating') {
                var leftG = Math.max(0, Math.ceil((st.breeding.bornAt - now2) / 3600000));
                h += '<p class="text-sm" style="margin:6px 0;">🤰 ' + (t('farmyard.goatGestating') || 'Březí') + ' — ' + leftG + 'h</p>';
            }
            h += '</div>';
        }

        if (pen === 'cowbyre' && st.animals.length) {
            var now3 = Date.now();
            var moodCAvg = this.getMood('cowbyre');
            var readyC = st.animals.filter(function (a) { return a.mature !== false && a.type !== 'byk' && a.type !== 'vul' && now3 - (a.lastMilk || a.bornAt) >= cfg.milkMs; }).length;
            h += '<div style="font-size:0.8rem;margin-bottom:8px;opacity:0.75;font-style:italic;">🐄 ' + (lang === 'en' ? 'Byre average mood' : 'Průměrná nálada chlévu') + ': ' + this.MOOD_ICON(moodCAvg) + ' ' + moodCAvg + '/100</div>';
            var canCleanC = Date.now() - (st.lastCleanMs || 0) >= 86400000;
            var cleanQC = Math.max(1, Math.ceil(st.animals.length / 2));
            // Tele — přehled dorůstání (krava-mrd, 26.7.2026), mirror pigsty %
            var _selfCB = this;
            st.animals.forEach(function (a, ci) {
                if (a.type !== 'tele') return;
                var pctT = Math.min(100, Math.round((Date.now() - (a.placedAt || a.bornAt)) / _selfCB.ANIMAL_CFG.cowbyre.growMs * 100));
                var calfMale = a.sex === 'm';
                var calfFate = !calfMale ? t('farmyard.calfWillBeCow') : (a.castrated ? t('farmyard.calfWillBeOx') : t('farmyard.calfWillBeBull'));
                h += '<div style="padding:6px 10px;background:rgba(0,0,0,0.04);border-radius:6px;margin-bottom:6px;font-size:0.78rem;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">🐮 ' + (calfMale ? '♂ ' : '♀ ') + (t('dvur.calfGrowing') || 'Tele dorůstá') + ' — ' + pctT + '% · ' + calfFate;
                if (calfMale && !a.castrated) h += ' <button class="craft-btn" style="font-size:0.74rem;padding:2px 8px;" onclick="FarmyardSystem.castrateCalf(' + ci + ')">✂️ ' + t('farmyard.castrateCalf') + '</button>';
                h += '</div>';
            });
            h += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">';
            h += '<button class="craft-btn" onclick="FarmyardSystem.collectCowMilk()" ' + (readyC ? '' : 'disabled') + '>🥛 ' + t('dvur.milkCow') + ' (' + readyC + ')</button>';
            // krava-bug-fix (7.8.2026): dřív tlačítko vždy aktivní, i bez
            // dospělé krávy — klik nedělal nic, žádná zpětná vazba proč.
            // Zahrnuje i legacy zvíře bez a.type (starý save před refaktorem).
            var hasSlaughterableCow = st.animals.some(function (a) { return (a.type === 'cow' && a.mature !== false) || !a.type; });
            h += '<button class="craft-btn" onclick="FarmyardSystem.slaughterCow()" style="background:#8b4a3a;" ' + (hasSlaughterableCow ? '' : 'disabled') + '>🔪 ' + t('dvur.slaughterCow') + '</button>';
            var bullAnimal = st.animals.find(function (a) { return a.type === 'byk'; });
            if (bullAnimal) {
                h += '<button class="craft-btn" onclick="FarmyardSystem.slaughterBull()" style="background:#8b4a3a;">🔪 ' + (lang === 'en' ? 'Slaughter bull' : 'Porazit býka') + '</button>';
            }
            var teleAnimal = st.animals.find(function (a) { return a.type === 'tele'; });
            if (teleAnimal) {
                h += '<button class="craft-btn" onclick="FarmyardSystem.slaughterTele()" style="background:#8b4a3a;">🔪 ' + (lang === 'en' ? 'Slaughter calf' : 'Porazit tele') + '</button>';
            }
            // polnosti-iii-vozovy-park-mrd.md v0.1 (18.9.2026) — vůl: tažné
            // zvíře pro Vozový park (KolarnaManager, requiresOxen), mirror
            // slaughterBull tlačítka, bez plemenné komplikace (kastrát).
            var oxCount = st.animals.filter(function (a) { return a.type === 'vul' && !HaulageSystem.isReserved(a); }).length;
            if (oxCount > 0) {
                h += '<button class="craft-btn" onclick="FarmyardSystem.slaughterOx()" style="background:#8b4a3a;">🔪 ' + (lang === 'en' ? `Slaughter ox (${oxCount})` : `Porazit vola (${oxCount})`) + '</button>';
            }
            h += '<button class="craft-btn" onclick="FarmyardSystem.cleanPen(\'cowbyre\')" style="background:rgba(90,154,90,0.85);">' + (canCleanC ? '🧹 ' + t('farmyard.clean') + ' (💩 +' + cleanQC + ')' : '🧹 ' + t('farmyard.cleanTomorrow')) + '</button>';
            h += '</div>';
            // Plemenitba — mirror ovčího bloku
            var hasBull = this.hasBullAvailable();
            h += '<div style="margin-top:6px; padding:10px; background:rgba(0,0,0,0.06); border-radius:8px;">';
            h += '<strong style="font-size:0.85rem;">🐄 ' + (t('farmyard.cowBreeding') || 'Plemenitba') + '</strong><br>';
            if (!st.breeding) {
                var hasMatureCow = st.animals.some(function (a) { return a.type === 'cow' && a.mature !== false; });
                var hasRoomC = st.animals.length < cfg.cap;   // bull-ox-breeding-mrd (29.11.2026)
                var canBreedC = hasMatureCow && hasBull && hasRoomC;
                // krava-bug-fix (7.8.2026): dřív tlačítko u chybějící dospělé
                // krávy jen tiše zůstalo disabled bez důvodu — teď řekne proč,
                // mirror existujícího "Potřeba býka" vzoru.
                var breedLabelC = !hasBull ? (lang === 'en' ? 'Needs bull (buy or Forum Pecuarium)' : 'Potřeba býka (koupě nebo Forum Pecuarium)')
                    : !hasMatureCow ? (lang === 'en' ? 'Needs a mature cow (buy at market)' : 'Potřeba dospělé krávy (koupě na Trhu)')
                    : !hasRoomC ? t('farmyard.byreFullForBreeding')
                        : (t('farmyard.cowStartBreeding') || 'Zahájit plemenitbu');
                h += '<button class="craft-btn" onclick="FarmyardSystem.startCowBreeding()" ' + (canBreedC ? '' : 'disabled') + ' style="margin-top:6px;font-size:0.78rem;">' + breedLabelC + '</button>';
            } else if (st.breeding.state === 'gestating') {
                var leftC = Math.max(0, Math.ceil((st.breeding.bornAt - now3) / 3600000));
                h += '<p class="text-sm" style="margin:6px 0;">🤰 ' + (t('farmyard.cowGestating') || 'Březost') + ' — ' + leftC + 'h</p>';
            }
            h += '</div>';
        }

        if (pen === 'pigsty' && st.animals.length) {
            var _boarActive = this.loanMaleActive('boar');
            var _boarH = _boarActive ? this.loanMaleRemainingH() : 0;
            h += '<div style="font-size:0.8rem;margin-bottom:8px;">🐖♂ <strong style="color:' + (_boarActive ? '#5a9a5a' : '#c0392b') + ';">' + (_boarActive ? '✓ ' + _boarH + 'h' : (lang === 'en' ? 'No loan' : 'Výpůjčka')) + '</strong></div>';
            h += '<div style="display:flex;flex-direction:column;gap:6px;margin-bottom:8px;">';
            st.animals.forEach(function (a, i) {
                var mature = _selfAct._pigMature(a);
                var pct = Math.min(100, Math.round((Date.now() - (a.placedAt || a.bornAt || Date.now())) / (a.growTargetMs || _selfAct.ANIMAL_CFG.pigsty.growMs) * 100));
                h += '<div style="padding:8px 10px;background:rgba(0,0,0,0.04);border-radius:6px;display:flex;align-items:center;gap:8px;">';
                h += '<span style="font-size:1.2rem;">' + (mature ? '🐖' : '🐷') + '</span>';
                h += '<div style="flex:1;"><div style="font-size:0.78rem;">' + (mature ? t('dvur.pigMature') : t('dvur.pigGrowing') + ' ' + pct + '%') + '</div>';
                h += '<div style="height:5px;background:rgba(0,0,0,0.1);border-radius:3px;margin-top:3px;"><div style="height:100%;width:' + pct + '%;background:var(--accent-gold);border-radius:3px;"></div></div></div>';
                if (mature) {
                    h += '<button class="craft-btn" style="padding:4px 8px;font-size:0.72rem;" onclick="FarmyardSystem.slaughterPig(' + i + ')">🔪 ' + t('dvur.slaughterPig') + '</button>';
                } else {
                    h += '<button class="craft-btn" style="padding:4px 8px;font-size:0.72rem;" onclick="FarmyardSystem.feedAcorn(' + i + ')" ' + (GameState.inventory['acorn'] > 0 ? '' : 'disabled') + '>🌰 ' + t('dvur.feedAcorn') + '</button>';
                }
                h += '</div>';
            });
            h += '</div>';
            var canCleanP = Date.now() - (st.lastCleanMs || 0) >= 86400000;
            var cleanQP = Math.max(1, st.animals.length);
            h += '<button class="craft-btn" onclick="FarmyardSystem.cleanPen(\'pigsty\')" style="background:rgba(90,154,90,0.85);">' + (canCleanP ? '🧹 ' + t('farmyard.clean') + ' (💩 +' + cleanQP + ')' : '🧹 ' + t('farmyard.cleanTomorrow')) + '</button>';
            // Plemenitba — mirror kravího bloku (kanec-mrd, 2.8.2026)
            var hasSow = st.animals.some(function (a) { return _selfAct._pigMature(a); });
            var hasBoar = this.loanMaleActive('boar');
            h += '<div style="margin-top:6px; padding:10px; background:rgba(0,0,0,0.06); border-radius:8px;">';
            h += '<strong style="font-size:0.85rem;">🐖 ' + (t('farmyard.pigBreeding') || 'Plemenitba') + '</strong><br>';
            if (!st.breeding) {
                var canBreedP = hasSow && hasBoar;
                var breedLabelP = !hasSow ? (t('farmyard.needSow') || 'Potřebuješ dospělou prasnici.') : !hasBoar ? (t('farmyard.needBoar') || 'Potřebuješ kance (Forum Pecuarium).') : (t('farmyard.pigStartBreeding') || 'Zahájit odchov');
                h += '<button class="craft-btn" onclick="FarmyardSystem.startPigBreeding()" ' + (canBreedP ? '' : 'disabled') + ' style="margin-top:6px;font-size:0.78rem;">' + breedLabelP + '</button>';
            } else if (st.breeding.state === 'gestating') {
                var leftP = Math.max(0, Math.ceil((st.breeding.bornAt - Date.now()) / 3600000));
                h += '<p class="text-sm" style="margin:6px 0;">🤰 ' + (t('farmyard.pigGestating') || 'Prasnice březí') + ' — ' + leftP + 'h</p>';
            }
            h += '</div>';
        }

        if (pen === 'stable' && st.animals.length) {
            var stableMood = this.getMood('stable');
            h += '<div style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px;">';
            st.animals.forEach(function (a, idx) {
                _selfAct._ensureAnimalFields(a);
                var mi = _selfAct.MOOD_ICON(stableMood);
                var sx = a.sex === 'm' ? (lang === 'en' ? '♂ Stallion' : '♂ Hřebec') : (lang === 'en' ? '♀ Mare' : '♀ Klisna');
                var shod = a.shoeDurability > 0;
                var shoeLabel = shod ? ('🧲' + (a.shoePremium ? '✨' : '') + ' ' + a.shoeDurability + '/100') : ('🧲 ' + t('farmyard.unshod'));
                // kovarna-dilna-mrd.md v0.6 (30.8.2026) — když má hráč obě
                // sady (obyčejnou i prémiovou), nabídnout výběr dvěma
                // tlačítky místo jednoho. Jinak jedno tlačítko na to, co má.
                var hasStd = (GameState.inventory['sada_podkov'] || 0) > 0;
                var hasPrem = (GameState.inventory['sada_podkov_premium'] || 0) > 0;
                var shoeBtns;
                if (hasStd && hasPrem) {
                    shoeBtns = '<button class="craft-btn" style="font-size:0.66rem;padding:4px 6px;" onclick="FarmyardSystem.shoeHorse(' + idx + ',\'sada_podkov\')" title="' + t('farmyard.shoeHorse') + '">🧲</button>'
                        + '<button class="craft-btn" style="font-size:0.66rem;padding:4px 6px;" onclick="FarmyardSystem.shoeHorse(' + idx + ',\'sada_podkov_premium\')" title="' + t('farmyard.shoeHorse') + ' (premium)">🧲✨</button>';
                } else {
                    var onlyType = hasPrem ? 'sada_podkov_premium' : 'sada_podkov';
                    var canShoe = hasStd || hasPrem;
                    shoeBtns = '<button class="craft-btn" style="font-size:0.72rem;padding:4px 8px;" onclick="FarmyardSystem.shoeHorse(' + idx + ',\'' + onlyType + '\')" ' + (canShoe ? '' : 'disabled') + '>' + (hasPrem ? '🧲✨ ' : '') + t('farmyard.shoeHorse') + '</button>';
                }
                h += '<div style="padding:6px 10px;background:rgba(0,0,0,0.04);border-radius:6px;display:flex;align-items:center;gap:8px;font-size:0.8rem;"><span style="font-size:1.3rem;">🐎</span><div style="flex:1;"><strong>' + (a.name || sx) + '</strong> <span style="opacity:0.6;">' + mi + ' ' + stableMood + '/100</span> <span style="opacity:0.6;">' + shoeLabel + '</span>' + HaulageSystem.animalTag(a) + '</div>' + shoeBtns + '</div>';
            });
            h += '</div>';
            var hasMale = st.animals.some(function (a) { return a.sex === 'm'; });
            var hasFemale = st.animals.some(function (a) { return a.sex === 'f'; });
            if (hasMale && hasFemale) h += '<div style="font-size:0.78rem;color:#5a9a5a;margin-bottom:8px;">🐎 ' + (lang === 'en' ? 'Foal possible — breeding (v2)' : 'Hříbě možné — odchov (v2)') + '</div>';
            var canCleanS = Date.now() - (st.lastCleanMs || 0) >= 86400000;
            var cleanQS = Math.max(1, st.animals.length);
            h += '<button class="craft-btn" onclick="FarmyardSystem.cleanPen(\'stable\')" style="background:rgba(90,154,90,0.85);">' + (canCleanS ? '🧹 ' + t('farmyard.clean') + ' (💩 +' + cleanQS + ')' : '🧹 ' + t('farmyard.cleanTomorrow')) + '</button>';
        }

        h += '</div>';
        return h;
    },

    // ── Dvůr render (main) ────────────────────────────────────────────────
    _dvurTab: 'kurnik',

    DVUR_TABS: [
        { id: 'kurnik', icon: '🐔', tech: null },
        { id: 'kosar', icon: '🐑', tech: null },
        { id: 'kotce', icon: '🐇', tech: 'tech_cuniculi' },
        { id: 'chlevy', icon: '🏚️', tech: null },
        { id: 'mastal', icon: '🐎', tech: 'tech_stabulum' },
        { id: 'studna', icon: '🚰', tech: null },
        { id: 'columbarium', icon: '🕊️', tech: null, flag: 'columbarium_available' },
        { id: 'mice', icon: '🐭', tech: 'tech_de_animalibus' },
    ],

    switchDvurTab: function (tab) {
        this._dvurTab = tab;
        this.renderFarmyard();
        ViewMemory.mark('dvur', tab);
    },

    renderFarmyard: function () {
        const el = document.getElementById('farmyard-container');
        if (!el) return;
        const h = GameState.henhouse || {};
        const s = GameState.sheepfold || {};
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const now = Date.now();
        let html = '';

        // GALLINARIUM
        html += `<div style="margin-bottom:24px; padding:16px; background:rgba(197,160,89,0.06); border-radius:10px; border-left:4px solid var(--accent-gold);">`;
        // ── Dvůr v2: dashboard + subtaby ──────────────────────────────────
        const tab = this._dvurTab || 'kurnik';
        html += this._renderDvurDashboard();
        html += this._renderDvurTabs(tab);

        if (tab === 'kurnik') {
            html += `<h3 style="margin:0 0 12px 0; font-size:1rem;">🐔 ${t('farmyard.gallinarium')}</h3>`;
            if (!h.built) {
                html += `<p class="text-sm" style="opacity:0.7; margin-bottom:10px;">${t('farmyard.hennhouseBuildDesc')}</p>`;
                html += `<div style="font-size:0.8rem; opacity:0.7; font-style:italic;">🏗️ ${t('dvur.buildInCellarium')}</div>`;
            } else {
                const hens = h.hens || [];
                const hensCount = hens.length;
                hens.forEach(function (a) { if (typeof a === 'object') { if (a.mood === undefined) a.mood = 80; if (a.sex === undefined) a.sex = 'f'; if (a.lastCleaned === undefined) a.lastCleaned = 0; } });
                var moodAvgHen = this.getMood('henhouse');
                var moodMultHen = this.MOOD_MULT(moodAvgHen);
                var moodIconHen = this.MOOD_ICON(moodAvgHen);
                var eggReady = now >= (h.lastEggAt || 0) + 28800000;
                var feathReady = now >= (h.lastFeatherAt || 0) + 86400000;
                var eggYield = Math.floor(hensCount * (h.rooster ? 1.2 : 1.0) * moodMultHen * this.henWinterEggMult());
                html += '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-bottom:12px;font-size:0.82rem;">';
                html += '<div>🐔 ' + t('farmyard.hens') + ': <strong>' + hensCount + '/10</strong></div>';
                html += '<div>🐓 ' + t('farmyard.rooster') + ': <strong>' + (h.rooster ? '✓' : '✗') + '</strong></div>';
                html += '<div>' + moodIconHen + ' ' + (lang === 'en' ? 'Mood' : 'Nálada') + ': <strong>' + moodAvgHen + '/100</strong></div>';
                html += '<div>🥚 ' + t('farmyard.eggs') + ': <strong>' + (eggReady ? t('farmyard.ready') + ' (' + eggYield + ')' : Math.ceil(((h.lastEggAt || 0) + 28800000 - now) / 3600000) + 'h') + '</strong></div>';
                html += '<div>🪶 ' + t('farmyard.feathers') + ': <strong>' + (feathReady ? t('farmyard.ready') : Math.ceil(((h.lastFeatherAt || 0) + 86400000 - now) / 3600000) + 'h') + '</strong></div>';
                html += moodAvgHen < 50 ? '<div style="color:#c0392b;font-size:0.75rem;">⚠️ ' + (lang === 'en' ? 'Low mood — eggs reduced' : 'Nízká nálada — méně vajec') + '</div>' : '<div></div>';
                // Krmení + slug bonus
                const fedAgo = h.lastFedAt ? Math.floor((now - h.lastFedAt) / 3600000) : null;
                const fedTxt = fedAgo === null ? (lang === 'en' ? 'Never' : 'Nikdy') : fedAgo < 1 ? (lang === 'en' ? '< 1h ago' : 'před < 1h') : (lang === 'en' ? '~' + fedAgo + 'h ago' : 'před ~' + fedAgo + 'h');
                html += '<div style="grid-column:1/3;">🌾 ' + (lang === 'en' ? 'Last fed' : 'Krmeno') + ': <strong>' + fedTxt + '</strong></div>';
                const slugActive = h.slugFedAt && (now - h.slugFedAt) < 28800000;
                const slugRemH = slugActive ? Math.ceil((h.slugFedAt + 28800000 - now) / 3600000) : 0;
                html += '<div style="color:' + (slugActive ? '#4a7c59' : 'inherit') + ';">🐌 ' + t('farmyard.slugBonus') + ': <strong>' + (slugActive ? (lang === 'en' ? '+25% eggs (' + slugRemH + 'h)' : '+25% vajec (' + slugRemH + 'h)') : '—') + '</strong></div>';
                if (this.henWinterEggMult() < 1) html += '<div style="grid-column:1/4;font-size:0.75rem;">❄️ ' + t('farmyard.winterLaying') + '</div>';
                html += '</div>';
                if (hensCount > 0) {
                    html += '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px;">';
                    hens.forEach(function (a) {
                        var ic = typeof a === 'object' && a.type === 'hen_black' ? '🐓' : typeof a === 'object' && a.type === 'hen_colored' ? '🐣' : '🐔';
                        html += '<span style="font-size:1rem;cursor:default;" title="' + moodIconHen + '">' + ic + moodIconHen + '</span>';
                    });
                    html += '</div>';
                }
                html += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">';
                if (!h.rooster) {
                    var hasR = (GameState.inventory['rooster'] || 0) > 0;
                    html += '<button class="craft-btn" onclick="FarmyardSystem.addHen(\'rooster\')" ' + (hasR ? '' : 'disabled') + ' style="font-size:0.75rem;">🐓 ' + t('farmyard.addRooster') + '</button>';
                }
                ['hen_white', 'hen_black', 'hen_colored'].forEach(function (type) {
                    var has = (GameState.inventory[type] || 0) > 0;
                    var icon2 = type === 'hen_white' ? '🐔' : type === 'hen_black' ? '🐓' : '🐣';
                    html += '<button class="craft-btn" onclick="FarmyardSystem.addHen(\'' + type + '\')" ' + (has && hensCount < 10 ? '' : 'disabled') + ' style="font-size:0.75rem;">' + icon2 + ' ' + iName(type) + '</button>';
                });
                html += '</div>';
                html += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">';
                html += '<button class="craft-btn" onclick="FarmyardSystem.collectHenhouse()" ' + (hensCount > 0 ? '' : 'disabled') + '>🥚 ' + t('farmyard.collect') + '</button>';
                var canFeedHen = this.getHunger('henhouse') < 90;
                html += '<button class="craft-btn" onclick="FarmyardSystem.feedHenhouse()" ' + (hensCount > 0 && canFeedHen ? '' : 'disabled') + ' style="background:#4a7c59;">🌾 ' + t('farmyard.feed') + '</button>';
                var slugNeeded = hensCount * 2;
                var hasSlug = (GameState.inventory['slug'] || 0) >= slugNeeded;
                html += '<button class="craft-btn" onclick="FarmyardSystem.feedHenhouseSlug()" ' + (hensCount > 0 && hasSlug && canFeedHen ? '' : 'disabled') + ' style="background:#5a7c3a;" title="' + slugNeeded + '× ' + (lang === 'en' ? 'slug' : 'slimák') + '">🐌 ' + t('farmyard.feedSlug') + '</button>';
                var canCleanHen = Date.now() - (GameState.henhouse.lastCleanMs || 0) >= 86400000;
                var cleanQtyHen = Math.max(1, Math.ceil(hensCount / 3));
                html += '<button class="craft-btn" onclick="FarmyardSystem.cleanPen(\'kurnik\')" style="background:rgba(90,154,90,0.85);">' + (canCleanHen ? '🧹 ' + t('farmyard.clean') + ' (💩 +' + cleanQtyHen + ')' : '🧹 ' + t('farmyard.cleanTomorrow')) + '</button>';
                html += '</div>';
                html += `<div style="margin-top:10px; padding:10px; background:rgba(0,0,0,0.06); border-radius:8px;">`;
                html += `<strong style="font-size:0.85rem;">🥚 ${t('farmyard.nesting')}</strong><br>`;
                if (!h.nesting) {
                    const canNest = h.rooster && hensCount > 0;
                    html += `<button class="craft-btn" onclick="FarmyardSystem.startNesting()" ${canNest ? '' : 'disabled'} style="margin-top:6px; font-size:0.78rem;">${t('farmyard.startNesting')}</button>`;
                } else if (h.nesting.state === 'nesting') {
                    const left = Math.max(0, Math.ceil((h.nesting.hatchAt - now) / 3600000));
                    html += `<p class="text-sm" style="margin:6px 0;">🐣 ${t('farmyard.nestingProgress')} — ${left}h</p>`;
                } else if (h.nesting.state === 'growing') {
                    const left = Math.max(0, Math.ceil((h.nesting.grownAt - now) / 3600000));
                    html += `<p class="text-sm" style="margin:6px 0;">🐥 ${t('farmyard.chicksGrowing').replace('{n}', h.nesting.chicks)} — ${left}h</p>`;
                }
                if ((h.chickPool || 0) > 0) {
                    html += `<div style="margin-top:8px; font-size:0.82rem;">🐓 ${t('farmyard.chickPool')}: <strong>${h.chickPool}</strong>
                        <button class="craft-btn" onclick="FarmyardSystem.slaughterChick(1)" style="margin-left:8px; font-size:0.72rem; background:#8b4a3a;">🍗 x1</button>
                        <button class="craft-btn" onclick="FarmyardSystem.slaughterChick(${h.chickPool})" style="margin-left:4px; font-size:0.72rem; background:#8b4a3a;">🍗 ${lang === 'en' ? 'All' : 'Vše'}</button></div>`;
                }
                html += `</div>`;
            }
            html += `</div>`;
        } else if (tab === 'kosar') {
            // OVILE
            const hasTech = GameState.researchedTechs && GameState.researchedTechs.includes('tech_de_re_rustica');
            html += `<div style="padding:16px; background:rgba(197,160,89,0.06); border-radius:10px; border-left:4px solid ${hasTech ? 'var(--accent-gold)' : 'rgba(0,0,0,0.2)'};">`;
            html += `<h3 style="margin:0 0 12px 0; font-size:1rem;">🐑 ${t('farmyard.ovile')}</h3>`;
            if (!hasTech) {
                html += `<p class="text-sm" style="opacity:0.6; font-style:italic;">${t('farmyard.ovileLocked')}</p>`;
            } else if (!s.built) {
                html += `<p class="text-sm" style="opacity:0.7; margin-bottom:10px;">${t('farmyard.sheepfoldBuildDesc')}</p>`;
                html += `<div style="font-size:0.8rem; opacity:0.7; font-style:italic;">🏗️ ${t('dvur.buildInCellarium')}</div>`;
            } else {
                var sheepObjs = s.sheepObjs || [];
                var sheepCount = s.sheep || 0;
                while (sheepObjs.length < sheepCount) sheepObjs.push({ sex: 'f', mood: 80, bornAt: Date.now(), lastCleaned: 0 });
                if (!s.sheepObjs) s.sheepObjs = sheepObjs;
                var moodAvgSh = this.getMood('sheepfold');
                var moodMultSh = this.MOOD_MULT(moodAvgSh);
                var moodIconSh = this.MOOD_ICON(moodAvgSh);
                var _month = new Date().getMonth();
                var _milkSeason = _month >= 2 && _month <= 10;
                var milkReady = _milkSeason && now >= (s.lastMilkAt || 0) + 43200000;
                var woolReady = now >= (s.lastWoolAt || 0) + 172800000;
                var milkYield = Math.floor(sheepCount * moodMultSh);
                var woolYield = Math.floor(sheepCount * moodMultSh);
                var _ramActive = this.loanMaleActive('ram');
                var _ramH = _ramActive ? this.loanMaleRemainingH() : 0;
                html += '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-bottom:12px;font-size:0.82rem;">';
                html += '<div>🐑 ' + t('farmyard.sheep') + ': <strong>' + sheepCount + '/6</strong></div>';
                html += '<div>' + moodIconSh + ' ' + (lang === 'en' ? 'Mood' : 'Nálada') + ': <strong>' + moodAvgSh + '/100</strong></div>';
                html += '<div>🐏 ' + (lang === 'en' ? 'Ram' : 'Beran') + ': <strong style="color:' + (_ramActive ? '#5a9a5a' : '#c0392b') + ';">' + (_ramActive ? '✓ ' + _ramH + 'h' : (lang === 'en' ? 'No loan' : 'Výpůjčka')) + '</strong></div>';
                html += '<div>🥛 ' + t('farmyard.milk') + ': <strong>' + (milkReady ? t('farmyard.ready') + '(' + milkYield + ')' : !_milkSeason ? (lang === 'en' ? 'Winter' : 'Zima') : Math.ceil(((s.lastMilkAt || 0) + 43200000 - now) / 3600000) + 'h') + '</strong></div>';
                html += '<div>🧶 ' + t('farmyard.wool') + ': <strong>' + (woolReady ? t('farmyard.ready') + '(' + woolYield + ')' : Math.ceil(((s.lastWoolAt || 0) + 172800000 - now) / 3600000) + 'h') + '</strong></div>';
                var fedAgoSh = s.lastFedAt ? Math.floor((now - s.lastFedAt) / 3600000) : null;
                var fedTxtSh = fedAgoSh === null ? (lang === 'en' ? 'Never' : 'Nikdy') : fedAgoSh < 1 ? (lang === 'en' ? '< 1h ago' : 'před < 1h') : (lang === 'en' ? '~' + fedAgoSh + 'h ago' : 'před ~' + fedAgoSh + 'h');
                html += '<div>🌿 ' + (lang === 'en' ? 'Last fed' : 'Krmeno') + ': <strong>' + fedTxtSh + '</strong></div>';
                html += '</div>';
                if (sheepCount > 0) {
                    html += '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px;">';
                    sheepObjs.slice(0, sheepCount).forEach(function () {
                        html += '<span style="font-size:1rem;cursor:default;" title="♀ ' + moodIconSh + ' ' + moodAvgSh + '/100">🐑' + moodIconSh + '</span>';
                    });
                    if (_ramActive) html += '<span style="font-size:1rem;" title="' + (lang === "en" ? "Ram on loan" : "Beran na výpůjčku") + '">🐏⏱</span>';
                    html += '</div>';
                }
                html += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">';
                var hasSheepItem = (GameState.inventory['sheep'] || 0) > 0;
                html += '<button class="craft-btn" onclick="FarmyardSystem.addSheep()" ' + (hasSheepItem && sheepCount < 6 ? '' : 'disabled') + '>🐑 ' + t('farmyard.addSheep') + '</button>';
                html += '<button class="craft-btn" onclick="FarmyardSystem.collectSheepfold()" ' + (sheepCount > 0 ? '' : 'disabled') + '>🥛🧶 ' + t('farmyard.collect') + '</button>';
                var waterNeededSh = sheepCount + (s.breeding && s.breeding.state === 'growing' ? 1 : 0);
                var canFeedSh = this.getHunger('sheepfold') < 90;
                html += '<button class="craft-btn" onclick="FarmyardSystem.feedSheepfold()" ' + (sheepCount > 0 && canFeedSh ? '' : 'disabled') + ' style="background:#4a7c59;">🌿 ' + t('farmyard.feed') + '<br><span style="font-size:0.68rem;">' + this._feedWaterHint(waterNeededSh, lang) + '</span></button>';
                var canCleanSh = Date.now() - (GameState.sheepfold.lastCleanMs || 0) >= 86400000;
                var cleanQtySh = Math.max(1, Math.ceil(sheepCount / 2));
                if (sheepCount > 0) html += '<button class="craft-btn" onclick="FarmyardSystem.cleanPen(\'kosar\')" style="background:rgba(90,154,90,0.85);">' + (canCleanSh ? '🧹 ' + t('farmyard.clean') + ' (💩 +' + cleanQtySh + ')' : '🧹 ' + t('farmyard.cleanTomorrow')) + '</button>';
                if (sheepCount > 0) html += '<button class="craft-btn" onclick="FarmyardSystem.slaughterSheep()" style="background:#8b4a3a;font-size:0.78rem;">🥩 ' + t('farmyard.slaughterSheep') + '</button>';
                html += '</div>';
                html += `<div style="margin-top:10px; padding:10px; background:rgba(0,0,0,0.06); border-radius:8px;">`;
                html += `<strong style="font-size:0.85rem;">🐑 ${t('farmyard.breeding')}</strong><br>`;
                if (!s.breeding) {
                    var canBreed = sheepCount >= 2 && _ramActive;
                    var breedLabel = !_ramActive ? (lang === 'en' ? 'Needs ram (Cellarium)' : 'Potřeba berana (Cellarium)') : t('farmyard.startBreeding');
                    html += '<button class="craft-btn" onclick="FarmyardSystem.startBreeding()" ' + (canBreed ? '' : 'disabled') + ' style="margin-top:6px;font-size:0.78rem;">' + breedLabel + '</button>';
                } else if (s.breeding.state === 'gestating') {
                    const left = Math.max(0, Math.ceil((s.breeding.bornAt - now) / 3600000));
                    html += `<p class="text-sm" style="margin:6px 0;">🤰 ${t('farmyard.gestating')} — ${left}h</p>`;
                } else if (s.breeding.state === 'growing') {
                    const left = Math.max(0, Math.ceil((s.breeding.grownAt - now) / 3600000));
                    html += `<p class="text-sm" style="margin:6px 0;">🐑 ${t('farmyard.lambGrowing')} — ${left}h</p>`;
                }
                if ((s.lambPool || 0) > 0) {
                    html += `<div style="margin-top:8px; font-size:0.82rem;">🐑 ${t('farmyard.lambPool')}: <strong>${s.lambPool}</strong>
                        <button class="craft-btn" onclick="FarmyardSystem.slaughterLamb(1)" style="margin-left:8px; font-size:0.72rem; background:#8b4a3a;">🥩 x1</button>
                        <button class="craft-btn" onclick="FarmyardSystem.slaughterLamb(${s.lambPool})" style="margin-left:4px; font-size:0.72rem; background:#8b4a3a;">🥩 ${lang === 'en' ? 'All' : 'Vše'}</button></div>`;
                }
                html += `</div>`;
            }
            html += `</div>`;
        } else if (tab === 'kotce' && GameState.researchedTechs && GameState.researchedTechs.includes('tech_cuniculi')) {
            html += this.renderAnimalPen('rabbitry');
        } else if (tab === 'chlevy') {
            html += this._renderChlevy();
        } else if (tab === 'mastal' && GameState.researchedTechs && GameState.researchedTechs.includes('tech_stabulum')) {
            html += this._renderMastal();
        } else if (tab === 'columbarium' && GameState.flags && GameState.flags.columbarium_available) {
            html += this._renderColumbarium();
        } else if (tab === 'mice' && GameState.researchedTechs && GameState.researchedTechs.includes('tech_de_animalibus')) {
            html += this._renderMicePanel();
        } else if (tab !== 'studna') {
            html += this._renderDvurLocked(tab);
        }

        el.innerHTML = html;
        // Studna — statický blok v shell.html, jen show/hide dle subtabu
        const wellEl = document.getElementById('well-management');
        if (wellEl) wellEl.style.display = (tab === 'studna') ? 'block' : 'none';
    },

    _renderDvurTabs: function (active) {
        let h = `<div class="illum-minor-tabs" data-illum-role="minor-tabs" data-illum-group="dvur">`;
        this.DVUR_TABS.forEach(tb => {
            // Flag-gated taby (např. Columbarium) — NEVIDITELNÉ dokud flag chybí, ne jen zamčené
            if (tb.flag && !(GameState.flags && GameState.flags[tb.flag])) return;
            const isActive = tb.id === active;
            const researched = !tb.tech || (GameState.researchedTechs && GameState.researchedTechs.includes(tb.tech));
            const lock = researched ? '' : ' 🔒';
            h += `<button class="filter-btn illum-minor-tab ${isActive ? 'active' : ''}"
                data-illum-subtab="${tb.id}" ${researched ? '' : 'data-illum-locked="true"'}
                onclick="FarmyardSystem.switchDvurTab('${tb.id}')">
                <span class="illum-miniature-mark" aria-hidden="true">${tb.icon}</span>
                <span class="illum-minor-label">${t('dvur.tab_' + tb.id)}${lock}</span>
            </button>`;
        });
        h += `</div>`;
        return h;
    },

    _renderDvurDashboard: function () {
        const ds = (typeof DecaySystem !== 'undefined') ? DecaySystem : null;
        const cat = GameState.cat || {};
        const hasCatTech = GameState.researchedTechs && GameState.researchedTechs.includes('tech_cura_felium');
        const miceN = (GameState.mice && GameState.mice.count) || 0;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';

        let h = `<div style="position:relative; margin-bottom:14px; padding:10px 12px; background:rgba(197,160,89,0.07); border:1px solid rgba(197,160,89,0.25); border-radius:8px; display:flex; flex-direction:column; gap:5px;">`;
        h += `<span style="position:absolute; top:10px; right:12px; font-size:0.72rem; cursor:pointer; opacity:0.75;" onclick="GardenSystem.showZahradaDetail()">📦 ${lang === 'en' ? 'Overview' : 'Přehled'}</span>`;
        h += `<div style="font-size:0.68rem; font-weight:bold; letter-spacing:0.08em; text-transform:uppercase; opacity:0.55;">${t('dvur.dashTitle')}</div>`;

        const miceTxt = ds ? ds.miceFuzzyShort() : (typeof ScriptoriumCat !== 'undefined' && ScriptoriumCat.miceFuzzy ? ScriptoriumCat.miceFuzzy() : '');
        h += `<div style="font-size:0.8rem;">🐭 ${miceTxt}</div>`;

        // Mouchy (monastery-decay-mrd) — primární info místo, Dvůr
        const fliesTxt = ds && ds.fliesFuzzyShort ? ds.fliesFuzzyShort() : '';
        if (fliesTxt) h += `<div style="font-size:0.8rem;">🪰 ${fliesTxt}</div>`;

        // Cold (winter-decay-ice-cellar-mrd, D1) — decay runs only with
        // tech_inventarium, so a player without it is told nothing.
        if (ds && ds.isActive && ds.isActive() && ds.coldFuzzyShort) h += `<div style="font-size:0.8rem;">❄️ ${ds.coldFuzzyShort()}</div>`;

        h += WolfSystem.renderRow();

        if (hasCatTech) {
            const title = (typeof ScriptoriumCat !== 'undefined' && ScriptoriumCat.getTitle) ? ScriptoriumCat.getTitle() : '';
            const state = (cat.satiety !== undefined && cat.satiety < 30) ? t('dvur.catHunting') : t('dvur.catFed');
            h += `<div style="font-size:0.8rem;">🐈‍⬛ ${cat.name || ''} <span style="opacity:0.6;">(${title})</span> — ${state}</div>`;
        }

        // Osel dashboard row
        this._ensureDonkey();
        if (GameState.donkeyStall.built && GameState.donkeyStall.animals.length) {
            const d = GameState.donkeyStall.animals[0];
            this._ensureAnimalFields(d);
            const working = this.donkeyWorking();
            h += `<div style="font-size:0.8rem;">🫏 ${d.name || 'Osel'} — ${working ? `⚡ +${Math.round(this.ANIMAL_CFG.donkeyStall.fieldBonus * 100)}% ${lang === 'en' ? 'field yield' : 'výnos pole'}` : t('farmyard.donkeyStubborn').replace('{name}', '')}</div>`;
        }

        if (GameState.storage && GameState.storage.horreum && GameState.storage.horreum.built) {
            const hayPens = [(GameState.sheepfold && GameState.sheepfold.sheep || []).length > 0,
            (GameState.rabbitry && GameState.rabbitry.animals || []).length > 0,
            (GameState.goatpen && GameState.goatpen.animals || []).length > 0].filter(Boolean).length;
            const grainPens = [(GameState.henhouse && GameState.henhouse.hens || []).length > 0,
            (GameState.pigsty && GameState.pigsty.animals || []).length > 0].filter(Boolean).length;
            const parts = [];
            if (hayPens) parts.push(`${t('dvur.feedHay')}: ${Math.floor((GameState.inventory['hay'] || 0) / hayPens)} ${t('dvur.days')}`);
            if (grainPens) parts.push(`${t('dvur.feedGrain')}: ${Math.floor((GameState.inventory['grain'] || 0) / grainPens)} ${t('dvur.days')}`);
            if (parts.length) {
                const low = (hayPens && Math.floor((GameState.inventory['hay'] || 0) / hayPens) < 3) || (grainPens && Math.floor((GameState.inventory['grain'] || 0) / grainPens) < 3);
                h += `<div style="font-size:0.8rem; ${low ? 'color:#c0392b;' : ''}">🌾 ${t('dvur.feedStock')}: ${parts.join(' \u00b7 ')}</div>`;
            }

            // Poslední krmení — přehled za všechny výběhy zvlášť, každý ze svého
            // vlastního st.lastFedAt (stejný zdroj, jaký používá detail chlívu
            // samotného). Dřívější verze četla GameState.feeding — oddělený
            // auto-tick tracker, který se neaktualizoval kliknutím na Feed;
            // proto ukazovala starý/nesouvisející záznam.
            // Scope: jen henhouse/sheepfold/rabbitry — jediné 3 chlévy s
            // vlastním Feed tlačítkem a lastFedAt polem. Goatpen/Byre/Stable
            // ho nemají vůbec, vynecháno (ne "Nikdy" navždy).
            {
                const feedPens = [
                    { label: lang === 'en' ? 'Hens' : 'Slepice', icon: '🌾', st: GameState.henhouse, hasAnimals: ((GameState.henhouse && GameState.henhouse.hens) || []).length > 0 },
                    { label: lang === 'en' ? 'Sheep' : 'Ovce', icon: '🌿', st: GameState.sheepfold, hasAnimals: ((GameState.sheepfold && GameState.sheepfold.sheep) || 0) > 0 },
                    { label: lang === 'en' ? 'Rabbits' : 'Králíci', icon: '🌿', st: GameState.rabbitry, hasAnimals: ((GameState.rabbitry && GameState.rabbitry.animals) || []).length > 0 },
                ].filter(p => p.st && p.st.built && p.hasAnimals);

                if (feedPens.length) {
                    const parts = feedPens.map(p => {
                        const fedAgo = p.st.lastFedAt ? Math.floor((Date.now() - p.st.lastFedAt) / 3600000) : null;
                        const fedTxt = fedAgo === null ? (lang === 'en' ? 'Never' : 'Nikdy') : fedAgo < 1 ? (lang === 'en' ? '< 1h' : '< 1h') : ('~' + fedAgo + 'h');
                        const hungry = fedAgo === null || fedAgo >= 24;
                        return `<span style="${hungry ? 'color:#c0392b;' : ''}">${p.icon} ${p.label}: <strong>${fedTxt}</strong></span>`;
                    });
                    h += `<div style="font-size:0.76rem; opacity:0.85;">${lang === 'en' ? 'Last fed' : 'Krmeno'} — ${parts.join(' · ')}</div>`;
                }
            }
        }

        if (GameState.loanMale && GameState.loanMale.type && Date.now() < GameState.loanMale.returnsAt) {
            const h_rem = this.loanMaleRemainingH();
            h += `<div style="font-size:0.78rem; color:#5a9a5a;">🐏 ${t('farmyard.loanActive_' + GameState.loanMale.type)} (${h_rem}h)</div>`;
        }

        if (ds && ds.isActive() && miceN > 6) {
            h += `<div style="font-size:0.76rem; color:#a0722d;">⚠️ ${t('dvur.decayImpact')}</div>`;
        }

        // Volné stádo (loose-herd-mrd, 9.8.2026) — nasyslená/neumístěná
        // zvířata mimo chlévy. "Neustájených celkem" = VŠECHNY type:"animal"
        // itemy v inventáři (dynamicky z ItemsDB, i holubi/včely — jen
        // informativně, ty úbytku nepodléhají, mají vlastní systémy).
        {
            let allUnstabled = 0;
            if (typeof ItemsDB !== 'undefined') {
                Object.keys(ItemsDB).forEach(id => {
                    if (ItemsDB[id].type === 'animal') allUnstabled += (GameState.inventory[id] || 0);
                });
            }
            if (allUnstabled > 0) {
                h += `<div style="font-size:0.8rem;">🐑 ${lang === 'en' ? 'Unstabled animals total' : 'Neustájených zvířat celkem'}: <strong>${allUnstabled}</strong></div>`;
                const lastLosses = GameState.looseHerd && GameState.looseHerd.lastLosses;
                if (lastLosses && lastLosses.length > 0) {
                    h += `<div style="font-size:0.72rem; opacity:0.65;">↳ ${lang === 'en' ? 'yesterday' : 'včera'}: −${lastLosses.length}</div>`;
                }
            }
        }

        h += `</div>`;
        return h;
    },

    _renderMastal: function () {
        var h = '';
        var lang = (GameState.settings && GameState.settings.language) || 'cs';
        var hasAsinus = GameState.researchedTechs && GameState.researchedTechs.includes('tech_asinus');

        // Konírna
        h += '<div style="font-size:0.72rem;font-weight:bold;letter-spacing:0.06em;text-transform:uppercase;opacity:0.55;margin-bottom:8px;">🐎 ' + (lang === 'en' ? 'Stable (Konírna)' : 'Konírna (Stabulum)') + '</div>';
        h += this.renderAnimalPen('stable');

        // Oslárna — jen s tech_asinus
        h += '<div style="margin-top:16px;">';
        h += '<div style="font-size:0.72rem;font-weight:bold;letter-spacing:0.06em;text-transform:uppercase;opacity:0.55;margin-bottom:8px;">🫏 ' + (lang === 'en' ? 'Donkey Stall (Oslárna)' : 'Oslárna (Asinus)') + '</div>';
        if (hasAsinus) {
            h += this.renderDonkeyStall();
        } else {
            var techNm = typeof tName === 'function' ? tName('tech_asinus') : 'tech_asinus';
            h += '<div style="padding:12px;opacity:0.6;font-size:0.85rem;">🔒 ' + t('dvur.lockedPrefix') + ' ' + techNm + '</div>';
        }
        h += '</div>';
        return h;
    },

    _renderColumbarium: function () {
        this._ensureAnimals();
        const c = GameState.columbarium;
        const cfg = this.COLUMBARIUM_CFG;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const now = Date.now();
        let h = `<div style="padding:16px; background:rgba(197,160,89,0.06); border-radius:10px; border-left:4px solid var(--accent-gold);">`;
        h += `<h3 style="margin:0 0 12px 0; font-size:1rem;">🕊️ ${t('farmyard.columbarium')}</h3>`;

        if (!c.built) {
            h += `<p style="font-size:0.82rem; opacity:0.7; margin-bottom:10px;">${t('farmyard.columbariumBuildDesc')}</p>`;
            h += `<div style="font-size:0.8rem; opacity:0.7; font-style:italic;">🏗️ ${t('dvur.buildInCellarium')}</div>`;
            h += `</div>`;
            return h;
        }

        // Postaveno, ale holubi ještě nedorazili — petition UI
        if (c.count <= 0) {
            const pet = (GameState.abbotPetition && GameState.abbotPetition.columbarium) || { status: 'none' };
            h += `<p style="font-size:0.82rem; opacity:0.7; margin-bottom:10px;">${lang === 'en' ? 'The tower stands empty, awaiting pigeons from the abbey.' : 'Věž stojí prázdná, čeká na holuby z opatství.'}</p>`;
            if (pet.status === 'pending') {
                const cs = lang !== 'en';
                const _toGameDate = (ts) => { const d = new Date(ts); return new Date(1465, d.getMonth(), d.getDate()); };
                const submitDate = pet.submittedAt ? _toGameDate(pet.submittedAt).toLocaleDateString(cs ? 'cs-CZ' : 'en-GB') : '?';
                const responseDate = pet.submittedAt ? PetitionManager.replyDateText(pet) : '?';
                const pendingText = t('abbotPetition.columbarium.pending').replace('{date}', submitDate).replace('{responseDate}', responseDate);
                h += `<div style="font-size:0.8rem; opacity:0.7; font-style:italic;">⏳ ${pendingText}</div>`;
            } else {
                h += `<button class="craft-btn" onclick="Game.submitAbbotPetition('columbarium')">🕊️ ${t('abbotPetition.columbarium.submit_btn')}</button>`;
            }
            h += `</div>`;
            return h;
        }

        const eggReady = now >= (c.lastEggAt || 0) + cfg.eggIntervalMs;
        const featherReady = now >= (c.lastFeatherAt || 0) + cfg.featherIntervalMs;
        const cap = this.columbariumCapacity();
        h += `<div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:12px; font-size:0.82rem;">`;
        h += `<div>🕊️ ${lang === 'en' ? 'Pigeons' : 'Holubi'}: <strong>${c.count}/${cap}</strong> <span style="opacity:0.65; font-size:0.76rem;">(${lang === 'en' ? 'trained' : 'vycvičeno'} ${c.trainedCount || 0})</span></div>`;
        h += `<div>🥚 ${t('farmyard.eggs')}: <strong>${eggReady ? t('farmyard.ready') + ' (' + cfg.eggYield + ')' : Math.ceil(((c.lastEggAt || 0) + cfg.eggIntervalMs - now) / 3600000) + 'h'}</strong></div>`;
        h += `<div>🪶 ${t('farmyard.feathers')}: <strong>${featherReady ? t('farmyard.ready') + ' (' + cfg.featherYield + ')' : Math.ceil(((c.lastFeatherAt || 0) + cfg.featherIntervalMs - now) / 3600000) + 'h'}</strong></div>`;
        h += `</div>`;

        // Dodatek 27.7.2026 — koupené holoubě čeká v inventáři na umístění
        if ((GameState.inventory['pigeon_squab_live'] || 0) > 0) {
            h += `<button class="craft-btn" onclick="FarmyardSystem.placePurchasedSquabColumbarium(${GameState.inventory['pigeon_squab_live']})" style="font-size:0.76rem; margin-bottom:8px;">🐣 ${lang === 'en' ? `Place purchased squab (${GameState.inventory['pigeon_squab_live']})` : `Umístit koupené holoubě (${GameState.inventory['pigeon_squab_live']})`}</button>`;
        }

        // Dodatek 27.7.2026 — výcvik (9 dní, jeden běh najednou)
        if (c.training) {
            const daysLeft = Math.max(0, Math.ceil((c.training.readyAt - now) / this.DAY_MS));
            h += `<div style="font-size:0.78rem; opacity:0.75; margin-bottom:8px;">🎯 ${lang === 'en' ? `Training ${c.training.qty} pigeon(s)` : `Cvičí se ${c.training.qty} holub(ů)`} — ${daysLeft}${lang === 'en' ? 'd' : 'd'}</div>`;
        } else {
            const untrained = Math.max(0, (c.count || 0) - (c.trainedCount || 0));
            if (untrained > 0) {
                h += `<button class="craft-btn" onclick="FarmyardSystem.startTrainingColumbarium(${untrained})" style="font-size:0.76rem; margin-bottom:8px;">🎯 ${lang === 'en' ? `Train ${untrained} pigeon(s) (9d)` : `Vycvičit ${untrained} holuba/ů (9 dní)`}</button>`;
            }
        }

        // MRD Columbarium II — kapacita 40 (Columbaria Interna)
        if ((c.capacityTier || 1) < 2) {
            const hasTech = GameState.researchedTechs && GameState.researchedTechs.includes('tech_columbaria_interna');
            if (hasTech) {
                const upCost = this.COLUMBARIUM_UPGRADE_COST;
                const canUp = Object.entries(upCost).every(([id, n]) => (GameState.inventory[id] || 0) >= n);
                const costStr = Object.entries(upCost).map(([id, n]) => `${n}× ${typeof iName === 'function' ? iName(id) : id}`).join(', ');
                h += `<button class="craft-btn" onclick="FarmyardSystem.upgradeColumbariumCapacity()" style="font-size:0.76rem; margin-bottom:8px;" ${canUp ? '' : 'disabled'}>🏗️ ${lang === 'en' ? 'Build Columbaria Interna' : 'Postavit Vnitřní kolumbária'} (${costStr})</button>`;
            }
        }

        // MRD Columbarium II — líheň a squab pool
        if (c.nesting) {
            const hoursLeft = Math.max(0, Math.ceil((c.nesting.hatchAt - now) / 3600000));
            h += `<div style="font-size:0.78rem; opacity:0.75; margin-bottom:8px;">🥚 ${lang === 'en' ? 'Nesting' : 'Hnízdění'} — ${hoursLeft}h</div>`;
        } else {
            const canNest = (c.count || 0) >= 2;
            h += `<button class="craft-btn" onclick="FarmyardSystem.startNestingColumbarium()" style="font-size:0.78rem; margin-bottom:8px;" ${canNest ? '' : 'disabled'}>🥚 ${lang === 'en' ? 'Start nesting' : 'Zahájit hnízdění'}</button>`;
        }
        if ((c.squabPool || 0) > 0) {
            h += `<div style="font-size:0.82rem; margin-bottom:6px;">🐣 ${lang === 'en' ? 'Squabs' : 'Holoubata'}: <strong>${c.squabPool}</strong></div>`;
            h += `<div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;">`;
            h += `<button class="craft-btn" onclick="FarmyardSystem.populateSquabsColumbarium(${c.squabPool})" style="font-size:0.72rem;">🕊️ ${lang === 'en' ? 'Add to flock' : 'Do hejna'}</button>`;
            h += `<button class="craft-btn" onclick="FarmyardSystem.slaughterSquabColumbarium(${c.squabPool})" style="font-size:0.72rem; background:rgba(140,80,60,0.85);">🍗 ${lang === 'en' ? 'Slaughter for meat' : 'Porazit na maso'}</button>`;
            h += `</div>`;
        }
        if ((c.count || 0) > 2) {
            h += `<button class="craft-btn" onclick="FarmyardSystem.slaughterAdultColumbarium(1)" style="font-size:0.72rem; margin-bottom:8px; background:rgba(140,80,60,0.7);">🍖 ${lang === 'en' ? 'Slaughter 1 adult' : 'Porazit 1 dospělého'}</button>`;
        }

        // Level 2 — nabílení vápnem, imunita proti predátorům
        if (c.level >= 2) {
            h += `<div style="font-size:0.78rem; color:#5a9a5a; margin-bottom:8px;">⬜ ${t('farmyard.columbariumWhitewashed')}</div>`;
        } else {
            const hasCalc = GameState.researchedTechs && GameState.researchedTechs.includes('tech_calcaria');
            const canWhitewash = hasCalc && (GameState.inventory['vapno_hasene_mature'] || 0) >= this.WHITEWASH_COST.vapno_hasene_mature;
            h += `<div style="font-size:0.78rem; opacity:0.75; margin-bottom:8px;">🦡 ${t('farmyard.columbariumPredatorRisk')}</div>`;
            if (hasCalc) {
                h += `<button class="craft-btn" onclick="FarmyardSystem.whitewashColumbarium()" style="font-size:0.78rem; margin-bottom:8px;" ${canWhitewash ? '' : 'disabled'}>⬜ ${t('farmyard.columbariumWhitewash_btn')} (${this.WHITEWASH_COST.vapno_hasene_mature}× ${typeof iName === 'function' ? iName('vapno_hasene_mature') : 'vápno'})</button>`;
            }
        }

        const canClean = now - (c.lastCleanMs || 0) >= this.DAY_MS;
        h += `<div style="display:flex; gap:6px; flex-wrap:wrap;">`;
        h += `<button class="craft-btn" onclick="FarmyardSystem.collectColumbarium()">🥚 ${t('farmyard.collect')}</button>`;
        h += `<button class="craft-btn" onclick="FarmyardSystem.cleanColumbarium()" style="background:rgba(90,154,90,0.85);">${canClean ? '🧹 ' + t('farmyard.clean') : '🧹 ' + t('farmyard.cleanTomorrow')}</button>`;
        h += `</div>`;
        h += `</div>`;
        return h;
    },

    // Myší panel (25.7.2026 sprint) — plní slib tech_de_animalibus ("Odemkne:
    // Myší panel na Dvoře — přesný počet myší, trend populace, ztráty zásob
    // a vliv na kažení."), visící v tech tree bez obsahu. Vedle Columbaria,
    // stejná úroveň v DVUR_TABS. Do budoucna rozšiřitelný o další drobnou
    // zvěř (ježek, hadi...) ve stejném subtabu.
    _renderMicePanel: function () {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const ds = (typeof DecaySystem !== 'undefined') ? DecaySystem : null;
        if (!GameState.mice) GameState.mice = { count: 3, lastTick: 0 };
        const m = GameState.mice;
        const cap = ds ? ds.MICE_CAP : 30;
        const prev = (typeof m.prevCount === 'number') ? m.prevCount : m.count;
        const trend = m.count > prev ? '▲' : (m.count < prev ? '▼' : '–');
        const trendColor = m.count > prev ? '#b05a3a' : (m.count < prev ? '#5a9a5a' : 'inherit');

        let h = `<div style="padding:16px; background:rgba(197,160,89,0.06); border-radius:10px; border-left:4px solid var(--accent-gold);">`;
        h += `<h3 style="margin:0 0 12px 0; font-size:1rem;">🐭 ${lang === 'en' ? 'Mice' : 'Myši'}</h3>`;

        // Přesný počet + trend
        h += `<div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:12px; font-size:0.82rem;">`;
        h += `<div>🐭 ${lang === 'en' ? 'Population' : 'Populace'}: <strong>${m.count}/${cap}</strong> <span style="color:${trendColor};">${trend}</span></div>`;
        h += `<div>🪤 ${lang === 'en' ? 'Traps in stock' : 'Pastičky na skladě'}: <strong>${GameState.inventory['mousetrap'] || 0}</strong></div>`;
        h += `</div>`;

        // Vliv na kažení zásob
        const decayPct = ds ? Math.round((ds.miceMult() - 1) * 100) : 0;
        h += `<div style="font-size:0.82rem; margin-bottom:6px;">📦 ${lang === 'en' ? 'Store decay' : 'Kažení zásob'}: <strong>${decayPct >= 0 ? '+' : ''}${decayPct}%</strong></div>`;

        // Ztráty — aktuální riziko na Dvoře a Zahonech (ne historický log, průběžný stav)
        const feedPct = ds ? Math.round(ds.miceFeedTheftChance() * 100) : 0;
        const gardenPct = ds ? Math.round((1 - ds.miceGardenMult()) * 100) : 0;
        h += `<div style="font-size:0.82rem; margin-bottom:6px;">🌾 ${lang === 'en' ? 'Feed theft risk (Farmyard)' : 'Riziko krádeže krmiva (Dvůr)'}: <strong>${feedPct}%</strong>/${lang === 'en' ? 'day' : 'den'}</div>`;
        h += `<div style="font-size:0.82rem; margin-bottom:12px;">🌱 ${lang === 'en' ? 'Yield loss (Garden beds)' : 'Ztráta výnosu (Záhony)'}: <strong>−${gardenPct}%</strong></div>`;

        h += `<div style="font-size:0.78rem; opacity:0.7; font-style:italic;">${lang === 'en'
            ? 'Cats and mousetraps keep the population in check.'
            : 'Kočka a pastičky drží populaci na uzdě.'}</div>`;

        h += `</div>`;
        return h;
    },

    _renderChlevy: function () {
        var h = '';
        var lang = (GameState.settings && GameState.settings.language) || 'cs';
        var hasCaprile = GameState.researchedTechs && GameState.researchedTechs.includes('tech_caprile');
        var hasSuile = GameState.researchedTechs && GameState.researchedTechs.includes('tech_suile');
        var hasArmentum = GameState.researchedTechs && GameState.researchedTechs.includes('tech_armentum');

        // Kozín
        h += '<div style="font-size:0.72rem;font-weight:bold;letter-spacing:0.06em;text-transform:uppercase;opacity:0.55;margin-bottom:8px;">🐐 ' + (lang === 'en' ? 'Goat Pen (Caprile)' : 'Kozín (Caprile)') + '</div>';
        if (hasCaprile) {
            h += this.renderAnimalPen('goatpen');
        } else {
            var techNm1 = typeof tName === 'function' ? tName('tech_caprile') : 'tech_caprile';
            h += '<div style="padding:12px;opacity:0.6;font-size:0.85rem;">🔒 ' + t('dvur.lockedPrefix') + ' ' + techNm1 + '</div>';
        }

        // Vepřín
        h += '<div style="margin-top:16px;">';
        h += '<div style="font-size:0.72rem;font-weight:bold;letter-spacing:0.06em;text-transform:uppercase;opacity:0.55;margin-bottom:8px;">🐖 ' + (lang === 'en' ? 'Piggery (Suile)' : 'Vepřín (Suile)') + '</div>';
        if (hasSuile) {
            h += this.renderAnimalPen('pigsty');
        } else {
            var techNm2 = typeof tName === 'function' ? tName('tech_suile') : 'tech_suile';
            h += '<div style="padding:12px;opacity:0.6;font-size:0.85rem;">🔒 ' + t('dvur.lockedPrefix') + ' ' + techNm2 + '</div>';
        }
        h += '</div>';

        // Kravín
        h += '<div style="margin-top:16px;">';
        h += '<div style="font-size:0.72rem;font-weight:bold;letter-spacing:0.06em;text-transform:uppercase;opacity:0.55;margin-bottom:8px;">🐄 ' + (lang === 'en' ? 'Cow Byre (Armentum)' : 'Kravín (Armentum)') + '</div>';
        if (hasArmentum) {
            h += this.renderAnimalPen('cowbyre');
        } else {
            var techNm3 = typeof tName === 'function' ? tName('tech_armentum') : 'tech_armentum';
            h += '<div style="padding:12px;opacity:0.6;font-size:0.85rem;">🔒 ' + t('dvur.lockedPrefix') + ' ' + techNm3 + '</div>';
        }
        h += '</div>';

        return h;
    },

    _renderDvurLocked: function (tab) {
        const def = this.DVUR_TABS.find(tb => tb.id === tab);
        const researched = def && (!def.tech || (GameState.researchedTechs && GameState.researchedTechs.includes(def.tech)));
        if (researched) {
            return `<div style="padding:20px; text-align:center; opacity:0.6; font-style:italic; font-size:0.85rem;">${def ? def.icon : ''} ${t('dvur.comingSoon')}</div>`;
        }
        const techNm = def && def.tech && typeof tName === 'function' ? tName(def.tech) : '';
        return `<div style="padding:20px; text-align:center; opacity:0.6; font-size:0.85rem;">🔒 <em>${t('dvur.lockedPrefix')} ${techNm}</em></div>`;
    },

    // ═══════════════════════════════════════════════════════════════════════
    // GALLINARIUM — Kurník akce (přesunuto z game.js)
    // ═══════════════════════════════════════════════════════════════════════

    buildHenhouse: function () {
        const h = GameState.henhouse;
        if (h.built) return;
        if ((GameState.inventory['rock'] || 0) < 15) { UI.notify(t('game.needStone') + ' (15)', true); return; }
        if ((GameState.inventory['stick'] || 0) < 10) { UI.notify(t('game.needWood') + ' (10)', true); return; }
        if ((GameState.inventory['rope'] || 0) < 3) { UI.notify(t('game.needRope') + ' (3)', true); return; }
        Game.removeItem('rock', 15); Game.removeItem('stick', 10); Game.removeItem('rope', 3);
        h.built = true;
        Game.save(); FarmyardSystem.renderFarmyard();
        UI.notify('🐔 ' + t('game.hennhouseBuilt'));
    },

    addHen: function (type) {
        const h = GameState.henhouse;
        if (!h.built) return;
        if (type === 'rooster') {
            if (h.rooster) { UI.notify(t('game.roosterAlready'), true); return; }
            if (!(GameState.inventory['rooster'] > 0)) { UI.notify(t('game.needRooster'), true); return; }
            Game.removeItem('rooster', 1);
            h.rooster = true;
        } else {
            if (h.hens.length >= 10) { UI.notify(t('game.hennsFull'), true); return; }
            if (!(GameState.inventory[type] > 0)) { UI.notify(t('game.needHen'), true); return; }
            Game.removeItem(type, 1);
            const sex = 'f';
            const mood = 80;
            h.hens.push({ type, sex, mood, addedAt: Date.now(), lastCleaned: 0 });
        }
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        Game.save(); FarmyardSystem.renderFarmyard();
        UI.notify('🐔 ' + t('game.henAdded'));
    },

    startNesting: function () {
        const h = GameState.henhouse;
        if (!h.built || !h.rooster || h.hens.length === 0) { UI.notify(t('game.nestingReq'), true); return; }
        if (h.nesting) { UI.notify(t('game.nestingActive'), true); return; }
        const now = Date.now();
        h.nesting = { state: 'nesting', startedAt: now, hatchAt: now + 86400000 };
        Game.save(); FarmyardSystem.renderFarmyard();
        UI.notify('🥚 ' + t('game.nestingStarted'));
    },

    slaughterChick: function (qty) {
        const h = GameState.henhouse;
        qty = Math.min(qty, h.chickPool);
        if (qty <= 0) { UI.notify(t('game.noChicks'), true); return; }
        h.chickPool -= qty;
        Game.addItem('chicken_meat', qty);
        Game.addItem('feather_hen', qty * 2);
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(1.0);
        Game.save(); FarmyardSystem.renderFarmyard();
        UI.notify('🍗 ' + t('game.slaughtered').replace('{qty}', qty));
    },

    slaughterHen: function (idx) {
        const h = GameState.henhouse;
        if (!h.hens[idx]) return;
        h.hens.splice(idx, 1);
        Game.addItem('chicken_meat', 2);
        Game.addItem('feather_hen', 3);
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(1.0);
        Game.save(); FarmyardSystem.renderFarmyard();
        UI.notify('🍗 ' + t('game.henSlaughtered'));
    },

    collectHenhouse: function () {
        const h = GameState.henhouse;
        if (!h.built || h.hens.length === 0) return;
        if (this._isStarved('henhouse')) { UI.notify(t('dvur.penHungry'), true); return; }
        const now = Date.now();
        const EGG_INTERVAL = 8 * 3600000;
        const FEATH_INTERVAL = 24 * 3600000;
        let collected = false;
        if (now >= (h.lastEggAt || 0) + EGG_INTERVAL) {
            const moodMult = this.MOOD_MULT(this.getMood('henhouse'));
            const slugBonus = (h.slugFedAt && (now - h.slugFedAt) < 28800000) ? 1.25 : 1.0;
            const mult = (h.rooster ? 1.2 : 1.0) * moodMult * slugBonus * this.henWinterEggMult();
            const eggs = Math.floor(h.hens.length * mult);
            if (eggs > 0) { Game.addItem('egg', eggs); h.lastEggAt = now; collected = true; }
        }
        if (now >= (h.lastFeatherAt || 0) + FEATH_INTERVAL) {
            Game.addItem('feather_hen', h.hens.length);
            h.lastFeatherAt = now; collected = true;
        }
        if (collected) { if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5); Game.save(); FarmyardSystem.renderFarmyard(); UI.notify('🥚 ' + t('game.hennouseCollected')); }
        else UI.notify(t('game.penNotReady'), true);
    },

    feedHenhouse: function () {
        const h = GameState.henhouse;
        if (!h.built || h.hens.length === 0) return;
        const chickFeed = h.nesting && h.nesting.state === 'growing' ? Math.ceil(h.nesting.chicks / 2) : 0;
        const totalFeed = h.hens.length + chickFeed;
        const inv = GameState.inventory;

        // Priorita krmiva: zrní (plná porce)
        // Nouzové: semínka — 4 semínka = 1 porce pro 1 slepici
        const GRAINS = ['grain', 'oats', 'barley', 'millet', 'rye_grain', 'rye_grain_1', 'rye_grain_2', 'wheat_grain', 'wheat_grain_1', 'wheat_grain_2'];
        let grainItem = null, grainHave = 0;
        GRAINS.forEach(function (g) { const n = inv[g] || 0; if (n > grainHave) { grainHave = n; grainItem = g; } });

        if (grainItem && grainHave >= totalFeed) {
            // Plné krmení zrním
            Game.removeItem(grainItem, totalFeed);
            if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
            h.lastFedAt = Date.now();
            Game.save(); FarmyardSystem.renderFarmyard();
            UI.notify('🌾 ' + t('game.henFed'));
            return;
        }

        // Nouzové krmení semínky (4 semínka = 1/4 porce pro 1 slepici)
        const SEEDS = ['seeds_herb', 'seeds_vegetable'];
        let seedItem = null, seedHave = 0;
        SEEDS.forEach(function (s) { const n = inv[s] || 0; if (n > seedHave) { seedHave = n; seedItem = s; } });
        const seedNeeded = totalFeed * 4;
        if (seedItem && seedHave >= seedNeeded) {
            Game.removeItem(seedItem, seedNeeded);
            if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
            h.lastFedAt = Date.now();
            Game.save(); FarmyardSystem.renderFarmyard();
            UI.notify('🌱 ' + t('game.henFedSeeds') + ' (1/4)');
            return;
        }

        // Nic k dispozici
        const needed = grainItem ? totalFeed + 'x ' + (typeof iName === 'function' ? iName(grainItem) : grainItem) : totalFeed * 4 + 'x ' + t('game.seeds');
        UI.notify(t('game.needFeedHen') + ' (' + needed + ')', true);
    },

    feedHenhouseSlug: function () {
        const h = GameState.henhouse;
        if (!h.built || h.hens.length === 0) return;
        const needed = h.hens.length * 2;
        if ((GameState.inventory['slug'] || 0) < needed) {
            UI.notify(t('farmyard.needSlug') + ' (' + needed + ')', true); return;
        }
        Game.removeItem('slug', needed);
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        h.lastFedAt = Date.now();
        h.slugFedAt = Date.now();
        Game.save(); FarmyardSystem.renderFarmyard();
        UI.notify('🐌 ' + t('farmyard.slugFed'));
    },

    // ═══════════════════════════════════════════════════════════════════════
    // OVILE — Ovčín akce (přesunuto z game.js)
    // ═══════════════════════════════════════════════════════════════════════

    buildSheepfold: function () {
        const s = GameState.sheepfold;
        if (s.built) return;
        if (!GameState.researchedTechs.includes('tech_de_re_rustica')) { UI.notify(t('game.needDeReRustica'), true); return; }
        if ((GameState.inventory['rock'] || 0) < 20) { UI.notify(t('game.needStone') + ' (20)', true); return; }
        if ((GameState.inventory['stick'] || 0) < 15) { UI.notify(t('game.needWood') + ' (15)', true); return; }
        if ((GameState.inventory['rope'] || 0) < 5) { UI.notify(t('game.needRope') + ' (5)', true); return; }
        Game.removeItem('rock', 20); Game.removeItem('stick', 15); Game.removeItem('rope', 5);
        s.built = true;
        Game.save(); FarmyardSystem.renderFarmyard();
        UI.notify('🐑 ' + t('game.sheepfoldBuilt'));
    },

    addSheep: function () {
        const s = GameState.sheepfold;
        if (!s.built) return;
        if (s.sheep >= 6) { UI.notify(t('game.sheepFull'), true); return; }
        if (!(GameState.inventory['sheep'] > 0)) { UI.notify(t('game.needSheep'), true); return; }
        Game.removeItem('sheep', 1);
        s.sheep++;
        if (!Array.isArray(s.sheepObjs)) s.sheepObjs = [];
        s.sheepObjs.push({ sex: 'f', mood: 80, bornAt: Date.now(), lastCleaned: 0 });
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        Game.save(); FarmyardSystem.renderFarmyard();
        UI.notify('🐑 ' + t('game.sheepAdded'));
    },

    startBreeding: function () {
        const s = GameState.sheepfold;
        if (!s.built || s.sheep < 2) { UI.notify(t('game.breedingReq'), true); return; }
        if (s.breeding) { UI.notify(t('game.breedingActive'), true); return; }
        // Loan male check — beran ze vsi
        if (!this.loanMaleActive('ram')) { UI.notify(t('farmyard.needRam'), true); return; }
        const now = Date.now();
        s.breeding = { state: 'gestating', startedAt: now, bornAt: now + 172800000 };
        Game.save(); FarmyardSystem.renderFarmyard();
        UI.notify('🐑 ' + t('game.breedingStarted'));
    },

    // Skot — mirror startBreeding (ovce), jen delší gestace a samec může
    // být buď vypůjčený (Forum Pecuarium) NEBO trvale vlastněný býk v chlévě
    // (krava-mrd, 26.7.2026).
    hasBullAvailable: function () {
        const st = GameState.cowbyre;
        return this.loanMaleActive('bull') || !!(st && st.animals && st.animals.some(a => a.type === 'byk'));
    },

    startCowBreeding: function () {
        const st = GameState.cowbyre;
        if (!st || !st.built) return;
        const cows = st.animals.filter(a => a.type === 'cow' && a.mature !== false);
        if (!cows.length) { UI.notify(t('farmyard.needCow') || 'Potřebuješ dojnici.', true); return; }
        if (st.breeding) { UI.notify(t('game.breedingActive'), true); return; }
        if (!this.hasBullAvailable()) { UI.notify(t('farmyard.needBull') || 'Potřebuješ býka (koupě nebo Forum Pecuarium).', true); return; }
        if (st.animals.length >= this.ANIMAL_CFG.cowbyre.cap) { UI.notify(t('farmyard.byreFullForBreeding'), true); return; }   // bull-ox-breeding-mrd (29.11.2026)
        st.breeding = { state: 'gestating', startedAt: Date.now(), bornAt: Date.now() + this.ANIMAL_CFG.cowbyre.breedMs };
        Game.save(); FarmyardSystem.renderFarmyard();
        UI.notify('🐄 ' + (t('farmyard.cowBreedingStarted') || 'Plemenitba zahájena.'));
    },

    // Prase — mirror startCowBreeding (kanec-mrd, 2.8.2026). Litr 1-3 selata,
    // výstup jde do inventáře (piglet), ne rovnou do chlévě — chlév může
    // být plný, hráč umístí přes existující placeAnimal('pigsty').
    startPigBreeding: function () {
        const st = GameState.pigsty;
        if (!st || !st.built) return;
        const sows = st.animals.filter(a => this._pigMature(a));
        if (!sows.length) { UI.notify(t('farmyard.needSow') || 'Potřebuješ dospělou prasnici.', true); return; }
        if (st.breeding) { UI.notify(t('game.breedingActive'), true); return; }
        if (!this.loanMaleActive('boar')) { UI.notify(t('farmyard.needBoar') || 'Potřebuješ kance (Forum Pecuarium).', true); return; }
        st.breeding = { state: 'gestating', startedAt: Date.now(), bornAt: Date.now() + this.ANIMAL_CFG.pigsty.breedMs };
        Game.save(); FarmyardSystem.renderFarmyard();
        UI.notify('🐖 ' + (t('farmyard.pigBreedingStarted') || 'Odchov zahájen.'));
    },

    // Koza — mirror startPigBreeding (goat-mrd). Vrh 1-2 kůzlata (kozy běžně
    // dvojčata), výstup jde do inventáře (goat), ne rovnou do chlévě —
    // chlév může být plný, hráč umístí přes existující placeAnimal('goatpen').
    startGoatBreeding: function () {
        const st = GameState.goatpen;
        if (!st || !st.built) return;
        const does = st.animals.filter(a => a.mature !== false);
        if (!does.length) { UI.notify(t('farmyard.needDoe') || 'Potřebuješ dospělou kozu.', true); return; }
        if (st.breeding) { UI.notify(t('game.breedingActive'), true); return; }
        if (!this.loanMaleActive('billy_goat')) { UI.notify(t('farmyard.needBilly') || 'Potřebuješ kozla (Forum Pecuarium).', true); return; }
        st.breeding = { state: 'gestating', startedAt: Date.now(), bornAt: Date.now() + this.ANIMAL_CFG.goatpen.breedMs };
        Game.save(); FarmyardSystem.renderFarmyard();
        UI.notify('🐐 ' + (t('farmyard.goatBreedingStarted') || 'Plemenitba zahájena.'));
    },

    // ═══════════════════════════════════════════════════════════════════════
    // TOULAVÁ KRÁVA — krava-mrd (26.7.2026). Aktivní po tech_armentum, dokud
    // není resolved. Dvě cesty k nálezu (scavenge 'foraging' v game.js,
    // Porta dopis v letters.js) — kterákoliv nastane dřív, vyhrává; obě
    // volají tuhle jednu funkci. Prodej NEuzavírá navždy — šance se jen
    // násobí 0.5 za každý prodej, poražení/umístění uzavírá navždy.
    // ═══════════════════════════════════════════════════════════════════════
    STRAY_COW_BASE_CHANCE: 0.01,

    strayCowChance: function () {
        if (!GameState.strayCow) GameState.strayCow = { resolved: false, soldCount: 0 };
        if (GameState.strayCow.resolved) return 0;
        return this.STRAY_COW_BASE_CHANCE * Math.pow(0.5, GameState.strayCow.soldCount || 0);
    },

    showStrayCowModal: function (source) {
        let existing = document.getElementById('stray-cow-modal');
        if (existing) existing.remove();
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const cs = lang !== 'en';
        const modal = document.createElement('div');
        modal.id = 'stray-cow-modal';
        modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.7);z-index:9999;display:flex;align-items:center;justify-content:center;';
        modal.innerHTML = `
          <div style="background:var(--bg-parchment);border:2px solid var(--accent-gold);border-radius:12px;
                      max-width:480px;width:90%;padding:30px;position:relative;box-shadow:0 8px 40px rgba(0,0,0,0.5);">
            <div style="text-align:center;margin-bottom:18px;">
              <div style="font-size:4rem;margin-bottom:8px;">🐄</div>
              <div style="font-family:'Cinzel Decorative';font-size:1.1rem;color:var(--accent-gold);">
                ${cs ? 'Zatoulaná kráva' : 'A Stray Cow'}
              </div>
            </div>
            <div style="font-style:italic;font-size:0.9rem;opacity:0.85;margin-bottom:22px;
                        padding:15px;background:rgba(197,160,89,0.08);border-radius:8px;
                        border-left:3px solid var(--accent-gold);">
              ${cs ? 'Kráva bez pána, zmožená a hubená. Co s ní?' : 'A cow with no owner, weak and thin. What now?'}
            </div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              <button onclick="FarmyardSystem._strayCowResolve('place')" class="craft-btn">
                🏠 ${cs ? 'Umístit (do inventáře, potřebuje chlév)' : 'Take her in (to inventory, needs a byre)'}
              </button>
              <button onclick="FarmyardSystem._strayCowResolve('slaughter')" class="craft-btn" style="background:#8b4a3a;color:#fff;">
                🔪 ${cs ? 'Utratit — je zmožená' : 'Put her down — she is too weak'}
              </button>
              <button onclick="FarmyardSystem._strayCowResolve('sell')" class="craft-btn" style="background:var(--accent-gold);color:var(--bg-parchment);">
                💰 ${cs ? 'Prodat pryč (50g)' : 'Sell her off (50g)'}
              </button>
            </div>
          </div>
        `;
        document.body.appendChild(modal);
    },

    _strayCowResolve: function (choice) {
        const el = document.getElementById('stray-cow-modal');
        if (el) el.remove();
        if (!GameState.strayCow) GameState.strayCow = { resolved: false, soldCount: 0 };
        if (choice === 'place') {
            Game.addItem('cow', 1);
            GameState.strayCow.resolved = true;
            UI.notify('🐄 ' + (t('farmyard.strayCowPlaced') || 'Kráva čeká v inventáři na chlév.'));
        } else if (choice === 'slaughter') {
            const inv = GameState.inventory;
            // udirna-mrd (7.8.2026): cured_beef už není zdarma, stejná
            // oprava jako slaughterCow() — musí přes solení+Udírnu.
            inv['beef'] = (inv['beef'] || 0) + 5;
            inv['raw_hide'] = (inv['raw_hide'] || 0) + 2;
            if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(1.0);
            GameState.strayCow.resolved = true;
            UI.notify('🔪 ' + (t('farmyard.strayCowSlaughtered') || 'Utracena. Maso a kůže do spižírny.'));
        } else if (choice === 'sell') {
            if (typeof CellariumSystem !== 'undefined' && CellariumSystem.addGrose) CellariumSystem.addGrose(50, { title: 'Prodej zaběhlé krávy', source: 'Trh', source_en: 'Market' });
            GameState.strayCow.soldCount = (GameState.strayCow.soldCount || 0) + 1;
            // resolved zůstává false — může se objevit znovu, jen s poloviční šancí
            UI.notify('💰 ' + (t('farmyard.strayCowSold') || 'Prodána za 50 grošů.'));
        }
        if (typeof Game !== 'undefined' && Game.save) Game.save();
        this.renderFarmyard();
    },

    slaughterLamb: function (qty) {
        const s = GameState.sheepfold;
        qty = Math.min(qty, s.lambPool);
        if (qty <= 0) { UI.notify(t('game.noLambs'), true); return; }
        s.lambPool -= qty;
        Game.addItem('mutton', qty * 2);
        Game.addItem('lamb_hide', qty);
        Game.addItem('rennet', qty);
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(1.0);
        HouseVoices.deed('slaughter');
        Game.save(); FarmyardSystem.renderFarmyard();
        UI.notify('🥩 ' + t('game.lambSlaughtered').replace('{qty}', qty));
    },

    slaughterSheep: function () {
        const s = GameState.sheepfold;
        if (s.sheep <= 0) return;
        s.sheep--;
        if (Array.isArray(s.sheepObjs) && s.sheepObjs.length) s.sheepObjs.pop();
        Game.addItem('mutton', 3);
        Game.addItem('raw_hide', 1);
        if (Math.random() < 0.5) Game.addItem('rennet', 1);
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(1.0);
        HouseVoices.deed('slaughter');
        Game.save(); FarmyardSystem.renderFarmyard();
        UI.notify('🥩 ' + t('game.sheepSlaughtered'));
    },

    collectSheepfold: function () {
        const s = GameState.sheepfold;
        if (!s.built || s.sheep === 0) return;
        if (this._isStarved('sheepfold')) { UI.notify(t('dvur.penHungry'), true); return; }
        const now = Date.now();
        const MILK_INTERVAL = 12 * 3600000;
        const WOOL_INTERVAL = 48 * 3600000;
        // Sezóna — mléko jaro/léto/podzim (ne zima)
        const month = new Date().getMonth(); // 0-based
        const milkSeason = month >= 2 && month <= 10; // March–November (0-based months 2–10)
        let collected = false;
        const moodMult = this.MOOD_MULT(this.getMood('sheepfold'));
        if (milkSeason && now >= (s.lastMilkAt || 0) + MILK_INTERVAL) {
            const milkQty = Math.floor(s.sheep * moodMult);
            if (milkQty > 0) { Game.addItem('milk', milkQty); }
            s.lastMilkAt = now; collected = true;
        }
        if (now >= (s.lastWoolAt || 0) + WOOL_INTERVAL) {
            const woolQty = Math.floor(s.sheep * moodMult);
            if (woolQty > 0) { Game.addItem('wool', woolQty); }
            s.lastWoolAt = now; collected = true;
        }
        if (collected) { if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5); Game.save(); FarmyardSystem.renderFarmyard(); UI.notify('🐑 ' + t('game.sheepCollected')); }
        else UI.notify(t('game.penNotReady'), true);
    },

    // historicky-podklad-mrd (9.8.2026): sdílená feed funkce pro
    // goatpen/cowbyre/pigsty/stable — dřív neexistovala vůbec (bug, viz
    // audit). 1 seno + 1 voda per zvíře, mirror feedRabbitry/feedSheepfold.
    feedPen: function (pen) {
        const st = GameState[pen];
        if (!st || !st.built || !st.animals || st.animals.length === 0) return;
        const hayNeeded = st.animals.length;
        const waterNeeded = st.animals.length;
        const isPig = pen === 'pigsty';
        if (isPig ? this.pigFeedPlan(hayNeeded).short : (GameState.inventory['hay'] || 0) < hayNeeded) { UI.notify(t(isPig ? 'game.needPigFeed' : 'game.needHay') + ' (' + hayNeeded + ')', true); return; }
        if (!this._checkFeedWater(waterNeeded, false).ok) { UI.notify(t('game.needWater'), true); return; }
        if (isPig) this.consumePigFeed(hayNeeded); else Game.removeItem('hay', hayNeeded);
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        this._checkFeedWater(waterNeeded, true);
        if (this._isStarved(pen)) HouseVoices.deed('fed_hungry');
        st.lastFedAt = Date.now();
        Game.save(); FarmyardSystem.renderFarmyard();
        UI.notify('🌾 ' + t('farmyard.feed'));
    },

    feedRabbitry: function () {
        const st = GameState.rabbitry;
        if (!st || !st.built || st.animals.length === 0) return;
        const fiberNeeded = st.animals.length;
        const waterNeeded = st.animals.length;
        if ((GameState.inventory['fiber'] || 0) < fiberNeeded) { UI.notify(t('game.needFeedSheep') + ' (' + fiberNeeded + ')', true); return; }
        if (!this._checkFeedWater(waterNeeded, false).ok) { UI.notify(t('game.needWater'), true); return; }
        Game.removeItem('fiber', fiberNeeded);
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        this._checkFeedWater(waterNeeded, true);
        st.lastFedAt = Date.now();
        Game.save(); FarmyardSystem.renderFarmyard();
        UI.notify('🌿 ' + t('game.sheepFed'));
    },

    feedSheepfold: function () {
        const s = GameState.sheepfold;
        if (!s.built || s.sheep === 0) return;
        const lambFeed = s.breeding && s.breeding.state === 'growing' ? 1 : 0;
        const fiberNeeded = s.sheep * 2 + lambFeed;
        const waterNeeded = s.sheep + (lambFeed > 0 ? 1 : 0);
        if ((GameState.inventory['fiber'] || 0) < fiberNeeded) { UI.notify(t('game.needFeedSheep') + ' (' + fiberNeeded + ')', true); return; }
        if (!this._checkFeedWater(waterNeeded, false).ok) { UI.notify(t('game.needWater'), true); return; }
        Game.removeItem('fiber', fiberNeeded);
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        this._checkFeedWater(waterNeeded, true);
        if (this._isStarved('sheepfold')) HouseVoices.deed('fed_hungry');
        s.lastFedAt = Date.now();
        Game.save(); FarmyardSystem.renderFarmyard();
        UI.notify('🌿 ' + t('game.sheepFed'));
    },

    // ═══════════════════════════════════════════════════════════════════════
    // PRODUCTION TICK — kurník/ovčín líhnutí a dorůstání (přesunuto z game.js)
    // ═══════════════════════════════════════════════════════════════════════

    checkFarmyardProduction: function () {
        this._migrateCattle();   // bull-ox-breeding-mrd (29.11.2026): migrace skotu i bez otevření Dvora
        const now = Date.now();
        let changed = false;
        const h = GameState.henhouse;
        if (h && h.nesting) {
            if (h.nesting.state === 'nesting' && now >= h.nesting.hatchAt) {
                const count = 2 + Math.floor(Math.random() * 3);
                h.nesting.state = 'growing'; h.nesting.chicks = count;
                h.nesting.hatchedAt = now; h.nesting.grownAt = now + 172800000;
                changed = true;
            }
            if (h.nesting.state === 'growing' && now >= h.nesting.grownAt) {
                const space = 10 - (h.chickPool || 0);
                h.chickPool = (h.chickPool || 0) + Math.min(h.nesting.chicks, space);
                h.nesting = null; changed = true;
            }
        }
        const s = GameState.sheepfold;
        if (s && s.breeding) {
            if (s.breeding.state === 'gestating' && now >= s.breeding.bornAt) {
                s.breeding.state = 'growing';
                s.breeding.lambAt = now; s.breeding.grownAt = now + 172800000;
                changed = true;
            }
            if (s.breeding.state === 'growing' && now >= s.breeding.grownAt) {
                const space = 6 - (s.lambPool || 0);
                if (space > 0) s.lambPool = (s.lambPool || 0) + 1;
                s.breeding = null; changed = true;
            }
        }
        // Skot — gestace → nové tele přímo do chlévě (krava-mrd, 26.7.2026),
        // mirror ovčí gestace, jen bez mezistavu "growing"/lambPool — tele
        // rovnou dorůstá v chlévě přes _calfMature/growMs.
        const cowSt = GameState.cowbyre;
        if (cowSt && cowSt.breeding && cowSt.breeding.state === 'gestating' && now >= cowSt.breeding.bornAt) {
            cowSt.breeding = null;
            // bull-ox-breeding-mrd (29.11.2026): bez volného místa jde tele do inventáře (tele_m / tele_f),
            // jako selata a kůzlata — dřív bez zprávy zmizelo.
            const calfSex = Math.random() < 0.5 ? 'm' : 'f';
            if (cowSt.animals.length < this.ANIMAL_CFG.cowbyre.cap) {
                cowSt.animals.push({ type: 'tele', sex: calfSex, mood: 80, mature: false, bornAt: now, placedAt: now, lastCleaned: 0 });
                if (typeof UI !== 'undefined') UI.notify('🐮 ' + (t('farmyard.calfBorn') || 'Narodilo se tele.'));
            } else {
                const calfItem = calfSex === 'm' ? 'tele_m' : 'tele_f';
                GameState.inventory[calfItem] = (GameState.inventory[calfItem] || 0) + 1;
                if (typeof UI !== 'undefined') UI.notify('🐮 ' + t('farmyard.calfBornNoRoom'), true);
            }
            if (typeof Game !== 'undefined' && Game.addKronikaEntry) Game.addKronikaEntry('event', '🐮 V kravíně se narodilo tele.', '🐮 A calf was born in the byre.', '🐮 Vitulus natus est.');
            changed = true;
        }
        // Prase — gestace → 1-3 selata do inventáře, ne rovnou do chlévě
        // (kanec-mrd, 2.8.2026), mirror skotu.
        const pigSt = GameState.pigsty;
        if (pigSt && pigSt.breeding && pigSt.breeding.state === 'gestating' && now >= pigSt.breeding.bornAt) {
            pigSt.breeding = null;
            const litter = 1 + Math.floor(Math.random() * 3);
            GameState.inventory.piglet = (GameState.inventory.piglet || 0) + litter;
            if (typeof UI !== 'undefined') UI.notify('🐖 ' + (t('farmyard.pigletsBorn') || 'Narodilo se {n} selat.').replace('{n}', litter));
            if (typeof Game !== 'undefined' && Game.addKronikaEntry) Game.addKronikaEntry('event', '🐖 V chlévě se narodilo ' + litter + ' selat.', '🐖 ' + litter + ' piglets were born in the sty.', '🐖 Porcelli nati sunt.');
            changed = true;
        }
        if (cowSt && cowSt.animals) {
            cowSt.animals.forEach(a => {
                // krava-bug-fix (7.8.2026): samčí tele dřív vždy skončilo jako kráva (šance na býka 0 %).
                // bull-ox-breeding-mrd (29.11.2026): osud samce rozhoduje hráč — nevykastrované → býk,
                // vykastrované (castrateCalf) → vůl (tažné zvíře pro Vozový park), samice → kráva. Nezávisle
                // na tom, zda už býk je (dřív hasBullAvailable() ? 'vul' : 'byk' — druhý býk nevznikl nikdy).
                if (a.type === 'tele' && this._calfMature(a)) {
                    if (a.sex === 'm') {
                        a.type = a.castrated ? 'vul' : 'byk';
                    } else {
                        a.type = 'cow';
                    }
                    a.mature = true; changed = true;
                }
            });
        }
        // Koza — gestace → 1-2 kůzlata do inventáře (goat-mrd), mirror prasete.
        const goatSt = GameState.goatpen;
        if (goatSt && goatSt.breeding && goatSt.breeding.state === 'gestating' && now >= goatSt.breeding.bornAt) {
            goatSt.breeding = null;
            const kids = 1 + Math.floor(Math.random() * 2);
            GameState.inventory.goat = (GameState.inventory.goat || 0) + kids;
            if (typeof UI !== 'undefined') UI.notify('🐐 ' + (t('farmyard.kidsBorn') || 'Narodila se {n} kůzlata.').replace('{n}', kids));
            if (typeof Game !== 'undefined' && Game.addKronikaEntry) Game.addKronikaEntry('event', '🐐 V kozinci se narodila kůzlata.', '🐐 Kids were born in the goat pen.', '🐐 Haedi nati sunt.');
            changed = true;
        }
        if (s && s.healerPending && now >= s.healerPending.readyAt) {
            s.healerPending = null;
            if (Math.random() < 0.95) {
                if (typeof UI !== 'undefined' && UI.notify) UI.notify(t('events.curia_sheep_disease.healer_notif'));
                if (typeof EventsSystem !== 'undefined' && EventsSystem._addKronika) EventsSystem._addKronika(t('events.curia_sheep_disease.healer_notif'));
            } else {
                s.sheep = Math.max(0, s.sheep - 1);
                if (typeof UI !== 'undefined' && UI.notify) UI.notify(t('events.curia_sheep_disease.healer_notif_fail'), true);
            }
            changed = true;
        }
        // MRD Columbarium II — líheň, jednostupňová (hnízdění → rovnou squabPool, žádná mezifáze "growing")
        const cb = GameState.columbarium;
        if (cb && cb.nesting && cb.nesting.state === 'nesting' && now >= cb.nesting.hatchAt) {
            const yieldN = 1 + Math.floor(Math.random() * 2); // 1–2 holoubata
            // Strop 10 — mirror henhouse chickPool, ať se squabPool nehromadí donekonečna.
            const space = Math.max(0, 10 - (cb.squabPool || 0));
            cb.squabPool = (cb.squabPool || 0) + Math.min(yieldN, space);
            cb.nesting = null;
            changed = true;
        }
        if (changed) Game.save();
    },


};