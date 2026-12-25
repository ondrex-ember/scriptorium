// ═══════════════════════════════════════════════════════════════════════════
// ABBOT SYSTEM — rodokmen opatů Monasterium Sancti Carbunculi (založeno 1189)
// + současný stav. "Nejlehčí run" hlubšího Opat vlákna (zakazky-rozsireni-
// ctyri-kategorie-mrd.md traces, 9.8.2026) — čistě obsahová/UI vrstva,
// žádná nová herní mechanika. Zobrazuje existující GameState.secrets.abbotFavor
// (dnes tiše měněný Kategorií C/D zakázek), jinak jen historie/lore.
//
// Augustin NENÍ opat — je prior (převor), jeho zástupce (mirror "Dekret opata"
// Chronicon vzoru: "skrze mne káže vám zvěstovati... bratr váš, Augustin").
// Aktuální opat (Bernard) je často na cestách mezi klášterem a Olomouckým
// opatstvím — připraveno jako háček pro budoucí "cestující opat" mechaniku,
// dnes jen text, žádný stavový automat.
// abbot-lineage-mrd (9.8.2026)
// ═══════════════════════════════════════════════════════════════════════════

const AbbotSystem = {

    MONASTERY_NAME_LAT: 'Monasterium Sancti Carbunculi',
    FOUNDED_YEAR: 1189,

    // Rodokmen — 12 opatů 1189–1459, pak současný (Bernard, viz CURRENT níže).
    // Vymyšlená lore (žádný reálný klášter), ale roky/události kotví na
    // existující historické zakotvení hry (husitské války 1419–1434 —
    // mirror i18n/cs.js husitský blok).
    LINEAGE: [
        { name: 'Blažej I.', years: '1189–1204', born: '1155', motto: 'Ignis qui non extinguitur', motto_en_gloss: 'The fire that does not go out', note_cs: 'Zakladatel. Podle klášterní pověsti založil dům na místě, kde v noci žhnul o samotě uhlík, jenž nikdy neuhasl — odtud "Carbunculus".', note_en: 'The founder. Monastery legend holds he built the house where a single ember glowed through the night, never dying out — hence "Carbunculus".' },
        { name: 'Godefrid', years: '1204–1219', born: '1170', motto: 'Lapide fundata, fide firma', motto_en_gloss: 'Founded on stone, firm in faith', note_cs: 'Postavil první kamenný kostel na místě dřevěné kaple.', note_en: 'Built the first stone church on the site of the wooden chapel.' },
        { name: 'Bertold', years: '1219–1241', born: '1185', motto: 'Murus noster Dominus', motto_en_gloss: 'The Lord is our wall', note_cs: 'Za jeho opatství klášter opevnil zdi — na Moravu dolehl strach z tatarského vpádu.', note_en: 'Under his abbacy the monastery fortified its walls — fear of the Tatar invasion reached Moravia.' },
        { name: 'Ctibor', years: '1241–1265', born: '1205', motto: 'Aqua et labor vitam dant', motto_en_gloss: 'Water and labor give life', note_cs: 'Rozšířil hospodářství o první rybníky.', note_en: 'Expanded the estate with the first fishponds.' },
        { name: 'Wolfram', years: '1265–1288', born: '1230', motto: 'Hospes eram, et suscepistis me', motto_en_gloss: 'I was a stranger, and you took me in', note_cs: 'Německého původu — přivedl první konvrše ze Slezska.', note_en: 'Of German origin — brought the first lay brothers from Silesia.' },
        { name: 'Domoslav', years: '1288–1310', born: '1250', motto: 'Littera manet, vox perit', motto_en_gloss: 'The letter remains, the voice perishes', note_cs: 'Založil skriptorium jako samostatnou dílnu, ne pouhý koutek knihovny.', note_en: 'Established the scriptorium as its own workshop, not merely a corner of the library.' },
        { name: 'Jindřich I.', years: '1310–1335', born: '1275', motto: 'Memento mori', motto_en_gloss: 'Remember you must die', note_cs: 'Zemřel na mor, co se toho roku prohnal krajem.', note_en: 'Died of the plague that swept the region that year.' },
        { name: 'Petr z Rokytné', years: '1335–1358', born: '1300', motto: 'De nostris, pro nostris', motto_en_gloss: 'Of our own, for our own', note_cs: 'Rodák z blízké vsi — první opat zvolený z místních, ne dosazený zvenčí.', note_en: 'A native of a nearby village — the first abbot elected from among the local brothers, not appointed from outside.' },
        { name: 'Blažej II.', years: '1358–1379', born: '1325', motto: 'Nomen sequitur virtutem', motto_en_gloss: 'The name follows virtue', note_cs: 'Jmenován po předku ze zbožnosti, ne z příbuzenství.', note_en: 'Named after his predecessor out of piety, not kinship.' },
        { name: 'Racek', years: '1379–1408', born: '1345', motto: 'Diu et in pace', motto_en_gloss: 'Long, and in peace', note_cs: 'Nejdelší funkční období rodokmenu — 29 let klidu před bouří.', note_en: "The longest tenure in the lineage — 29 years of calm before the storm." },
        { name: 'Silvestr', years: '1408–1434', born: '1370', motto: 'In tempestate, statio', motto_en_gloss: 'In the storm, a haven', note_cs: 'Opat husitských válek. Klášter přežil, ne beze ztrát — část knihovny byla zachráněna jen díky včasnému ukrytí.', note_en: 'The abbot of the Hussite Wars. The monastery survived, not unscathed — part of the library was saved only by being hidden in time.' },
        { name: 'Ambrož', years: '1434–1459', born: '1395', motto: 'Post ruinam, aedificatio', motto_en_gloss: 'After ruin, building', note_cs: 'Opat obnovy. Vrátil klášteru hospodářskou sílu po letech válečných útrap.', note_en: 'The abbot of rebuilding. Restored the monastery\'s economic strength after years of wartime hardship.' },
    ],

    // Současný stav (1465) — Bernard jako opat, Augustin jako jeho přímý
    // zástupce/prior. Bernard často cestuje mezi klášterem a Olomouckým
    // opatstvím (Dekret opata, Chronicon) — text zatím, žádný stavový
    // automat (viz hlavička souboru).
    CURRENT: {
        name: 'Bernard',
        born: '1420',
        since: '1459',
        motto: 'Fides sine dubio',
        motto_en_gloss: 'Faith without doubt',
        // Cesta k portrétu (public/portraits/, 192×232 px); null = placeholder.
        portraitUrl: '/portraits/abbot-bernard.webp',
        note_cs: 'Třináctý opat od založení. Často na cestách mezi klášterem a Olomouckým opatstvím — jedná s biskupstvím, dohlíží na záležitosti řádu ve městě.',
        note_en: 'The thirteenth abbot since the founding. Often travelling between the monastery and the Olomouc Abbey — dealing with the bishopric, overseeing the order\'s affairs in the city.',
        deputyName: 'Augustin',
        deputyPortraitUrl: '/portraits/prior-augustin.webp',
    },

    // Charakterové rysy Bernarda — určují VÁHU (ne jen text), jak silně
    // konkrétní akce ovlivní abbotFavor. Viz _abbotFavorMultiplier níže,
    // volané z CommitmentsSystem.resolveLocalAkter. Zatím jen Scriptorium
    // strana — živá mood hodnota aktéra 'klaster' v Chroniconu (core/engine.js)
    // se dnes počítá z frekvence favor-reportů, ne z charakteru; provázání
    // charakteru do TÉ hodnoty je budoucí krok (zásah do běžícího Chronicon
    // enginu, ne jen do Scriptoria — samostatné rozhodnutí).
    // abbot-persona-mrd (9.8.2026)
    TRAITS: [
        {
            id: 'prisny_ve_vire',
            name_cs: 'Přísný ve víře', name_en: 'Strict in Faith',
            desc_cs: 'Kacířské myšlenky ho zraní hluboko — každý opis pro kteroukoliv stranu bolí víc, než by čekal nezasvěcený.',
            desc_en: 'Heretical thoughts wound him deeply — every copy, for either side, stings more than an outsider would expect.',
        },
        {
            id: 'verny_rimu',
            name_cs: 'Věrný Římu', name_en: 'Loyal to Rome',
            desc_cs: 'Nakloněn katolické straně sporu — utrakvistické psaní ho zraní citelně víc než provolání Zelenohorské jednoty.',
            desc_en: 'Inclined toward the Catholic side of the dispute — an Utraquist letter wounds him noticeably more than a League proclamation.',
        },
    ],

    // Připravená zásoba budoucích opatů — následníci pro engine úmrtí/volby
    // (checkSuccession/_applySuccession níže). Chronicon core/engine.js drží
    // stejná id ('pribik'/'metodej'/'zacharias'/'bohuslav') — to je zdroj pravdy
    // pro shodu při nástupnictví (id-based, ne name-string matching).
    // Roky narození cíleně 50+ v roce 1465 (Bouvard, 15.8.2026) — vlastní
    // LINEAGE má historicky nástupní věk 33-39, ale nový standard pro
    // budoucí kandidáty je starší/zkušenější postava, ne mladík.
    // opat-nastupnictvi-mrd (15.8.2026)
    CANDIDATES: [
        {
            id: 'pribik',
            name: 'Přibík',
            born: '1410',
            motto: 'Iustitia cum clementia',
            motto_en_gloss: 'Justice with mercy',
            note_cs: 'Mírný soudce. Kacířské myšlenky ho zraní méně než Bernarda — ale hospodářské spory ho tíží víc.',
            note_en: 'A gentle judge. Heretical thoughts wound him less than they wound Bernard — but economic disputes weigh on him more.',
            portraitUrl: null, // ← sem cesta, až Bouvarde dodá obrázek
            traits: [
                { id: 'mirny_soudce', name_cs: 'Mírný soudce', name_en: 'Gentle Judge',
                  desc_cs: 'Kacířské myšlenky ho zraní méně než Bernarda.',
                  desc_en: 'Heretical thoughts wound him less than they wound Bernard.' },
                { id: 'citlivy_na_spory', name_cs: 'Citlivý na spory', name_en: 'Sensitive to Disputes',
                  desc_cs: 'Hospodářské spory ho tíží víc než ostatní.',
                  desc_en: 'Economic disputes weigh on him more than on others.' },
            ],
        },
        {
            id: 'metodej',
            name: 'Metoděj',
            born: '1408',
            motto: 'Sapientia thesaurus est',
            motto_en_gloss: 'Wisdom is a treasure',
            note_cs: 'Učenec. Nakloněn skriptoriu a knihovně nad hospodářstvím.',
            note_en: 'A scholar. Favours the scriptorium and library over the estate.',
            portraitUrl: null, // ← sem cesta, až Bouvarde dodá obrázek
            traits: [
                { id: 'ucenec', name_cs: 'Učenec', name_en: 'Scholar',
                  desc_cs: 'Nakloněn skriptoriu a knihovně nad hospodářstvím.',
                  desc_en: 'Favours the scriptorium and library over the estate.' },
            ],
        },
        {
            id: 'zacharias',
            name: 'Zachariáš',
            born: '1412',
            motto: 'Humilitas ante omnia',
            motto_en_gloss: 'Humility before all',
            note_cs: 'Pokorný. Skromný, hluboce zbožný — celoživotní tichá služba, dává přednost modlitbě před okázalostí úřadu.',
            note_en: 'Humble. Modest, deeply devout — a lifetime of quiet service, prefers prayer to the pomp of office.',
            portraitUrl: null, // ← sem cesta, až Bouvarde dodá obrázek
            traits: [
                { id: 'pokorny', name_cs: 'Pokorný', name_en: 'Humble',
                  desc_cs: 'Skromný, hluboce zbožný — dává přednost tichu modlitby před okázalostí úřadu.',
                  desc_en: 'Modest, deeply devout — prefers the quiet of prayer to the pomp of office.' },
            ],
        },
        {
            id: 'bohuslav',
            name: 'Bohuslav',
            born: '1415',
            motto: 'Cura rerum, cura animarum',
            motto_en_gloss: 'Care of things, care of souls',
            note_cs: 'Zkušený hospodář. Léta vedl hospodářství kláštera — hospodářské spory ho nerozhoupou tak snadno jako jiné.',
            note_en: "A seasoned steward. Ran the monastery's estate for years — economic disputes rattle him less easily than others.",
            portraitUrl: null, // ← sem cesta, až Bouvarde dodá obrázek
            // The only abbot who replaces Augustin as Prior (decision R-4, 24.12.2026).
            ownPrior: { name: 'Dětřich', portraitUrl: null },
            traits: [
                { id: 'hospodar', name_cs: 'Zkušený hospodář', name_en: 'Seasoned Steward',
                  desc_cs: 'Léta vedl hospodářství kláštera — hospodářské spory ho nerozhoupou tak snadno jako jiné.',
                  desc_en: "Ran the monastery's estate for years — economic disputes rattle him less easily than others." },
            ],
        },
    ],

    // ── Cestující opat (abbot-travel-mrd, 9.8.2026) ─────────────────────────
    // 3 polohy: přítomen v klášteře / na cestách / v Olomouckém opatství.
    // Váhovaný náhodný tick, self-guarded ~3 dny (mirror "jen na nějaká
    // období", ne denní přeskakování). Vysoké inquisitionHeat táhne pryč
    // (jedná s biskupem, hasí problém), vysoký abbotFavor táhne domů.
    LOCATIONS: {
        present: { icon: '🏠', name_cs: 'V klášteře', name_en: 'At the Monastery' },
        traveling: { icon: '🚶', name_cs: 'Na cestách', name_en: 'Traveling' },
        abbey: { icon: '🏛️', name_cs: 'V Olomouckém opatství', name_en: 'At the Olomouc Abbey' },
        captive: { icon: '⛓️', name_cs: 'V zajetí', name_en: 'In Captivity' }, // AbbotAmbush only, never picked by the tick
    },
    LOCATION_TICK_DAYS: 3,

    // Hours the abbot needs to reply to a petition, by where he is when it is sent.
    // Vacant see: the chapter answers for him. Captive: counted from his return (PetitionManager.replyAt).
    REPLY_HOURS: { present: 6, abbey: 24, traveling: 48, vacant: 24, captive: 6 },

    _replyPlace: function () {
        return this._isVacant() ? 'vacant' : (GameState.abbotLocation || 'present');
    },

    replyHours: function () {
        return this.REPLY_HOURS[this._replyPlace()];
    },

    replyNote: function () {
        return t('abbotReply.' + this._replyPlace()).replace('{h}', this.replyHours());
    },

    _locationWeights: function () {
        const favor = (GameState.secrets && GameState.secrets.abbotFavor) || 0;
        const heat = (GameState.secrets && GameState.secrets.inquisitionHeat) || 0;
        let w = { present: 40, traveling: 35, abbey: 25 };
        if (heat >= 50) { w.abbey += 25; w.present -= 15; w.traveling -= 10; }
        else if (heat >= 30) { w.abbey += 10; w.present -= 5; w.traveling -= 5; }
        if (favor >= 15) { w.present += 15; w.traveling -= 5; w.abbey -= 10; }
        else if (favor <= -15) { w.present -= 10; w.abbey += 10; }
        // ŽIVÝ Chronicon — klasterMood/vztah s Vrchností (sdílený svět,
        // ne jen tento hráč). Byl to přehmat nechat to jen lokální —
        // opat má být SDÍLENÁ persona, ne dvě oddělené postavy.
        if (typeof ChroniconSystem !== 'undefined' && ChroniconSystem._snap && Array.isArray(ChroniconSystem._snap.actors)) {
            const klaster = ChroniconSystem._snap.actors.find(a => a.id === 'klaster');
            if (klaster) {
                if (klaster.mood < 40) { w.abbey += 15; w.traveling += 5; w.present -= 15; }
                else if (klaster.mood >= 70) { w.present += 10; w.abbey -= 5; }
                const vrchnostRel = klaster.relations && klaster.relations.vrchnost;
                if (typeof vrchnostRel === 'number' && vrchnostRel < -20) { w.abbey += 15; w.present -= 10; }
            }
        }
        w.present = Math.max(5, w.present);
        w.traveling = Math.max(5, w.traveling);
        w.abbey = Math.max(5, w.abbey);
        return w;
    },

    _pickWeighted: function (w) {
        const total = w.present + w.traveling + w.abbey;
        let r = Math.random() * total;
        if (r < w.present) return 'present';
        r -= w.present;
        if (r < w.traveling) return 'traveling';
        return 'abbey';
    },

    _locationChangeFlavor: function (loc, isCs) {
        const texts = {
            present: { cs: 'Opat se vrátil do kláštera.', en: 'The abbot has returned to the monastery.' },
            traveling: { cs: 'Opat se vydal na cestu.', en: 'The abbot has set out on the road.' },
            abbey: { cs: 'Opat odjel jednat do Olomouckého opatství.', en: 'The abbot has departed to attend to matters at the Olomouc Abbey.' },
        };
        return isCs ? texts[loc].cs : texts[loc].en;
    },

    locationTick: function () {
        if (!GameState.abbotLocation) GameState.abbotLocation = 'present';
        if (AbbotAmbush.tick()) return;
        const now = Date.now();
        const dayMs = 24 * 60 * 60 * 1000;
        if (!GameState.abbotLocationNextTick) {
            GameState.abbotLocationNextTick = now + Math.round(dayMs * this.LOCATION_TICK_DAYS * 0.5);
            return;
        }
        if (now < GameState.abbotLocationNextTick) return;
        GameState.abbotLocationNextTick = now + dayMs * this.LOCATION_TICK_DAYS;

        const newLoc = this._pickWeighted(this._locationWeights());
        if (newLoc === GameState.abbotLocation) return; // beze změny, žádná notifikace navíc
        const leaving = GameState.abbotLocation === 'present';
        GameState.abbotLocation = newLoc;
        if (newLoc === 'traveling') AbbotAmbush.onDeparture();
        this.renderPill();

        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const isCs = lang !== 'en';
        if (typeof NotificationSystem !== 'undefined' && NotificationSystem.panel) {
            NotificationSystem.panel(this.LOCATIONS[newLoc].icon + ' ' + this._locationChangeFlavor(newLoc, isCs)
                + (leaving && this._playerIsPrior() ? ' ' + t('priorOffice.leaving') : ''), 'system');
        }
        // ZPĚT do Chroniconu (abbot-travel-mrd, 9.8.2026) — dřív jednosměrné
        // (svět → poloha), teď i poloha → svět. Osobní přítomnost v Olomouci
        // = skutečné jednání s biskupstvím, přispívá do sdíleného signálu
        // stejně jako mše/Kategorie D (mirror _reportActorFavorIfNewDay).
        if (newLoc === 'abbey' && typeof ChroniconSystem !== 'undefined' && ChroniconSystem._reportActorFavorIfNewDay) {
            ChroniconSystem._reportActorFavorIfNewDay('klaster');
        }
        if (typeof Game !== 'undefined' && Game.save) Game.save();
    },

    renderPill: function () {
        const loc = GameState.abbotLocation || 'present';
        const def = this.LOCATIONS[loc];
        const iconEl = document.getElementById('pill-abbot-icon');
        const valEl = document.getElementById('pill-abbot-val');
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (iconEl) iconEl.textContent = def.icon;
        if (valEl) valEl.textContent = lang === 'en' ? def.name_en : def.name_cs;
    },

    openTab: function () {
        if (typeof UI !== 'undefined' && UI.switchScreen) UI.switchScreen('library');
        const btn = document.getElementById('lib-tab-opat');
        if (typeof UI !== 'undefined' && UI.switchLibraryTab && btn) UI.switchLibraryTab('opat', btn);
    },

    // Váhování abbotFavorDelta podle charakteru AKTUÁLNÍHO opata. Volané z
    // CommitmentsSystem.resolveLocalAkter TĚSNĚ před zápisem do
    // GameState.secrets.abbotFavor — inquisitionHeatDelta zůstává
    // nedotčený (to je objektivní riziko, ne osobní reakce opata).
    // opat-nastupnictvi-mrd (15.8.2026, revize) — rozšířeno o Přibíka/
    // Metoděje/Zachariáše/Bohuslava. Přibíkova "hospodářské spory" polovina
    // traitu teď mechanická přes 'vrchnost' (hranicni_listina jediná
    // s abbotFavorDelta — erbovník je vanity, žádný spor).
    _abbotFavorMultiplier: function (actorId, letterKey) {
        const knownId = GameState.knownAbbotId || 'bernard';

        // Vrchnost (Kategorie B) — jen hraniční listina nese abbotFavorDelta.
        if (actorId === 'vrchnost') {
            return (knownId === 'pribik') ? 1.8 : 1.0;
        }

        if (actorId !== 'kacirska') return 1.0; // Přísný ve víře cílí jen na herezi, D-kategorie beze změny pro kteréhokoliv opata

        // Přibík — Mírný soudce: kacířství ho bolí míň než Bernarda, žádná
        // "Věrný Římu" váha na konkrétní dopisy (ten trait nemá).
        if (knownId === 'pribik') return 0.7;

        // Metoděj — Učenec: bez traitu vůči herezi, neutrální základ.
        if (knownId === 'metodej') return 1.0;

        // Zachariáš — Pokorný, Bohuslav — Zkušený hospodář: žádný z obou traitů
        // se netýká hereze, neutrální základ (mirror Metoděj).
        if (knownId === 'zacharias' || knownId === 'bohuslav') return 1.0;

        // Bernard (default) — Přísný ve víře + Věrný Římu, beze změny.
        let mult = 1.5; // Přísný ve víře — obecný základ pro celou Kategorii C
        if (letterKey === 'utrakvisticky_opis') mult *= 1.3;   // Věrný Římu — extra bolest
        else if (letterKey === 'zelenohorska_provolani') mult *= 0.8; // Věrný Římu — soucit s vlastní stranou
        return mult;
    },


    // Fuzzy popis abbotFavor — mirror DecaySystem.miceFuzzyShort stylu,
    // ale inline text (ne i18n dictionary — mirror letters.js/Zakázky
    // katalog vzoru pro obsahově těžké, ne mechanicky sdílené texty).
    _favorFuzzy: function (favor, isCs) {
        if (favor >= 15) return isCs ? '🙏 Opat vás chová ve zvláštní přízni.' : "🙏 The abbot holds you in special favour.";
        if (favor >= 5) return isCs ? '✅ Opat je s vámi spokojen.' : '✅ The abbot is pleased with you.';
        if (favor > -5) return isCs ? '➖ Opat vás nezná blíže, ani v dobrém, ani ve zlém.' : "➖ The abbot does not know you well, for good or ill.";
        if (favor > -15) return isCs ? '⚠️ Opat vás sleduje s jistou obezřetností.' : '⚠️ The abbot watches you with some wariness.';
        return isCs ? '🔥 Opat má o vás vážné pochybnosti.' : '🔥 The abbot has serious doubts about you.';
    },

    // ── Nástupnictví (opat-nastupnictvi-mrd, 15.8.2026) ─────────────────────
    // Hra běží ve fixním roce 1465 (žádná herní roková progrese dnes —
    // viz core/ui.js _toGameDate), takže "since" nového opata je vždy
    // '1465', žádný TimeSys.gameYear() neexistuje. Reálná roková progrese
    // (Nový rok → 1466 atd.) je otevřený backlog bod, mimo scope tady.

    // Efektivní CURRENT — statický Bernard, dokud nedošlo k nástupnictví,
    // jinak poskládaný záznam z CANDIDATES. Augustin vždy ze statického
    // CURRENT; jeho úřad podle situace určuje _renderDeputy.
    getCurrentAbbot: function () {
        const knownId = GameState.knownAbbotId || 'bernard';
        if (knownId === 'bernard') return this.CURRENT;
        const candidate = this.CANDIDATES.find(c => c.id === knownId);
        if (!candidate) return this.CURRENT; // neznámé ID, tichý fallback
        return {
            name: candidate.name,
            born: candidate.born,
            since: '1465',
            motto: candidate.motto,
            motto_en_gloss: candidate.motto_en_gloss,
            portraitUrl: candidate.portraitUrl,
            note_cs: candidate.note_cs,
            note_en: candidate.note_en,
            deputyName: candidate.ownPrior ? candidate.ownPrior.name : this.CURRENT.deputyName,
            deputyPortraitUrl: candidate.ownPrior ? candidate.ownPrior.portraitUrl : this.CURRENT.deputyPortraitUrl,
        };
    },

    getCurrentTraits: function () {
        const knownId = GameState.knownAbbotId || 'bernard';
        if (knownId === 'bernard') return this.TRAITS;
        const candidate = this.CANDIDATES.find(c => c.id === knownId);
        return (candidate && candidate.traits) ? candidate.traits : this.TRAITS;
    },

    _currentOrdinal: function () {
        return 13 + ((GameState.abbotLineageExtra && GameState.abbotLineageExtra.length) || 0);
    },

    // Favor carryover — zrcadlo existující ChroniconSystem.js normalizace
    // (relations['klaster'] = clamp(50 + abbotFavor, 0, 100)), obráceně.
    // persona.influence.abbot (0-100, −1 týdně) = obecná pověst mezi
    // klérem, ne osobní vztah s předchůdcem — dělení /2.5 tlumí extrém.
    _successionFavorSeed: function () {
        const influence = (GameState.persona && GameState.persona.influence && GameState.persona.influence.abbot) || 0;
        const seed = Math.round((influence - 50) / 2.5);
        return Math.max(-20, Math.min(20, seed));
    },

    // Detekce změny identity z Chronicon snapshotu — volané denním tickem
    // (mirror locationTick cadence, core/game.js). Levný no-op ve většině
    // dnů (snapshot se stejně mění ~1×/den).
    checkSuccession: function () {
        if (!GameState.knownAbbotId) GameState.knownAbbotId = 'bernard';
        if (typeof ChroniconSystem === 'undefined' || !ChroniconSystem._snap || !Array.isArray(ChroniconSystem._snap.actors)) return;
        const klaster = ChroniconSystem._snap.actors.find(a => a.id === 'klaster');
        if (!klaster || !klaster.abbotId) return;
        if (klaster.abbotId === GameState.knownAbbotId) return;
        this._applySuccession(klaster.abbotId);
    },

    _applySuccession: function (newAbbotId) {
        const candidate = this.CANDIDATES.find(c => c.id === newAbbotId);
        if (!candidate) return; // neznámé ID (budoucí rozšíření Chronicon strany bez aktualizace CANDIDATES), tichý no-op

        const old = this.getCurrentAbbot();
        if (!GameState.abbotLineageExtra) GameState.abbotLineageExtra = [];
        GameState.abbotLineageExtra.push({
            name: old.name, years: `${old.since}–1465`, born: old.born,
            motto: old.motto, motto_en_gloss: old.motto_en_gloss,
            note_cs: old.note_cs, note_en: old.note_en,
        });

        GameState.secrets = GameState.secrets || {};
        GameState.secrets.abbotFavor = this._successionFavorSeed();
        AbbotAmbush.cancel(); // whoever was held, the new abbot is not
        GameState.abbotLocation = 'present';
        GameState.knownAbbotId = newAbbotId;

        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const isCs = lang !== 'en';
        const ordinal = this._currentOrdinal();
        const msgCs = `Opat ${old.name} zemřel. Bratr ${candidate.name} byl zvolen ${ordinal}. opatem od založení kláštera.`;
        const msgEn = `Abbot ${old.name} has died. Brother ${candidate.name} has been elected the ${ordinal}th abbot since the monastery's founding.`;
        if (typeof Game !== 'undefined' && Game.addKronikaEntry) {
            Game.addKronikaEntry('major', msgCs, msgEn, `Abbas ${old.name} obiit.`);
        }
        if (typeof NotificationSystem !== 'undefined' && NotificationSystem.panel) {
            NotificationSystem.panel('🕯️ ' + (isCs ? msgCs : msgEn), 'system');
        }
        Object.assign(this._priorOffice(), { warnedAt: 0, newAbbot: true }); // a dead abbot's warning is void
        const now = this.getCurrentAbbot();
        if (!this._playerIsPrior() && now.deputyName !== old.deputyName) {
            this._announce(candidate.ownPrior ? 'priorOffice.replaced' : 'priorOffice.restored', { abbot: now.name, name: now.deputyName }, 'Prior novus constitutus est.');
        }
        if (typeof Game !== 'undefined' && Game.save) Game.save();
    },

    // Portrétní medailon — dvojitý zlatý rám, zaoblené dolní rohy (mirror
    // románského okna/výklenku), rohové kudrlinky, placeholder dokud
    // Bouvarde nedodá skutečný soubor (portraitUrl zůstává null).
    // small = Augustin: poloviční rám, bez živého portrétu opata.
    _portraitFrame: function (portraitUrl, small) {
        // abbot-persona-mrd (9.8.2026) — přednost živému Chronicon snapshotu
        // (abbot.portrait, nastaví GM přes "Dekret opata" panel), fallback
        // na statické CURRENT.portraitUrl, pak placeholder.
        const liveUrl = (!small && typeof ChroniconSystem !== 'undefined' && ChroniconSystem._snap && ChroniconSystem._snap.abbot)
            ? ChroniconSystem._snap.abbot.portrait : null;
        const url = liveUrl || portraitUrl;
        return `
            <div style="position:relative; ${small ? 'width:110px; height:130px;' : 'width:206px; height:246px;'} flex-shrink:0;">
                <div style="position:absolute; inset:0; border:3px double #c5a059; border-radius:${small ? '6px 6px 36px 36px' : '8px 8px 66px 66px'}; background:linear-gradient(180deg, rgba(197,160,89,0.10), rgba(197,160,89,0.02)); box-shadow:0 2px 6px rgba(0,0,0,0.15);"></div>
                <div style="position:absolute; inset:7px; border-radius:${small ? '3px 3px 30px 30px' : '4px 4px 60px 60px'}; overflow:hidden; display:flex; align-items:center; justify-content:center; background:rgba(0,0,0,0.12);">
                    ${url
                        ? `<img src="${url}" alt="" style="width:100%; height:100%; object-fit:cover;">`
                        : `<span style="font-size:2.4rem; opacity:0.3;">🧔</span>`}
                </div>
                <span style="position:absolute; top:-7px; left:-5px; font-size:0.85rem; color:#c5a059; opacity:0.75;">❦</span>
                <span style="position:absolute; top:-7px; right:-5px; font-size:0.85rem; color:#c5a059; opacity:0.75; display:inline-block; transform:scaleX(-1);">❦</span>
            </div>`;
    },

    // Opat zemřel a kapitula ještě nezvolila nástupce (Chronicon: 3 týdny).
    _isVacant: function () {
        const actors = (typeof ChroniconSystem !== 'undefined' && ChroniconSystem._snap && ChroniconSystem._snap.actors) || [];
        const klaster = Array.isArray(actors) ? actors.find(a => a.id === 'klaster') : null;
        return !!(klaster && klaster.status === 'mrtvy');
    },

    _playerIsPrior: function () {
        return !!(GameState.rank && GameState.rank.monastic === 'prior');
    },

    // Prior je jen jeden: dokud jím není hráč, je to Augustin; pak je Augustin
    // opatův kaplan a písař. augustin-prior-role-dossier-2026-12-24.md
    _renderDeputy: function (c) {
        const playerPrior = this._playerIsPrior();
        const augustin = this.CURRENT.deputyName;
        const past = GameState.abbotLineageExtra || [];
        const previous = past.length ? this.CANDIDATES.find(cd => cd.name === past[past.length - 1].name) : null;
        const note = playerPrior ? t('abbotTab.chaplainNote')
            : (GameState.knownAbbotId || 'bernard') === 'bernard' ? t('abbotTab.priorAppointed')
            : t(c.deputyName !== augustin ? 'abbotTab.priorReplaced' : previous && previous.ownPrior ? 'abbotTab.priorRestored' : 'abbotTab.priorConfirmed').replace('{abbot}', c.name);
        // While the player is Prior, the man beside the abbot is always Augustin.
        const name = playerPrior ? augustin : c.deputyName;
        const portrait = playerPrior ? this.CURRENT.deputyPortraitUrl : c.deputyPortraitUrl;
        return `
                <div style="display:flex; flex-wrap:wrap; justify-content:center; gap:16px; align-items:flex-start;">
                    ${this._portraitFrame(portrait, true)}
                    <div style="flex:1 1 220px; font-size:0.8rem;">
                        <strong>${name}</strong> — ${t(playerPrior ? 'abbotTab.chaplainLabel' : 'abbotTab.priorLabel')}
                        <div style="font-size:0.78rem; opacity:0.75; font-style:italic; margin-top:4px;">${note}</div>
                        <div style="font-size:0.78rem; opacity:0.75; margin-top:6px;">${t('abbotTab.priorWhat')}</div>
                        <div style="font-size:0.78rem; margin-top:6px; color:#a08040;">${t(playerPrior ? 'abbotTab.playerPrior' : 'abbotTab.priorPath')}</div>
                    </div>
                </div>${playerPrior ? this._renderPriorOffice() : ''}`;
    },

    // ── The player as Prior (living-community-mrd-2026-12-24, L-3) ──────────
    // 1. Once per absence of the abbot he may approve one waiting petition; when the
    //    abbot is back (or a new one is elected) he judges it: favour up or down.
    // 2. At favour <= RECALL_FAVOR the abbot warns him, and recalls him if the favour
    //    is still that low RECALL_DAYS later.
    // State: GameState.priorOffice = { act: { cs, en, ts } | null, warnedAt, newAbbot }
    // (newAbbot = just elected, he does not know the player yet: only the warning text differs)
    RECALL_FAVOR: -15,
    RECALL_DAYS: 7,
    JUDGE_PRAISE: 3,            // favour, and the same amount of influence with the abbot
    JUDGE_BLAME: -5,

    _priorOffice: function () {
        if (!GameState.priorOffice) GameState.priorOffice = { act: null, warnedAt: 0 };
        return GameState.priorOffice;
    },

    _abbotAway: function () {
        return this._isVacant() || (GameState.abbotLocation || 'present') !== 'present';
    },

    _favor: function () {
        return (GameState.secrets && GameState.secrets.abbotFavor) || 0;
    },

    _praiseChance: function () {
        return Math.max(0.2, Math.min(0.9, 0.5 + this._favor() * 0.02));
    },

    // Chronicle in both languages + toast and bell in the current one.
    _announce: function (key, vars, la, icon) {
        const text = lang => Object.keys(vars).reduce((s, v) => s.replace('{' + v + '}', typeof vars[v] === 'object' ? vars[v][lang] : vars[v]), tIn(key, lang));
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        Game.addKronikaEntry('important', text('cs'), text('en'), la);
        UI.notifyPanel((icon || '🗝️') + ' ' + text(lang === 'en' ? 'en' : 'cs'), 'system');
    },

    // Called by the game tick after locationTick / checkSuccession.
    checkPriorOffice: function () {
        const st = this._priorOffice();
        const abbot = this.getCurrentAbbot().name;
        if (st.act && !this._abbotAway()) {
            const praise = Math.random() < this._praiseChance();
            GameState.secrets = GameState.secrets || {};
            GameState.secrets.abbotFavor = this._favor() + (praise ? this.JUDGE_PRAISE : this.JUDGE_BLAME);
            if (praise && typeof PersonaSystem !== 'undefined' && PersonaSystem.addInfluence) PersonaSystem.addInfluence('abbot', this.JUDGE_PRAISE);
            this._announce(praise ? 'priorOffice.praised' : 'priorOffice.blamed', { abbot: abbot, matter: st.act }, praise ? 'Abbas priorem laudavit.' : 'Abbas priorem reprehendit.');
            st.act = null;
            Game.save();
        }
        if (!this._playerIsPrior() || this._isVacant()) return;
        if (this._favor() > this.RECALL_FAVOR) {
            st.newAbbot = false;
            if (st.warnedAt) {
                st.warnedAt = 0;
                this._announce('priorOffice.forgiven', { abbot: abbot }, 'Abbas priori ignovit.');
                Game.save();
            }
            return;
        }
        if (this._abbotAway()) return;
        if (!st.warnedAt) {
            st.warnedAt = Date.now();
            this._announce(st.newAbbot ? 'priorOffice.warnedNew' : 'priorOffice.warned', { abbot: abbot, days: String(this.RECALL_DAYS) }, 'Abbas priorem monuit.', '⚠️');
            Game.save();
            return;
        }
        if (Date.now() - st.warnedAt < this.RECALL_DAYS * 24 * 3600000) return;
        st.warnedAt = 0;
        RankSystem.recallPrior();
        this._announce('priorOffice.recalled', { abbot: abbot, name: this.getCurrentAbbot().deputyName }, 'Prior ab officio amotus est.');
        Game.save();
        if (UI.renderAll) UI.renderAll();
    },

    // Button on the Opat tab.
    askActAsPrior: function (kind, key) {
        const p = PetitionManager.pendingForAbbot().find(x => x.kind === kind && x.key === key);
        if (!p || p.own || !this._playerIsPrior() || !this._abbotAway() || this._priorOffice().act) { this.render(); return; }
        const lang = (GameState.settings && GameState.settings.language) === 'en' ? 'en' : 'cs';
        NotificationSystem.modal({
            icon: '🗝️',
            title: t('priorOffice.confirmTitle'),
            text: `<strong>${p[lang]}</strong><br><br>${this._riskText()}`,
            choices: [
                { label: t('priorOffice.approve'), type: 'primary', effect: () => this._actAsPrior(p) },
                { label: t('priorOffice.postpone'), type: 'default', effect: () => {} },
            ],
        });
    },

    _actAsPrior: function (p) {
        if (!PetitionManager.decideAsPrior(p.kind, p.key)) {
            UI.notify(t('priorOffice.notMet'), true); // the reason was already shown by the evaluation
            this.render();
            return;
        }
        this._priorOffice().act = { cs: p.cs, en: p.en, ts: Date.now() };
        this._announce('priorOffice.acted', { matter: p }, 'Prior vice abbatis petitionem approbavit.');
        Game.save();
        this.render();
    },

    _riskText: function () {
        const f = this._favor();
        return t('priorOffice.risk')
            .replace('{when}', t(this._isVacant() ? 'priorOffice.whenElected' : 'priorOffice.whenBack'))
            .replace('{odds}', t(this._isVacant() ? 'priorOffice.oddsUnknown' : f >= 5 ? 'priorOffice.oddsGood' : f > -5 ? 'priorOffice.oddsEven' : 'priorOffice.oddsBad'));
    },

    _renderPriorOffice: function () {
        const st = this._priorOffice();
        const lang = (GameState.settings && GameState.settings.language) === 'en' ? 'en' : 'cs';
        const line = (html, extra) => `<div style="font-size:0.8rem; margin-top:6px; ${extra || ''}">${html}</div>`;
        let h = `<div style="margin-top:14px; padding:10px 12px; border-radius:6px; border-left:3px solid var(--accent-gold); background:rgba(197,160,89,0.10);">
            <div style="font-size:0.72rem; font-weight:bold; opacity:0.7; text-transform:uppercase; letter-spacing:0.06em;">🗝️ ${t('priorOffice.title')}</div>`;
        if (st.warnedAt) {
            const days = Math.max(1, Math.ceil((st.warnedAt + this.RECALL_DAYS * 24 * 3600000 - Date.now()) / (24 * 3600000)));
            h += line('⚠️ ' + t('priorOffice.warning').replace('{days}', days), 'padding:6px 8px; border-radius:4px; background:rgba(192,57,43,0.10);');
        }
        if (st.act) {
            h += line(t('priorOffice.used').replace('{matter}', st.act[lang]).replace('{when}', t(this._isVacant() ? 'priorOffice.whenElected' : 'priorOffice.whenBack')));
        } else if (!this._abbotAway()) {
            h += line(t('priorOffice.abbotHere'));
        } else {
            const waiting = PetitionManager.pendingForAbbot();
            h += line(t(this._isVacant() ? 'priorOffice.canActVacant' : 'priorOffice.canAct') + ' ' + (waiting.length ? this._riskText() : t('priorOffice.nothing')));
            h += waiting.map(p => `<div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center; justify-content:space-between; margin-top:8px; padding:8px 10px; border-radius:6px; background:rgba(255,255,255,0.4);">
                <span style="font-size:0.8rem; flex:1 1 160px;">📜 ${p[lang]}</span>
                ${p.own ? `<span style="font-size:0.74rem; opacity:0.7; font-style:italic;">${t('priorOffice.own')}</span>`
                    : `<button class="craft-btn" style="font-size:0.74rem; padding:6px 10px;" onclick="AbbotSystem.askActAsPrior('${p.kind}','${p.key}')">${t('priorOffice.approve')}</button>`}
            </div>`).join('');
        }
        h += line(t('priorOffice.also'), 'opacity:0.75;');
        return h + '</div>';
    },

    // Volá RankSystem.promoteMonastic, když se priorem stane hráč.
    onPlayerPrior: function () {
        const name = this.getCurrentAbbot().deputyName;
        const key = name === this.CURRENT.deputyName ? 'abbotTab.handover' : 'abbotTab.handoverReplaced';
        const text = lang => tIn(key, lang).replace('{name}', name);
        if (typeof Game !== 'undefined' && Game.addKronikaEntry) {
            Game.addKronikaEntry('important', text('cs'), text('en'), 'Officium prioris traditum est.');
        }
        if (typeof NotificationSystem !== 'undefined' && NotificationSystem.panel) {
            NotificationSystem.panel('🗝️ ' + t(key).replace('{name}', name), 'system');
        }
    },

    _ornateDivider: function () {
        return `<div style="text-align:center; color:#c5a059; opacity:0.45; font-size:0.8rem; letter-spacing:0.3em; margin:12px 0;">❧ ❧ ❧</div>`;
    },

    render: function () {
        const el = document.getElementById('library-opat-content');
        if (!el) return;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const isCs = lang !== 'en';
        const favor = (GameState.secrets && GameState.secrets.abbotFavor) || 0;

        const fullLineage = this.LINEAGE.concat(GameState.abbotLineageExtra || []);
        const lineageHtml = fullLineage.map((a, i) => `
            <div style="display:flex; gap:10px; padding:10px 0; border-bottom:1px solid rgba(197,160,89,0.15);">
                <div style="font-size:0.7rem; opacity:0.5; min-width:26px; text-align:right;">${i + 1}.</div>
                <div>
                    <div style="font-weight:bold; font-size:0.88rem;">${a.name} <span style="font-weight:normal; opacity:0.6; font-size:0.78rem;">(${a.years}${a.born ? `, ${isCs ? 'nar.' : 'b.'} ${a.born}` : ''})</span></div>
                    ${a.motto ? `<div style="font-size:0.74rem; font-style:italic; color:#a08040; margin-top:2px;">„${a.motto}“ <span style="opacity:0.6;">— ${a.motto_en_gloss}</span></div>` : ''}
                    <div style="font-size:0.78rem; opacity:0.75; margin-top:3px;">${isCs ? a.note_cs : a.note_en}</div>
                </div>
            </div>`).join('');

        const c = this.getCurrentAbbot();
        const ordinal = this._currentOrdinal();
        el.innerHTML = `
            <div style="background:rgba(197,160,89,0.07); border:2px double rgba(197,160,89,0.4); border-radius:10px; padding:16px 18px; margin-bottom:16px;">
                <div style="font-size:0.72rem; opacity:0.6; letter-spacing:0.05em; text-transform:uppercase; margin-bottom:10px; text-align:center;">${this.MONASTERY_NAME_LAT}</div>
                ${this._isVacant() ? `<div style="font-size:0.85rem; text-align:center; padding:8px 12px; margin-bottom:12px; border-radius:6px; background:rgba(192,57,43,0.10);">🕯️ ${t(this._playerIsPrior() ? 'abbotTab.vacantPlayer' : 'abbotTab.vacantPrior').replace('{name}', c.deputyName)}</div>` : AbbotAmbush.cardHtml()}
                <div style="display:flex; flex-wrap:wrap; justify-content:center; gap:16px; align-items:flex-start;">
                    ${this._portraitFrame(c.portraitUrl)}
                    <div style="flex:1 1 220px;">
                        <div style="font-size:1.05rem; font-weight:bold;">${c.name}</div>
                        <div style="font-size:0.76rem; opacity:0.65; margin-bottom:4px;">${isCs ? 'nar.' : 'b.'} ${c.born} — ${isCs ? ordinal + '. opat, od' : ordinal + 'th abbot, since'} ${c.since}</div>
                        ${this._isVacant() ? '' : `<div style="font-size:0.78rem; margin-bottom:4px;">${this.LOCATIONS[GameState.abbotLocation || 'present'].icon} ${isCs ? this.LOCATIONS[GameState.abbotLocation || 'present'].name_cs : this.LOCATIONS[GameState.abbotLocation || 'present'].name_en} <span style="opacity:0.65;">— ${t(AbbotAmbush.isCaptive() ? 'abbotReply.cardCaptive' : 'abbotReply.card').replace('{h}', this.replyHours())}</span></div>`}
                        <div style="font-size:0.78rem; font-style:italic; color:#a08040;">„${c.motto}“ <span style="opacity:0.6;">— ${c.motto_en_gloss}</span></div>
                        <div style="font-size:0.78rem; margin-top:6px; display:flex; gap:6px; flex-wrap:wrap;">
                            ${this.getCurrentTraits().map(tr => `<span style="background:rgba(197,160,89,0.15); border-radius:4px; padding:2px 8px;" title="${isCs ? tr.desc_cs : tr.desc_en}">${isCs ? tr.name_cs : tr.name_en}</span>`).join('')}
                        </div>
                        <div style="font-size:0.8rem; opacity:0.8; margin-top:10px; font-style:italic;">${isCs ? c.note_cs : c.note_en}</div>
                        <div style="font-size:0.8rem; margin-top:10px; padding-top:10px; border-top:1px solid rgba(197,160,89,0.2);">
                            ${this._favorFuzzy(favor, isCs)}
                        </div>
                        ${(() => {
                            const heat = Math.round((GameState.secrets && GameState.secrets.inquisitionHeat) || 0);
                            const color = heat >= 60 ? '#c0392b' : heat >= 30 ? '#c5a059' : '#5a9a5a';
                            return `<div style="font-size:0.78rem; margin-top:8px;">
                                👁️ ${isCs ? 'Podezření' : 'Suspicion'}: <strong style="color:${color};">${heat}/100</strong>
                                <span style="opacity:0.6; font-style:italic;"> — ${isCs ? 'vysoké podezření drží opata pryč, v Olomouci' : 'high suspicion keeps the abbot away, in Olomouc'}</span>
                            </div>`;
                        })()}
                    </div>
                </div>
                ${this._ornateDivider()}
                ${this._renderDeputy(c)}
            </div>
            ${this._chroniconLiveSection(isCs)}
            ${(() => {
                const dead = HouseBonds._deadAbbotIds();
                const waiting = this.CANDIDATES.filter(cd => cd.id !== (GameState.knownAbbotId || 'bernard') && !dead.includes(cd.id));
                if (waiting.length === 0) return '';
                return `
            <div style="margin-bottom:16px;">
                <div style="font-size:0.72rem; opacity:0.6; font-style:italic; margin-bottom:8px;">
                    ${isCs ? '🕯️ V řádu čekají další bratři, jednou k nástupnictví způsobilí:' : '🕯️ Other brothers wait in the order, one day fit to succeed:'}
                </div>
                <div style="display:flex; gap:16px;">
                    ${waiting.map(cd => `
                        <div style="text-align:center;">
                            <div style="position:relative; width:52px; height:62px; margin:0 auto 4px;">
                                <div style="position:absolute; inset:0; border:2px double #c5a059; border-radius:4px 4px 20px 20px; opacity:0.7;"></div>
                                <div style="position:absolute; inset:4px; border-radius:2px 2px 16px 16px; overflow:hidden; display:flex; align-items:center; justify-content:center; background:rgba(0,0,0,0.1);">
                                    ${cd.portraitUrl ? `<img src="${cd.portraitUrl}" alt="" style="width:100%; height:100%; object-fit:cover;">` : `<span style="font-size:1.1rem; opacity:0.3;">🧔</span>`}
                                </div>
                            </div>
                            <div style="font-size:0.72rem; opacity:0.8;">${cd.name}</div>
                        </div>`).join('')}
                </div>
            </div>`;
            })()}
            ${HouseBonds.forHead()}
            <div style="font-size:0.72rem; opacity:0.6; letter-spacing:0.05em; text-transform:uppercase; margin-bottom:8px;">${isCs ? 'Rodokmen opatů' : 'Lineage of Abbots'}</div>
            <div>${lineageHtml}</div>
        `;
    },

    // Živá sekce z Chronicon snapshotu (abbot-persona-mrd, 9.8.2026) —
    // nálada/jmění/zásoby "legitimity" a vztahy s ostatními 10 aktéry
    // (relations pole, dřív jen interní pro engine, teď v exponovaném
    // snapshotu). Tichý fallback (prázdný string), pokud snapshot chybí/
    // je starý — mirror principu zbytku ChroniconSystem.
    _chroniconLiveSection: function (isCs) {
        if (typeof ChroniconSystem === 'undefined' || !ChroniconSystem._snap) return '';
        const actors = ChroniconSystem._snap.actors;
        if (!Array.isArray(actors)) return '';
        const klaster = actors.find(a => a.id === 'klaster');
        if (!klaster) return '';

        const nameById = {};
        actors.forEach(a => { nameById[a.id] = isCs ? a.label : (a.label_en || a.label); });

        const relEntries = klaster.relations
            ? Object.entries(klaster.relations)
                .filter(([id]) => nameById[id])
                .sort((a, b) => b[1] - a[1])
            : [];
        const relHtml = relEntries.map(([id, val]) => {
            const color = val > 20 ? '#5a9a5a' : val < -5 ? '#c0392b' : '#a0722d';
            const shown = Math.round(val);
            const sign = shown > 0 ? '+' : '';
            return `<span style="display:inline-block; margin:2px 6px 2px 0; font-size:0.76rem;">${nameById[id]}: <strong style="color:${color};">${sign}${shown}</strong></span>`;
        }).join('');

        return `
            <div style="background:rgba(90,120,150,0.07); border:1px solid rgba(90,120,150,0.2); border-radius:8px; padding:12px 16px; margin-bottom:16px;">
                <div style="font-size:0.72rem; opacity:0.6; letter-spacing:0.05em; text-transform:uppercase; margin-bottom:6px;">
                    ${isCs ? '🌍 Živý svět — Chronicon' : '🌍 The Living World — Chronicon'}
                </div>
                <div style="font-size:0.8rem;">
                    ${isCs ? 'Nálada' : 'Mood'}: <strong>${klaster.mood}</strong>/100 ·
                    ${isCs ? 'Jmění' : 'Wealth'}: <strong>${klaster.wealth}</strong>/100 ·
                    ${isCs ? 'Zásoby legitimity' : 'Legitimacy stores'}: <strong>${klaster.stores}</strong>
                </div>
                ${relHtml ? `<div style="margin-top:8px;">
                    <div style="font-size:0.7rem; opacity:0.6; margin-bottom:4px;">${isCs ? 'Vztahy s krajem' : 'Relations with the region'}:</div>
                    ${relHtml}
                </div>` : ''}
            </div>`;
    },
};