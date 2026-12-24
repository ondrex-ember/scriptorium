// ═══════════════════════════════════════════════════════════════════════════
// ManufacturaAdvisor — read-only advice for the Manufaktura (Cellarium) subtab
// (manufaktura-advisor-hub-mrd v0.2, step B, approved 16.12.2026).
//
// RULES
//  - NEVER writes GameState. Everything is computed on call from existing state.
//    That is why FarmyardSystem.getHunger / grazeCoverage are NOT called here: both
//    self-heal by writing to GameState. Their formulas are mirrored below instead.
//  - No timer. The caller (renderManufactura, step C/D) calls evaluate() on render.
//  - Does not change any game mechanic. Worker eligibility is a MIRROR of the filter
//    inline in ConversiManager.checkConversiChores — keep blockReason() identical to it
//    (tests drive a real tick and compare).
//  - Two layers (tech gate):
//      facts   — tech_manufactura_overview: card states, blocked workers, wage, free hands
//      counsel — tech_manufactura_consilium: "why now" hints and where-to-assign advice
//  - Hidden information stays hidden: the pest pressure of a hive (varroaRevealed) is never read.
//  - Texts are keys under manufactura.* (cs.js / en.js); this module returns keys + vars only.
//  - Not a historical claim: it only reports game state.
//  - Step E (manufaktura-expeditions-services-mrd v0.2): evaluate().errands = cards for the nine tasks without a workplace card
//    (expeditions, services, infirmary). Same rules: read-only, facts / counsel layers, keys only.
// ═══════════════════════════════════════════════════════════════════════════
const ManufacturaAdvisor = {
    TECH_FACTS: 'tech_manufactura_overview',
    TECH_COUNSEL: 'tech_manufactura_consilium',
    DAY: 24 * 60 * 60 * 1000,

    // Same order and sets as SaeculumSystem.renderManufactura.
    TAB_ORDER: ['dvur', 'kostel', 'hrbitov', 'zahony', 'sad', 'pole', 'vinohrad', 'apiarium', 'piscina', 'columbarium', 'athanor', 'scriptorium'],
    CONVERSI_CAPABLE: ['dvur', 'kostel', 'hrbitov', 'zahony', 'sad', 'apiarium', 'piscina', 'pole', 'vinohrad', 'columbarium'],
    // Hours between hive harvests per season (ApiaryManager.collectHive / the Apiarium tick). Winter: no harvest.
    COLLECT_HOURS: { spring: 16, summer: 8, autumn: 20 },
    // Pens the Dvůr tick cleans and feeds (ConversiManager, Dvůr section).
    PENS: ['henhouse', 'sheepfold', 'cowbyre', 'pigsty', 'goatpen', 'rabbitry', 'stable', 'donkeyStall'],
    GRAZING_PENS: ['goatpen', 'cowbyre', 'pigsty', 'stable', 'donkeyStall', 'henhouse', 'sheepfold'],
    BOARD_MAX: 5,
    // Step E (manufaktura-expeditions-services-mrd v0.2, O-E1/O-E8): the nine lay-brother tasks that have no workplace card.
    // Order of groups and tasks = order on screen. Cards only, no assign buttons (O-E5).
    ERRAND_GROUPS: [
        { id: 'expeditions', tasks: ['scavenge', 'doly', 'zvonarna'] },
        { id: 'services', tasks: ['focarius', 'trapline'] },
        { id: 'infirmary', tasks: ['servitor', 'coquus', 'balneator', 'hortulanus'] },
    ],
    // Tasks whose tick uses the common worker filter (blockReason). Focarius and the infirmary roles only count
    // "somebody is assigned" in the game code, so a tired or injured holder still counts there.
    ERRAND_ELIGIBILITY: ['trapline', 'hortulanus'],
    INFIRMARY_ROLES: ['servitor', 'coquus', 'balneator'],
    // Below this foraging availability the plant finds of an expedition are rare. [hypotéza] threshold for the hint only.
    SCAVENGE_LOW_AVAILABILITY: 0.5,

    // ── small helpers ────────────────────────────────────────────────────
    _lang: function () {
        return (GameState.settings && GameState.settings.language) === 'en' ? 'en' : 'cs';
    },
    _techs: function () {
        return GameState.researchedTechs || [];
    },
    hasFacts: function () {
        return this._techs().includes(this.TECH_FACTS);
    },
    hasCounsel: function () {
        return this._techs().includes(this.TECH_COUNSEL);
    },
    // Display name of a workplace (DormitoriumSpecializationDB), falling back to the key.
    tabName: function (tabKey) {
        const spec = (typeof DormitoriumSpecializationDB !== 'undefined') ? DormitoriumSpecializationDB[tabKey] : null;
        if (!spec) return tabKey;
        return this._lang() === 'en' ? (spec.name_en || spec.name) : spec.name;
    },
    // Text of a hint/board item: { key, vars } -> translated string.
    text: function (item) {
        let s = t('manufactura.' + item.key);
        const vars = item.vars || {};
        Object.keys(vars).forEach(k => { s = s.split('{' + k + '}').join(String(vars[k])); });
        return s;
    },
    // Text of a worker's reason: blockReason() / brotherReductions() result -> translated sentence part.
    reasonText: function (r, now) {
        const days = r.until ? Math.max(1, Math.ceil((r.until - (typeof now === 'number' ? now : Date.now())) / this.DAY)) : 0;
        return this.text({ key: 'reason.' + r.reason, vars: { value: r.value, limit: r.limit, days: days } });
    },
    _inv: function (id) {
        return (GameState.inventory && GameState.inventory[id]) || 0;
    },
    _isBuilt: function (st) {
        return !!(st && st.built);
    },

    // ── workers ──────────────────────────────────────────────────────────
    // Why a lay brother does not work right now, or null when he works. MIRROR of the filter
    // in ConversiManager.checkConversiChores (fatigue < 80, or < 90 with trait 'pilny'; mood >= 30;
    // not on penance, injured or away). Keep identical.
    blockReason: function (k, now) {
        const limit = Game._konvrsTraits(k).includes('pilny') ? 90 : 80;
        const fatigue = (typeof k.fatigue === 'number') ? k.fatigue : 0;
        if (!(fatigue < limit)) return { reason: 'fatigue', value: Math.round(fatigue), limit: limit };
        if (typeof k.mood === 'number' && k.mood < 30) return { reason: 'mood', value: Math.round(k.mood) };
        if (k.penanceUntil && k.penanceUntil > now) return { reason: 'penance', until: k.penanceUntil };
        if (k.injuredUntil && k.injuredUntil > now) return { reason: 'injured', until: k.injuredUntil };
        if (k.awayUntil && k.awayUntil > now) return { reason: 'away', until: k.awayUntil };
        return null;
    },

    // Output multiplier modifiers of a working brother (ConversiManager.dormitoriumBrotherMult):
    // illness x0.7, hunger x0.9. Returns [] when none.
    brotherReductions: function (b) {
        const out = [];
        if (b.conditions && Object.keys(b.conditions).length > 0) out.push({ reason: 'ill', mult: 0.7 });
        if (b.unfedStreak > 0) out.push({ reason: 'hungry', mult: 0.9 });
        return out;
    },

    // ── per-workplace data: availability, waiting work, hints ────────────
    // Every _scan_* returns { ok, needs?, gate?, resting?, waiting, hints[] }.
    // hints[] are { id, key, vars, impact } with impact 'LOSS' | 'GAIN' | 'INFO'; collected only when ctx.counsel.

    _hint: function (ctx, list, id, impact, vars) {
        if (ctx.counsel) list.push({ id: id, key: 'hint.' + id, vars: vars || {}, impact: impact });
    },

    // Mirror of FarmyardSystem.getHunger / grazeCoverage without their self-healing writes.
    _grazeCoverage: function (ctx) {
        if (ctx.season === 'spring' || ctx.season === 'summer') return 1;
        if (ctx.season === 'winter') return 0;
        let progress = (typeof Game !== 'undefined' && Game.seasonProgress) ? Game.seasonProgress() : 0.5;
        if (GameState.weather && GameState.weather.firstSnowAt) progress = Math.min(1, progress + 0.25);
        return Math.max(0, 1 - Math.pow(progress, 3));
    },
    _penHunger: function (key, st, ctx) {
        if (!st.lastFedAt) return 100;   // the game would start it at "now" (full)
        const hours = (ctx.now - st.lastFedAt) / 3600000;
        const grazeMult = this.GRAZING_PENS.includes(key) ? (1 - this._grazeCoverage(ctx)) : 1;
        return Math.max(0, Math.min(100, 100 - hours * (100 / 72) * grazeMult));
    },
    _penAnimals: function (key, st) {
        if (key === 'henhouse') return Array.isArray(st.hens) ? st.hens.length : 0;
        if (key === 'sheepfold') return typeof st.sheep === 'number' ? st.sheep : (Array.isArray(st.sheep) ? st.sheep.length : 0);
        return Array.isArray(st.animals) ? st.animals.length : 0;
    },

    _scan_dvur: function (ctx) {
        const pens = this.PENS.filter(k => this._isBuilt(GameState[k]));
        if (!pens.length) return { ok: false, needs: 'pen' };
        const withAnimals = pens.filter(k => this._penAnimals(k, GameState[k]) > 0);
        const hints = [];
        const horreum = this._isBuilt(GameState.storage && GameState.storage.horreum);
        if (horreum) this._hint(ctx, hints, 'dvurHorreum', 'INFO');
        if (ctx.season === 'winter' && !horreum && withAnimals.length) this._hint(ctx, hints, 'dvurWinter', 'LOSS');
        const hungry = withAnimals.filter(k => this._penHunger(k, GameState[k], ctx) < 30).length;
        const starving = withAnimals.filter(k => this._penHunger(k, GameState[k], ctx) < 5).length;
        if (starving) this._hint(ctx, hints, 'dvurStarving', 'LOSS', { n: starving });
        else if (hungry) this._hint(ctx, hints, 'dvurHungry', 'LOSS', { n: hungry });
        return { ok: true, maintenance: withAnimals.length > 0, waiting: withAnimals.length, hints: hints };
    },

    _scan_kostel: function (ctx) {
        const gate = ConversiManager.conversiTaskGate('kostel');
        if (gate.locked) return { ok: false, gate: gate.reasonKey };
        const t0 = GameState.templum || {};
        const hints = [];
        if (!((t0.cleanUntil || 0) > ctx.now)) this._hint(ctx, hints, 'kostelUnclean', 'LOSS');
        if (!((t0.litUntil || 0) > ctx.now)) this._hint(ctx, hints, 'kostelUnlit', 'LOSS', { candles: this._inv('candle') });
        return { ok: true, maintenance: true, waiting: 1, hints: hints };
    },

    _scan_hrbitov: function (ctx) {
        const gate = ConversiManager.conversiTaskGate('kostel');   // the Templum tick (church and cemetery) runs from the same gate
        if (gate.locked) return { ok: false, gate: gate.reasonKey };
        const cem = GameState.cemetery;
        const value = Math.round(cem && typeof cem.condition === 'number' ? cem.condition : 100);
        const hints = [];
        this._hint(ctx, hints, value < 40 ? 'hrbitovLow' : 'hrbitovOk', 'INFO', { value: value });
        return { ok: true, maintenance: true, waiting: 1, hints: hints };
    },

    _scan_zahony: function (ctx) {
        const garden = GameState.garden;
        if (!Array.isArray(garden) || !garden.some(p => !p.locked)) return { ok: false, needs: 'garden' };
        const speed = CONFIG.GROWTH_SPEED * (ctx.techs.includes('tech_advanced_farming') ? 2 : 1);
        let dry = 0, ripe = 0, empty = 0, emptyHerb = 0;
        garden.forEach(p => {
            if (p.locked) return;
            if (p.state === 0) { empty++; if (p.cropType === 'herb') emptyHerb++; return; }
            if (p.state !== 2) return;
            if (!p.water) { dry++; return; }
            const needed = (GardenSystem.getGrowHours(p.crop) * 3600000) / speed;
            if (ctx.now > p.plantedAt + needed) ripe++;
        });
        const hints = [];
        if (dry) this._hint(ctx, hints, 'zahonyDry', 'GAIN', { n: dry, water: this._inv('water') });
        if (dry && this._inv('water') < 1) this._hint(ctx, hints, 'zahonyNoWater', 'GAIN');
        if (ripe) this._hint(ctx, hints, 'zahonyRipe', 'GAIN', { n: ripe });
        if (empty && !dry && !ripe) {
            // A working Hortulanus sows the herb beds (GardenManager.workerTickHortulanus); the Záhony worker never sows.
            const herbSower = emptyHerb > 0 && ctx.techs.includes('tech_infirmarium_hortulanus')
                && ctx.konvrs.some(k => k.task === 'hortulanus' && !this.blockReason(k, ctx.now));
            if (!herbSower) this._hint(ctx, hints, 'zahonyEmpty', 'INFO', { n: empty });
            else if (empty > emptyHerb) this._hint(ctx, hints, 'zahonyEmptyHortulanus', 'INFO', { n: empty, herbs: emptyHerb });
        }
        return { ok: true, waiting: dry + ripe, hints: hints };
    },

    _scan_sad: function (ctx) {
        const orchard = GameState.orchard;
        if (!Array.isArray(orchard)) return { ok: false, needs: 'orchard' };
        const mature = orchard.filter(s => s.state === 'mature').length;
        const hints = [];
        if (mature) this._hint(ctx, hints, 'sadTrees', 'GAIN', { n: mature });
        else this._hint(ctx, hints, 'sadNone', 'INFO');
        return { ok: true, waiting: mature, hints: hints };
    },

    _scan_pole: function (ctx) {
        const fields = GameState.fields;
        if (!Array.isArray(fields) || !fields.some(f => !f.locked)) return { ok: false, needs: 'fields' };
        let needsWater = 0, needsHarvest = 0;
        fields.forEach(f => {
            if (f.locked || f.state !== 'growing') return;
            if (!f.watered) needsWater++;
            else if (f.phase >= 3) needsHarvest++;
        });
        const waterCost = ctx.techs.includes('tech_field_irrigation') ? 1 : 2;
        const waiting = needsWater + needsHarvest;
        const cap = ConversiManager.FIELD_WORKER_CAPACITY;
        const hints = [];
        this._hint(ctx, hints, 'poleKonvrs', 'INFO', { cap: cap });
        if (waiting) this._hint(ctx, hints, 'poleWaiting', 'GAIN', { n: waiting, need: Math.ceil(waiting / cap), cap: cap });
        if (needsWater && this._inv('water') < waterCost) this._hint(ctx, hints, 'poleNoWater', 'GAIN', { cost: waterCost });
        return { ok: true, waiting: waiting, capacityPerWorker: cap, hints: hints };
    },

    _scan_vinohrad: function (ctx) {
        const vinea = GameState.vinea;
        if (!Array.isArray(vinea)) return { ok: false, needs: 'vinea' };
        let unpruned = 0, ripe = 0, active = 0;
        vinea.forEach(s => {
            if (!s || s.state === 'empty' || s.state === 'dormant') return;
            active++;
            if (!s.pruned && (s.state === 'planted' || s.state === 'growing')) unpruned++;
            if (s.state === 'ripe') ripe++;
        });
        const waterCost = ctx.techs.includes('tech_field_irrigation') ? 1 : 2;
        const hints = [];
        if (unpruned) this._hint(ctx, hints, 'vinohradUnpruned', 'GAIN', { n: unpruned });
        if (ripe) this._hint(ctx, hints, 'vinohradRipe', 'GAIN', { n: ripe });
        if (active && this._inv('water') < waterCost) this._hint(ctx, hints, 'vinohradNoWater', 'GAIN', { cost: waterCost });
        return { ok: true, waiting: unpruned + ripe, hints: hints };
    },

    _scan_apiarium: function (ctx) {
        const hives = (Array.isArray(GameState.apiary) ? GameState.apiary : []).filter(h => h.built && h.hasQueen);
        if (!hives.length) return { ok: false, needs: 'hive' };
        const hints = [];
        let waiting;
        if (ctx.season === 'winter') {
            // Winter: no harvest. The helper feeds (honey) and treats (thyme). Pest pressure is hidden until the player reveals it
            // (inspect / harvest): only REVEALED pressure is read here, an unrevealed value is never used.
            waiting = hives.filter(h => (h.strength || 0) < 10).length;
            const vars = { hives: hives.length, honey: this._inv('honey'), thyme: this._inv('thyme') };
            this._hint(ctx, hints, 'apiariumWinter', 'INFO', vars);
            // A hive under high pressure that cannot be treated (no thyme) may die in winter (checkApiaryWinter: pressure >= 80).
            const atRisk = hives.filter(h => h.varroaRevealed && (h.varroa || 0) >= 40).length;
            if (atRisk > vars.thyme) this._hint(ctx, hints, 'apiariumWinterRisk', 'LOSS', { n: atRisk, thyme: vars.thyme });
        } else {
            const hours = this.COLLECT_HOURS[ctx.season];
            waiting = hives.filter(h => ctx.now >= (h.lastCollectAt || 0) + hours * 3600000).length;
            this._hint(ctx, hints, 'apiariumSeason', 'INFO', { hours: hours });
            if (waiting) this._hint(ctx, hints, 'apiariumReady', 'GAIN', { n: waiting });
        }
        return { ok: true, waiting: waiting, hints: hints };
    },

    _scan_piscina: function (ctx) {
        const p = GameState.piscina;
        // The same role fishes the river once a day (ScavengeManager.riverRound), with or without a pond.
        // Only an INFO hint, not waiting work: it would be "waiting" every day for everybody who owns a rod.
        const place = ScavengeManager.riverRoundPlace();
        const pond = !!p && p.tier >= 1;
        if (!pond && !place) return { ok: false, needs: 'piscina' };
        const hints = [];
        if (place) this._hint(ctx, hints, place.ice ? 'piscinaRiverIce' : 'piscinaRiver', 'INFO', { n: Math.max(1, Math.round(ScavengeManager.RIVER_ROUND_FISH * place.availability)) });
        else if (ctx.techs.includes('tech_fishing') && this._inv('fishing_rod') <= 0) this._hint(ctx, hints, 'piscinaNoRod', 'INFO');
        if (!pond) return { ok: true, waiting: 0, hints: hints };
        const frozen = PiscinaManager.isFrozen();
        const vylov = PiscinaManager.isVylovActive();
        const hasFish = PiscinaManager.hasFish();
        const needsFeed = hasFish && (!p.lastFedAt || (ctx.now - p.lastFedAt) >= this.DAY);
        const fry = p.pendingFry || 0;
        const surplus = PiscinaManager.carpSurplus();
        if (frozen) this._hint(ctx, hints, 'piscinaFrozen', 'INFO');
        if (vylov) this._hint(ctx, hints, 'piscinaVylov', 'INFO');
        if (needsFeed && !PiscinaManager.feedItem()) this._hint(ctx, hints, 'piscinaNoFeed', 'LOSS');
        const level = PiscinaManager.hungerLevel(ctx.now);
        if (level >= 1 && p.tier >= 3) this._hint(ctx, hints, 'piscinaHungry', 'LOSS', { pct: Math.round(PiscinaManager.hungerPenalty(ctx.now) * 100) });
        if (fry > 0) this._hint(ctx, hints, 'piscinaFry', 'GAIN', { n: fry });
        if (surplus > 0) this._hint(ctx, hints, 'piscinaCatch', 'GAIN', { n: surplus });
        return { ok: true, resting: (frozen || vylov) && !place, waiting: (needsFeed ? 1 : 0) + (fry > 0 ? 1 : 0) + (surplus > 0 ? 1 : 0), hints: hints };
    },

    // Mirrors FarmyardSystem.workerTickColumbarium (columbarium-worker-mrd v0.4): eggs and feathers on their own 24 h timers,
    // nesting when no brood runs and there are 2+ birds, surplus squabs (all but 1), cleaning on the shared 24 h cooldown.
    // Nesting is only an INFO hint (not counted as waiting work: it would be "waiting" all the time between two broods).
    _scan_columbarium: function (ctx) {
        const c = GameState.columbarium;
        if (!this._isBuilt(c)) return { ok: false, needs: 'columbarium' };
        const hints = [];
        const cfg = FarmyardSystem.COLUMBARIUM_CFG;
        const count = c.count || 0;
        if (count <= 0) {
            this._hint(ctx, hints, 'columbariumEmpty', 'INFO');
            return { ok: true, waiting: 0, hints: hints };
        }
        const eggsReady = ctx.now >= (c.lastEggAt || 0) + cfg.eggIntervalMs;
        const feathersReady = ctx.now >= (c.lastFeatherAt || 0) + cfg.featherIntervalMs;
        const squabSurplus = Math.max(0, (c.squabPool || 0) - 1);
        const dirty = ctx.now - (c.lastCleanMs || 0) >= this.DAY;
        if (eggsReady) this._hint(ctx, hints, 'columbariumEggs', 'GAIN', { n: Math.max(0, cfg.eggYield - 1) });
        if (feathersReady) this._hint(ctx, hints, 'columbariumFeathers', 'GAIN', { n: cfg.featherYield });
        if (squabSurplus > 0) this._hint(ctx, hints, 'columbariumSquabs', 'GAIN', { n: squabSurplus });
        if (dirty) this._hint(ctx, hints, 'columbariumDirty', 'GAIN', { n: Math.max(1, Math.min(3, Math.ceil(count / 2))) });
        if (!c.nesting) {
            if (count < 2) this._hint(ctx, hints, 'columbariumNoPair', 'INFO');
            else if (ctx.season === 'winter') {
                if (this._inv('vikev') > 0) this._hint(ctx, hints, 'columbariumVetch', 'INFO', { n: this._inv('vikev') });
                else this._hint(ctx, hints, 'columbariumNoVetch', 'INFO');
            } else if (this._inv('vikev') > 0) this._hint(ctx, hints, 'columbariumVetchWinterOnly', 'INFO', { n: this._inv('vikev') });
        }
        const waiting = (eggsReady ? 1 : 0) + (feathersReady ? 1 : 0) + (squabSurplus > 0 ? 1 : 0) + (dirty ? 1 : 0);
        return { ok: true, waiting: waiting, hints: hints };
    },

    _scan_athanor: function (ctx) {
        if (!GameState.athanor) return { ok: false, needs: 'athanor' };
        const hints = [];
        this._hint(ctx, hints, 'athanorRules', 'INFO');
        return { ok: true, brotherOnly: true, waiting: 0, hints: hints };
    },

    _scan_scriptorium: function (ctx) {
        if (!GameState.library) return { ok: false, needs: 'library' };
        const ink = this._inv('ink');
        const sheets = this._inv('paper') + this._inv('parchment');
        const hints = [];
        if (ink <= 0) this._hint(ctx, hints, 'scriptoriumNoInk', 'GAIN');
        if (sheets <= 0) this._hint(ctx, hints, 'scriptoriumNoSheets', 'GAIN');
        return { ok: true, brotherOnly: true, waiting: (ink > 0 && sheets > 0) ? 1 : 0, hints: hints };
    },

    // ── step E: expeditions, services, infirmary (read-only) ──────────────
    // Herb beds the Hortulanus works (GardenManager.workerTickHortulanus): cropType 'herb', not locked.
    _hortulanusBeds: function (ctx) {
        const beds = (GameState.garden || []).filter(p => !p.locked && p.cropType === 'herb');
        const speed = (CONFIG.GROWTH_SPEED || 1) * (ctx.techs.includes('tech_advanced_farming') ? 2 : 1);
        const out = { total: beds.length, empty: 0, emptyUnprepared: 0, dry: 0, ripe: 0 };
        beds.forEach(p => {
            if (p.state === 0 || p.state === 1) { out.empty++; if (p.state === 0) out.emptyUnprepared++; return; }
            if (p.state !== 2) return;
            if (!p.water) { out.dry++; return; }
            const needed = (GardenSystem.getGrowHours(p.crop) * 3600000) / speed;
            if (ctx.now > p.plantedAt + needed) out.ripe++;
        });
        return out;
    },
    _hasHerbSeed: function () {
        return Object.values(GardenSystem.GARDEN_PLANTS_DB).some(pl => pl.cropType === 'herb' && this._inv(pl.seed) > 0);
    },
    // Fuel pieces the Focarius may use (FireplaceSystem._focariusRefuel): 10 % of every stock stays untouched.
    _focariusUsable: function () {
        let n = 0;
        FireplaceSystem.FOCARIUS_FUEL_ORDER.forEach(id => {
            if (!FireplaceSystem.FUEL_VALUES[id]) return;
            const stock = this._inv(id);
            n += stock - Math.floor(stock * 0.10);
        });
        return n;
    },

    _errandHints: function (taskId, card, ctx) {
        const hints = [];
        const H = (id, impact, vars) => this._hint(ctx, hints, id, impact, vars);
        const assigned = card.konvrs.length > 0;
        if (taskId === 'scavenge' || taskId === 'doly' || taskId === 'zvonarna') {
            if (card.state === 'AWAY') H('expeditionAway', 'INFO', { names: card.konvrs.join(', '), n: card.hoursLeft });
            if (!assigned && taskId === 'zvonarna' && this._inv('bronz') < 5) H('zvonarnaBronze', 'INFO', { have: this._inv('bronz') });
            if (!assigned && taskId === 'scavenge' && typeof ScavengeManager !== 'undefined'
                && ScavengeManager._availability('foraging', ctx.now) < this.SCAVENGE_LOW_AVAILABILITY) H('scavengeOffSeason', 'INFO');
            H(taskId + 'Risk', 'INFO');
        } else if (taskId === 'focarius') {
            if (!(GameState.fire && GameState.fire.active)) H('focariusFireOut', 'INFO');
            else if (this._focariusUsable() <= 0) H('focariusNoFuel', 'GAIN');
        } else if (taskId === 'trapline') {
            const level = ScavengeManager.traplineLevel();
            if (level && ScavengeManager.traplineParcelOwned()) {
                const line = GameState.trapline || { deployed: 0 };
                const free = Math.max(0, level.slots - (line.deployed || 0));
                const stock = this._inv('hunting_net') + this._inv('wire_snare') + this._inv('snare');
                if (free > stock) H('traplineShort', 'GAIN', { free: free, stock: stock });
            }
        } else if (this.INFIRMARY_ROLES.includes(taskId)) {
            const patients = ((GameState.infirmarium && GameState.infirmarium.patients) || []).length;
            if (assigned && patients > 0) H('infirmaryCare', 'INFO', { n: patients });
            else if (assigned) H('infirmaryNoPatient', 'INFO');
            else if (patients > 0) H('infirmaryUncovered', 'GAIN', { n: patients });
        } else if (taskId === 'hortulanus' && assigned && card.state !== 'BLOCKED') {
            const b = this._hortulanusBeds(ctx);
            if (b.total === 0) { H('hortulanusNoBeds', 'INFO'); return hints; }
            const seeds = this._hasHerbSeed();
            if (b.ripe > 0) H('hortulanusRipe', 'GAIN', { n: b.ripe });
            if (b.empty > 0) {
                if (!seeds) H('hortulanusNoSeeds', 'GAIN', { n: b.empty });
                else if (b.emptyUnprepared === b.empty && this._inv('hoe') <= 0) H('hortulanusNoHoe', 'GAIN', { n: b.empty });
                else H('hortulanusSows', 'INFO', { n: b.empty });
            }
            if (b.dry > 0 && this._inv('water') <= 0) H('hortulanusNoWater', 'GAIN', { n: b.dry });
            if (!b.ripe && !b.empty && !b.dry) H('hortulanusWaits', 'INFO');
        }
        return hints;
    },

    // One errand card. States: NOT_AVAILABLE (gate), EMPTY (nobody assigned), AWAY (expedition running),
    // OK (assigned and working), BLOCKED (trapline / hortulanus: every holder fails the worker filter).
    _errand: function (taskId, group, ctx) {
        const cfg = ConversiManager.CONVERSI_TASKS[taskId] || {};
        const konvrs = ctx.konvrs.filter(k => k.task === taskId);
        const card = {
            taskId: taskId, group: group, name: Game.conversiTaskLabel(taskId), icon: cfg.icon || '⚙️', state: 'EMPTY',
            konvrs: konvrs.map(k => k.name), blocked: [], reduced: [], brother: null, hoursLeft: 0, gate: null, hints: [],
        };
        const gate = Game.conversiTaskGate(taskId);
        if (gate.locked) { card.state = 'NOT_AVAILABLE'; card.gate = gate.reasonKey; return card; }
        if (konvrs.length) {
            if (cfg.away) {
                card.state = 'AWAY';
                const until = Math.max.apply(null, konvrs.map(k => k.awayUntil || 0));
                card.hoursLeft = Math.max(1, Math.ceil((until - ctx.now) / 3600000));
            } else if (this.ERRAND_ELIGIBILITY.includes(taskId)) {
                let eligible = 0;
                konvrs.forEach(k => {
                    const r = this.blockReason(k, ctx.now);
                    if (r) card.blocked.push({ id: k.id, name: k.name, reason: r }); else eligible++;
                });
                card.state = eligible > 0 ? 'OK' : 'BLOCKED';
            } else {
                card.state = 'OK';
            }
        }
        card.hints = this._errandHints(taskId, card, ctx);
        return card;
    },

    // ── one card ─────────────────────────────────────────────────────────
    // States: NOT_AVAILABLE, RESTING, UNCOVERED, BLOCKED, PARTIAL, OK, IDLE.
    _card: function (tabKey, ctx) {
        const scan = this['_scan_' + tabKey](ctx);
        const brotherKey = tabKey === 'hrbitov' ? 'kostel' : tabKey;
        const brother = ctx.brothers.find(b => b.assignedTab === brotherKey) || null;
        const konvrs = ctx.konvrs.filter(k => k.task === tabKey);
        const blocked = [];
        const eligible = [];
        konvrs.forEach(k => {
            const r = this.blockReason(k, ctx.now);
            if (r) blocked.push({ id: k.id, name: k.name, reason: r }); else eligible.push(k);
        });
        const card = {
            tabKey: tabKey, name: this.tabName(tabKey), state: 'IDLE', waiting: scan.waiting || 0, maintenance: !!scan.maintenance,
            brother: brother ? brother.name : null, konvrs: konvrs.map(k => k.name), blocked: blocked,
            reduced: brother ? this.brotherReductions(brother) : [], hints: scan.hints || [],
        };
        if (!scan.ok) { card.state = 'NOT_AVAILABLE'; card.needs = scan.needs || null; card.gate = scan.gate || null; card.hints = []; return card; }
        if (scan.resting) { card.state = 'RESTING'; return card; }

        // Scriptorium: the brother himself stops at fatigue >= 90 (the tick reports it).
        const brotherTired = tabKey === 'scriptorium' && brother && (brother.fatigue || 0) >= 90;
        if (brotherTired) card.blocked.push({ id: brother.id, name: brother.name, reason: { reason: 'fatigue', value: Math.round(brother.fatigue), limit: 90 } });

        // Pole: the brother only supervises; without an eligible lay brother nothing happens.
        const brotherWorks = !!brother && !brotherTired && tabKey !== 'pole';
        const worksHere = brotherWorks || eligible.length > 0;

        if (!worksHere) {
            const stuck = card.blocked.length > 0;
            if (stuck) card.state = 'BLOCKED';
            else card.state = (scan.maintenance || card.waiting > 0) ? 'UNCOVERED' : 'IDLE';
            return card;
        }
        if (scan.capacityPerWorker && card.waiting > eligible.length * scan.capacityPerWorker) { card.state = 'PARTIAL'; return card; }
        card.state = 'OK';
        return card;
    },

    // ── the whole picture ────────────────────────────────────────────────
    // evaluate(now?) -> { facts, counsel, cards{tabKey}, order[], board[] }.  Returns { facts:false } before the first tech.
    evaluate: function (atMs) {
        const now = typeof atMs === 'number' ? atMs : Date.now();
        const out = { facts: this.hasFacts(), counsel: this.hasCounsel(), cards: {}, order: this.TAB_ORDER.slice(), board: [],
            errands: { groups: this.ERRAND_GROUPS.map(g => ({ id: g.id, tasks: g.tasks.slice() })), cards: {} } };
        if (!out.facts) return out;

        const ctx = {
            now: now, season: Game._getApiarySeason(), techs: this._techs(), counsel: out.counsel,
            konvrs: GameState.conversi || [], brothers: (GameState.dormitorium && GameState.dormitorium.brothers) || [],
        };

        this.TAB_ORDER.forEach(tab => { out.cards[tab] = this._card(tab, ctx); });
        this.ERRAND_GROUPS.forEach(g => g.tasks.forEach(task => { out.errands.cards[task] = this._errand(task, g.id, ctx); }));
        out.board = this._board(out, ctx);
        // Counsel: a legal "assign" action per card (the Přidělit button on the card). Every free hand is offered once only,
        // in assign order, so the first card gets the same suggestion as the panel and the player is not shown one person eight times.
        if (out.counsel) {
            let freeKonvrs = ctx.konvrs.filter(k => !k.task && !this.blockReason(k, now));
            let freeBrothers = ctx.brothers.filter(b => !b.assignedTab);
            this.TAB_ORDER.forEach(tab => { out.cards[tab].assign = null; });
            this._assignOrder(out).forEach(tab => {
                const a = this._assignFor(out.cards[tab], tab, freeKonvrs, freeBrothers);
                if (!a) return;
                out.cards[tab].assign = a;
                if (a.kind === 'konvrs') freeKonvrs = freeKonvrs.filter(k => k.id !== a.id); else freeBrothers = freeBrothers.filter(b => b.id !== a.id);
            });
        }
        return out;
    },

    // Priority (MRD 5.3): wage with consequences > card losses > uncovered work > free hands > blocked/reduced workers.
    _board: function (ev, ctx) {
        const items = [];
        const name = tab => this.tabName(tab);

        // X3 — wage
        const payers = ctx.konvrs.filter(k => k.type !== 'oblat');
        const due = payers.reduce((s, k) => s + (k.type === 'famulus' ? 4 : 2) + (k.wageOwed || 0), 0);
        const have = (typeof CellariumSystem !== 'undefined' && CellariumSystem.getGrose) ? CellariumSystem.getGrose() : 0;
        if (GameState.conversiNextWage && due > 0 && have < due) {
            const days = Math.max(0, Math.ceil((GameState.conversiNextWage - ctx.now) / this.DAY));
            if (days <= 2) items.push({ id: 'X3', rank: 1, impact: 'LOSS', key: 'board.wage', vars: { days: days, due: due, have: have } });
        }

        // Card losses (counsel layer: needs the hints)
        this.TAB_ORDER.forEach(tab => {
            const c = ev.cards[tab];
            if (c.state !== 'UNCOVERED' && c.state !== 'BLOCKED') return;
            const loss = c.hints.find(h => h.impact === 'LOSS');
            if (loss) items.push({ id: 'LOSS-' + tab, rank: 2, impact: 'LOSS', key: 'board.cardLoss', vars: { tab: tab, tabName: name(tab), detail: this.text(loss) }, hint: loss });
        });

        // Uncovered work (facts)
        this.TAB_ORDER.forEach(tab => {
            const c = ev.cards[tab];
            if (c.state === 'UNCOVERED' && c.waiting > 0 && !c.hints.some(h => h.impact === 'LOSS')) {
                items.push({ id: 'UNC-' + tab, rank: 3, impact: 'GAIN', key: c.maintenance ? 'board.uncoveredMaintenance' : 'board.uncovered', vars: { tab: tab, tabName: name(tab), n: c.waiting } });
            }
        });

        // X1 — free hands (fact) + where (counsel)
        const freeKonvrs = ctx.konvrs.filter(k => !k.task && !this.blockReason(k, ctx.now));
        const freeBrothers = ctx.brothers.filter(b => !b.assignedTab);
        if (freeKonvrs.length || freeBrothers.length) {
            const target = ev.counsel ? this._suggest(ev, ctx, freeKonvrs, freeBrothers) : null;
            items.push(target
                ? { id: 'X1', rank: 4, impact: 'GAIN', key: 'board.freeSuggest', vars: { who: target.who, tab: target.tab, tabName: name(target.tab) }, action: target }
                : { id: 'X1', rank: 4, impact: 'INFO', key: 'board.free', vars: { konvrs: freeKonvrs.length, brothers: freeBrothers.length } });
        }

        // X2 — blocked konvrš; X2b — reduced brothers
        this.TAB_ORDER.forEach(tab => {
            ev.cards[tab].blocked.forEach(b => {
                items.push({ id: 'X2-' + b.id, rank: 5, impact: 'INFO', key: 'board.blocked', vars: { who: b.name, tabName: name(tab), reason: this.reasonText(b.reason, ctx.now) }, reason: b.reason });
            });
        });
        this.TAB_ORDER.forEach(tab => {
            const c = ev.cards[tab];
            if (c.brother && c.reduced.length) items.push({ id: 'X2b-' + tab, rank: 5, impact: 'INFO', key: 'board.reduced', vars: { who: c.brother, tabName: name(tab), reasons: c.reduced.map(r => this.reasonText(r, ctx.now)).join(', ') } });
        });

        items.sort((a, b) => a.rank - b.rank);
        const board = items.slice(0, this.BOARD_MAX);
        // X1 (free hands) is the one item the player can act on at once: it must not be pushed out by a long list of card losses.
        const x1 = items.find(i => i.id === 'X1');
        if (x1 && board.indexOf(x1) === -1) board[board.length - 1] = x1;
        return board;
    },

    // First workplace (in TAB_ORDER) that has waiting work, nobody working and a legal slot for a free hand.
    // Legal assignment of a free hand to ONE workplace, or null. Mirrors the checks of assignConversiTask / assignBrotherTab.
    _assignFor: function (c, tab, freeKonvrs, freeBrothers) {
        if (c.state !== 'UNCOVERED' || !(c.waiting > 0 || c.hints.some(h => h.impact === 'LOSS'))) return null;
        if (freeKonvrs.length && this.CONVERSI_CAPABLE.includes(tab)
            && !ConversiManager.conversiTaskGate(tab).locked
            && ConversiManager.conversiTaskCount(tab) < ConversiManager.conversiTaskSlots(tab)) {
            return { kind: 'konvrs', id: freeKonvrs[0].id, who: freeKonvrs[0].name, tab: tab };
        }
        // The Hřbitov has no brother specialisation of its own; on the Pole a brother only supervises (nothing happens without a lay brother).
        const brotherKey = (tab === 'hrbitov' || tab === 'pole') ? null : tab;
        if (freeBrothers.length && brotherKey && !c.brother && !Game.brotherTabLock(brotherKey)) {
            return { kind: 'brother', id: freeBrothers[0].id, who: freeBrothers[0].name, tab: tab };
        }
        return null;
    },

    // Workplaces in the order in which a free hand should be offered: those with a verified loss first, then TAB_ORDER.
    _assignOrder: function (ev) {
        const loss = tab => ev.cards[tab].hints.some(h => h.impact === 'LOSS') ? 0 : 1;
        return this.TAB_ORDER.slice().sort((a, b) => loss(a) - loss(b) || this.TAB_ORDER.indexOf(a) - this.TAB_ORDER.indexOf(b));
    },

    // First workplace (in assign order) that has waiting work, nobody working and a legal slot for a free hand.
    _suggest: function (ev, ctx, freeKonvrs, freeBrothers) {
        for (const tab of this._assignOrder(ev)) {
            const a = this._assignFor(ev.cards[tab], tab, freeKonvrs, freeBrothers);
            if (a) return a;
        }
        return null;
    },

};
