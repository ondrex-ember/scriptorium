// ═══════════════════════════════════════════════════════════════════════════
// IceCellarSystem — "Ice Pit" (tier T1 of the ice-store line)
// winter-decay-ice-cellar-mrd v0.3, §4, step I1.
//
// GAME FICTION. No source documents an ice store at a Moravian monastery in
// 1465. The only grounded analogues are snow pits under straw (Rome, 3rd c.;
// Navarre and Valencia, 14th c. — secondary sources, MRD §2). Player-facing
// text must not claim this was common monastic practice.
//
// State: GameState.iceCellar = { tier, ice, lastMeltAt, warn, frozenNoticeWinter }
//   tier 0 = no pit, 1 = Ice Pit. `ice` = blocks held (float, display rounds).
//   Ice is NOT an inventory item: it never counts toward storage capacity and
//   never decays by itself — it only melts (see tick()).
//
// Decay: DecaySystem asks coverage() / isEligible() / coveredRate(); this module
// never changes inventory.
// ═══════════════════════════════════════════════════════════════════════════
const IceCellarSystem = {
    DAY_MS: 24 * 60 * 60 * 1000,

    // Tier table. Only T1 exists in I1; T2 / T3 are separate steps (I2 / I3).
    // All numbers are [hypothesis] (MRD §4).
    TIERS: {
        1: { building: 'ice_pit', capacity: 40, insulation: 1.0, coverPieces: 30, fridgeMult: 0.30 },
    },

    // Melt in % of capacity per day, January … December [hypothesis, MRD §4].
    // Applied only to days that are not frost days (see _isFrostDay).
    MELT_PCT: [0.05, 0.1, 0.2, 0.35, 0.6, 0.9, 1.1, 1.0, 0.7, 0.4, 0.2, 0.1],

    // Cold-chain eligibility. MRD §4 says "base rate >= 0.05" but also "not salted /
    // smoked" — those sit at exactly 0.05, so the threshold here is strict. Only food
    // is eligible (food, food_raw) plus perishables the item table files as raw
    // material (dairy, wort and must); hides, manure, bones, herbs and live animals
    // are not chilled.
    COVER_MIN_RATE: 0.05,
    COVER_FOOD_TYPES: ['food', 'food_raw'],
    COVER_EXTRA: ['milk', 'goat_milk', 'cow_milk', 'cream', 'butter', 'buttermilk', 'tvaroh',
                  'wort', 'mustum_klevner', 'mustum_frankovka', 'mustum_tramin'],

    LOW_ICE_SHARE: 0.2,     // "running low" notice at <= 20 % of capacity
    MIN_ICE_BLOCKS: 0.5,    // below this the pit counts as empty

    _toastBlocks: 0,
    _toastTimer: null,

    // ── State ────────────────────────────────────────────────────────────
    _state: function () {
        if (!GameState.iceCellar) {
            GameState.iceCellar = { tier: 0, ice: 0, lastMeltAt: 0, warn: 0, frozenNoticeWinter: 0 };
        }
        return GameState.iceCellar;
    },
    tier: function () { return this._state().tier || 0; },
    cfg: function () { return this.TIERS[this.tier()] || null; },
    capacity: function () { const c = this.cfg(); return c ? c.capacity : 0; },
    iceBlocks: function () { return Math.max(0, Math.round(this._state().ice || 0)); },
    hasIce: function () { return !!this.cfg() && (this._state().ice || 0) >= this.MIN_ICE_BLOCKS; },
    isFull: function () { const c = this.cfg(); return !!c && (c.capacity - (this._state().ice || 0)) < this.MIN_ICE_BLOCKS; },

    onBuilt: function () {
        const s = this._state();
        s.tier = 1;
        s.ice = 0;
        s.lastMeltAt = Date.now();
        s.warn = 0;
    },

    // ── Cold chain (used by DecaySystem) ─────────────────────────────────
    isEligible: function (id) {
        if (typeof DecaySystem === 'undefined') return false;
        const def = DecaySystem.DECAY_RATES[id];
        if (!def || !(def.rate > this.COVER_MIN_RATE)) return false;
        if (this.COVER_EXTRA.indexOf(id) >= 0) return true;
        const item = (typeof ItemsDB !== 'undefined') ? ItemsDB[id] : null;
        return !!item && this.COVER_FOOD_TYPES.indexOf(item.type) >= 0;
    },
    perishableStock: function () {
        const inv = GameState.inventory || {};
        let n = 0;
        for (const id of Object.keys(inv)) {
            if (typeof inv[id] === 'number' && inv[id] > 0 && this.isEligible(id)) n += inv[id];
        }
        return n;
    },
    // Share (0..1) of the eligible stock that sits in the pit. 0 without ice.
    coverage: function () {
        if (!this.hasIce()) return 0;
        const stock = this.perishableStock();
        if (stock <= 0) return 1;
        return Math.min(1, this.cfg().coverPieces / stock);
    },
    // Daily rate of a covered unit: base x tier multiplier x overflow x season.
    // No storage reduction, no flies, no mice (MRD §4).
    coveredRate: function (def, overflowMult, seasonMult) {
        return def.rate * this.cfg().fridgeMult * overflowMult * seasonMult;
    },

    // ── Weather: a frost day does not melt ice ───────────────────────────
    // Assumption (owner, 29 Nov 2026, to be clarified): ice keeps on a day that stays
    // below zero. Frost day = daily maximum < 0 °C in the weather cache; days outside
    // the cache fall back to the calendar table.
    _isFrostDay: function (atMs) {
        try {
            const d = (typeof WeatherSystem !== 'undefined') && WeatherSystem.cache && WeatherSystem.cache.daily;
            if (!d || !Array.isArray(d.time) || !Array.isArray(d.temperature_2m_max)) return false;
            const x = new Date(atMs);
            const key = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
            const i = d.time.indexOf(key);
            if (i < 0) return false;
            const mx = d.temperature_2m_max[i];
            return typeof mx === 'number' && mx < 0;
        } catch (e) { return false; }
    },
    meltBlocksFor: function (atMs) {
        const c = this.cfg();
        if (!c || this._isFrostDay(atMs)) return 0;
        return c.capacity * (this.MELT_PCT[new Date(atMs).getMonth()] / 100) * c.insulation;
    },

    // Approximate date the ice runs out, from the calendar table only (no weather).
    estimateEmptyDate: function () {
        const c = this.cfg();
        const s = this._state();
        if (!c || !this.hasIce()) return null;
        let ice = s.ice;
        const d = new Date();
        for (let i = 0; i < 400; i++) {
            d.setDate(d.getDate() + 1);
            ice -= c.capacity * (this.MELT_PCT[d.getMonth()] / 100) * c.insulation;
            if (ice < this.MIN_ICE_BLOCKS) return new Date(d.getTime());
        }
        return null;
    },

    // ── Cutting ──────────────────────────────────────────────────────────
    // null = ice can be cut now; otherwise the reason key.
    cutReason: function () {
        if (this.tier() < 1) return 'noPit';
        if (this.isFull()) return 'full';
        if (typeof ScavengeManager === 'undefined' || !ScavengeManager._iceOk()) return 'notFrozen';
        return null;
    },
    // The action card is shown only in the ice season and only with a pit.
    cutVisible: function () {
        return this.tier() >= 1 && typeof ScavengeManager !== 'undefined' && ScavengeManager.isIceSeason();
    },
    cutClosedText: function () {
        const r = this.cutReason();
        if (r === 'noPit') return t('iceCellar.closedNoPit');
        if (r === 'full') return t('iceCellar.closedFull');
        return t('actions.iceClosed');
    },
    // Adds up to n blocks; returns how many fit. One aggregated toast per action.
    addIce: function (n) {
        const c = this.cfg();
        if (!c) return 0;
        const s = this._state();
        const free = c.capacity - (s.ice || 0);
        if (free < this.MIN_ICE_BLOCKS) return 0;
        const added = Math.min(n, free);
        s.ice = (s.ice || 0) + added;
        if (s.ice > c.capacity * this.LOW_ICE_SHARE) s.warn = 0;
        this._toastBlocks += added;
        if (!this._toastTimer) this._toastTimer = setTimeout(() => this._flushToast(), 0);
        return added;
    },
    _flushToast: function () {
        const n = Math.round(this._toastBlocks);
        this._toastBlocks = 0;
        this._toastTimer = null;
        if (n <= 0 || typeof UI === 'undefined' || !UI.notify) return;
        UI.notify(t('iceCellar.cutGain')
            .replace('{n}', n).replace('{cur}', this.iceBlocks()).replace('{cap}', this.capacity()));
    },

    // ── Tick (called from the game loop next to DecaySystem.dailyTick) ───
    // Melt is applied per elapsed 24 h period since lastMeltAt (catch-up capped at
    // 400 days); notices are checked every call but fire once.
    tick: function () {
        const s = this._state();
        const c = this.cfg();
        if (!c) return;
        const now = Date.now();
        if (!s.lastMeltAt) s.lastMeltAt = now;
        const whole = Math.floor((now - s.lastMeltAt) / this.DAY_MS);
        let changed = false;
        if (whole >= 1) {
            const before = s.ice || 0;
            const days = Math.min(400, whole);
            for (let i = 1; i <= days && s.ice > 0; i++) s.ice -= this.meltBlocksFor(s.lastMeltAt + i * this.DAY_MS);
            if (s.ice < this.MIN_ICE_BLOCKS) s.ice = 0;
            s.lastMeltAt += whole * this.DAY_MS;
            this._meltNotices(before);
            changed = true;
        }
        if (this._frozenNotice()) changed = true;
        if (changed && typeof Game !== 'undefined' && Game.save) Game.save();
    },
    _meltNotices: function (before) {
        const s = this._state();
        const c = this.cfg();
        if (before > 0 && s.ice <= 0) {
            this._panel(t('iceCellar.emptyNotice'), 'warning');
            s.warn = 2;
        } else if (s.ice > 0 && s.ice <= c.capacity * this.LOW_ICE_SHARE && s.warn < 1) {
            this._panel(t('iceCellar.lowNotice'), 'warning');
            s.warn = 1;
        } else if (s.ice > c.capacity * this.LOW_ICE_SHARE) {
            s.warn = 0;
        }
    },
    // Once per winter, when the pond bears and there is room in the pit.
    _frozenNotice: function () {
        const s = this._state();
        if (!this.cfg() || this.cutReason() !== null) return false;
        const d = new Date();
        const winterId = d.getMonth() <= 2 ? d.getFullYear() - 1 : d.getFullYear();
        if (s.frozenNoticeWinter === winterId) return false;
        s.frozenNoticeWinter = winterId;
        this._panel(t('iceCellar.frozenNotice'), 'system');
        return true;
    },
    _panel: function (msg, kind) {
        if (typeof UI !== 'undefined' && UI.notifyPanel) UI.notifyPanel('🧊 ' + msg, kind || 'system');
    },

    // Fingerprint for UI.renderActions: the cut card depends on state that is not in the inventory.
    uiHash: function () {
        if (this.tier() < 1) return '';
        return 'ic:' + this.iceBlocks() + ':' + (this.cutReason() || '-') + ':' + (this.cutVisible() ? 1 : 0);
    },

    // ── Inventarium status line ──────────────────────────────────────────
    statusLine: function () {
        if (!this.cfg()) return '';
        if (!this.hasIce()) return t('iceCellar.statusEmpty');
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const until = this.estimateEmptyDate();
        const date = until ? until.toLocaleDateString(lang === 'en' ? 'en-GB' : 'cs-CZ', { day: 'numeric', month: 'long' }) : '';
        return t('iceCellar.status')
            .replace('{pct}', Math.round((this._state().ice / this.capacity()) * 100))
            .replace('{cur}', this.iceBlocks())
            .replace('{cap}', this.capacity())
            .replace('{date}', date)
            .replace('{cov}', Math.round(this.coverage() * 100));
    },
};
