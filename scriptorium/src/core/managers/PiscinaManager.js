// ═══ src/core/managers/PiscinaManager.js ═══
// Extrakce z game.js (Krok 2 / D5, refactoring-audit-mrd-19-8-2026.md §2),
// 19.8.2026. Domain: Piscina (rybík). Původně Game.* na řádcích
// 1338–1751 (HEAD po D2+D3+D4). Chování beze změny — pouze přesun +
// přepsání this.removeItem/addItem -> Game.removeItem/addItem
// (D8/Inventory, needitováno) a self-referencí
// Game._piscinaNextId/_piscinaSyncAggregates/SADKY_PURIFY_DAYS/
// VYLOV_DRAIN_DAYS -> PiscinaManager.* (patřily do této domény,
// jen byly odkazovány přes Game. prefix).
//
// pond-audit-and-winter-mrd-2026-11-30 (O61-1..O61-7): hotfix (výlov na prázdném
// rybníku, nasazené druhy bez cesty ven), jedno pravidlo krmení (F-A), výlov
// s ponechanými plemennými rybami, zimní klid a průduchy v ledu. Zimní pravidla
// jsou herní fikce (historie: Q16 čeká na historika), parametry jsou [hypotéza].
const PiscinaManager = {
    // ── Parametry (herní ladění, ne historická data) ────────────────────────
    DAY_MS: 24 * 3600000,
    HOLE_OPEN_DAYS: 3,                 // průduch zamrzne po 3 dnech
    HOLE_CATCHES_PER_DAY: 2,           // odlovů na otevřený průduch a den
    HOLES_BY_TIER: { 0: 0, 1: 1, 2: 1, 3: 3 },
    FROST_PAUSE_CAP_DAYS: 5,           // max. doba zimního klidu dohnaná po offline (počasí mimo hru neznáme)
    NO_HOLE_WEAK_AFTER_DAYS: 14,       // led bez průduchu delší než tohle = oslabené ryby po tání
    WEAK_DAYS: 7,                      // oslabené ryby: tolik dní bez produkce plůdku
    VYLOV_KEEP_DEFAULT: 2,             // plemenné kapry ponechané při výlovu
    // O61-8 (approved 2 Dec 2026): fry per production step grows with the adult carp, but the carp of the pond
    // (all stages + fry waiting to be moved) are capped, so the herd cannot grow without limit. Both values are [hypothesis].
    ADULTS_PER_EXTRA_FRY: 20,          // +1 fry per production step for every 20 adult carp (1 + floor(adults / 20))
    CARP_CAP: 600,                     // max. carp in the pond (fry + young + adult + fry waiting to be moved)
    FEED_ITEMS: ['worms', 'fiber'],    // jedna řada krmiva pro ruční i automatické krmení
    FISH_ITEM: { kapr: 'carp', stika: 'stika', pstruh: 'pstruh', uhor: 'uhor' },

    _lang: function () { return (GameState.settings && GameState.settings.language) || 'cs'; },

    _piscinaNextId: function () {
        const p = GameState.piscina;
        p._fishIdSeq = (p._fishIdSeq || 0) + 1;
        return 'f' + p._fishIdSeq;
    },

    // Přepočte staré agregátní počty (p.fry/p.youngCarp/p.carp + jejich
    // *AddedAt) z fish[] — render i feedPiscina zůstávají beze změny,
    // čtou pořád stejná pole, jen teď jsou odvozená z entitního modelu.
    // Nejstarší řádek daného stádia určuje *AddedAt (nejblíž dokončení).
    // Počítá se JEN kapr — Breeding/Rearing/Carp Pond je narativně čistě
    // kaprový cyklus; ostatní druhy (štika/pstruh/úhoř) žijí ve fish[]
    // vedle, ale do těchhle starých agregátů nepatří (jinak by štika
    // navyšovala zobrazený počet kaprů).
    _piscinaSyncAggregates: function () {
        const p = GameState.piscina;
        if (!p || !p.fish) return;
        p.fish = p.fish.filter(r => r.qty > 0);
        const sumQty = (stage) => p.fish.filter(r => r.stage === stage && r.species === 'kapr').reduce((s, r) => s + r.qty, 0);
        const oldestAt = (stage) => {
            const rows = p.fish.filter(r => r.stage === stage && r.species === 'kapr');
            return rows.length ? Math.min(...rows.map(r => r.enteredStageAt)) : 0;
        };
        p.fry = sumQty('fry');
        p.fryAddedAt = p.fry > 0 ? oldestAt('fry') : 0;
        p.youngCarp = sumQty('young');
        p.youngAddedAt = p.youngCarp > 0 ? oldestAt('young') : 0;
        p.carp = sumQty('adult');
    },

    // ── Pomocné čtečky stavu ────────────────────────────────────────────────
    // ── Pond ledger (2 Dec 2026): counters only, no game rule reads them. `cur` = this calendar year, `total` = since the
    // ledger exists (older events are not counted). Keys: fryMade, fryCapped, pikeEaten_<fry|young>, pikeSp_<species>,
    // taken_<species>, stocked_<species>, harvests, iceCatches.
    _stat: function (key, qty) {
        const p = GameState.piscina;
        if (!p || !qty) return;
        const year = new Date().getFullYear();
        if (!p.stats) p.stats = { year: year, cur: {}, total: {} };
        if (p.stats.year !== year) { p.stats.year = year; p.stats.cur = {}; }
        p.stats.cur[key] = (p.stats.cur[key] || 0) + qty;
        p.stats.total[key] = (p.stats.total[key] || 0) + qty;
    },
    statsView: function () {
        const s = (GameState.piscina && GameState.piscina.stats) || { year: new Date().getFullYear(), cur: {}, total: {} };
        return { year: s.year === new Date().getFullYear() ? s.year : new Date().getFullYear(), cur: s.year === new Date().getFullYear() ? s.cur : {}, total: s.total || {} };
    },
    // Predation status for the UI: adult pike, and when the next weekly meal is due (null = no pike, or paused by ice).
    predationInfo: function () {
        const p = GameState.piscina;
        const pike = PiscinaManager._adultQty('stika');
        if (pike <= 0) return null;
        const WEEK = 7 * PiscinaManager.DAY_MS;
        const next = p.lastPredationAt ? p.lastPredationAt + WEEK : null;
        return { pike: pike, frozen: PiscinaManager.isFrozen(), nextAt: next, lastAt: (p.stats && p.stats.pikeLastAt) || 0, lastN: (p.stats && p.stats.pikeLastN) || 0 };
    },

    // All carp counted against CARP_CAP: every stage in the pond plus the fry waiting to be moved.
    carpTotal: function () {
        const p = GameState.piscina;
        return ((p && p.fish) || []).filter(r => r.species === 'kapr').reduce((s, r) => s + r.qty, 0) + ((p && p.pendingFry) || 0);
    },
    // Fry produced in one production step for the given number of adult carp.
    fryPerStep: function (adultCarp) {
        return 1 + Math.floor(Math.max(0, adultCarp) / PiscinaManager.ADULTS_PER_EXTRA_FRY);
    },

    _adultQty: function (species) {
        const p = GameState.piscina;
        return ((p && p.fish) || []).filter(r => r.stage === 'adult' && r.qty > 0 && (!species || r.species === species)).reduce((s, r) => s + r.qty, 0);
    },

    // Odebere až qty dospělých kusů druhu (nejstarší řádky první). Vrací skutečně odebraný počet.
    _takeAdults: function (species, qty) {
        const p = GameState.piscina;
        let remaining = Math.max(0, qty);
        const rows = ((p && p.fish) || []).filter(r => r.stage === 'adult' && r.species === species && r.qty > 0).sort((a, b) => a.enteredStageAt - b.enteredStageAt);
        for (const row of rows) {
            if (remaining <= 0) break;
            const take = Math.min(row.qty, remaining);
            row.qty -= take;
            remaining -= take;
        }
        return Math.max(0, qty) - remaining;
    },

    // Chovní kapři (rezerva) a kapři k odlovu. Rezerva platí pro VŠECHNY cesty ven (ruční sklizeň,
    // sádky, odlov pod ledem, výlov, automat), aby plození nikdy neskončilo omylem.
    keepCount: function () {
        return Math.min(PiscinaManager.vylovKeep(), PiscinaManager._adultQty('kapr'));
    },
    carpSurplus: function () {
        return Math.max(0, PiscinaManager._adultQty('kapr') - PiscinaManager.keepCount());
    },
    keepNotice: function () {
        const k = PiscinaManager.keepCount();
        return PiscinaManager._lang() === 'en'
            ? '🐠 ' + k + '× carp stay in the pond for breeding (change it in the pond view).'
            : '🐠 ' + k + '× kapr zůstává v rybníku na chov (změníš to ve správě chovu).';
    },

    hasFish: function () {
        const p = GameState.piscina;
        return !!(p && (p.fish || []).some(r => r.qty > 0));
    },

    // Led na rybníku = stejné pravidlo jako rybolov pod ledem (ScavengeManager._iceOk:
    // listopad–březen a ≥ 3 z posledních 5 dní s minimem ≤ −3 °C). Bez dat o počasí false.
    isFrozen: function () {
        const p = GameState.piscina;
        if (!p || p.tier < 1) return false;
        return typeof ScavengeManager !== 'undefined' && typeof ScavengeManager._iceOk === 'function' && !!ScavengeManager._iceOk();
    },

    isVylovActive: function () {
        const v = GameState.piscinaVylov;
        return !!(v && v.active);
    },

    _blockedByVylov: function () {
        if (!PiscinaManager.isVylovActive()) return false;
        UI.notify(PiscinaManager._lang() === 'en'
            ? '⏳ The pond is being drained — finish the harvest first.'
            : '⏳ Rybník se vypouští — nejdřív dokonči výlov.', true);
        return true;
    },

    // ── Krmení (O61-2, varianta F-A): jedno pravidlo pro ruční i automatické krmení ──
    // Hlad = čas od posledního krmení (lastFedAt). Úroveň 0–3 po 24/48/72 h; produkce
    // plůdku se prodlužuje o 25/50/75 % (interval DAY / (1 − penalizace)).
    hungerLevel: function (now) {
        const p = GameState.piscina;
        if (!p || !p.lastFedAt || !PiscinaManager.hasFish()) return 0;
        const days = ((now || Date.now()) - p.lastFedAt) / PiscinaManager.DAY_MS;
        return days < 1 ? 0 : days < 2 ? 1 : days < 3 ? 2 : 3;
    },
    hungerPenalty: function (now) { return [0, 0.25, 0.5, 0.75][PiscinaManager.hungerLevel(now)]; },

    feedItem: function () {
        return PiscinaManager.FEED_ITEMS.find(f => (GameState.inventory[f] || 0) >= 1) || null;
    },

    // Nasadí nakoupenou/darovanou rybu (stika/pstruh/uhor) přímo do rybníka
    // jako dospělý řádek — koupený kus je už vzrostlý, neprochází fry/young.
    // Konzolí testovatelné hned; tlačítko v UI přijde v Sprintu 7.
    stockFish: function (species, qty) {
        const p = GameState.piscina;
        if (p.tier < 3) { UI.notify(t('game.needPiscina1'), true); return; }
        if (PiscinaManager._blockedByVylov()) return;
        if ((GameState.inventory[species] || 0) < qty) { UI.notify(t('game.missingItem').replace('{item}', ItemsDB[species] ? ItemsDB[species].name : species), true); return; }
        Game.removeItem(species, qty);
        p.fish = p.fish || [];
        p.fish.push({ id: PiscinaManager._piscinaNextId(), species: species, stage: 'adult', qty: qty, enteredStageAt: Date.now() });
        PiscinaManager._stat('stocked_' + species, qty);
        PiscinaManager._piscinaSyncAggregates();
        Game.save(); UI.renderPiscina();
        const name = (typeof iName === 'function') ? iName(species) : species;
        UI.notify('🎣 ' + name + ' ×' + qty + ' → Piscina');
    },

    buildPiscina: function (tier) {
        const p = GameState.piscina;
        if (!GameState.researchedTechs.includes('tech_piscina')) { UI.notify(t('game.needDePiscibus'), true); return; }
        const costs = {
            1: { rock: 10, stick: 5 },
            2: { rock: 20, stick: 10, rope: 5 },
            3: { rock: 40, stick: 20, rope: 10 }
        };
        if (p.tier >= tier) { UI.notify(t('game.piscinaAlready'), true); return; }
        if (tier !== p.tier + 1) { UI.notify(t('game.piscinaTierOrder'), true); return; }
        const cost = costs[tier];
        if ((GameState.inventory['rock'] || 0) < cost.rock) { UI.notify(t('game.needStone') + ` (${cost.rock})`, true); return; }
        if ((GameState.inventory['stick'] || 0) < cost.stick) { UI.notify(t('game.needWood') + ` (${cost.stick})`, true); return; }
        if (cost.rope && (GameState.inventory['rope'] || 0) < cost.rope) { UI.notify(t('game.needRope') + ` (${cost.rope})`, true); return; }
        Game.removeItem('rock', cost.rock);
        Game.removeItem('stick', cost.stick);
        if (cost.rope) Game.removeItem('rope', cost.rope);
        p.tier = tier;
        Game.save(); UI.renderPiscina();
        UI.notify('🐟 ' + t('game.piscinaBuilt').replace('{tier}', tier));
    },

    addFry: function (qty) {
        const p = GameState.piscina;
        if (p.tier < 1) { UI.notify(t('game.needPiscina1'), true); return; }
        if ((GameState.inventory['fry'] || 0) < qty) { UI.notify(t('game.noFry'), true); return; }
        Game.removeItem('fry', qty);
        p.fish = p.fish || [];
        p.fish.push({ id: PiscinaManager._piscinaNextId(), species: 'kapr', stage: 'fry', qty: qty, enteredStageAt: Date.now() });
        PiscinaManager._piscinaSyncAggregates();
        Game.save(); UI.renderPiscina();
        UI.notify('💧 ' + t('game.fryAdded').replace('{qty}', qty));
    },

    feedPiscina: function () {
        const p = GameState.piscina;
        if (p.tier < 1) return;
        const lang = PiscinaManager._lang();
        if (PiscinaManager._blockedByVylov()) return;
        if (PiscinaManager.isFrozen()) {
            UI.notify(lang === 'en' ? '🧊 The fish rest under the ice and do not feed.' : '🧊 Ryby v zimě pod ledem nežerou.', true);
            return;
        }
        // feed-cooldown-fix-mrd (10.8.2026): lastFedAt se dřív jen nastavovalo,
        // nikdy nekontrolovalo — krmitelné donekonečna. Teď 1/den.
        const DAY = PiscinaManager.DAY_MS;
        if (p.lastFedAt && (Date.now() - p.lastFedAt) < DAY) {
            UI.notify(lang === 'en' ? '⚠️ Already fed today.' : '⚠️ Dnes už jsi nakrmil.', true);
            return;
        }
        if (!PiscinaManager.hasFish()) { UI.notify(t('game.piscinaEmpty'), true); return; }
        const feed = PiscinaManager.feedItem();
        if (!feed) {
            UI.notify(lang === 'en' ? '❌ You need feed: worms or fibre (1 per day).' : '❌ Potřebuješ krmivo: červy nebo trávu (1 ks denně).', true);
            return;
        }
        Game.removeItem(feed, 1);
        p.lastFedAt = Date.now();
        Game.save(); UI.renderPiscina();
        UI.notify('🌿 ' + t('game.piscinaFed'));
    },

    transferFry: function () {
        const p = GameState.piscina;
        if (!p || (p.pendingFry || 0) <= 0) { UI.notify(t('game.noFryPending'), true); return; }
        if (p.tier < 1) { UI.notify(t('game.needPiscina1'), true); return; }
        const qty = p.pendingFry;
        p.fish = p.fish || [];
        p.fish.push({ id: PiscinaManager._piscinaNextId(), species: 'kapr', stage: 'fry', qty: qty, enteredStageAt: Date.now() });
        p.pendingFry = 0;
        PiscinaManager._piscinaSyncAggregates();
        Game.save(); UI.renderPiscina();
        UI.notify('💧 ' + t('game.fryTransferred').replace('{qty}', qty));
    },

    harvestCarp: function (qty) {
        const p = GameState.piscina;
        if (PiscinaManager._blockedByVylov()) return;
        if (PiscinaManager.isFrozen()) { UI.notify(PiscinaManager._lang() === 'en' ? '🧊 The pond is frozen — cut an air hole and catch under the ice.' : '🧊 Rybník je zamrzlý — prosekej průduch a lov pod ledem.', true); return; }
        const surplus = PiscinaManager.carpSurplus();
        const limited = qty > surplus && p.carp > 0;
        qty = Math.min(qty, p.carp, surplus);
        if (qty <= 0) {
            UI.notify(p.carp > 0 ? PiscinaManager.keepNotice() : t('game.noCarp'), true);
            return;
        }
        PiscinaManager._takeAdults('kapr', qty);
        PiscinaManager._stat('taken_kapr', qty);
        PiscinaManager._piscinaSyncAggregates();
        Game.addItem('carp', qty);
        Game.save(); UI.renderPiscina();
        UI.notify('🐠 ' + t('game.carpHarvested').replace('{qty}', qty) + (limited ? ' ' + PiscinaManager.keepNotice() : ''));
    },

    // ═══════════════════════════════════════════════════════════════════════════
    // Zimní klid (O61-5): při ledu se zastaví zrání, produkce plůdku, predace a hlad.
    // Biologický důvod: v chladné vodě ryby nežerou a neporostou [obecně známé].
    // Implementace posunem časových razítek o uplynulou dobu — žádné dohánění po tání.
    // ═══════════════════════════════════════════════════════════════════════════
    _winterTick: function (p, now, dt) {
        const DAY = PiscinaManager.DAY_MS;
        const note = (cs, en) => {
            if (typeof NotificationSystem !== 'undefined' && NotificationSystem.panel) NotificationSystem.panel(PiscinaManager._lang() === 'en' ? en : cs, 'info');
        };
        if (p.holes && p.holes.length) {
            const before = p.holes.length;
            p.holes = p.holes.filter(h => h.openUntil > now);
            if (p.holes.length < before && PiscinaManager.isFrozen()) note('🧊 Průduch v ledu zamrzl.', '🧊 An air hole has frozen over.');
        }
        if (PiscinaManager.isFrozen()) {
            if (!p.wasFrozen && PiscinaManager.hasFish()) note('🧊 Rybník zamrzl — ryby odpočívají pod ledem. Prosekej průduch.', '🧊 The pond has frozen — the fish rest under the ice. Cut an air hole.');
            const pause = Math.min(dt, PiscinaManager.FROST_PAUSE_CAP_DAYS * DAY);
            p.wasFrozen = true;
            if (pause > 0) {
                (p.fish || []).forEach(r => { r.enteredStageAt = Math.min(now, r.enteredStageAt + pause); });
                if (p.lastFryProductionAt) p.lastFryProductionAt = Math.min(now, p.lastFryProductionAt + pause);
                if (p.lastPredationAt) p.lastPredationAt = Math.min(now, p.lastPredationAt + pause);
                if (p.lastFedAt) p.lastFedAt = Math.min(now, p.lastFedAt + pause);
                if (!PiscinaManager.openHoles(now).length) p.noHoleMs = (p.noHoleMs || 0) + pause;
                PiscinaManager._piscinaSyncAggregates();
            }
            return true;
        }
        if (p.wasFrozen) {
            p.wasFrozen = false;
            // Měkká penalizace (O61-6): dlouhý led bez průduchu = oslabené ryby po tání, bez úhynu.
            if ((p.noHoleMs || 0) >= PiscinaManager.NO_HOLE_WEAK_AFTER_DAYS * DAY && PiscinaManager.hasFish()) {
                p.weakUntil = now + PiscinaManager.WEAK_DAYS * DAY;
                if (typeof NotificationSystem !== 'undefined' && NotificationSystem.panel) {
                    NotificationSystem.panel('🧊 ' + (PiscinaManager._lang() === 'en'
                        ? 'The ice has melted. The fish are weakened after a long winter without an air hole — fry production resumes in a week.'
                        : 'Led roztál. Ryby jsou po dlouhé zimě bez průduchu oslabené — plůdek se začne množit za týden.'), 'warning');
                }
            }
            else if (PiscinaManager.hasFish()) note('🌤️ Led roztál — ryby se probouzejí, růst i krmení pokračují.', '🌤️ The ice has melted — the fish wake up; growth and feeding resume.');
            p.noHoleMs = 0;
            Game.save();
        }
        return false;
    },

    checkPiscinaGrowth: function () {
        const p = GameState.piscina;
        if (!p || p.tier < 1) return;
        p.fish = p.fish || [];
        const now = Date.now();
        const dt = p.lastGrowthTickAt ? Math.max(0, now - p.lastGrowthTickAt) : 0;
        p.lastGrowthTickAt = now;
        // Jednorázová milost: dosud se krmení nikde nevyhodnocovalo, takže staré savy nesmí
        // po nasazení pravidla začít hladové.
        if (!p.feedV2) { p.feedV2 = true; p.lastFedAt = now; }
        if (PiscinaManager._winterTick(p, now, dt)) return;

        const WEEK = 7 * 24 * 3600000;
        const WEEKS2 = 14 * 24 * 3600000;
        let changed = false;

        // Tier 1 → tier 2: každý plůdkový řádek zraje samostatně — vlastní
        // enteredStageAt, žádný sdílený timestamp k resetnutí cizím řádkem.
        if (p.tier >= 2) {
            p.fish.forEach(row => {
                if (row.stage === 'fry' && row.qty > 0 && now >= row.enteredStageAt + WEEK) {
                    row.stage = 'young';
                    row.enteredStageAt = now;
                    changed = true;
                }
            });
        }

        // Tier 2 → tier 3: každý řádek nedospělých kapřů zraje samostatně
        if (p.tier >= 3) {
            p.fish.forEach(row => {
                if (row.stage === 'young' && row.qty > 0 && now >= row.enteredStageAt + WEEKS2) {
                    row.stage = 'adult';
                    row.enteredStageAt = now;
                    changed = true;
                }
            });
        }

        // Tier 3: kaprový rybník produkuje plůdek jednou za 24 h; kolik kusů najednou, určuje celkový počet
        // dospělých (ne jednotlivé řádky): 1 + floor(dospělí / 20), nejvýš do CARP_CAP. Hlad interval
        // prodlužuje (F-A), oslabení po zimě produkci na čas zastaví.
        const DAY = PiscinaManager.DAY_MS;
        const carpQty = p.fish.filter(r => r.stage === 'adult' && r.species === 'kapr').reduce((s, r) => s + r.qty, 0);
        if (p.tier >= 3 && carpQty > 0) {
            if (p.lastFryProductionAt === undefined) p.lastFryProductionAt = now;
            if (p.weakUntil && now < p.weakUntil) {
                p.lastFryProductionAt = now;
            } else {
                const interval = DAY / (1 - PiscinaManager.hungerPenalty(now));
                if (now >= p.lastFryProductionAt + interval) {
                    const room = PiscinaManager.CARP_CAP - PiscinaManager.carpTotal();
                    const want = PiscinaManager.fryPerStep(carpQty);
                    const batch = Math.min(want, room);
                    if (batch > 0) { p.pendingFry = (p.pendingFry || 0) + batch; changed = true; }
                    PiscinaManager._stat('fryMade', batch);
                    PiscinaManager._stat('fryCapped', want - Math.max(0, batch));
                    p.lastFryProductionAt = now;
                }
            }
        }

        if (changed) {
            PiscinaManager._piscinaSyncAggregates();
            Game.save();
        }
    },

    // Štika — přirozená kontrola hejna (historicky doloženo, viz MRD sekce 4).
    // Týdně sežere 1 kus na štiku, vždy nejmladší dostupný řádek nekaprodravce
    // (young má přednost před fry — proxy za "nejslabší", bez simulace zdraví).
    // Nikdy nesahá na dospělé/tržní kusy — štika loví jen mezi dorůstajícími.
    checkPiscinaPredation: function () {
        const p = GameState.piscina;
        if (!p || !p.fish) return;
        if (PiscinaManager.isFrozen()) return;   // zimní klid: časovač posouvá _winterTick
        const stikaCount = p.fish.filter(r => r.stage === 'adult' && r.species === 'stika').reduce((s, r) => s + r.qty, 0);
        if (stikaCount <= 0) return;
        const now = Date.now();
        const WEEK = 7 * 24 * 3600000;
        if (p.lastPredationAt === undefined) p.lastPredationAt = now;
        if (now < p.lastPredationAt + WEEK) return;
        p.lastPredationAt = now;

        let remaining = stikaCount;
        const eaten = { fry: 0, young: 0 }, eatenSp = {};
        ['young', 'fry'].forEach(stage => {
            if (remaining <= 0) return;
            const rows = p.fish.filter(r => r.stage === stage && r.species !== 'stika' && r.qty > 0)
                .sort((a, b) => b.enteredStageAt - a.enteredStageAt); // nejmladší (nejnovější) nejdřív
            for (const row of rows) {
                if (remaining <= 0) break;
                const take = Math.min(row.qty, remaining);
                row.qty -= take;
                remaining -= take;
                eaten[stage] += take;
                eatenSp[row.species] = (eatenSp[row.species] || 0) + take;
            }
        });
        const eatenAll = eaten.fry + eaten.young;
        if (eatenAll > 0) {
            PiscinaManager._stat('pikeEaten_fry', eaten.fry);
            PiscinaManager._stat('pikeEaten_young', eaten.young);
            Object.keys(eatenSp).forEach(sp => PiscinaManager._stat('pikeSp_' + sp, eatenSp[sp]));
            p.stats.pikeLastAt = now; p.stats.pikeLastN = eatenAll;
            const lang = PiscinaManager._lang();
            UI.notify(lang === 'en'
                ? `🐊 The pike ate ${eatenAll} (${eaten.fry}× fry, ${eaten.young}× young) this week.`
                : `🐊 Štiky za týden sežraly ${eatenAll} ks (${eaten.fry}× plůdek, ${eaten.young}× mladí).`, true);
        }
        PiscinaManager._piscinaSyncAggregates();
        Game.save();
    },

    // Úlovek ryby z rybníka (štika, pstruh, úhoř) — VÝHRADNĚ hráčem/mnichem, nikdy konvršem.
    // Konvrš přiřazený do Piscina Manufaktura sklízí jen kapra, štika/pstruh/úhoř
    // se musí lovit ručně. (O61-1, R4: dřív existovala jen štika, nasazený pstruh a úhoř
    // z rybníka nešli vyndat.)
    catchFish: function (species, qty) {
        const p = GameState.piscina;
        const lang = PiscinaManager._lang();
        const itemId = PiscinaManager.FISH_ITEM[species];
        if (!itemId) return;
        if (PiscinaManager._blockedByVylov()) return;
        if (PiscinaManager.isFrozen()) { UI.notify(lang === 'en' ? '🧊 The pond is frozen — cut an air hole and catch under the ice.' : '🧊 Rybník je zamrzlý — prosekej průduch a lov pod ledem.', true); return; }
        qty = Math.min(qty, PiscinaManager._adultQty(species));
        if (qty <= 0) { UI.notify(lang === 'en' ? '❌ Nothing to catch.' : '❌ Není co ulovit.', true); return; }
        PiscinaManager._takeAdults(species, qty);
        PiscinaManager._stat('taken_' + species, qty);
        PiscinaManager._piscinaSyncAggregates();
        Game.addItem(itemId, qty);
        Game.save(); UI.renderPiscina();
        const name = (typeof iName === 'function') ? iName(itemId) : itemId;
        UI.notify('🎣 ' + name + ' ×' + qty);
    },
    catchPike: function (qty) { return PiscinaManager.catchFish('stika', qty); },

    // ═══════════════════════════════════════════════════════════════════════════
    // SÁDKY — per-instance zrání ryb po vylovení (reuse vzoru z CheeseSystem.js:
    // registrace instance + přesun 1 kusu mezi inventářovými sloty _fresh → _purified).
    // Rozdíl oproti sýru: instance je qty-vážená (stejný vzor jako Piscina fish[]
    // ze Sprintu 1), ne 1 instance na kus — víc kusů vylovených najednou sdílí
    // řádek, dokud se něco neodliší. Volitelná alternativa k přímému harvestCarp/
    // catchPike — hráč si vybere: rychlá sklizeň hned, nebo počkat na lepší kvalitu.
    // Gate: tech_piscina_administratio (součást "kompletní správy", viz MRD).
    // ═══════════════════════════════════════════════════════════════════════════

    SADKY_PURIFY_DAYS: 3,

    // Přesune dospělé kusy z rybníka do sádek (místo přímé sklizně do inventáře).
    // fishing-species-mrd (10.8.2026): NOVÁ funkce, mirror moveToSadky, ale
    // zdroj je volný úlovek z inventáře (rybaření-scavenge), ne dospělé kusy
    // z Piscina chovu. Jen kapr/štika mají _sadky_fresh pár — pstruh/úhoř
    // zatím ne (vědomé omezení rozsahu, MRD 10.8.2026, krok 3).
    // POZOR na nesoulad jmen: inventář+scavenge používá anglicky 'carp',
    // ale existující sádky/Piscina infrastruktura interně 'kapr' (viz
    // moveToSadky volání v GardenSystem.js) — štika je stejně v obou.
    SADKY_SUPPORTED_SPECIES: { carp: 'kapr', stika: 'stika' },
    stockCaughtFish: function (invSpecies, qty) {
        const lang = PiscinaManager._lang();
        if (!GameState.researchedTechs.includes('tech_piscina_administratio')) { UI.notify(t('game.needDePiscibus'), true); return; }
        const sadkySpecies = this.SADKY_SUPPORTED_SPECIES[invSpecies];
        if (!sadkySpecies) {
            UI.notify(lang === 'en' ? '❌ This species cannot be kept in the holding tank yet.' : '❌ Tenhle druh zatím do sádek nejde.', true);
            return;
        }
        const have = GameState.inventory[invSpecies] || 0;
        qty = Math.min(qty, have);
        if (qty <= 0) { UI.notify(lang === 'en' ? '❌ No catch to stock.' : '❌ Žádný úlovek k naskladnění.', true); return; }
        Game.removeItem(invSpecies, qty);

        if (!GameState.piscinaSadky) GameState.piscinaSadky = [];
        GameState.piscinaSadky.push({ id: PiscinaManager._piscinaNextId(), species: sadkySpecies, qty: qty, enteredAt: Date.now(), phase: 'fresh' });
        Game.addItem(sadkySpecies + '_sadky_fresh', qty);
        Game.save(); UI.renderPiscina();
        const name = (typeof iName === 'function') ? iName(invSpecies) : invSpecies;
        UI.notify('🏺 ' + name + ' ×' + qty + ' → ' + (lang === 'en' ? 'holding tank' : 'sádky'));
    },

    moveToSadky: function (species, qty) {
        const p = GameState.piscina;
        const lang = PiscinaManager._lang();
        if (!GameState.researchedTechs.includes('tech_piscina_administratio')) { UI.notify(t('game.needDePiscibus'), true); return; }
        if (PiscinaManager._blockedByVylov()) return;
        const rows = (p.fish || []).filter(r => r.stage === 'adult' && r.species === species && r.qty > 0).sort((a, b) => a.enteredStageAt - b.enteredStageAt);
        const total = rows.reduce((s, r) => s + r.qty, 0);
        const cap = species === 'kapr' ? PiscinaManager.carpSurplus() : total;
        qty = Math.min(qty, total, cap);
        if (qty <= 0) { UI.notify(species === 'kapr' && total > 0 ? PiscinaManager.keepNotice() : (lang === 'en' ? '❌ Nothing to move to the holding tank.' : '❌ Nic k přesunu do sádek.'), true); return; }
        let remaining = qty;
        for (const row of rows) {
            if (remaining <= 0) break;
            const take = Math.min(row.qty, remaining);
            row.qty -= take;
            remaining -= take;
        }
        PiscinaManager._piscinaSyncAggregates();

        if (!GameState.piscinaSadky) GameState.piscinaSadky = [];
        GameState.piscinaSadky.push({ id: PiscinaManager._piscinaNextId(), species: species, qty: qty, enteredAt: Date.now(), phase: 'fresh' });
        Game.addItem(species + '_sadky_fresh', qty);
        Game.save(); UI.renderPiscina();
        const name = (typeof iName === 'function') ? iName(species) : species;
        UI.notify('🏺 ' + name + ' ×' + qty + ' → ' + (lang === 'en' ? 'holding tank' : 'sádky'));
    },

    // Denní tick (self-guarded, volaný z tick smyčky vedle checkPiscinaGrowth).
    checkSadkyAging: function () {
        if (!GameState.piscinaSadky || !GameState.piscinaSadky.length) return;
        const now = Date.now();
        const DAY = 24 * 3600000;
        let advanced = 0;
        GameState.piscinaSadky.forEach(inst => {
            if (inst.phase === 'fresh' && inst.qty > 0 && now >= inst.enteredAt + PiscinaManager.SADKY_PURIFY_DAYS * DAY) {
                const oldId = inst.species + '_sadky_fresh';
                const newId = inst.species + '_sadky_purified';
                const moved = Math.min(GameState.inventory[oldId] || 0, inst.qty);
                if (moved > 0) {
                    GameState.inventory[oldId] -= moved;
                    GameState.inventory[newId] = (GameState.inventory[newId] || 0) + moved;
                }
                inst.phase = 'purified';
                advanced += moved;
            }
        });
        GameState.piscinaSadky = GameState.piscinaSadky.filter(inst => inst.qty > 0);
        if (advanced > 0) {
            if (typeof NotificationSystem !== 'undefined' && NotificationSystem.panel) {
                const lang = PiscinaManager._lang();
                NotificationSystem.panel('🏺 ' + (lang === 'en'
                    ? advanced + '× fish purified in the holding tank.'
                    : advanced + '× ryba se pročistila v sádkách.'), 'info');
            }
            Game.save();
        }
    },

    // ═══════════════════════════════════════════════════════════════════════════
    // VÝLOV — podzimní výlov rybníka (viz MRD sekce 7). Reuse existujících vzorů:
    // ad-hoc Date.now() timer (jako feedPiscina/checkPiscinaGrowth), Manufaktura
    // Conversi/bratr přiřazení (jako auto-collect blok) pro bonus, ne podmínku.
    // Gate: tech_piscina_administratio + podzimní měsíc (říjen/listopad, reálné
    // device datum — stejný vzor jako sezónní check ve WellSystem, ne TimeSys
    // hodina/den, protože jde o roční sezónu, ne o hodinu v rámci dne).
    // Sklízí kapra (nad počtem ponechaným na chov/zimu) a pstruha s úhořem.
    // Štika se NEsklidí automaticky — zůstává v rybníce jako kontrola hejna,
    // dokud ji hráč sám neuloví přes catchFish('stika').
    // ═══════════════════════════════════════════════════════════════════════════

    VYLOV_DRAIN_DAYS: 3,

    // Kolik kaprů se při výlovu ponechá (plemenní a zimní zásoba). Výchozí 2.
    vylovKeep: function () {
        const p = GameState.piscina;
        const k = (p && typeof p.vylovKeep === 'number') ? p.vylovKeep : PiscinaManager.VYLOV_KEEP_DEFAULT;
        return Math.max(0, Math.floor(k));
    },
    setVylovKeep: function (n) {
        const p = GameState.piscina;
        if (PiscinaManager._blockedByVylov()) return;
        n = Math.max(0, Math.min(Math.floor(Number(n) || 0), PiscinaManager._adultQty('kapr')));
        p.vylovKeep = n;
        Game.save(); UI.renderPiscina();
    },
    // Co by výlov teď vzal.
    vylovPlan: function () {
        const carp = PiscinaManager._adultQty('kapr');
        const keep = Math.min(PiscinaManager.vylovKeep(), carp);
        const carpTake = carp - keep;
        const pstruh = PiscinaManager._adultQty('pstruh');
        const uhor = PiscinaManager._adultQty('uhor');
        return { carp: carp, keep: keep, carpTake: carpTake, pstruh: pstruh, uhor: uhor, total: carpTake + pstruh + uhor };
    },
    vylovBlockedText: function () {
        const lang = PiscinaManager._lang();
        const plan = PiscinaManager.vylovPlan();
        if (plan.total > 0) return null;
        if (plan.carp > 0) {
            return lang === 'en'
                ? 'All ' + plan.carp + ' adult carp are kept for breeding. Lower the number kept, or wait for more to grow up.'
                : 'Všech ' + plan.carp + ' dospělých kaprů je ponecháno na chov. Sniž počet ponechaných, nebo počkej, až dorostou další.';
        }
        return lang === 'en' ? 'There are no adult fish to harvest in the pond.' : 'V rybníku nejsou dospělé ryby k vylovení.';
    },

    // Vzhled vypouštění: hladina klesá s uplynulým časem (rychleji na začátku). Jen zobrazení.
    vylovProgress: function () {
        const v = GameState.piscinaVylov;
        if (!v || !v.active) return null;
        const total = Math.max(1, v.readyAt - v.startedAt);
        const now = Date.now();
        const x = Math.min(1, Math.max(0, (now - v.startedAt) / total));
        return { x: x, level: (1 - x) * (1 - x), msLeft: Math.max(0, v.readyAt - now), ready: now >= v.readyAt };
    },
    // Napouštění po sklizni (~24 h, jen zobrazení).
    refillProgress: function () {
        const p = GameState.piscina;
        if (!p || !p.harvestedAt || PiscinaManager.isVylovActive()) return null;
        const x = (Date.now() - p.harvestedAt) / PiscinaManager.DAY_MS;
        if (x >= 1 || x < 0) return null;
        return { x: x, level: x };
    },
    waterLevel: function () {
        const vp = PiscinaManager.vylovProgress();
        if (vp) return vp.level;
        const rp = PiscinaManager.refillProgress();
        return rp ? rp.level : 1;
    },

    startVylov: function () {
        const p = GameState.piscina;
        const lang = PiscinaManager._lang();
        if (!GameState.researchedTechs.includes('tech_piscina_administratio')) { UI.notify(t('game.needDePiscibus'), true); return; }
        if (p.tier < 3) { UI.notify(t('game.piscinaUpgradeFirst'), true); return; }
        if (GameState.piscinaVylov && GameState.piscinaVylov.active) { UI.notify(t('game.busy'), true); return; }
        const month = new Date().getMonth() + 1; // reálné device datum (sezóna, ne hodina — jiný vzor než TimeSys)
        if (month !== 10 && month !== 11) {
            UI.notify(lang === 'en' ? '❌ The pond can only be drained in autumn (Oct–Nov).' : '❌ Rybník lze vypustit jen na podzim (říjen–listopad).', true);
            return;
        }
        const blocked = PiscinaManager.vylovBlockedText();
        if (blocked) { UI.notify('❌ ' + blocked, true); return; }
        const DAY = 24 * 3600000;
        GameState.piscinaVylov = { active: true, startedAt: Date.now(), readyAt: Date.now() + PiscinaManager.VYLOV_DRAIN_DAYS * DAY, notifiedReady: false };
        Game.save(); UI.renderPiscina();
        UI.notify(lang === 'en' ? '🚰 Sluices opened — the pond is draining.' : '🚰 Stavidla otevřena — rybník se vypouští.');
    },

    // Denní tick (volaný z tick smyčky) — jen jednorázová notifikace, jakmile
    // vypouštění doběhne. Samotná sklizeň čeká na ruční harvestVylov().
    checkVylovStatus: function () {
        const v = GameState.piscinaVylov;
        if (!v || !v.active) return;
        // Draining that began before the empty-pond guard existed (older saves): there is nothing to
        // harvest and every pond action is locked, so reopen the pond instead of making the player wait 3 days.
        // New drains cannot reach this state: startVylov refuses an empty plan and fish are only ever added.
        if (PiscinaManager.vylovPlan().total <= 0) {
            GameState.piscinaVylov = { active: false, startedAt: 0, readyAt: 0, notifiedReady: false };
            if (typeof NotificationSystem !== 'undefined' && NotificationSystem.panel) {
                NotificationSystem.panel('🚰 ' + (PiscinaManager._lang() === 'en'
                    ? 'The pond had no adult fish to harvest, so the sluices were closed again.'
                    : 'V rybníku nebyly dospělé ryby k vylovení, stavidla jsou znovu zavřená.'), 'info');
            }
            Game.save(); UI.renderPiscina();
            return;
        }
        if (v.notifiedReady) return;
        if (Date.now() >= v.readyAt) {
            v.notifiedReady = true;
            if (typeof NotificationSystem !== 'undefined' && NotificationSystem.panel) {
                const lang = PiscinaManager._lang();
                NotificationSystem.panel('🎣 ' + (lang === 'en'
                    ? 'The pond has been drained — the catch awaits at the dam.'
                    : 'Rybník je vypuštěn — úlovek čeká na hrázi.'), 'info');
            }
            Game.save();
        }
    },

    harvestVylov: function () {
        const p = GameState.piscina;
        const v = GameState.piscinaVylov;
        const lang = PiscinaManager._lang();
        if (!v || !v.active) { UI.notify(t('game.busy'), true); return; }
        if (Date.now() < v.readyAt) { UI.notify(lang === 'en' ? '⏳ The sluices are still draining.' : '⏳ Stavidla ještě vypouští.', true); return; }

        // Conversi/bratr přiřazený do Piscina — bonus na výnos, ne podmínka (MRD 3a)
        const hasHelp = (GameState.conversi || []).some(k => k.task === 'piscina')
            || ((GameState.dormitorium && GameState.dormitorium.brothers) || []).some(b => b.assignedTab === 'piscina');
        const mult = hasHelp ? 1.2 : 1.0;

        // Kapr nad počtem ponechaným na chov/zimu; pstruh a úhoř celé. Štika se
        // filtrem vylučuje záměrně — zůstává v rybníce, ulov je zvlášť.
        const plan = PiscinaManager.vylovPlan();
        const carpTaken = PiscinaManager._takeAdults('kapr', plan.carpTake);
        const carpQty = Math.round(carpTaken * mult);
        const pstruhQty = PiscinaManager._takeAdults('pstruh', plan.pstruh);
        const uhorQty = PiscinaManager._takeAdults('uhor', plan.uhor);
        if (carpQty > 0) Game.addItem('carp', carpQty);
        if (pstruhQty > 0) Game.addItem('pstruh', pstruhQty);
        if (uhorQty > 0) Game.addItem('uhor', uhorQty);
        const anything = (carpQty + pstruhQty + uhorQty) > 0;
        if (anything) {
            PiscinaManager._stat('harvests', 1);
            PiscinaManager._stat('taken_kapr', carpQty); PiscinaManager._stat('taken_pstruh', pstruhQty); PiscinaManager._stat('taken_uhor', uhorQty);
        }

        // Plevelná ryba/drobní — malý vedlejší výnos, prodá se rovnou chudině (charita, dle historického materiálu).
        // Jen když se opravdu něco vylovilo (O61-1, R2).
        let smallFishCoin = 0;
        if (anything) {
            smallFishCoin = 2 + Math.floor(Math.random() * 4);
            if (typeof CellariumSystem !== 'undefined' && CellariumSystem.addGrose) CellariumSystem.addGrose(smallFishCoin, { title: lang === 'en' ? 'Small fish' : 'Drobná ryba', source: lang === 'en' ? 'The poor' : 'Chudina', source_en: 'The poor' });
            if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addInfluence) PersonaSystem.addInfluence('village', 1);
        }

        PiscinaManager._piscinaSyncAggregates();
        GameState.piscinaVylov = { active: false, startedAt: 0, readyAt: 0, notifiedReady: false };
        p.harvestedAt = Date.now();   // spouští vizuální napouštění
        Game.save(); UI.renderPiscina();

        const kept = PiscinaManager._adultQty('kapr');
        const pikeLeft = PiscinaManager._adultQty('stika');
        const parts_cs = [], parts_en = [];
        if (carpQty > 0) { parts_cs.push(carpQty + '× kapr'); parts_en.push(carpQty + '× carp'); }
        if (pstruhQty > 0) { parts_cs.push(pstruhQty + '× pstruh'); parts_en.push(pstruhQty + '× trout'); }
        if (uhorQty > 0) { parts_cs.push(uhorQty + '× úhoř'); parts_en.push(uhorQty + '× eel'); }
        const msg = lang === 'en'
            ? `🎣 Autumn harvest: ${anything ? parts_en.join(', ') : 'nothing to bring in'}${hasHelp && carpQty > 0 ? ' (net-haulers\' help)' : ''}.` +
              (anything ? ` Small fish sold to the poor for ${smallFishCoin} g.` : '') +
              (kept > 0 ? ` ${kept}× carp kept in the pond.` : '') + (pikeLeft > 0 ? ' Pike remain in the pond — catch them separately.' : '')
            : `🎣 Podzimní výlov: ${anything ? parts_cs.join(', ') : 'nebylo co vylovit'}${hasHelp && carpQty > 0 ? ' (s pomocí sítětařů)' : ''}.` +
              (anything ? ` Drobná ryba prodána chudině za ${smallFishCoin} g.` : '') +
              (kept > 0 ? ` V rybníku zůstává ${kept}× kapr.` : '') + (pikeLeft > 0 ? ' Štiky zůstávají v rybníce — ulov je zvlášť.' : '');
        UI.notify(msg);
    },

    // ═══════════════════════════════════════════════════════════════════════════
    // PRŮDUCHY V LEDU (O61-5/O61-7, herní fikce, parametry [hypotéza]):
    // při ledu lze prosekat průduch (sekera, vigor). Otevřený průduch drží 3 dny, pak zamrzne.
    // Slouží jako vzduch pro ryby (bez něj po dlouhém ledu oslabení, ne úhyn) a jako vstup
    // pro odlov pod ledem (tech_ice_fishing): max. 2 kusy na průduch a den, přímo z rybníka.
    // ═══════════════════════════════════════════════════════════════════════════
    maxHoles: function () {
        const p = GameState.piscina;
        return (p && PiscinaManager.HOLES_BY_TIER[p.tier]) || 0;
    },
    openHoles: function (now) {
        const p = GameState.piscina;
        now = now || Date.now();
        return ((p && p.holes) || []).filter(h => h.openUntil > now);
    },
    _axe: function () {
        return ['iron_axe', 'stone_axe'].find(a => (GameState.inventory[a] || 0) > 0) || null;
    },

    cutHole: function () {
        const p = GameState.piscina;
        const lang = PiscinaManager._lang();
        if (!p || p.tier < 1) { UI.notify(t('game.needPiscina1'), true); return; }
        if (!PiscinaManager.isFrozen()) { UI.notify(lang === 'en' ? '❌ There is no ice on the pond to cut.' : '❌ Na rybníku není led k prosekání.', true); return; }
        if (PiscinaManager.openHoles().length >= PiscinaManager.maxHoles()) {
            UI.notify(lang === 'en' ? '❌ All air holes are already open.' : '❌ Všechny průduchy jsou už otevřené.', true); return;
        }
        const axe = PiscinaManager._axe();
        if (!axe) { UI.notify(lang === 'en' ? '❌ You need an axe to cut the ice.' : '❌ K prosekání ledu potřebuješ sekeru.', true); return; }
        if (typeof VigorSystem !== 'undefined' && !VigorSystem.canAct()) { UI.notify(t('game.vigor.exhausted'), true); return; }
        if (typeof VigorSystem !== 'undefined') VigorSystem.onScavenge('ice_cutting', 0);
        Game.useToolCharge(axe);
        const now = Date.now();
        p.holes = p.holes || [];
        p.holes.push({ openedAt: now, openUntil: now + PiscinaManager.HOLE_OPEN_DAYS * PiscinaManager.DAY_MS, day: '', n: 0 });
        Game.save(); UI.renderPiscina();
        UI.notify('🧊 ' + (lang === 'en' ? 'An air hole is cut in the ice.' : 'V ledu je prosekaný průduch.'));
    },

    // Odlov 1 ks pod ledem z vlastního rybníka (dospělá ryba libovolného druhu, vážené počtem).
    catchUnderIce: function () {
        const p = GameState.piscina;
        const lang = PiscinaManager._lang();
        if (!GameState.researchedTechs.includes('tech_ice_fishing')) { UI.notify(t('game.needTechAction'), true); return; }
        if (!PiscinaManager.isFrozen()) { UI.notify(t('game.iceTooThin'), true); return; }
        const open = PiscinaManager.openHoles();
        if (!open.length) { UI.notify(lang === 'en' ? '❌ Cut an air hole in the ice first.' : '❌ Nejdřív prosekej průduch v ledu.', true); return; }
        const today = new Date().toDateString();
        const hole = open.find(h => (h.day === today ? h.n : 0) < PiscinaManager.HOLE_CATCHES_PER_DAY);
        if (!hole) { UI.notify(lang === 'en' ? '❌ The holes give no more fish today.' : '❌ Dnes už z průduchů nic nepůjde.', true); return; }
        // Chovní kapři (rezerva) se pod ledem nelovějí; ostatní druhy a kapři nad rezervou ano.
        let carpLeft = PiscinaManager.carpSurplus();
        const cands = [];
        (p.fish || []).filter(r => r.stage === 'adult' && r.qty > 0 && PiscinaManager.FISH_ITEM[r.species]).forEach(r => {
            let w = r.qty;
            if (r.species === 'kapr') { w = Math.min(r.qty, carpLeft); carpLeft -= w; }
            if (w > 0) cands.push({ row: r, w: w });
        });
        const total = cands.reduce((s, c) => s + c.w, 0);
        if (total <= 0) {
            UI.notify(PiscinaManager._adultQty('kapr') > 0 ? PiscinaManager.keepNotice() : (lang === 'en' ? '❌ There are no adult fish in the pond.' : '❌ V rybníku nejsou dospělé ryby.'), true);
            return;
        }
        let roll = Math.random() * total;
        let row = cands[cands.length - 1].row;
        for (const c of cands) { if (roll < c.w) { row = c.row; break; } roll -= c.w; }
        row.qty -= 1;
        if (hole.day !== today) { hole.day = today; hole.n = 0; }
        hole.n++;
        PiscinaManager._stat('taken_' + row.species, 1);
        PiscinaManager._stat('iceCatches', 1);
        PiscinaManager._piscinaSyncAggregates();
        const itemId = PiscinaManager.FISH_ITEM[row.species];
        Game.addItem(itemId, 1);
        Game.save(); UI.renderPiscina();
        const name = (typeof iName === 'function') ? iName(itemId) : itemId;
        UI.notify('🎣 ' + name + ' ×1 (' + (lang === 'en' ? 'under the ice' : 'pod ledem') + ')');
    },

    // Zbývající odlovy dnes přes všechny otevřené průduchy (pro UI).
    iceCatchesLeft: function () {
        const today = new Date().toDateString();
        return PiscinaManager.openHoles().reduce((s, h) => s + Math.max(0, PiscinaManager.HOLE_CATCHES_PER_DAY - (h.day === today ? h.n : 0)), 0);
    },
};
