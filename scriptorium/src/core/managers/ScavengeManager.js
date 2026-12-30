// ═══ src/core/managers/ScavengeManager.js ═══
// Extrakce z game.js (Krok 2 / D7, refactoring-audit-mrd-19-8-2026.md §2),
// 19.8.2026. Domain: Scavenge/core actions + sezonní pomocné funkce.
// Původně Game.* na řádcích 2-87 (úvod souboru, LOST_ITEM_POOLS/
// SEASON_MODS/_seasonMult/_seasonRoll/_weightedSeasonPick/_scavenging) +
// 1150-1992 + 3147-3195 (HEAD po D1-D5+D8+D9+D10+D12+D13+cleanup).
// Tři nesouvislé bloky. Chování beze změny — pouze přesun + přepsání
// this.addItem/removeItem/useToolCharge -> Game.* (D8) a
// this._getApiarySeason -> Game._getApiarySeason (D4, oba cross-doménové,
// needitováno/hotovo dřív) a self-reference Game._scavenging ->
// ScavengeManager._scavenging (stěhuje se spolu z úvodu souboru).
const ScavengeManager = {
    _scavenging: false,

    // Tematické rozdělení lostItem nálezů (viz ItemsDB, lostItem:true) mezi
    // scavenge akce — každá skupina padá jen ze svého tematicky odpovídajícího
    // typu, místo jednoho universálního poolu. yard_cleanup si ponechává
    // přístup ke VŠEM 30 položkám (obecný úklid), ale se sníženou šancí.
    LOST_ITEM_POOLS: {
        basic: ['lost_key_1', 'lost_key_2', 'lost_key_3', 'lost_key_4', 'lost_key_5',
            'key_large_1', 'key_large_2', 'key_large_3',
            'lost_scroll_1', 'lost_scroll_2',
            'old_coin_1', 'old_coin_2', 'old_coin_3'],
        nature: ['flask_cut', 'clasp_hunter', 'clasp_monk', 'clasp_silver', 'clasp_leather', 'clasp_bronze',
            'pipe_large', 'pipe_small', 'rosarium', 'pilgrim_badge', 'sundial_pocket', 'inkwell_small'],
        foraging: ['torn_page', 'wax_seal', 'dried_herbs_bundle', 'hemp_pouch', 'mysterious_bulb'],
        // fishing-species-mrd (10.8.2026): 5 nových říčních nálezů
        fishing: ['old_boot', 'broken_pot_shard', 'drowned_coin', 'lost_fishing_hook', 'water_smoothed_amulet'],
    },

    // ═══════════════════════════════════════════════════════════════════
    // seasonalita-scavenge-mrd.md (13.8.2026) — sezónní dostupnost scavenge
    // položek. Mirror Chronicon SEASON_MODS vzoru (data/actors.js), jen
    // kategorií (ItemsDB[id].seasonCat) místo per-aktér. Žádný tech gate
    // na sezónu samotnou (ambientní fakt světa) — jen na řešení (budoucí
    // tech_hon/tech_konzervace). [jaro, léto, podzim, zima]
    // ═══════════════════════════════════════════════════════════════════
    SEASON_MODS: {
        jarni_zelenina: [1.5, 1.0, 0.4, 0.1],
        jarni_houba: [1.8, 0.1, 0.05, 0],
        podzimni_houby: [0.2, 0.6, 1.6, 0.3],
        podzimni_orechy: [0.1, 0.1, 1.6, 0.5],
        letni_bobule: [0.3, 1.6, 0.5, 0],
        podzimni_plane_ovoce: [0, 0.2, 1.5, 0.4],
        koreny_hlizy: [1.0, 0.8, 1.3, 0.6],
        semena_letni_podzim: [0.1, 0.5, 1.5, 0.2],
        aromaticke_byliny: [0.6, 1.6, 0.8, 0.1],
        lipovy_kvet: [0, 1.8, 0.1, 0],
        rozmaryn: [0.6, 1.0, 0.8, 0.4],
        vlakno: [0.5, 1.2, 1.3, 0.3],
        mokradni_fauna: [0.5, 1.6, 0.7, 0.05],
        divoka_vejce: [1.3, 1.2, 0.2, 0],
        prouti: [1.0, 0.6, 0.8, 1.3],
        drevo_kura: [1.0, 0.9, 1.0, 1.0],
        pryskyrice_smula: [0.8, 0.7, 1.0, 1.2],
        nerosty: [1.0, 1.0, 1.0, 0.7],
        zizaly: [1.2, 0.9, 1.2, 0.3],
        lov: [0.4, 0.5, 1.3, 1.4],
        rybolov: [1.0, 0.9, 1.1, 0.6],
        jalovec: [0.6, 0.7, 1.0, 1.2],
        hmyz_teplo: [1.0, 1.3, 1.0, 0.05],
        jedovate_rostliny: [0.1, 0.9, 1.3, 0.1],
        zimuvzdorna_zelenina: [0.3, 0.5, 1.2, 0.9],
    },

    // SEASON_IDX mirror D2 vzoru (library-helpers.js) — _getApiarySeason()
    // vrací STRING ('winter' apod.), SEASON_MODS je pole indexované číslem.
    // Bez tohoto mappingu arr['winter'] = undefined -> multiplikátor vždy 1
    // (tichý no-op bug, live od zavedení SEASON_MODS 13.8.2026, opraveno 29.8.2026).
    SEASON_IDX: { spring: 0, summer: 1, autumn: 2, winter: 3 },

    // Sezónní multiplikátor pro daný item (1 = beze změny, pro netagované
    // položky vždy 1 — bezpečný no-op). Sdílí zdroj sezóny s Apiáriem.
    _seasonMult: function (itemId) {
        const def = typeof ItemsDB !== 'undefined' ? ItemsDB[itemId] : null;
        const cat = def && def.seasonCat;
        if (!cat || !this.SEASON_MODS[cat]) return 1;
        const seasonStr = Game._getApiarySeason();
        const idx = this.SEASON_IDX[seasonStr];
        const arr = this.SEASON_MODS[cat];
        return (typeof idx === 'number' && typeof arr[idx] === 'number') ? arr[idx] : 1;
    },

    // Nahrazuje `Math.random() < P` u nezávislých bonusových dropů —
    // stejné volání, jen P se sezónně přeškáluje. Ořezáno na 0.95, ať
    // žádná kombinace nedá jistotu.
    _seasonRoll: function (itemId, baseP) {
        return Math.random() < Math.min(baseP * this._seasonMult(itemId) * this._herbalistMult(itemId), 0.95);
    },

    // tech_herbalism_2: half again the chance of the rarer healing herbs, wherever they are gathered.
    HERBALIST_HERBS: ['sage', 'fennel', 'wormwood', 'yarrow', 'hyssop', 'comfrey', 'juniper', 'rosemary', 'thyme'],
    _herbalistMult: function (itemId) {
        return this.HERBALIST_HERBS.includes(itemId) && (GameState.researchedTechs || []).includes('tech_herbalism_2') ? 1.5 : 1;
    },

    // Vážený výběr z primárního poolu (dřív pevný r<X řetězec). `pool`:
    // [{id, qty, w}], `w` = původní design váha (šířky z dřívějších
    // prahů, součet 1.0 — ověřeno ručně proti staré logice). Při w=1
    // pro všechny sezóny reprodukuje identické rozložení jako dřív.
    _weightedSeasonPick: function (pool) {
        const weighted = pool.map((p) => ({ id: p.id, qty: p.qty, w: p.w * this._seasonMult(p.id) }));
        const total = weighted.reduce((s, p) => s + p.w, 0);
        if (total <= 0) return pool[pool.length - 1]; // bezpečný fallback, nemělo by nastat
        let r = Math.random() * total;
        for (let i = 0; i < weighted.length; i++) {
            r -= weighted[i].w;
            if (r <= 0) return weighted[i];
        }
        return weighted[weighted.length - 1];
    },

    // ═══════════════════════════════════════════════════════════════════
    // Seasonal AVAILABILITY (winter transition, S1-2): the probability that one
    // iteration of a scavenge action yields anything at all. This is a separate
    // axis from SEASON_MODS (which only changes WHAT drops, never HOW MUCH).
    // Curves: 12 knots (Jan..Dec) placed on the 15th of each month, linear
    // interpolation between knots. Real calendar months (same source as
    // Game._getApiarySeason). Actions not listed in ACTION_AVAILABILITY are
    // always available (1).
    // ═══════════════════════════════════════════════════════════════════
    ACTION_AVAILABILITY_CURVES: {
        ground: [0, 0, 0.3, 0.7, 1, 1, 1, 1, 1, 0.85, 0.35, 0],   // ground / plants
        water:  [0, 0, 0.5, 1, 1, 1, 1, 1, 1, 1, 0.7, 0],         // open-water fishing
        hunt:   [0.3, 0.3, 0.5, 0.8, 1, 1, 1, 1, 1, 1, 0.8, 0.4], // base hunting kit
        hunt_trained: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],        // with tech_ius_venandi
    },
    // Ice fishing (tech_ice_fishing): fixed availability while the ice rule holds, else closed.
    ICE_AVAILABILITY: 0.6,
    // With tech_ius_venandi winter is the richest hunting season (tracks in snow, best pelts).
    WINTER_HUNT_BONUS: { extraMeatFat: 0.5, extraHide: 0.4, extraSnare: 0.5 },
    ACTION_AVAILABILITY: {
        foraging: 'ground', nature: 'ground', grass_gather: 'ground', wetlands: 'ground',
        wild_beekeeping: 'ground', worms_dig: 'ground', dig_clay: 'ground',
        fishing: 'water',
        hunt: 'hunt',
    },
    // Winter floor (W1, new-player fix): availability of the listed actions never drops
    // below this value. Applied AFTER the curve interpolation in _availability, so the
    // curves stay untouched and outside the window where the curve is lower (24 Nov - 9 Mar
    // for nature) the result is identical to before. Keeps a minimal fibre/rope/water supply
    // open in winter, otherwise a new player has no fibre -> no rope -> no knife and the
    // tutorial step 2 cannot be finished. Game parameter, not a historical datum.
    AVAILABILITY_FLOOR: { nature: 0.25 },
    // River fishing in a mild winter: Dec-Feb without the ice of _iceOk the river stays open at this
    // availability, so there is always one way to fish, on the river or under the ice. Same value as
    // WCSI.THAW_FLOOR for gathering. Game parameter [hypothesis].
    OPEN_RIVER_WINTER: 0.30,
    // One day of the Fisherman (lay brother or monk, role 'piscina') with a rod on the river, before season and
    // experience. Game parameter [hypothesis]; no source for monastery river fishers near Olomouc.
    RIVER_ROUND_FISH: 4,
    // Share of attempts that end with a fish on the hook, on the river and under the ice. Set on 24 Dec 2026
    // so that a 10-minute trip (about 39 fish) sells for less than one journey of the merchant's wagon.
    FISH_BITE: 1 / 3,
    // Below this the action is refused up front (no fatigue charged) instead of
    // letting the player pay vigor for a near-zero yield.
    AVAILABILITY_CLOSED_BELOW: 0.05,

    // Acorn fall curve (multiplier on the 12% base roll in foraging), 12 knots on the 15th with
    // linear interpolation like the availability curves. Replaces the old season step
    // (autumn 1.6 / winter 0.5 / rest 0.1). Acorns ripen in October; fall runs ~Sept-Nov.
    // [Jan..Dec]. Game parameter, not a historical datum beyond the ripening season.
    ACORN_FALL_CURVE: [0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.3, 2.2, 4.0, 2.5, 0.3],

    // Linear interpolation of a 12-knot curve (knots on the 15th) at atMs (default: now).
    _curveAt: function (curve, atMs) {
        const at = new Date(typeof atMs === 'number' ? atMs : Date.now());
        const loMonth = at.getDate() >= 15 ? at.getMonth() : at.getMonth() - 1;
        const t0 = new Date(at.getFullYear(), loMonth, 15).getTime();
        const t1 = new Date(at.getFullYear(), loMonth + 1, 15).getTime();
        const v0 = curve[((loMonth % 12) + 12) % 12];
        const v1 = curve[(((loMonth + 1) % 12) + 12) % 12];
        return v0 + (v1 - v0) * (at.getTime() - t0) / (t1 - t0);
    },

    // atMs: optional timestamp the availability is evaluated at (default: now).
    _hasTech: function (id) {
        return !!(GameState.researchedTechs && GameState.researchedTechs.includes(id));
    },

    // Meteorological winter (Dec–Feb), the same split as Game._getApiarySeason.
    _isWinter: function (atMs) {
        const m = new Date(typeof atMs === 'number' ? atMs : Date.now()).getMonth();
        return m === 11 || m <= 1;
    },

    // Ice fishing is offered Nov–Mar; the ice itself needs >= 3 of the last 5 days
    // with a daily minimum <= -3 °C (game parameter, not a historical datum).
    isIceSeason: function () {
        const m = new Date().getMonth();
        return m >= 10 || m <= 2;
    },
    _iceOk: function () {
        if (!this.isIceSeason() || typeof WeatherSystem === 'undefined' || !WeatherSystem.countFrostDays) return false;
        return WeatherSystem.countFrostDays(4, -3).frost >= 3;
    },

    // ═══════════════════════════════════════════════════════════════════
    // WCSI — Weather-Coupled Seasonal Index (winter MRD O58, approved 29 Nov 2026).
    // Applies to the 'ground' group only (ACTION_AVAILABILITY value 'ground'). The calendar curve
    // stays the base; the real weather (WeatherSystem.cache, Olomouc) only moves it inside a bounded band:
    //   F       = number of days with a daily minimum <= FROST_C among the 7 days ending on the date of atMs
    //   damped  = base * max(0, 1 - F / DAMP_DIV)                          frost lessens gathering, F >= 5 shuts it
    //   thawed  = (F == 0 and Dec-Feb) ? max(damped, THAW_FLOOR) : damped    a mild spell half-opens winter
    //   result  = AVAILABILITY_FLOOR (W1) applied last
    // Without usable weather (no cache, stale cache, any of the 7 days missing, a future date) the
    // calendar value is returned unchanged, so the game behaves exactly as before. Game parameters
    // [hypothesis]; the -3 °C / 7-day pair matches the ice rule and was checked against 16 winters of
    // Open-Meteo archive data (project doc wcsi-real-data-2026-11-29).
    // ═══════════════════════════════════════════════════════════════════
    WCSI: { FROST_C: -3, DAYS: 7, DAMP_DIV: 5, THAW_FLOOR: 0.30 },

    _dateKey: function (d) {
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    },

    // F for the 7 days ending on the date of atMs (default: now); null when the weather cannot be used.
    _frostIndex: function (atMs) {
        try {
            const daily = typeof WeatherSystem !== 'undefined' && WeatherSystem.cache && WeatherSystem.cache.daily;
            if (!daily || !Array.isArray(daily.time) || !Array.isArray(daily.temperature_2m_min)) return null;
            const at = new Date(typeof atMs === 'number' ? atMs : Date.now());
            if (this._dateKey(at) > this._dateKey(new Date())) return null;   // future date: calendar only
            let f = 0;
            for (let k = 0; k < this.WCSI.DAYS; k++) {
                const i = daily.time.indexOf(this._dateKey(new Date(at.getFullYear(), at.getMonth(), at.getDate() - k)));
                const v = i >= 0 ? daily.temperature_2m_min[i] : null;
                if (typeof v !== 'number' || !isFinite(v)) return null;       // exact date match, all 7 days present
                if (v <= this.WCSI.FROST_C) f++;
            }
            return f;
        } catch (e) { return null; }
    },

    // The calendar value `base` moved by the weather (see the WCSI block above); `base` itself when no weather.
    _wcsiAdjust: function (base, atMs) {
        const f = this._frostIndex(atMs);
        if (f === null) return base;
        const damped = base * Math.max(0, 1 - f / this.WCSI.DAMP_DIV);
        return (f === 0 && this._isWinter(atMs)) ? Math.max(damped, this.WCSI.THAW_FLOOR) : damped;
    },

    // What the weather did to a 'ground' action at atMs: null when it changed nothing, else
    // { kind: 'frost' | 'thaw', n: F }.
    weatherNote: function (type, atMs) {
        if (this.ACTION_AVAILABILITY[type] !== 'ground') return null;
        const f = this._frostIndex(atMs);
        if (f === null) return null;
        const w = this._availability(type, atMs), c = this._availability(type, atMs, true);
        if (w < c - 1e-9) return { kind: 'frost', n: f };
        if (w > c + 1e-9) return { kind: 'thaw', n: f };
        return null;
    },
    // Player-facing reason line ('' when the weather changed nothing).
    weatherNoteText: function (type, atMs) {
        if (type === 'fishing') return this._availability(type, atMs) > this._availability(type, atMs, true) ? t('actions.riverOpen') : '';
        const n = this.weatherNote(type, atMs);
        if (!n) return '';
        return n.kind === 'frost' ? t('actions.frostNote').replace('{n}', n.n) : t('actions.thawNote');
    },
    // Frost has shut an action that the calendar alone leaves open -> the reason text, else ''.
    weatherClosedText: function (type, atMs) {
        if (type === 'fishing') return this._isWinter(atMs) && this._iceOk() ? t('actions.riverFrozen') : '';
        const n = this.weatherNote(type, atMs);
        if (!n || n.kind !== 'frost') return '';
        if (this._availability(type, atMs) >= this.AVAILABILITY_CLOSED_BELOW) return '';
        if (this._availability(type, atMs, true) < this.AVAILABILITY_CLOSED_BELOW) return '';
        return t('actions.frostClosed').replace('{n}', n.n);
    },
    // UI fingerprint part: the action cards depend on the weather, which is not in the inventory.
    wcsiHash: function () {
        const f = this._frostIndex();
        return 'wx:' + (f === null ? '-' : f) + ':' + this._dateKey(new Date());
    },

    // Winter, the weather of the last 5 days is known and the ice does not bear. Without weather data
    // (or for a future date) the calendar decides alone, as in WCSI.
    _riverOpenInWinter: function (atMs) {
        if (!this._isWinter(atMs) || (typeof atMs === 'number' && atMs > Date.now())) return false;
        return WeatherSystem.countFrostDays(4, -3).total === 5 && !this._iceOk();
    },

    // calendarOnly: skip the weather steps (the Winter card scans the calendar windows).
    _availability: function (type, atMs, calendarOnly) {
        if (type === 'ice_fishing') return this._iceOk() ? this.ICE_AVAILABILITY : 0;
        // I1 Ice Pit: same ice rule, plus a pit with room (IceCellarSystem owns the reasons).
        if (type === 'ice_cutting') return (typeof IceCellarSystem !== 'undefined' && IceCellarSystem.cutReason() === null) ? this.ICE_AVAILABILITY : 0;
        const curveKey = (type === 'hunt' && this._hasTech('tech_ius_venandi')) ? 'hunt_trained' : this.ACTION_AVAILABILITY[type];
        const curve = this.ACTION_AVAILABILITY_CURVES[curveKey];
        if (!curve) return 1;
        const at = new Date(typeof atMs === 'number' ? atMs : Date.now());
        const loMonth = at.getDate() >= 15 ? at.getMonth() : at.getMonth() - 1;
        const t0 = new Date(at.getFullYear(), loMonth, 15).getTime();
        const t1 = new Date(at.getFullYear(), loMonth + 1, 15).getTime();
        const v0 = curve[((loMonth % 12) + 12) % 12];
        const v1 = curve[(((loMonth + 1) % 12) + 12) % 12];
        let v = v0 + (v1 - v0) * (at.getTime() - t0) / (t1 - t0);
        if (!calendarOnly && curveKey === 'water' && this._riverOpenInWinter(atMs)) v = Math.max(v, this.OPEN_RIVER_WINTER);
        if (!calendarOnly && curveKey === 'ground') v = this._wcsiAdjust(v, atMs);   // WCSI: weather moves the calendar base
        const floor = this.AVAILABILITY_FLOOR[type];
        return (typeof floor === 'number') ? Math.max(v, floor) : v;
    },

    // Tool that does the work: the owned one with the highest yield, else a worn one at 20 %, else undefined.
    _toolFor: function (req) {
        const best = req.filter(r => GameState.inventory[r.item] > 0).sort((a, b) => b.mult - a.mult)[0];
        if (best) return best;
        const worn = req.find(r => GameState.inventory['worn_' + r.item] > 0);
        return worn && { item: 'worn_' + worn.item, mult: 0.2, wear: worn.wear };
    },

    // Species of one catch, shared by the player's trips and the Fisherman's daily round.
    _fishSpecies: function (ice) {
        const sr = Math.random();
        // Under the ice pike bites best (Hoffmann, Internet Archaeology 3); eels lie buried in winter.
        if (ice) return sr < 0.55 ? 'stika' : sr < 0.85 ? 'pstruh' : 'carp';
        return sr < 0.35 ? 'pstruh' : sr < 0.65 ? 'carp' : sr < 0.85 ? 'uhor' : 'stika';
    },

    // Where the Fisherman can cast today: { ice, availability }, or null. Needs the Fishing tech and a rod in the
    // stores; under the ice also the ice fishing tech and an axe. The tools do not wear on his round.
    riverRoundPlace: function () {
        const has = id => (GameState.inventory[id] || 0) > 0;
        if (!this._hasTech('tech_fishing') || !has('fishing_rod')) return null;
        const river = this._availability('fishing');
        if (river >= this.AVAILABILITY_CLOSED_BELOW) return { ice: false, availability: river };
        const axe = ['stone_axe', 'iron_axe', 'worn_iron_axe'].some(has);
        const under = this._hasTech('tech_ice_fishing') && axe ? this._availability('ice_fishing') : 0;
        return under >= this.AVAILABILITY_CLOSED_BELOW ? { ice: true, availability: under } : null;
    },

    // His daily catch goes to the stores; returns the number of fish. The 24 h guard is in checkConversiChores.
    riverRound: function (mult) {
        const place = this.riverRoundPlace();
        if (!place) return 0;
        const expected = this.RIVER_ROUND_FISH * place.availability * mult;
        const qty = Math.floor(expected) + (Math.random() < expected % 1 ? 1 : 0);
        for (let i = 0; i < qty; i++) Game.addItem(this._fishSpecies(place.ice), 1);
        return qty;
    },

    // One-time-per-winter warning (panel entry). Early text 15 Oct - 30 Nov (winter draws near),
    // late text 1 Dec - end of Feb (for a player who arrives after the early window).
    // flags.winterNoticeYear holds the winter ID = the year in which the winter STARTED
    // (Oct-Dec: this year, Jan-Feb: previous year), so a save that saw the early notice in
    // autumn 2026 is not shown the late one in Jan 2027 (its ID is 2026 in both cases).
    winterNoticeTick: function () {
        const now = new Date();
        const month = now.getMonth();
        const early = (month === 9 && now.getDate() >= 15) || month === 10;
        const late = month === 11 || month <= 1;
        if (!early && !late) return;
        if (!GameState.flags) GameState.flags = {};
        const winterId = month <= 1 ? now.getFullYear() - 1 : now.getFullYear();
        if (GameState.flags.winterNoticeYear === winterId) return;
        GameState.flags.winterNoticeYear = winterId;
        UI.notifyPanel(t(early ? 'game.winterNotice' : 'game.winterNoticeLate'), 'system');
        Game.save();
    },

    _checkRustyPotFind: function (actionType) {
        if (actionType !== 'basic' && actionType !== 'yard_cleanup') return;
        if ((GameState.inventory['zrezly_kotlik'] || 0) > 0 || (GameState.inventory['cooking_pot'] || 0) > 0) return;
        if (!GameState.rustyPotHunt) GameState.rustyPotHunt = { basic: 0, yard_cleanup: 0 };
        GameState.rustyPotHunt[actionType] = (GameState.rustyPotHunt[actionType] || 0) + 1;
        const bC = GameState.rustyPotHunt.basic;
        const yC = GameState.rustyPotHunt.yard_cleanup;
        const combined = bC + yC;
        const guaranteed = bC >= 4 || yC >= 3 || combined >= 9;
        const chance = guaranteed ? 1.0 : (0.12 + combined * 0.06);
        if (Math.random() < chance) {
            Game.addItem('zrezly_kotlik', 1);
            if (typeof UI !== 'undefined' && UI.notify) {
                const _name = (typeof iName === 'function') ? iName('zrezly_kotlik') : 'Zrezlý kotlík';
                UI.notify('🔍 ' + _name + '!');
            }
        }
    },

    // ── scavenge-reward-consolidation-mrd (9.8.2026) ─────────────────────
    // Jedno místo pravdy pro drop-tabulky scavenge typů. Dřív existovaly
    // 2-4× duplicitně napříč 3 kontexty (instant-loop / timed-completion /
    // durationMin=0 instant) a driftovaly nezávisle (basic/nature/resin_harvest/
    // yard_cleanup měly mezi kopiemi reálně chybějící itemy). Použita vždy
    // nejúplnější nalezená verze. Volá se ze všech 3 kontextů.
    // POZOR: quarry_stone/mine_iron_ore/quarry_limestone SEM NEPATŘÍ — jsou
    // to mine-collectMode typy se svými vlastními lokálními proměnnými
    // (_tier/_mMultC/_freshMult/_hasPalice/MINE_YIELD), zůstávají nedotčené.
    // Returns false when the seasonal availability gate yielded nothing.
    // atMs: optional timestamp the gate is evaluated at (default: now).
    _scavengeReward: function (type, r, atMs) {
        // Seasonal availability gate — single choke point for the instant,
        // timed-completion and quick paths.
        if (Math.random() >= this._availability(type, atMs)) return false;
        // I1 Ice Pit: ice goes into GameState.iceCellar, not into the inventory; false when the pit is full.
        if (type === 'ice_cutting') return IceCellarSystem.addIce(1) > 0;
        if (type === 'basic' || type === 'yard_cleanup') this._checkRustyPotFind(type);
        if (type === 'hunt') {
            Game.addItem('fat', 1);
            Game.addItem('meat', 1);
            if (r > 0.4) Game.addItem('bone', 1);
            // v7.5: NEW DROPS
            if (r > 0.5) Game.addItem('hide', 1); // 50% chance - wild hide, needs processing into raw_hide or wild_leather
            if (r > 0.7) Game.addItem('feather', 1); // 30% chance - for quill
            // Lůj (tallow-mrd, 7.8.2026): 3x řidčeji než tuk
            if (this._seasonRoll('tallow', 0.33)) Game.addItem('tallow', 1);
            // tech_ius_venandi: winter hunts are richer than in any other season
            if (this._hasTech('tech_ius_venandi') && this._isWinter(atMs)) {
                if (Math.random() < this.WINTER_HUNT_BONUS.extraMeatFat) { Game.addItem('meat', 1); Game.addItem('fat', 1); }
                if (r <= 0.5 && Math.random() < this.WINTER_HUNT_BONUS.extraHide) Game.addItem('hide', 1);
            }
        }
        else if (type === 'bark') {
            if (Math.random() < 0.15) Game.addItem('vrbova_kura', 1);
            else if (Math.random() < 0.15) Game.addItem('oak_bark', 1);
            else Game.addItem('bark', 2);
        }
        else if (type === 'fishing') {
            // fishing-species-mrd (10.8.2026): druhy místo generické 'fish'
            // (pstruh 35% / kapr 30% / úhoř 20% / štika 15%), mirror existující
            // 4 itemy (dnes vázané na Piscina/sádky kvalitu, ale stejná ryba,
            // ať z řeky nebo rybníka). Množství jako dřív (1-2 kusy).
            const qty = r < 0.3 ? 2 : 1;
            if (Math.random() < this.FISH_BITE) Game.addItem(this._fishSpecies(false), qty);
            if (r > 0.8) Game.addItem('water', 1);
            // Říční poklady — mirror ostatních LOST_ITEM_POOLS, ~0.5% šance
            if (Math.random() < 0.005) {
                const pool = this.LOST_ITEM_POOLS.fishing;
                const found = pool[Math.floor(Math.random() * pool.length)];
                Game.addItem(found, 1);
                UI.notify('🔍 ' + (iName ? iName(found) : found) + '!');
            }
        }
        else if (type === 'ice_fishing') {
            if (Math.random() >= this.FISH_BITE) return false;
            Game.addItem(this._fishSpecies(true), r < 0.3 ? 2 : 1);
        }
        else if (type === 'foraging') {
            const _forPick = this._weightedSeasonPick([
                { id: 'mushroom', qty: 2, w: 0.25 },
                { id: 'berries', qty: 2, w: 0.20 },
                { id: 'mushroom_poison', qty: 1, w: 0.10 },
                { id: 'roots', qty: 1, w: 0.15 },
                { id: 'seeds_vegetable', qty: 1, w: 0.10 },
                { id: 'nightshade', qty: 1, w: 0.10 },
                { id: 'fiber', qty: 1, w: 0.05 },
            ]);
            Game.addItem(_forPick.id, _forPick.qty);
            if (this._seasonRoll('viticis_baco', 0.02)) Game.addItem('viticis_baco', 1);
            if (this._seasonRoll('hop_rhizome_wild', 0.02)) Game.addItem('hop_rhizome_wild', 1);
            // v8.x: Zelenina a koření při sběru potravy
            if (this._seasonRoll('garlic', 0.05)) Game.addItem('garlic', 1);
            if (this._seasonRoll('leek', 0.04)) Game.addItem('leek', 1);
            if (this._seasonRoll('nettle', 0.04)) Game.addItem('nettle', 1);
            if (this._seasonRoll('galium', 0.04)) Game.addItem('galium', 1);
            if (this._seasonRoll('seeds_garlic', 0.03)) Game.addItem('seeds_garlic', 1);
            if (this._seasonRoll('seeds_nettle', 0.02)) Game.addItem('seeds_nettle', 1);
            // Žaludy — podzimní nález
            if (Math.random() < Math.min(0.12 * this._curveAt(this.ACORN_FALL_CURVE, atMs), 0.95)) Game.addItem('acorn', 1);
            // Hlemýždi — vyšší šance po dešti
            const _snailWet = (typeof WeatherSystem !== 'undefined') ? WeatherSystem.countWetDays(3) : { wet: 0 };
            if (this._seasonRoll('snail', _snailWet.wet >= 2 ? 0.15 : 0.05)) Game.addItem('snail', 1);
            // Divoké byliny a kořeny (Cultus Herbarum)
            if (this._seasonRoll('ground_elder', 0.06)) Game.addItem('ground_elder', 1);
            if (this._seasonRoll('goosefoot', 0.05)) Game.addItem('goosefoot', 1);
            if (this._seasonRoll('sorrel', 0.05)) Game.addItem('sorrel', 1);
            if (this._seasonRoll('dandelion', 0.04)) Game.addItem('dandelion', 1);
            if (this._seasonRoll('burdock_root', 0.05)) Game.addItem('burdock_root', 1);
            if (this._seasonRoll('couch_grass', 0.05)) Game.addItem('couch_grass', 1);
            // Titivillus-infirmary-mrd — jalovec roste v lesích/na mezích
            if (this._seasonRoll('juniper', 0.03)) Game.addItem('juniper', 1);
            // Bukvice — podzim, spolu se žaludy
            if (this._seasonRoll('beechnut', 0.08)) Game.addItem('beechnut', 1);
            // Vzácnější houby (Cultus Herbarum)
            if (this._seasonRoll('morel', 0.03)) Game.addItem('morel', 1);
            if (this._seasonRoll('saffron_milk_cap', 0.04)) Game.addItem('saffron_milk_cap', 1);
            if (this._seasonRoll('porcini', 0.03)) Game.addItem('porcini', 1);
            // Červec — obchod-podklad 7.8.2026, u kořenů luk, drtí se na karmín (tech_cervec)
            if (this._seasonRoll('cervec', 0.04)) Game.addItem('cervec', 1);
            // Křepelčí vejce — vejce-druhy-mrd 7.8.2026, hnízdo v trávě, vzácné
            if (this._seasonRoll('quail_egg', 0.03)) Game.addItem('quail_egg', 1);
            // 0.07% — útržky, pečeť, byliny/váček zapomenuté v přírodě (viz LOST_ITEM_POOLS.foraging)
            if (Math.random() < 0.0007) {
                const pool = this.LOST_ITEM_POOLS.foraging;
                const found = pool[Math.floor(Math.random() * pool.length)];
                Game.addItem(found, 1);
                UI.notify('🔍 ' + (iName ? iName(found) : found) + '!');
            }
            // Zatoulaná kráva — krava-mrd (26.7.2026), viz FarmyardSystem.showStrayCowModal
            if (GameState.researchedTechs && GameState.researchedTechs.includes('tech_armentum')
                && typeof FarmyardSystem !== 'undefined' && Math.random() < FarmyardSystem.strayCowChance()) {
                FarmyardSystem.showStrayCowModal('scavenge');
            }
        }
        else if (type === 'wetlands') {
            const _wetPick = this._weightedSeasonPick([
                { id: 'frog', qty: 1, w: 0.40 },
                { id: 'slug', qty: 2, w: 0.30 },
                { id: 'water', qty: 2, w: 0.15 },
                { id: 'fiber', qty: 1, w: 0.10 },
            ]);
            Game.addItem(_wetPick.id, _wetPick.qty);
            // v8.x: plůdek — vzácný nález v mokřadu
            if (this._seasonRoll('fry', 0.08)) Game.addItem('fry', 1);
            // Raci — vzácnější nález v mokřadu
            if (this._seasonRoll('crayfish', 0.15)) Game.addItem('crayfish', 1);
            // Orobinec — kořen z mokřadu
            if (this._seasonRoll('cattail_root', 0.06)) Game.addItem('cattail_root', 1);
            // Proutí — vrbové pruty u mokřadu, běžný stavební materiál (Columbarium,
            // Konev). Drop rate zvýšen 0.20→0.35 (5.9.2026) — Konev je raný tech
            // (tech_writing_basics), proutí musí být reálně sehnatelné hned na startu.
            if (this._seasonRoll('wicker', 0.35)) Game.addItem('wicker', 2);
            // Kachní vejce — vejce-druhy-mrd 7.8.2026, hnízdo u vody
            if (this._seasonRoll('duck_egg', 0.05)) Game.addItem('duck_egg', 1);
        }
        else if (type === 'grass_gather') {
            Game.addItem('grass', Math.random() < 0.5 ? 3 : 2);
            if (this._seasonRoll('fiber', 0.40)) Game.addItem('fiber', Math.random() < 0.5 ? 3 : 2);
            if (this._seasonRoll('linden_blossom', 0.30)) Game.addItem('linden_blossom', 1);
            if (this._seasonRoll('chamomile', 0.20)) Game.addItem('chamomile', 1);
            if (this._seasonRoll('thyme', 0.10)) Game.addItem('thyme', 1);
            if (this._seasonRoll('yarrow', 0.08)) Game.addItem('yarrow', 1);
            if (this._seasonRoll('wormwood', 0.05)) Game.addItem('wormwood', 1);
            if (this._seasonRoll('kopr', 0.05)) Game.addItem('kopr', 1);
            if (this._seasonRoll('sage', 0.04)) Game.addItem('sage', 1);
            if (this._seasonRoll('plantain', 0.02)) Game.addItem('plantain', 1);
            // Titivillus-infirmary-mrd — kostival a rozmarýn rostou mezi trávou (jalovec je keř, viz jinde)
            if (this._seasonRoll('comfrey', 0.03)) Game.addItem('comfrey', 1);
            if (this._seasonRoll('rosemary', 0.02)) Game.addItem('rosemary', 1);
            // Divoke obili mezi travou
            if (this._seasonRoll('seeds_rye', 0.04)) Game.addItem('seeds_rye', 1);
            if (this._seasonRoll('seeds_wheat', 0.03)) Game.addItem('seeds_wheat', 1);
            if (this._seasonRoll('seeds_barley', 0.03)) Game.addItem('seeds_barley', 1);
            if (this._seasonRoll('seeds_oats', 0.03)) Game.addItem('seeds_oats', 1);
            if (this._seasonRoll('seeds_millet', 0.02)) Game.addItem('seeds_millet', 1);
            if (this._seasonRoll('seeds_peas', 0.02)) Game.addItem('seeds_peas', 1);
            if (this._seasonRoll('seeds_flax', 0.015)) Game.addItem('seeds_flax', 1);
            // herbarium-seed-fix-mrd (10.8.2026): stejný vzácný nález jako u nature,
            // Sběr bylin je tematicky stejně vhodné místo
            if (Math.random() < 0.004) Game.addItem('seeds_mandrake', 1);
            if (Math.random() < 0.005) Game.addItem('seeds_belladonna', 1);
            if (Math.random() < 0.008) Game.addItem('seeds_poppy', 1);
        }
        else if (type === 'wood_harvest') {
            Game.addItem('log', Math.random() < 0.4 ? 2 : 1);
            if (this._seasonRoll('stick', 0.60)) Game.addItem('stick', 2);
            if (this._seasonRoll('bark', 0.20)) Game.addItem('bark', 1);
            if (this._seasonRoll('resin', 0.10)) Game.addItem('resin', 1);
            if (Math.random() < 0.05) Game.addItem('charcoal', 1);
            // Smůla — na louč (torch_resin-mrd, 6.8.2026): kácení dává víc než průzkum
            if (this._seasonRoll('resin_spruce', 0.25)) Game.addItem('resin_spruce', Math.random() < 0.4 ? 2 : 1);
            if (this._seasonRoll('resin_pine', 0.15)) Game.addItem('resin_pine', 1);
            // Dub — mlynar-vlastni-mlyn-mrd.md §4.5 (16.8.2026), vzácnej nález,
            // syrovej, potřebuje DryingSystem sušení (tech_susarna) než jde použít.
            if (Math.random() < 0.08) Game.addItem('oak_log_raw', 1);
        }
        else if (type === 'worms_dig') {
            Game.addItem('worms', Math.random() < 0.5 ? 3 : 2);
            if (Math.random() < 0.40) Game.addItem('rock', 1);
            if (Math.random() < 0.20) Game.addItem('clay', 1);
            if (this._seasonRoll('seeds_herb', 0.10)) Game.addItem('seeds_herb', 1);
        }
        else if (type === 'dig_clay') {
            Game.addItem('clay', Math.random() < 0.5 ? 3 : 2);
            if (Math.random() < 0.30) Game.addItem('rock', 1);
            if (Math.random() < 0.10) Game.addItem('worms', 1);
        }
        else if (type === 'basic') {
            const _basicPick = this._weightedSeasonPick([
                { id: 'rock', qty: 1, w: 0.4 },
                { id: 'stick', qty: 1, w: 0.6 },
            ]);
            Game.addItem(_basicPick.id, _basicPick.qty);
            if (Math.random() < 0.05) Game.addItem('carbon_black', 1);
            if (Math.random() < 0.04) Game.addItem('ochre', 1);
            if (Math.random() < 0.10) Game.addItem('chalk', 1);
            if (Math.random() < 0.35) Game.addItem('rags', 1);
            // Smůla — na louč (torch_resin-mrd, 6.8.2026): dostupná i z běžného průzkumu
            if (this._seasonRoll('resin_spruce', 0.08)) Game.addItem('resin_spruce', 1);
            if (this._seasonRoll('resin_pine', 0.05)) Game.addItem('resin_pine', 1);
            // Iron ore — vzácný nález (3%) po odemčení kovařiny
            if (Math.random() < 0.03 && GameState.researchedTechs && GameState.researchedTechs.includes('tech_kovarina')) {
                Game.addItem('iron_ore', 1);
            }
            // 0.17% — klíče/svitky/mince (viz LOST_ITEM_POOLS.basic)
            if (Math.random() < 0.0017) {
                const pool = this.LOST_ITEM_POOLS.basic;
                const found = pool[Math.floor(Math.random() * pool.length)];
                Game.addItem(found, 1);
                UI.notify('🔍 ' + (iName ? iName(found) : found) + '!');
            }
        }
        else if (type === 'nature') {
            const _natPick = this._weightedSeasonPick([
                { id: 'herb_red', qty: 1, w: 0.08 },
                { id: 'herb_yellow', qty: 1, w: 0.04 },
                { id: 'herb_blue', qty: 1, w: 0.04 },
                { id: 'mint', qty: 1, w: 0.04 },
                { id: 'fiber', qty: 2, w: 0.20 },
                { id: 'water', qty: 1, w: 0.20 },
                { id: 'seeds_herb', qty: 1, w: 0.10 },
                { id: 'seeds_yellow', qty: 1, w: 0.10 },
                { id: 'seeds_blue', qty: 1, w: 0.05 },
                { id: 'seeds_mint', qty: 1, w: 0.05 },
            ]);
            Game.addItem(_natPick.id, _natPick.qty);

            // v7.5: NEW DROP - gall_nut for gallic ink
            if (Math.random() < 0.06) Game.addItem('gall_nut', 1); // 6% chance
            // hadry — základ hadrového papíru
            if (Math.random() < 0.35) Game.addItem('rags', 1);
            // Athanor: byliny
            if (this._seasonRoll('chamomile', 0.08)) Game.addItem('chamomile', 1);
            if (this._seasonRoll('plantain', 0.08)) Game.addItem('plantain', 1);
            if (this._seasonRoll('st_johns_wort', 0.05)) Game.addItem('st_johns_wort', 1);
            if (this._seasonRoll('thyme', 0.04)) Game.addItem('thyme', 1);
            if (this._seasonRoll('seeds_thyme', 0.03)) Game.addItem('seeds_thyme', 1);
            if (this._seasonRoll('kopr', 0.03)) Game.addItem('kopr', 1);
            if (Math.random() < 0.01) Game.addItem('seeds_kopr', 1);
            if (Math.random() < 0.02) Game.addItem('hops', 1);
            if (Math.random() < 0.01) Game.addItem('seeds_hops', 1);
            // v8.x: Nové byliny — šalvěj, fenykl, pelyněk, yzop, řebříček
            if (this._seasonRoll('sage', 0.03)) Game.addItem('sage', 1);
            if (this._seasonRoll('fennel', 0.02)) Game.addItem('fennel', 1);
            if (this._seasonRoll('wormwood', 0.03)) Game.addItem('wormwood', 1);
            if (this._seasonRoll('yarrow', 0.04)) Game.addItem('yarrow', 1);
            if (this._seasonRoll('hyssop', 0.02)) Game.addItem('hyssop', 1);
            // Titivillus-infirmary-mrd — kostival, jalovec, rozmarýn (na mast proti revma/křeči)
            if (this._seasonRoll('comfrey', 0.03)) Game.addItem('comfrey', 1);
            if (this._seasonRoll('juniper', 0.02)) Game.addItem('juniper', 1);
            if (this._seasonRoll('rosemary', 0.03)) Game.addItem('rosemary', 1);
            // Semena nových bylin — vzácnější
            if (this._seasonRoll('seeds_sage', 0.015)) Game.addItem('seeds_sage', 1);
            if (this._seasonRoll('seeds_wormwood', 0.010)) Game.addItem('seeds_wormwood', 1);
            if (this._seasonRoll('seeds_yarrow', 0.020)) Game.addItem('seeds_yarrow', 1);
            // herbarium-seed-fix-mrd (10.8.2026): vzácné/nebezpečné byliny —
            // dřív neměly ŽÁDNOU cestu k získání (ani scavenge, ani trh),
            // celé Herbář Scrinium vlákno bylo nedosažitelné. Nízká šance,
            // mirror stromových semínek co do řádu vzácnosti.
            if (Math.random() < 0.004) Game.addItem('seeds_mandrake', 1);
            if (Math.random() < 0.005) Game.addItem('seeds_belladonna', 1);
            if (Math.random() < 0.008) Game.addItem('seeds_poppy', 1);
            // Rare drop - Netolického pozůstalost (0.1% chance)
            if (Math.random() < 0.001) {
                Game.addItem('netolicky_legacy', 1);
                UI.notifyPanel('📜 ' + (typeof t === 'function' ? t('game.rareFind') : 'Vzácný nález!'), 'system');
                setTimeout(function () { Game.showNetolickyModal(); }, 300);
            }
            // 0.16% — spony/dýmky/drobnosti (viz LOST_ITEM_POOLS.nature)
            if (Math.random() < 0.0016) {
                const pool = this.LOST_ITEM_POOLS.nature;
                const found = pool[Math.floor(Math.random() * pool.length)];
                Game.addItem(found, 1);
                UI.notify('🔍 ' + (iName ? iName(found) : found) + '!');
            }
            // Alchymický symbol vyrytý do kamene/kůry — 4. cesta k Athanoru (laboratoryClues, 3 potřeba)
            if (GameState.secrets && !GameState.secrets.laboratoryUnlocked && (GameState.secrets.laboratoryClues || 0) < 3 && Math.random() < 0.0016) {
                if (typeof SecretsSystem !== 'undefined') SecretsSystem.addLaboratoryClue();
            }
            // v8.x: Sad & Apiarium drops
            if (this._seasonRoll('pollen', 0.01)) Game.addItem('pollen', 1);          // 1% (dřív 4%) — pyl z luk
            if (this._seasonRoll('linden_blossom', 0.03)) Game.addItem('linden_blossom', 1);  // 3% — lipový květ
            // Semena stromů — vzácné nálezy při sběru v přírodě
            const treeSeedRoll = Math.random();
            if (treeSeedRoll < 0.015) Game.addItem('seed_apple', 1);
            else if (treeSeedRoll < 0.025) Game.addItem('seed_pear', 1);
            else if (treeSeedRoll < 0.034) Game.addItem('seed_plum', 1);
            else if (treeSeedRoll < 0.040) Game.addItem('seed_cherry', 1);
            else if (treeSeedRoll < 0.043) Game.addItem('seed_rowan', 1);
            // Plané ovoce a šípky — podzim (Cultus Herbarum)
            if (this._seasonRoll('rosehip', 0.06)) Game.addItem('rosehip', 1);
            if (this._seasonRoll('wild_fruit', 0.05)) Game.addItem('wild_fruit', 1);
            if (this._seasonRoll('cornel_cherry', 0.04)) Game.addItem('cornel_cherry', 1);
            if (this._seasonRoll('sloe', 0.03)) Game.addItem('sloe', 1);
            if (this._seasonRoll('bracket_fungus', 0.03)) Game.addItem('bracket_fungus', 1);
        }
        else if (type === 'resin_harvest') {
            // Honey/beeswax/pollen přesunuty do wild_beekeeping
            // (brtnictví-scavenge-mrd, 25.8.2026) — vlastní akce místo
            // vedlejšího produktu. resin_harvest zůstává čistě
            // dřevo/pryskyřice zaměřený.
            const _resinPick = this._weightedSeasonPick([
                { id: 'resin', qty: 1, w: 0.5 },
                { id: 'bark', qty: 1, w: 0.3 },
            ]);
            Game.addItem(_resinPick.id, _resinPick.qty);
            if (this._seasonRoll('linden_blossom', 0.05)) Game.addItem('linden_blossom', 1);
            if (this._seasonRoll('viticis_baco', 0.03)) Game.addItem('viticis_baco', 1);
            if (this._seasonRoll('hop_rhizome_wild', 0.03)) Game.addItem('hop_rhizome_wild', 1);
            // Kadidlo: smrková a borová pryskyřice
            if (this._seasonRoll('resin_spruce', 0.40)) Game.addItem('resin_spruce', 1);
            if (this._seasonRoll('resin_pine', 0.25)) Game.addItem('resin_pine', 1);
        }
        else if (type === 'wild_beekeeping') {
            // brtnictví (25.8.2026) — divoké/lesní včelařství v dutinách
            // stromů, historicky doložená slovanská praxe (brť =
            // vydlabaný kmen jako úl, brtník = lesní včelař, značil
            // stromy vlastnickým cejchem proti krádeži). Med hlavní
            // výstup, sdílí seasonCat 'hmyz_teplo' s Apiariem (včely
            // dormantní v zimě). Pyl VĚDOMĚ VYNECHÁN jako samostatná
            // surovina — pylové lapače na česně úlu jsou moderní
            // vynález (19./20. stol.), středověký brtník by pyl
            // nerozeznal od toho, co včely zpracují přímo v plástu.
            // bee_bread má na rozdíl od pylu reálnou antickou oporu
            // (Hippokrates, Plinius — stejné zdůvodnění jako u
            // pyl/bee_bread splitu, 19.8.2026) — malá šance navíc.
            if (this._seasonRoll('honey', 0.4)) Game.addItem('honey', Math.random() < 0.3 ? 2 : 1);
            if (Math.random() < 0.16) Game.addItem('beeswax', 1);
            if (Math.random() < 0.023) Game.addItem('bee_bread', 1);
        }
        else if (type === 'yard_cleanup') {
            Game.addItem('scraps', Math.random() < 0.5 ? 2 : 1);
            if (Math.random() < 0.40) Game.addItem('feather_hen', 1);
            if (Math.random() < 0.30) Game.addItem('wool', 1);
            if (Math.random() < 0.20) Game.addItem('egg', 1);
            if (Math.random() < 0.03) Game.addItem('pollen', 1);
            if (Math.random() < 0.05) Game.addItem('bone', 1);
            Game.addItem('rags', 1);                             // staré hadry z hospodářství
            if (Math.random() < 0.35) Game.addItem('rags', 1);   // bonus
            // 0.2% — viz vysvětlení u instant varianty výše
            if (Math.random() < 0.002) {
                const lostPool = Object.entries(ItemsDB).filter(([id, i]) => i.lostItem).map(([id]) => id);
                if (lostPool.length > 0) {
                    const found = lostPool[Math.floor(Math.random() * lostPool.length)];
                    Game.addItem(found, 1);
                    UI.notify('🔍 ' + (iName ? iName(found) : found) + '!');
                }
            }
            // 👺 Cesta B (Bestiář) — nález "titivillus_spis", nezávislý na
            // lostPool i na Titivillus craft-checku (Cesta A). Vlastní 0.2%,
            // zablokovaný jen když už folio máš, nebo spis už držíš v inventáři.
            {
                const _folioState = GameState.scrinium && GameState.scrinium.folios && GameState.scrinium.folios['folio_titivillus_bestiar'];
                const _alreadyHeld = (GameState.inventory['titivillus_spis'] || 0) > 0;
                if (!(_folioState && _folioState.found) && !_alreadyHeld && Math.random() < 0.002) {
                    Game.addItem('titivillus_spis', 1);
                    setTimeout(function () { Game.showTitivillusSpisModal(); }, 300);
                }
            }
        }
    },

    scavenge: function (type) {
        // Seasonal closure: refuse before any fatigue is charged. Claiming or
        // cancelling an expedition of this very action is always allowed.
        const _runningThis = GameState.activeAction && GameState.activeAction.id === type;
        // Actions that need a tech (ice fishing) are refused before any fatigue is charged.
        const _techAction = ActionsDB.find(a => a.id === type);
        if (!_runningThis && _techAction && _techAction.requiresTech && !this._hasTech(_techAction.requiresTech)) { UI.notify(t('game.needTechAction'), true); return; }
        if (!_runningThis && this._availability(type) < this.AVAILABILITY_CLOSED_BELOW) { UI.notify(type === 'ice_cutting' ? IceCellarSystem.cutClosedText() : (this.weatherClosedText(type) || t(type === 'ice_fishing' ? 'game.iceTooThin' : 'game.seasonClosed')), true); return; }
        if (typeof VigorSystem !== 'undefined' && !VigorSystem.canAct()) { UI.notify(t('game.vigor.exhausted'), true); return; }
        this.winterCacheTick(type);

        // Vigor — Fatigue z akce. Instant klik stojí víc než timed výprava
        // (stejná filozofie jako TerrainSystem — grind je dražší než rozvržené hraní).
        if (typeof VigorSystem !== 'undefined') VigorSystem.onScavenge(type, GameState.selectedDuration || 0);
        // Save hint tracking
        Game._saveHint.actions++;
        Game._checkSaveHint();
        if (typeof EventsSystem !== 'undefined') EventsSystem.onAction();
        if (typeof EventFeedScheduler !== 'undefined') EventFeedScheduler.onAction();

        // Valetudo — riziko nachlazení při mokrém počasí (venkovní akce)
        if (typeof HealthSystem !== 'undefined' && typeof WeatherSystem !== 'undefined' && !HealthSystem.isActive('cold')) {
            const wetCheck = WeatherSystem.countWetDays(3);
            if (wetCheck.wet >= 2 && Math.random() < 0.015) {
                HealthSystem.addCondition('cold');
            }
        }

        // === SPECIAL HANDLING FOR WELL === (PŘIDAT NA ZAČÁTEK)
        if (type === 'well_water') {
            // Check if well exists
            if (!GameState.well.built) {
                UI.notify(t('game.needWell'), true);
                return;
            }

            // Draw water with pot (default) or bucket
            const hasBucket = GameState.inventory.bucket && GameState.inventory.bucket > 0;
            WellSystem.drawWater(hasBucket);
            return;
        }
        // === END WELL HANDLING ===

        // === MINE ACTIONS (collectMode) ===
        const _mineAction = ActionsDB.find(a => a.id === type && a.collectMode);
        if (_mineAction) {
            // Výnosová tabulka podle nominálního tieru (viz Doly MRD) — koně mění
            // jen reálný čas čekání, NE tuhle tabulku.
            const MINE_YIELD = {
                quarry_stone: { 2.5: [10, 12], 5: [20, 30], 10: [45, 55], 20: [130, 160], 30: [240, 300] },
                mine_iron_ore: { 2.5: [1, 1], 5: [1, 3], 10: [3, 5], 20: [6, 10], 30: [10, 15] },
                quarry_limestone: { 2.5: [8, 10], 5: [16, 24], 10: [36, 44], 20: [100, 130], 30: [190, 240] },
                // metallurgia-rara-mrd (21.9.2026) — vzácnější než iron_ore (antimon/rumělka),
                // barevné kovy o něco vydatnější (mirror Doly 40 % vs. 15 % relativní vzácnosti).
                mine_antimony_ore: { 2.5: [1, 1], 5: [1, 1], 10: [1, 2], 20: [2, 4], 30: [4, 6] },
                mine_cinnabar: { 2.5: [1, 1], 5: [1, 1], 10: [1, 2], 20: [2, 4], 30: [4, 6] },
                mine_base_metal_ore: { 2.5: [1, 1], 5: [1, 2], 10: [2, 3], 20: [4, 6], 30: [6, 9] },
            };
            // COMPLETION: kliknutí na "Sbírat" po uplynutí timeru
            if (GameState.activeAction && GameState.activeAction.id === type) {
                if (Date.now() < GameState.activeAction.endTime) {
                    // Timer ještě běží — zrušit
                    GameState.activeAction = null;
                    Game.save(); UI.renderMineActions(); return;
                }
                // Doručit loot
                const _mFoundC = _mineAction.req ? this._toolFor(_mineAction.req) : null;
                const _mMultC = _mFoundC ? (_mFoundC.mult || 0.7) : 1.0;
                const _tier = GameState.activeAction.durationMin || 5;
                const _freshMult = (typeof GameState.activeAction.freshMult === 'number') ? GameState.activeAction.freshMult : 1.0;
                const _invBefore = {};
                for (const k of Object.keys(GameState.inventory)) _invBefore[k] = GameState.inventory[k] || 0;
                const _hasPalice = (GameState.inventory['palice_kamenna'] > 0) || (GameState.inventory['palice_zelezna'] > 0);
                if (type === 'quarry_stone') {
                    const range = MINE_YIELD.quarry_stone[_tier] || MINE_YIELD.quarry_stone[5];
                    const qty = range[0] + Math.floor(Math.random() * (range[1] - range[0] + 1));
                    Game.addItem('rock', Math.max(1, Math.round(qty * _mMultC * _freshMult)));
                    if (Math.random() < 0.15) Game.addItem('cut_stone', 1);
                    if (Math.random() < 0.05) Game.addItem('clay', 1);
                    if (_hasPalice && Math.random() < 0.05) Game.addItem('vapenec', 1);
                    if (Math.random() < 0.05) Game.addItem('whetstone_rock', 1);
                } else if (type === 'mine_iron_ore') {
                    const range = MINE_YIELD.mine_iron_ore[_tier] || MINE_YIELD.mine_iron_ore[5];
                    const qty = range[0] + Math.floor(Math.random() * (range[1] - range[0] + 1));
                    Game.addItem('iron_ore', Math.max(1, Math.round(qty * _mMultC * _freshMult)));
                    if (Math.random() < 0.20) Game.addItem('charcoal', 1);
                    if (Math.random() < 0.05) Game.addItem('rock', 2);
                    if (_hasPalice && Math.random() < 0.08) Game.addItem('vapenec', 1);
                    if (Math.random() < 0.10) Game.addItem('whetstone_rock', 1);
                } else if (type === 'quarry_limestone') {
                    const range = MINE_YIELD.quarry_limestone[_tier] || MINE_YIELD.quarry_limestone[5];
                    const qty = range[0] + Math.floor(Math.random() * (range[1] - range[0] + 1));
                    Game.addItem('vapenec', Math.max(1, Math.round(qty * _mMultC * _freshMult)));
                } else if (type === 'mine_antimony_ore') {
                    const range = MINE_YIELD.mine_antimony_ore[_tier] || MINE_YIELD.mine_antimony_ore[5];
                    const qty = range[0] + Math.floor(Math.random() * (range[1] - range[0] + 1));
                    Game.addItem('antimony', Math.max(1, Math.round(qty * _mMultC * _freshMult)));
                } else if (type === 'mine_cinnabar') {
                    const range = MINE_YIELD.mine_cinnabar[_tier] || MINE_YIELD.mine_cinnabar[5];
                    const qty = range[0] + Math.floor(Math.random() * (range[1] - range[0] + 1));
                    Game.addItem('cinnabar', Math.max(1, Math.round(qty * _mMultC * _freshMult)));
                } else if (type === 'mine_base_metal_ore') {
                    const range = MINE_YIELD.mine_base_metal_ore[_tier] || MINE_YIELD.mine_base_metal_ore[5];
                    const qty = range[0] + Math.floor(Math.random() * (range[1] - range[0] + 1));
                    const _basePool = ['copper', 'tin', 'lead'];
                    const _baseId = _basePool[Math.floor(Math.random() * _basePool.length)];
                    Game.addItem(_baseId, Math.max(1, Math.round(qty * _mMultC * _freshMult)));
                }
                const _tgains = {};
                for (const k of Object.keys(GameState.inventory)) {
                    const diff = (GameState.inventory[k] || 0) - (_invBefore[k] || 0);
                    if (diff > 0) _tgains[k] = diff;
                }
                if (Object.keys(_tgains).length > 0) UI.notifyAccum(_tgains);
                if (_mFoundC) Game.useToolCharge(_mFoundC.item);
                GameState.activeAction = null;
                Game.save(); UI.renderMineActions();
                return;
            }
            // BUSY: jiná akce běží
            if (GameState.activeAction) {
                UI.notify(t('game.busy'), true); return;
            }
            // START: první kliknutí
            // metallurgia-rara-mrd (21.9.2026) — defense-in-depth, mirror req-checku níž;
            // UI.renderMineActions už tlačítko bez techu vůbec nezobrazí.
            if (_mineAction.requiresTech && !(GameState.researchedTechs && GameState.researchedTechs.includes(_mineAction.requiresTech))) {
                return;
            }
            const _mFound = _mineAction.req ? this._toolFor(_mineAction.req) : null;
            if (_mineAction.req && !_mFound) {
                const lang = (GameState.settings && GameState.settings.language) || 'cs';
                const _toolNames = _mineAction.req.map(r => iName(r.item)).join('/');
                const _toolNamesEn = _mineAction.req.map(r => ItemsDB[r.item] ? ItemsDB[r.item].name_en : r.item).join('/');
                UI.notify(lang === 'en' ? ('❌ Requires: ' + _toolNamesEn + '.') : ('❌ Vyžaduje: ' + _toolNames + '.'), true);
                return;
            }
            const _mMult = (_mFound && _mFound.mult) ? _mFound.mult : 1.0;
            const _mMultiplier = Math.round(8 * _mMult);
            const _tierStart = GameState.selectedMineDuration || 5;
            // Únava dolu (žíly) — zaznamenat na START, ne na collect (stejný vzor jako Terrain/Curia)
            const _freshMultStart = (typeof MineSystem !== 'undefined') ? MineSystem.getMult() : 1.0;
            if (typeof MineSystem !== 'undefined') MineSystem.onScavenge(_tierStart);
            // Koně zrychlují Mine (tažná síla při dopravě rubaniny) — mění jen reálný
            // čas čekání, výnosová tabulka zůstává vázaná na zvolený nominální tier.
            // Podkovy (Kovář-reference MRD, 2.8.2026): 2+ řádně okovaní koně = max gain,
            // jinak (neokovaný/jen 1 okovaný) padá na baseline 25% i při víc koních.
            const _stableAnimals = ((GameState.stable && GameState.stable.animals) || []).filter(a => !HaulageSystem.isOnRoad(a)); // horses on a journey do not work in the mine
            const _horseCount = _stableAnimals.length;
            const _shodHorseCount = _stableAnimals.filter(a => a.shoeDurability > 0).length;
            const _horseTimeMult = _shodHorseCount >= 2 ? 0.5 : _horseCount >= 1 ? 0.75 : 1.0;
            const _mineMs = Math.round(_tierStart * 60 * 1000 * _horseTimeMult);
            // Aktivní opotřebení podkov — škáluje s délkou tieru (X = round(6×tier/30))
            const _shoeWear = Math.round(6 * _tierStart / 30);
            _stableAnimals.forEach(a => { if (typeof FarmyardSystem !== 'undefined') FarmyardSystem.applyShoeWear(a, _shoeWear); });
            GameState.activeAction = { id: type, startTime: Date.now(), endTime: Date.now() + _mineMs, multiplier: _mMultiplier, durationMin: _tierStart, freshMult: _freshMultStart };
            Game.save(); UI.renderMineActions();
            return;
        }
        // === END MINE ACTIONS ===
        // Check requirements

        const action = ActionsDB.find(a => a.id === type);
        let _toolMult = 1.0; // multiplier z nástroje
        let _usedToolId = null; // ID použitého nástroje pro useToolCharge
        let _toolWear = 1; // uses spent by one trip or click
        if (action && action.req) {
            if (Array.isArray(action.req)) {
                // The best tool in the stores does the work (iron before stone), not the first one in the list.
                const found = this._toolFor(action.req);
                if (!found) {
                    const names = action.req.map(r => iName(r.item)).join('/');
                    UI.notify(t('game.missingItem').replace('{item}', names), true);
                    return;
                }
                _toolMult = found.mult;
                _usedToolId = found.item;
                _toolWear = found.wear || 1;
            } else {
                if (!(GameState.inventory[action.req] > 0)) {
                    UI.notify(t('game.missingItem').replace('{item}', iName(action.req)), true);
                    return;
                }
            }
        }

        // ── snapshot pro quick scavenge ──
        ScavengeManager._scavenging = true;
        const _qbefore = {};
        for (const k of Object.keys(GameState.inventory)) _qbefore[k] = GameState.inventory[k] || 0;

        if (GameState.activeAction && GameState.activeAction.id === type) {
            const now = Date.now();
            const totalDur = GameState.activeAction.endTime - GameState.activeAction.startTime;
            const elapsed = now - GameState.activeAction.startTime;
            const multiplier = GameState.activeAction.multiplier;
            let count = 0; let msg = "";
            // `multiplier` already holds the tool: it is applied once, when the trip starts.
            if (now >= GameState.activeAction.endTime) { count = Math.round(multiplier); msg = t('game.done'); }
            else { const ratio = elapsed / totalDur; count = Math.floor(multiplier * ratio); msg = t('game.interrupted'); }
            // Availability is judged at the moment the work was done, not when it is claimed.
            const _availAt = Math.min(now, GameState.activeAction.endTime);
            GameState.activeAction = null;

            // Track action completion
            if (GameState.achievements) {
                GameState.achievements.stats.actionsCompleted++;
            }

            ScavengeManager._scavenging = true;
            const _invBefore = {};
            for (const k of Object.keys(GameState.inventory)) _invBefore[k] = GameState.inventory[k] || 0;
            let total = 0;
            for (let i = 0; i < count; i++) {
                let r = Math.random();
                let _given = true;
                if (['hunt', 'nature', 'basic', 'bark', 'fishing', 'ice_fishing', 'ice_cutting', 'foraging', 'wetlands', 'resin_harvest', 'wild_beekeeping', 'grass_gather', 'wood_harvest', 'worms_dig', 'dig_clay', 'yard_cleanup'].includes(type)) {
                    _given = this._scavengeReward(type, r, _availAt) !== false;
                }
                else if (type === 'quarry_stone') {
                    const qty = Math.random() < 0.4 ? 6 : (Math.random() < 0.6 ? 4 : 3);
                    Game.addItem('rock', Math.round(qty * _toolMult));
                    if (Math.random() < 0.15) Game.addItem('cut_stone', 1);
                    if (Math.random() < 0.05) Game.addItem('clay', 1);
                }
                else if (type === 'mine_iron_ore') {
                    const qty = Math.random() < 0.4 ? 3 : (Math.random() < 0.6 ? 2 : 1);
                    Game.addItem('iron_ore', Math.round(qty * _toolMult));
                    if (Math.random() < 0.20) Game.addItem('charcoal', 1);
                    if (Math.random() < 0.05) Game.addItem('rock', 2);
                }
                if (_given) total++;
            }
            if (total > 0) {
                const _tgains = {};
                for (const k of Object.keys(GameState.inventory)) {
                    const diff = (GameState.inventory[k] || 0) - (_invBefore[k] || 0);
                    if (diff > 0) _tgains[k] = diff;
                }
                if (Object.keys(_tgains).length > 0) {
                    UI.notifyAccum(_tgains);
                    if (!GameState.kronikaDailyBuffer) GameState.kronikaDailyBuffer = { date: '', gains: {} };
                    const _todayK = new Date().toISOString().slice(0, 10);
                    if (GameState.kronikaDailyBuffer.date !== _todayK) { Game.kronikaFlushBuffer(); GameState.kronikaDailyBuffer.date = _todayK; }
                    for (const [k, v] of Object.entries(_tgains)) GameState.kronikaDailyBuffer.gains[k] = (GameState.kronikaDailyBuffer.gains[k] || 0) + v;
                } else {
                    UI.notify(t('game.scavengeResult').replace('{msg}', msg).replace('{total}', total));
                }
            } else {
                UI.notify(t('game.scavengeNothing').replace('{msg}', msg));
            }
            // ── KRONIKA: agregace denních gainů ──
            if (total > 0 && typeof GameState.kronikaDailyBuffer !== 'undefined') {
                if (!GameState.kronikaDailyBuffer) GameState.kronikaDailyBuffer = { date: '', gains: {} };
                const todayStr = new Date().toISOString().slice(0, 10);
                if (GameState.kronikaDailyBuffer.date !== todayStr) {
                    Game.kronikaFlushBuffer();
                    GameState.kronikaDailyBuffer.date = todayStr;
                }
                // Přičíst získané položky z inventáře (diff)
                // Přičteme obecně podle typu akce
                const _actionLabel = type;
                GameState.kronikaDailyBuffer.gains[_actionLabel] = (GameState.kronikaDailyBuffer.gains[_actionLabel] || 0) + total;
            }
            ScavengeManager._scavenging = false;
            if (_usedToolId) Game.useToolCharge(_usedToolId, _toolWear);
            Game.checkAchievements();
            Game.save(); UI.renderAll(); return;
        }
        if (GameState.activeAction && (type === 'basic' || type === 'nature')) {
            // Únava hospodářství platí i tady — jinak jde o grindovací díru
            // (timed akce běží jinde, ale RYCHLE! by jinak bylo bez postihu).
            if (typeof CuriaSystem !== 'undefined') CuriaSystem.onScavenge(0);
            let r = Math.random();
            if (type === 'nature' || type === 'basic') {
                this._scavengeReward(type, r);
            }
            // ── Aplikovat curia mult na zisk (stejná logika jako hlavní instant cesta) ──
            const _curiaMultQ = (typeof CuriaSystem !== 'undefined') ? CuriaSystem.getMult() : 1.0;
            const _qgains = {};
            for (const k of Object.keys(GameState.inventory)) {
                const diff = (GameState.inventory[k] || 0) - (_qbefore[k] || 0);
                if (diff > 0) {
                    const reduced = _curiaMultQ >= 1.0 ? diff : Math.max(1, Math.round(diff * _curiaMultQ));
                    const remove = diff - reduced;
                    if (remove > 0) Game.removeItem(k, remove);
                    if (reduced > 0) _qgains[k] = reduced;
                }
            }
            if (Object.keys(_qgains).length > 0) UI.notifyAccum(_qgains);
            else UI.notify(t('game.quickScavenge'));
            ScavengeManager._scavenging = false;
            Game.checkAchievements();
            Game.save(); UI.renderAll(); return;
        }
        if (GameState.activeAction) { UI.notify(t('game.busy'), true); return; }

        const durationMin = action.collectMode ? 5 : GameState.selectedDuration;
        if (durationMin === 0) {
            // Únava krajiny — instant klik (jen terénní akce)
            if (typeof TerrainSystem !== 'undefined' && TerrainSystem.isTerrainAction(type)) TerrainSystem.onScavenge(0);
            // Únava hospodářství — oddělený pool od krajiny
            if (typeof CuriaSystem !== 'undefined' && CuriaSystem.isCuriaAction(type)) CuriaSystem.onScavenge(0);
            // ── snapshot pro single scavenge ──
            ScavengeManager._scavenging = true;
            const _s0before = {};
            let _s0hit = false;   // return value of _scavengeReward; only ice cutting needs it (its gain is not an inventory item)
            for (const k of Object.keys(GameState.inventory)) _s0before[k] = GameState.inventory[k] || 0;
            let r = Math.random();
            if (['hunt', 'nature', 'basic', 'bark', 'fishing', 'ice_fishing', 'ice_cutting', 'foraging', 'wetlands', 'resin_harvest', 'wild_beekeeping', 'grass_gather', 'wood_harvest', 'worms_dig', 'dig_clay', 'yard_cleanup'].includes(type)) {
                _s0hit = this._scavengeReward(type, r);
                // An iron tool (mult 1.2) gives one more try in every fifth click, the forged scythe (1.5) in every other; stone and worn tools change nothing here.
                if (Math.random() < _toolMult - 1) _s0hit = this._scavengeReward(type, Math.random()) || _s0hit;
            }
            // ── notifyAccum: single scavenge ──
            {
                const _s0gains = {};
                const _terrainMult = (typeof TerrainSystem !== 'undefined' && TerrainSystem.isTerrainAction(type)) ? TerrainSystem.getMult() : 1.0;
                const _curiaMult = (typeof CuriaSystem !== 'undefined' && CuriaSystem.isCuriaAction(type)) ? CuriaSystem.getMult() : 1.0;
                const _zoneMult = Math.min(_terrainMult, _curiaMult); // vždy jen jeden < 1.0, druhý je 1.0
                const _prevTier = (GameState.terrain && GameState.terrain.lastToastTier) || 0;
                const _prevCuriaTier = (GameState.curia && GameState.curia.lastToastTier) || 0;
                for (const k of Object.keys(GameState.inventory)) {
                    const diff = (GameState.inventory[k] || 0) - (_s0before[k] || 0);
                    if (diff > 0) {
                        // Aplikovat zone mult (terrain nebo curia) — min 1 aby hráč vždy něco dostal
                        const reduced = _zoneMult >= 1.0 ? diff : Math.max(1, Math.round(diff * _zoneMult));
                        const remove = diff - reduced;
                        if (remove > 0) Game.removeItem(k, remove);
                        if (reduced > 0) _s0gains[k] = reduced;
                    }
                }
                // Toast POUZE při přechodu tieru (ne každý klik)
                if (typeof TerrainSystem !== 'undefined' && _terrainMult < 1.0) {
                    const lang = (GameState.settings && GameState.settings.language) || 'cs';
                    const currTier = _terrainMult <= 0.25 ? 2 : 1;
                    if (currTier > _prevTier) {
                        const msg = currTier === 2
                            ? (lang === 'en' ? '🪨 Terrain exhausted — yields at 25%' : '🪨 Krajina vyčerpaná — výnosy jen 25%')
                            : (lang === 'en' ? '🍂 Terrain tired — yields at 50%' : '🍂 Krajina unavená — výnosy 50%');
                        UI.notify(msg, true);
                        if (GameState.terrain) GameState.terrain.lastToastTier = currTier;
                    }
                }
                if (typeof CuriaSystem !== 'undefined' && _curiaMult < 1.0) {
                    const lang = (GameState.settings && GameState.settings.language) || 'cs';
                    const currTier = _curiaMult <= 0.25 ? 2 : 1;
                    if (currTier > _prevCuriaTier) {
                        const msg = currTier === 2
                            ? (lang === 'en' ? '🕸️ Nearby grounds exhausted — yields at 25%' : '🕸️ Blízké okolí vytěžené — výnosy jen 25%')
                            : (lang === 'en' ? '🧹 Nearby grounds picked over — yields at 50%' : '🧹 Blízké okolí prohledané — výnosy 50%');
                        UI.notify(msg, true);
                        if (GameState.curia) GameState.curia.lastToastTier = currTier;
                    }
                }
                // Reset tier při zotavení (regen sníží fatigue)
                if (typeof TerrainSystem !== 'undefined' && _terrainMult >= 1.0 && _prevTier > 0) {
                    if (GameState.terrain) GameState.terrain.lastToastTier = 0;
                }
                if (typeof CuriaSystem !== 'undefined' && _curiaMult >= 1.0 && _prevCuriaTier > 0) {
                    if (GameState.curia) GameState.curia.lastToastTier = 0;
                }
                if (Object.keys(_s0gains).length > 0) UI.notifyAccum(_s0gains);
                else if (!(type === 'ice_cutting' && _s0hit) && !document.getElementById('stray-cow-modal')) {
                    // Empty instant click: say so, and why when season/weather limit the chance.
                    // Not after a cut of ice (the ice pit has its own toast) nor under the stray-cow modal (a find that is not an inventory item).
                    const _av0 = this._availability(type);
                    const _nm0 = ((GameState.settings && GameState.settings.language) === 'en') ? (action.name_en || action.name) : action.name;
                    UI.notify(t(_av0 < 0.995 ? 'game.scavengeEmptyOut' : 'game.scavengeEmpty')
                        .replace('{icon}', action.icon || '').replace('{name}', _nm0).replace('{pct}', Math.round(_av0 * 100)));
                }
            }
            ScavengeManager._scavenging = false;
            if (_usedToolId) Game.useToolCharge(_usedToolId, _toolWear);
            Game.checkAchievements();
            Game.save(); UI.renderAll(); return;
        } else {
            // TIMED scavenge — tabulka výnosů dle délky. Přepočítáno, aby delší
            // akce dávaly citelně lepší poměr výnos/minuta než rychlé klikání
            // (viz Game.scavenge anti-grind okno) — motivace nechat hru běžet
            // na pozadí místo opakovaného klikání. 15min je nová volba.
            let multiplier = durationMin === 1 ? 6
                : durationMin === 5 ? 40
                    : durationMin === 10 ? 90
                        : durationMin === 15 ? 170
                            : durationMin === 20 ? 260
                                : durationMin === 30 ? 480
                                    : 6;

            // Apply tool multiplier
            if (_toolMult !== 1.0) multiplier = Math.round(multiplier * _toolMult);

            // Apply canonical hours foraging buff
            if (typeof CanonicalHours !== 'undefined') {
                const foragingMult = CanonicalHours.getForagingMultiplier();
                multiplier = Math.floor(multiplier * foragingMult);
            }

            // Apply terrain mult — timed výpravy jsou šetrnější na krajinu (jen terénní akce)
            if (typeof TerrainSystem !== 'undefined' && TerrainSystem.isTerrainAction(type)) {
                multiplier = Math.max(1, Math.floor(multiplier * TerrainSystem.getMult()));
                TerrainSystem.onScavenge(durationMin);
            }
            // Apply curia mult — totéž pro hospodářské akce, oddělený pool
            if (typeof CuriaSystem !== 'undefined' && CuriaSystem.isCuriaAction(type)) {
                multiplier = Math.max(1, Math.floor(multiplier * CuriaSystem.getMult()));
                CuriaSystem.onScavenge(durationMin);
            }

            GameState.activeAction = { id: type, startTime: Date.now(), endTime: Date.now() + (durationMin * 60 * 1000), multiplier: multiplier };
            Game.save(); UI.renderActions();
        }
    },
    // The floating hearth card on phones sits under the thumb: just above whatever is docked at the
    // bottom (navigation, consent bar, tutorial box). In landscape there is no bottom navigation.
    _dockHearthCard: function (card) {
        const tops = ['nav', '#sc-bar.sc-on', '#tutorial-overlay > div:last-of-type']
            .map(q => document.querySelector(q))
            .filter(Boolean)
            .map(el => el.getBoundingClientRect())
            .filter(r => r.height > 0 && r.top > window.innerHeight / 3)
            .map(r => r.top);
        const dock = tops.length ? window.innerHeight - Math.min(...tops) : 0;
        card.style.setProperty('--hearth-dock', Math.round(dock + 10) + 'px');
    },

    checkEnvironment: function () {
        if (typeof FireplaceSystem !== 'undefined') FireplaceSystem.render();
        const container = document.getElementById('game-container');
        const fpCard = document.getElementById('card-fireplace');
        const fpCardOverlay = document.getElementById('card-fireplace-overlay');
        const navHome = document.getElementById('nav-home');
        const btnIgnite = document.getElementById('btn-ignite');
        const btnIgniteOverlay = document.getElementById('btn-ignite-overlay');
        const isDark = GameState.flags.forceDark || (!TimeSys.isDaytime() && !GameState.flags.fireplaceLit && !GameState.flags.candleLit && !GameState.flags.torchLit);
        if (GameState.flags.fireplaceLit) {
            if (fpCard) fpCard.classList.add('fireplace-active');
            if (navHome) navHome.classList.add('nav-fire-active');
            const fpTitle = document.getElementById('fireplace-title');
            if (fpTitle) fpTitle.innerText = t('fireplace.lit');
            const fpDesc = document.getElementById('fireplace-desc');
            // fireplace-tier2-mrd (9.8.2026): reálný status místo statické
            // fráze — mirror _wordedBurnout z Foculus panelu, ať karta
            // Oheň/dlaždice v Pracovně ukazuje totéž, co bohatý panel.
            if (fpDesc) {
                fpDesc.innerText = (typeof FireplaceSystem !== 'undefined' && FireplaceSystem._fullStatusText && GameState.fire)
                    ? FireplaceSystem._fullStatusText(GameState.fire.fuelMs)
                    : t('fireplace.litDesc');
            }
            if (btnIgnite) btnIgnite.style.display = 'none';
            const fpVisualLit = document.getElementById('fireplace-visual');
            if (fpVisualLit) fpVisualLit.src = '/img/hearth_base_red.png';
            // Overlay: zhasnout, krb hoří — overlay nepotřebný
            if (fpCardOverlay) fpCardOverlay.style.display = 'none';
        } else {
            // Hint pro nové hráče: krb nebyl nikdy rozžéhnut
            const neverLit = !(GameState.achievements?.stats?.fireplaceCount);
            if (btnIgnite) btnIgnite.classList.toggle('btn-ignite--hint', neverLit);
            // Undo what the burning state set on the card; by day it is the only place to kindle.
            if (btnIgnite) btnIgnite.style.display = '';
            if (fpCard) fpCard.classList.remove('fireplace-active');
            if (navHome) navHome.classList.remove('nav-fire-active');
            const fpTitleDead = document.getElementById('fireplace-title');
            if (fpTitleDead) fpTitleDead.innerText = t('fireplace.cold');
            const fpDescDead = document.getElementById('fireplace-desc');
            if (fpDescDead) fpDescDead.innerText = t('fireplace.coldDesc');
            const fpVisualDead = document.getElementById('fireplace-visual');
            if (fpVisualDead) fpVisualDead.src = '/img/hearth_base_dead.png';
            // Overlay mirrors the card and is shown on every screen while the hearth is out, so the player
            // can always kindle it. Not needed in the Workshop by day (the card itself is readable there)
            // and not shown behind the language picker.
            if (fpCardOverlay) {
                const titleMain = document.getElementById('fireplace-title');
                const titleOv = document.getElementById('fireplace-title-overlay');
                if (titleMain && titleOv) titleOv.innerText = titleMain.innerText;
                const descMain = document.getElementById('fireplace-desc');
                const descOv = document.getElementById('fireplace-desc-overlay');
                if (descMain && descOv) descOv.innerText = descMain.innerText;
                const visOv = document.getElementById('fireplace-visual-overlay');
                if (visOv) visOv.src = '/img/hearth_base_dead.png';
                if (btnIgniteOverlay) btnIgniteOverlay.classList.toggle('btn-ignite--hint', neverLit);
                const mainTab = document.getElementById('home-tab-main');
                const onHomeMain = (UI.currentScreen === 'home') &&
                    (!mainTab || mainTab.classList.contains('active'));
                const showOverlay = GameState.settings.langChosen && (isDark || !onHomeMain);
                if (showOverlay) ScavengeManager._dockHearthCard(fpCardOverlay);
                fpCardOverlay.style.display = showOverlay ? 'flex' : 'none';
            }
        }
        if (container) {
            if (isDark) container.classList.add('mode-frozen');
            else container.classList.remove('mode-frozen');
        }

        const lightCard = document.getElementById('card-light-source');
        const navLore = document.getElementById('nav-lore');
        const loreOverlay = document.getElementById('lore-overlay');
        const loreWrap = document.getElementById('lore-content-wrapper');
        const btnCandle = document.getElementById('btn-light-candle');
        const btnTorch = document.getElementById('btn-light-torch');
        const lightDesc = document.getElementById('light-desc'); // Přidáno pro popisek

        if (lightCard) lightCard.classList.remove('candle-active', 'torch-active');
        if (navLore) navLore.classList.remove('nav-candle-active', 'nav-torch-active');
        if (lightCard) lightCard.style.opacity = GameState.flags.fireplaceLit ? "1" : "0.5";

        if (GameState.flags.candleLit) {
            const lIcon = document.getElementById('light-icon'); if (lIcon) lIcon.innerText = "🕯️";
            const lTitle = document.getElementById('light-title'); if (lTitle) lTitle.innerText = t('light.candle');
            // svetlo-detail-mrd (9.8.2026): slovní odhad zbývající doby —
            // schválně bez přesných minut/hodin, jen "čerstvá/stabilní/dohořívá".
            if (lightDesc) {
                // svitidla-mrd (16.8.2026) — per-tier lightHours (candleItemId),
                // fallback na starou CONFIG konstantu pro save předcházející tuhle opravu.
                const _candleDurMs = (GameState.candleItemId && ItemsDB[GameState.candleItemId] && ItemsDB[GameState.candleItemId].lightHours)
                    ? ItemsDB[GameState.candleItemId].lightHours * 3600000
                    : CONFIG.CANDLE_DURATION;
                const _candlePct = 1 - Math.max(0, Math.min(1, (Date.now() - (GameState.candleStart || 0)) / _candleDurMs));
                const _cTier = _candlePct > 0.66 ? 'fresh' : _candlePct > 0.25 ? 'steady' : 'low';
                lightDesc.innerText = t('light.candleDescs.' + _cTier);
            }
            if (navLore) navLore.classList.add('nav-candle-active');
            if (btnCandle) btnCandle.style.display = 'none'; if (btnTorch) btnTorch.style.display = 'inline-block';
            if (loreOverlay) loreOverlay.style.display = 'none'; if (loreWrap) loreWrap.classList.remove('lore-darkness');
        } else if (GameState.flags.torchLit) {
            const lIcon = document.getElementById('light-icon'); if (lIcon) lIcon.innerText = "🔥";
            // svetlo-detail-mrd (9.8.2026): konkrétní typ louče (tuková/lojová/
            // smolná) místo obecného textu — torchItemId/lightHours už existují,
            // jen se dřív nepoužívaly v tomhle zobrazení.
            const _torchItem = GameState.torchItemId || 'primitive_torch';
            const _torchName = (typeof iName === 'function' && ItemsDB[_torchItem]) ? iName(_torchItem) : t('light.torch');
            const lTitle = document.getElementById('light-title'); if (lTitle) lTitle.innerText = _torchName;
            if (lightDesc) {
                const _torchHrs = (ItemsDB[_torchItem] && ItemsDB[_torchItem].lightHours) ? ItemsDB[_torchItem].lightHours : 1;
                const _torchPct = 1 - Math.max(0, Math.min(1, (Date.now() - (GameState.torchStart || 0)) / (_torchHrs * 3600000)));
                const _tTier = _torchPct > 0.66 ? 'fresh' : _torchPct > 0.25 ? 'steady' : 'low';
                lightDesc.innerText = t('light.torchDescs.' + _torchItem + '.' + _tTier);
            }
            if (navLore) navLore.classList.add('nav-torch-active');
            if (btnTorch) btnTorch.style.display = 'none'; if (btnCandle) btnCandle.style.display = 'inline-block';
            if (loreOverlay) loreOverlay.style.display = 'none'; if (loreWrap) loreWrap.classList.remove('lore-darkness');
        } else {
            const lIcon = document.getElementById('light-icon'); if (lIcon) lIcon.innerText = "🌑";
            const lTitle = document.getElementById('light-title'); if (lTitle) lTitle.innerText = t('light.none');
            if (lightDesc) lightDesc.innerText = t('light.noneDesc'); // Aktualizace popisku
            const hasC = (GameState.inventory['candle'] || 0) > 0;
            const hasT = (GameState.inventory['primitive_torch'] || 0) > 0 || (GameState.inventory['torch_tallow'] || 0) > 0 || (GameState.inventory['torch_resin'] || 0) > 0;
            if (btnCandle) btnCandle.style.display = (GameState.flags.fireplaceLit && hasC) ? 'inline-block' : 'none';
            if (btnTorch) btnTorch.style.display = (GameState.flags.fireplaceLit && hasT) ? 'inline-block' : 'none';
            if (loreOverlay) loreOverlay.style.display = 'block'; if (loreWrap) loreWrap.classList.add('lore-darkness');
        }
        if (btnCandle) btnCandle.disabled = !GameState.flags.fireplaceLit;
        if (btnTorch) btnTorch.disabled = !GameState.flags.fireplaceLit;
        UI.renderActions();
    },

    // ── L3b: Oka na drobnou zvěř (Lovec řetěz). Paralelní k noži — aktivní lov (tuk gate) NEDOTČEN. ──
    SNARE_MS: 12 * 60 * 60 * 1000,
    SNARE_BREAK_CHANCE: 0.4,

    setSnare: function () {
        if ((GameState.inventory['snare'] || 0) <= 0) { UI.notify(t('game.snareNone'), true); return; }
        if (!GameState.snareTraps) GameState.snareTraps = [];
        if (GameState.snareTraps.length >= 3) { UI.notify(t('game.snareMax'), true); return; }
        Game.removeItem('snare', 1);
        GameState.snareTraps.push({ readyAt: Date.now() + this.SNARE_MS });
        Game.save();
        UI.notify(t('game.snareSet'));
        UI.renderActions();
    },

    // Winter acorn cache ("Zásoba pod listím"): a rare find of a jay's / squirrel's hoard while
    // working outdoors in winter (Dec–Feb). Game fiction — no source found for people raiding
    // such caches; jays do scatter-hoard acorns in leaf litter / topsoil. Tunable here.
    ACORN_CACHE: { dailyChance: 0.015, minGapDays: 5, minQty: 4, maxQty: 8 },
    winterCacheTick: function (type) {
        if (type === 'well_water' || type === 'yard_cleanup') return;
        if (!this._isWinter()) return;
        if (!GameState.flags) GameState.flags = {};
        const f = GameState.flags;
        const now = new Date();
        const dayKey = now.getFullYear() + '-' + now.getMonth() + '-' + now.getDate();
        if (f.acornCacheRollDay === dayKey) return;          // one roll per day (first outdoor action)
        f.acornCacheRollDay = dayKey;
        const cfg = this.ACORN_CACHE;
        if (f.acornCacheLastAt && now.getTime() - f.acornCacheLastAt < cfg.minGapDays * 86400000) return;
        if (Math.random() >= cfg.dailyChance) return;
        const qty = cfg.minQty + Math.floor(Math.random() * (cfg.maxQty - cfg.minQty + 1));
        f.acornCacheLastAt = now.getTime();
        Game.addItem('acorn', qty);
        UI.notify(t('game.acornCache').replace('{qty}', qty));
    },

    collectSnares: function () {
        if (!GameState.snareTraps) GameState.snareTraps = [];
        const now = Date.now();
        const ready = GameState.snareTraps.filter(s => now >= s.readyAt);
        if (!ready.length) return;
        this.winterCacheTick('snares');
        GameState.snareTraps = GameState.snareTraps.filter(s => now < s.readyAt);
        let caught = 0, returned = 0, broken = 0;
        const _huntRight = this._hasTech('tech_ius_venandi');
        ready.forEach(s => {
            // The catch follows the hunting season at the time the snare was ready:
            // winter is poor without the hunting right, richer with it.
            if (Math.random() < this._availability('hunt', s.readyAt)) {
                caught++;
                Game.addItem('caught_small_game', 1);
                if (_huntRight && this._isWinter(s.readyAt) && Math.random() < this.WINTER_HUNT_BONUS.extraSnare) {
                    caught++;
                    Game.addItem('caught_small_game', 1);
                }
            }
            if (Math.random() < this.SNARE_BREAK_CHANCE) broken++;
            else { returned++; Game.addItem('snare', 1); }
        });
        Game.save();
        UI.notify(t('game.snareCollected').replace('{caught}', caught).replace('{broken}', broken));
        UI.renderActions();
    },

    _hasDressingKnife: function () {
        return (GameState.inventory['stone_knife'] || 0) > 0 || (GameState.inventory['iron_knife'] || 0) > 0;
    },

    // L8 (hunting-pelts-l8-mrd v0.1, O19): chance of a squirrel pelt left over when a caught animal is
    // dressed, Dec-Feb only. GAME FICTION (MRD §4); [hypotéza], tuned in L5b.
    SQUIRREL_PELT_CHANCE: 0.20,

    // Drops of one dressed animal, shared by processCaughtGame and processAllCaughtGame
    // (the caller removes the caught game itself).
    _dressDrops: function () {
        Game.addItem('meat', 1);      // Divoké maso
        Game.addItem('fat', 1);
        Game.addItem('scraps', 1);    // zbytky — krmivo (B3 vazba)
        if (Math.random() < 0.5) Game.addItem('bone', 1);
        if (this._isWinter() && Math.random() < this.SQUIRREL_PELT_CHANCE) Game.addItem('squirrel_pelt', 1);
    },

    processCaughtGame: function () {
        if ((GameState.inventory['caught_small_game'] || 0) <= 0) return;
        if (!this._hasDressingKnife()) { UI.notify(t('game.needKnifeDress'), true); return; }
        Game.removeItem('caught_small_game', 1);
        this._dressDrops();
        Game.save();
        UI.notify(t('game.gameDressed'));
        UI.renderActions();
    },

    // Dress every caught animal in one go (audit decision O10, hunting-ladder-catalog-mrd v0.3 §14):
    // same drops as processCaughtGame, one save and one notice instead of one per animal.
    processAllCaughtGame: function () {
        const n = GameState.inventory['caught_small_game'] || 0;
        if (n <= 0) return;
        if (!this._hasDressingKnife()) { UI.notify(t('game.needKnifeDress'), true); return; }
        const inv = GameState.inventory;
        const before = { meat: inv.meat || 0, fat: inv.fat || 0, scraps: inv.scraps || 0, bone: inv.bone || 0, squirrel_pelt: inv.squirrel_pelt || 0 };
        // Same batch gate as the scavenge claim: no per-item toast, save and re-render inside the loop.
        this._scavenging = true;
        try {
            Game.removeItem('caught_small_game', n);
            for (let i = 0; i < n; i++) this._dressDrops();
        } finally { this._scavenging = false; }
        const gains = {};
        Object.keys(before).forEach(k => { const d = (inv[k] || 0) - before[k]; if (d > 0) gains[k] = d; });
        UI.notifyAccum(gains);
        Game.checkAchievements();
        Game.save();
        UI.notify(t('game.gameDressedAll').replace('{n}', n));
        UI.renderAll();
    },

    // ── Trapline (hunting-ladder-catalog-mrd v0.3, L2, 16.10.2026) ───────────────────────
    // A Konvrš on the 'trapline' task tends a fixed line of snares on the Hvozd parcel once
    // per 24 h (ConversiManager.checkConversiChores). The hand snares above (setSnare /
    // collectSnares) are independent and unchanged. GAME FICTION: lay brothers tending snares
    // has no historical source (MRD §2, H5). Level = number of snares in the line; the trap
    // type fixes the break chance (per deployed snare, every round) and the catch factor.
    // All numbers are [hypotéza], tuned in L5a.
    TRAPLINE_CYCLE_MS: 24 * 60 * 60 * 1000,
    TRAPLINE_LEVELS: [
        { tech: 'tech_laquei', slots: 5 },
        { tech: 'tech_laquei_2', slots: 8 },
    ],
    TRAPLINE_SNARE: { breakChance: 0.25, catchMult: 0.9 },
    // L3b (MRD v0.6): the wire snare breaks about half as often; the catch factor is the same.
    TRAPLINE_WIRE_SNARE: { breakChance: 0.12, catchMult: 0.9 },
    // L6 (MRD v0.8): the hunting net, a third trap type (tech_retia, which needs the book
    // book_ruralia_aucupium). It breaks least often; the catch factor is the same. [hypotéza], tuned in L5b.
    TRAPLINE_NET: { breakChance: 0.08, catchMult: 0.9 },
    // L8 (hunting-pelts-l8-mrd v0.1, O21): in Dec-Feb a successful net catch is a fox or a marten instead
    // of small game with these chances (it REPLACES the base catch, so the food does not grow); the
    // lay brother brings the pelt already skinned. Nets only. GAME FICTION (MRD §4); [hypotéza], tuned in L5b.
    TRAPLINE_NET_BIG: { fox: 0.04, marten: 0.03 },

    // Highest level whose tech is researched, or null.
    traplineLevel: function () {
        let level = null;
        this.TRAPLINE_LEVELS.forEach(l => { if (this._hasTech(l.tech)) level = l; });
        return level;
    },
    traplineParcelOwned: function () {
        const p = GameState.landParcels && GameState.landParcels.hvozd;
        return !!(p && p.status === 'owned');
    },

    // One round of the line. Returns null when nothing happened (not unlocked, no parcel, not
    // due yet), else { tended, caught, fox, marten, broken, refilled, deployed, slots } (fox / marten = pelts from nets, L8). The catch follows
    // the hunting season like the hand snares (availability x catchMult, plus the winter bonus
    // with tech_ius_venandi, O11); broken snares are replaced from the player's stock.
    tendTrapline: function (now) {
        const level = this.traplineLevel();
        if (!level || !this.traplineParcelOwned()) return null;
        if (!GameState.trapline) GameState.trapline = { lastTendedAt: 0, deployed: 0, wire: 0 };
        const line = GameState.trapline;
        // line.wire = how many of the deployed snares are wire snares (saves from before L3b: 0)
        if (typeof line.wire !== 'number') line.wire = 0;
        // line.net = how many of the deployed snares are hunting nets (saves from before L6: 0)
        if (typeof line.net !== 'number') line.net = 0;
        if (now - line.lastTendedAt < this.TRAPLINE_CYCLE_MS) return null;
        line.lastTendedAt = now;

        const ropeCfg = this.TRAPLINE_SNARE, wireCfg = this.TRAPLINE_WIRE_SNARE, netCfg = this.TRAPLINE_NET;
        const huntRight = this._hasTech('tech_ius_venandi');
        const winter = this._isWinter(now);
        const availability = this._availability('hunt', now);
        const tended = line.deployed;
        const tendedNet = Math.min(line.net, tended);
        const tendedWire = Math.min(line.wire, tended - tendedNet);
        let caught = 0, broken = 0, brokenWire = 0, brokenNet = 0, fox = 0, marten = 0;
        for (let i = 0; i < tended; i++) {
            const isNet = i < tendedNet;
            const isWire = !isNet && i < tendedNet + tendedWire;
            const cfg = isNet ? netCfg : (isWire ? wireCfg : ropeCfg);
            if (Math.random() < availability * cfg.catchMult) {
                // L8: only a net in winter rolls for a big catch; every other trap keeps the exact
                // sequence of random calls it had before.
                let big = null;
                if (isNet && winter) {
                    const bigRoll = Math.random();
                    if (bigRoll < this.TRAPLINE_NET_BIG.fox) big = 'fox';
                    else if (bigRoll < this.TRAPLINE_NET_BIG.fox + this.TRAPLINE_NET_BIG.marten) big = 'marten';
                }
                if (big === 'fox') fox++; else if (big === 'marten') marten++; else caught++;
                if (huntRight && winter && Math.random() < this.WINTER_HUNT_BONUS.extraSnare) caught++;
            }
            if (Math.random() < cfg.breakChance) { broken++; if (isNet) brokenNet++; else if (isWire) brokenWire++; }
        }
        line.deployed -= broken;
        line.net = tendedNet - brokenNet;
        line.wire = tendedWire - brokenWire;
        if (caught > 0) Game.addItem('caught_small_game', caught);
        if (fox > 0) Game.addItem('fox_pelt', fox);
        if (marten > 0) Game.addItem('marten_pelt', marten);

        // Only broken places are refilled, with the best snare type in stock (net before wire before rope, MRD v0.8).
        let free = Math.max(0, level.slots - line.deployed);
        const laidNet = Math.min(free, GameState.inventory['hunting_net'] || 0);
        free -= laidNet;
        const laidWire = Math.min(free, GameState.inventory['wire_snare'] || 0);
        free -= laidWire;
        const laidRope = Math.min(free, GameState.inventory['snare'] || 0);
        if (laidNet > 0) Game.removeItem('hunting_net', laidNet);
        if (laidWire > 0) Game.removeItem('wire_snare', laidWire);
        if (laidRope > 0) Game.removeItem('snare', laidRope);
        line.deployed += laidNet + laidWire + laidRope;
        line.net += laidNet;
        line.wire += laidWire;
        const refilled = laidNet + laidWire + laidRope;
        return { tended, caught, fox, marten, broken, refilled, deployed: line.deployed, wire: line.wire, net: line.net, slots: level.slots };
    },

    // cs + en report text of one round (ConversiManager._reportWork takes both languages).
    traplineReport: function (name, res) {
        const fill = (s) => s.replace('{name}', name).replace('{caught}', res.caught).replace('{broken}', res.broken)
            .replace('{deployed}', res.deployed).replace('{slots}', res.slots);
        const build = (S) => {
            const T = S.trapline;
            if (res.tended === 0 && res.deployed === 0) return fill(T.reportNoSnares);
            let txt = fill(res.tended === 0 ? T.reportFirst : T.report);
            if (res.deployed < res.slots) txt += ' ' + T.reportShort;
            const pelts = [];
            if (res.fox > 0) pelts.push(T.reportFox.replace('{n}', res.fox));
            if (res.marten > 0) pelts.push(T.reportMarten.replace('{n}', res.marten));
            if (pelts.length) txt += ' ' + T.reportPelts.replace('{list}', pelts.join(', '));
            return txt;
        };
        return { cs: build(STRINGS.cs), en: build(STRINGS.en) };
    },
};
