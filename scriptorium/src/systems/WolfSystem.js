// ═══════════════════════════════════════════════════════════════════
// WolfSystem — wolf season, step C1: pressure, warnings, watch and fires; no attack yet
// (wolves-audit-and-mrd-2026-11-29, approved 24 Dec 2026).
//
// GameState.wolf.pressure (0-100) grows once per calendar day from December to March, faster in real
// frost (ScavengeManager._frostIndex), and only while the player keeps a herd a wolf could take. The
// gate is the pen itself: every pen needs its own tech. The random loss in FarmyardSystem.wolfPenTick
// is unchanged by this step.
//
// All numbers are game parameters [hypothesis]. The late-winter peak follows the 1443 entry of the
// Old Czech Annals, known only from a secondary source; no player text cites it as a fact.
// ═══════════════════════════════════════════════════════════════════
const WolfSystem = {
    DAY: 86400000,
    GROWTH: 1.2,
    MONTH_WEIGHT: { 11: 1, 0: 1.2, 1: 1.2, 2: 0.6 },   // Dec, Jan, Feb, Mar; outside them there is no season
    PHASES: [25, 50],                                    // tracks, howling
    PHASE_DROP: 15,                                      // a phase ends this far below its threshold
    CAP: 74,                                             // just under the attack (75), which comes with step C2
    CATCHUP_DAYS: 7,
    COOLDOWN_DAYS: 7,
    WATCH: { fatigue: 15, pressure: 10 },
    FIRES: { logs: 6, pressure: 15 },
    LOOSE: ['sheep', 'lamb', 'goat', 'piglet', 'pig', 'cow', 'tele', 'tele_m', 'tele_f', 'byk', 'vul', 'donkey', 'horse', 'mule'],

    inSeason: function () {
        return this.MONTH_WEIGHT[new Date().getMonth()] !== undefined;
    },

    // The same pens and floor as FarmyardSystem.wolfPenTick, or any larger beast outside the pens.
    hasHerd: function () {
        const g = GameState, floor = FarmyardSystem.WOLF_PEN_FLOOR;
        const pen = p => p && p.built && (p.animals || []).length > floor;
        return !!(g.sheepfold && g.sheepfold.built && (g.sheepfold.sheep || 0) > floor)
            || !!pen(g.goatpen) || !!pen(g.cowbyre)
            || this.LOOSE.some(id => (g.inventory[id] || 0) > 0);
    },

    isVisible: function () {
        return !!GameState.wolf && this.inSeason() && this.hasHerd();
    },

    _dayGrowth: function (date) {
        const frost = ScavengeManager._frostIndex(date.getTime());   // null: no weather for that day
        const cold = frost === null ? 1 : frost === 0 ? 0.5 : frost >= 5 ? 1.5 : 1;
        return this.GROWTH * (this.MONTH_WEIGHT[date.getMonth()] || 0) * cold;
    },

    // Once per calendar day; missed days are caught up. The first run ever counts from 1 December.
    tick: function () {
        const now = new Date(), today = ScavengeManager._dateKey(now);
        const first = !GameState.wolf;
        if (first) GameState.wolf = { pressure: 0, phase: 0, lastDay: '', watchAt: 0, firesAt: 0, toldWinter: 0, toldPhase: 0 };
        const w = GameState.wolf;
        if (w.lastDay === today) return;

        if (!this.inSeason() || !this.hasHerd()) {
            w.pressure = 0;
        } else {
            const winterStart = ScavengeManager._dateKey(new Date(this._winterId(now), 11, 1));
            for (let i = (first ? 121 : this.CATCHUP_DAYS) - 1; i >= 0; i--) {
                const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i, 12);
                const key = ScavengeManager._dateKey(d);
                if (key > w.lastDay && key >= winterStart) w.pressure = Math.min(this.CAP, w.pressure + this._dayGrowth(d));
            }
        }
        w.lastDay = today;
        this._updatePhase();
        Game.save();
    },

    // The year in which this winter started.
    _winterId: function (now) {
        return now.getMonth() <= 2 ? now.getFullYear() - 1 : now.getFullYear();
    },

    _updatePhase: function () {
        const w = GameState.wolf;
        const reached = this.PHASES.filter(limit => w.pressure >= limit).length;
        if (reached > w.phase) {
            w.phase = reached;
            this._announce();
        }
        while (w.phase > 0 && w.pressure < this.PHASES[w.phase - 1] - this.PHASE_DROP) w.phase--;
        if (w.phase === 0) NotificationSystem.resolvePendingEvent('wolf_season');
    },

    // A decision waits in the monastery's messages; the Chronicle notes each phase once a winter.
    _announce: function () {
        const w = GameState.wolf, title = t('wolves.title' + w.phase);
        NotificationSystem.pendingEvent({ id: 'wolf_season', icon: '🐺', title: title, source: 'wolf_season' });
        UI.notify('🐺 ' + title + '. ' + t('wolves.where'));
        const winter = this._winterId(new Date());
        if (w.toldWinter !== winter) { w.toldWinter = winter; w.toldPhase = 0; }
        if (w.phase > w.toldPhase) {
            w.toldPhase = w.phase;
            EventsSystem._addKronikaKey('wolves.chronicle' + w.phase);
        }
    },

    openEvent: function () {
        const w = GameState.wolf;
        if (!w || !w.phase) { NotificationSystem.resolvePendingEvent('wolf_season'); return; }
        NotificationSystem.modal({
            icon: '🐺',
            title: t('wolves.title' + w.phase),
            text: `<em>${t('wolves.text' + w.phase)}</em><br><br>${this.statusLine()}<br>${t('wolves.advice')}`,
            choices: [
                { label: this._actionLabel('watch'), type: 'primary', effect: () => this.nightWatch() },
                { label: this._actionLabel('fires'), type: 'primary', effect: () => this.lightFires() },
                { label: t('wolves.postpone'), type: 'default', effect: () => {} },
                { label: t('wolves.ignore'), type: 'default', effect: () => { NotificationSystem.resolvePendingEvent('wolf_season'); Game.save(); } },
            ],
        });
    },

    // Days until the watch or the fires can be repeated; 0 = now.
    _waitDays: function (kind) {
        return Math.max(0, Math.ceil(((GameState.wolf[kind + 'At'] || 0) + this.COOLDOWN_DAYS * this.DAY - Date.now()) / this.DAY));
    },

    nightWatch: function () {
        if (this._waitDays('watch')) { UI.notify(this._waitText('watch'), true); return; }
        if (!VigorSystem.canHeavy()) { UI.notify(t('wolves.tired'), true); return; }
        VigorSystem.addFatigue(this.WATCH.fatigue);
        this._lower('watch', this.WATCH.pressure);
    },

    lightFires: function () {
        if (this._waitDays('fires')) { UI.notify(this._waitText('fires'), true); return; }
        if ((GameState.inventory.log || 0) < this.FIRES.logs) {
            UI.notify(t('wolves.noLogs').replace('{n}', this.FIRES.logs).replace('{have}', GameState.inventory.log || 0), true);
            return;
        }
        Game.removeItem('log', this.FIRES.logs);
        this._lower('fires', this.FIRES.pressure);
    },

    _lower: function (kind, by) {
        const w = GameState.wolf;
        w[kind + 'At'] = Date.now();
        w.pressure = Math.max(0, w.pressure - by);
        this._updatePhase();
        NotificationSystem.resolvePendingEvent('wolf_season');
        UI.notify('🐺 ' + t('wolves.' + kind + 'Done').replace('{p}', Math.round(w.pressure)));
        Game.save();
        FarmyardSystem.renderFarmyard();
    },

    statusLine: function () {
        const w = GameState.wolf;
        return t('wolves.status').replace('{p}', Math.round(w.pressure)).replace('{phase}', t('wolves.phase' + w.phase));
    },

    _waitText: function (kind) {
        return t('wolves.' + kind + 'Wait').replace('{d}', this._waitDays(kind));
    },

    _actionLabel: function (kind) {
        if (this._waitDays(kind)) return this._waitText(kind);
        const cfg = kind === 'watch' ? this.WATCH : this.FIRES;
        return t('wolves.' + kind).replace('{n}', cfg.fatigue || cfg.logs).replace('{p}', cfg.pressure);
    },

    // Row for the Farmyard overview.
    renderRow: function () {
        if (!this.isVisible()) return '';
        const w = GameState.wolf;
        const button = (kind, call) => `<button class="craft-btn" onclick="WolfSystem.${call}()" ${this._waitDays(kind) ? 'disabled' : ''} style="font-size:0.75rem; margin:0;">${this._actionLabel(kind)}</button>`;
        let h = `<div style="font-size:0.8rem; ${w.phase === 2 ? 'color:#c0392b;' : ''}">🐺 ${this.statusLine()}</div>`;
        if (w.pressure >= this.WATCH.pressure) {
            h += `<div style="display:flex; flex-wrap:wrap; gap:6px;">${button('watch', 'nightWatch')}${button('fires', 'lightFires')}</div>`;
        }
        return h;
    },
};
