// ═══════════════════════════════════════════════════════════════════
// WolfSystem — wolf season: pressure, warnings, attack, hunt and pit
// (wolves-audit-and-mrd-2026-11-29; steps 1 and 2 approved 24 Dec 2026).
//
// GameState.wolf.pressure (0-100) grows once per calendar day from December to March, faster in real
// frost (ScavengeManager._frostIndex), and only while the player keeps a herd a wolf could take. The
// gate is the pen itself: every pen needs its own tech; the pit needs tech_fovea_lupina.
// At 75 the pack sets out and comes in 3 days. The watch and the fires only delay it (each once per
// phase); the hunt (MercenaryBattle) or a baited pit stops it. No animal ever dies: an unanswered
// attack frightens one pen for 3 days. A hired man leads the hunt, for clerics were forbidden to hunt
// (Lateran IV, canon 15).
//
// All numbers are game parameters [hypothesis]. The late-winter peak follows the 1443 entry of the
// Old Czech Annals, known only from a secondary source; the use of wolf pits around 1465 in Moravia is
// not documented. No player text cites either as a fact.
// ═══════════════════════════════════════════════════════════════════
const WolfSystem = {
    DAY: 86400000,
    GROWTH: 1.2,
    MONTH_WEIGHT: { 11: 1, 0: 1.2, 1: 1.2, 2: 0.6 },   // Dec, Jan, Feb, Mar; outside them there is no season
    PHASES: [25, 50, 75],                                // tracks, howling, attack
    PHASE_DROP: 15,                                      // tracks and howling end this far below their threshold
    CATCHUP_DAYS: 7,
    PEN_FLOOR: 2,                                        // a pen this small is left alone
    WATCH: { fatigue: 15, pressure: 5 },
    FIRES: { logs: 6, pressure: 8 },
    ATTACK_DAYS: 3,
    SCARED_DAYS: 3,
    AFTER_ATTACK: 60,
    HUNT_FATIGUE: 15,
    PEACE_DAYS: [30, 40],
    PIT: { cost: { log: 4, stick: 12, rope: 2 }, fatigue: 20, bait: ['scraps', 'bone'], baitDays: 3, dailyChance: 0.06, attackChance: 0.6, pressure: 25 },
    PENS: ['sheepfold', 'goatpen', 'cowbyre'],
    LOOSE: ['sheep', 'lamb', 'goat', 'piglet', 'pig', 'cow', 'tele', 'tele_m', 'tele_f', 'byk', 'vul', 'donkey', 'horse', 'mule'],

    _hunting: false,   // the hunt is on screen: the attack waits for its result

    inSeason: function () {
        return this.MONTH_WEIGHT[new Date().getMonth()] !== undefined;
    },

    _herdPens: function () {
        return this.PENS.filter(id => {
            const p = GameState[id];
            return p && p.built && (id === 'sheepfold' ? p.sheep || 0 : (p.animals || []).length) > this.PEN_FLOOR;
        });
    },

    // A pen above the floor, or any larger beast outside the pens.
    hasHerd: function () {
        return this._herdPens().length > 0 || this.LOOSE.some(id => (GameState.inventory[id] || 0) > 0);
    },

    isVisible: function () {
        return !!GameState.wolf && this.inSeason() && this.hasHerd();
    },

    _dayGrowth: function (date) {
        const frost = ScavengeManager._frostIndex(date.getTime());   // null: no weather for that day
        const cold = frost === null ? 1 : frost === 0 ? 0.5 : frost >= 5 ? 1.5 : 1;
        return this.GROWTH * (this.MONTH_WEIGHT[date.getMonth()] || 0) * cold;
    },

    // Runs every minute: the attack at its hour, the pressure once per calendar day (missed days are
    // caught up). The first run ever counts from 1 December.
    tick: function () {
        const now = new Date(), today = ScavengeManager._dateKey(now);
        const first = !GameState.wolf;
        const w = GameState.wolf = Object.assign({
            pressure: 0, phase: 0, lastDay: '', winter: 0, toldPhase: 0, used: { watch: 0, fires: 0 },
            attackAt: 0, peaceUntil: 0, hungry: false, pit: { built: false, baitedUntil: 0 },
        }, GameState.wolf);
        if (this._hunting) return;
        if (w.attackAt && now.getTime() >= w.attackAt && this.isVisible()) this._attack();
        if (w.lastDay === today) return;

        const winter = this._winterId(now);
        if (w.winter !== winter) Object.assign(w, { winter: winter, toldPhase: 0, used: { watch: 0, fires: 0 }, hungry: false });
        if (!this.inSeason() || !this.hasHerd()) {
            w.pressure = 0;
        } else {
            const winterStart = ScavengeManager._dateKey(new Date(winter, 11, 1));
            for (let i = (first ? 121 : this.CATCHUP_DAYS) - 1; i >= 0; i--) {
                const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i, 12);
                const key = ScavengeManager._dateKey(d);
                if (key <= w.lastDay || key < winterStart || d.getTime() < w.peaceUntil) continue;
                w.pressure = Math.min(100, w.pressure + this._dayGrowth(d));
                if (w.pit.baitedUntil > d.getTime() && w.pressure >= this.PHASES[0] && Math.random() < this.PIT.dailyChance) this._pitCatch('pitCaught');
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
            if (reached === 3) w.attackAt = Date.now() + this.ATTACK_DAYS * this.DAY;
            this._announce();
        }
        // Below 75 the pack turns back at once; the earlier phases fade slowly.
        while (w.phase > 0 && w.pressure < this.PHASES[w.phase - 1] - (w.phase === 3 ? 0 : this.PHASE_DROP)) w.phase--;
        if (w.phase < 3) w.attackAt = 0;
        if (w.phase === 0) NotificationSystem.resolvePendingEvent('wolf_season');
    },

    // A decision waits in the monastery's messages; the Chronicle notes each phase once a winter.
    _announce: function () {
        const w = GameState.wolf, title = t('wolves.title' + w.phase);
        NotificationSystem.pendingEvent({ id: 'wolf_season', icon: '🐺', title: title, source: 'wolf_season' });
        UI.notify('🐺 ' + title + '. ' + t('wolves.where'), w.phase === 3);
        if (w.phase > w.toldPhase) {
            w.toldPhase = w.phase;
            EventsSystem._addKronikaKey('wolves.chronicle' + w.phase);
        }
    },

    // Closes the open decision, saves and redraws after anything the player or the pack did.
    _settle: function (message, isWarning) {
        NotificationSystem.resolvePendingEvent('wolf_season');
        this._updatePhase();
        UI.notifyPanel('🐺 ' + message, isWarning ? 'warning' : 'system');
        Game.save();
        FarmyardSystem.renderFarmyard();
    },

    openEvent: function () {
        const w = GameState.wolf;
        if (!w || !w.phase) { NotificationSystem.resolvePendingEvent('wolf_season'); return; }
        // Digging stays in the Farmyard: with it the phone modal had no room left for the text.
        const choices = this._actions().filter(a => !a.off && a.call !== 'digPit').map(a => ({ label: a.label, type: a.call === 'startHunt' ? 'primary' : 'default', effect: () => this[a.call]() }));
        choices.push({ label: t('wolves.postpone'), type: 'default', effect: () => {} });
        choices.push({ label: t('wolves.ignore'), type: 'default', effect: () => { NotificationSystem.resolvePendingEvent('wolf_season'); Game.save(); } });
        NotificationSystem.modal({
            icon: '🐺',
            title: t('wolves.title' + w.phase),
            text: `<em>${t('wolves.text' + w.phase)}</em><br><br><strong>${this.statusLine()}</strong><br>`
                + (w.phase < 3 ? t('wolves.advice') : t('wolves.advice3') + (CellariumSystem.mercenaryReady() ? '' : ' ' + (CellariumSystem.mercenaryAwayText() || t('wolves.noMercenary')))),
            choices: choices,
        });
    },

    // What the player can do now; `off` = shown as a disabled button with the reason.
    _actions: function () {
        const w = GameState.wolf, list = [];
        if (w.phase === 3 && CellariumSystem.mercenaryReady()) list.push({ call: 'startHunt', label: t('wolves.hunt').replace('{n}', this.HUNT_FATIGUE) });
        if (w.phase > 0) {
            [['watch', 'nightWatch', this.WATCH.fatigue, this.WATCH.pressure], ['fires', 'lightFires', this.FIRES.logs, this.FIRES.pressure]].forEach(([kind, call, n, p]) => {
                const off = w.used[kind] >= w.phase;
                if (off && w.used[kind] === 3) return;   // no further stage this winter
                list.push({ call: call, off: off, label: off ? t('wolves.' + kind + 'Used') : t('wolves.' + kind).replace('{n}', n).replace('{p}', p) });
            });
        }
        if ((GameState.researchedTechs || []).includes('tech_fovea_lupina')) {
            const left = Math.ceil((w.pit.baitedUntil - Date.now()) / 3600000);
            if (!w.pit.built) {
                const cost = Object.entries(this.PIT.cost).map(([id, n]) => `${n}× ${iName(id)}`).join(', ');
                list.push({ call: 'digPit', label: t('wolves.dig').replace('{cost}', cost).replace('{n}', this.PIT.fatigue) });
            } else if (left > 0) {
                list.push({ call: 'baitPit', label: t('wolves.baited').replace('{h}', left) });
            } else {
                list.push({ call: 'baitPit', label: t('wolves.bait').replace('{item}', iName(this._baitItem() || this.PIT.bait[0])) });
            }
        }
        return list;
    },

    nightWatch: function () {
        if (!VigorSystem.canHeavy()) { UI.notify(t('wolves.tired'), true); return; }
        VigorSystem.addFatigue(this.WATCH.fatigue);
        this._delay('watch', this.WATCH.pressure);
    },

    lightFires: function () {
        const have = GameState.inventory.log || 0;
        if (have < this.FIRES.logs) { UI.notify(t('wolves.noLogs').replace('{n}', this.FIRES.logs).replace('{have}', have), true); return; }
        Game.removeItem('log', this.FIRES.logs);
        this._delay('fires', this.FIRES.pressure);
    },

    _delay: function (kind, by) {
        const w = GameState.wolf;
        w.used[kind] = w.phase;
        w.pressure = Math.max(0, w.pressure - by);
        this._settle(t('wolves.' + kind + 'Done').replace('{p}', Math.round(w.pressure)));
    },

    // Leader and two wolves; three after an unanswered attack this winter. Leaving before the first
    // blow gives no result, so the decision stays open. Tiredness never bars the hunt.
    startHunt: function () {
        if (!CellariumSystem.mercenaryReady()) { UI.notify(CellariumSystem.mercenaryAwayText() || t('wolves.noMercenary'), true); return; }
        const keys = ['alpha', 'wolf', 'wolf'].concat(GameState.wolf.hungry ? ['wolf'] : []);
        this._hunting = true;
        MercenaryBattle.open(outcome => {
            this._hunting = false;
            if (!['victory', 'escape', 'defeat'].includes(outcome.result)) return;
            VigorSystem.addFatigue(this.HUNT_FATIGUE);
            if (outcome.result === 'victory') this._huntWon();
            else if (outcome.result === 'defeat') this._scare();
            else { UI.notify(t('wolves.huntEscaped'), true); Game.save(); }
        }, null, { id: 'wolves', keys: keys });
    },

    _huntWon: function () {
        const w = GameState.wolf, [min, max] = this.PEACE_DAYS;
        const days = min + Math.floor(Math.random() * (max - min + 1));
        w.pressure = 0;
        w.peaceUntil = Date.now() + days * this.DAY;
        Object.assign(w, { used: { watch: 0, fires: 0 }, hungry: false });
        Game.addItem('wolf_pelt', 1);
        EventsSystem._addKronikaKey('wolves.chronicleHunt');
        this._settle(t('wolves.huntWon').replace('{d}', days));
    },

    // The pack arrives: a pit baited at that hour may stop it.
    _attack: function () {
        const w = GameState.wolf;
        if (w.pit.baitedUntil > w.attackAt && Math.random() < this.PIT.attackChance) this._pitCatch('pitSaved');
        else this._scare();
    },

    _scare: function () {
        const w = GameState.wolf, pens = this._herdPens();
        const pen = pens[Math.floor(Math.random() * pens.length)];
        let message = t('wolves.attackLoose');
        if (pen) {
            GameState[pen].scaredUntil = Date.now() + this.SCARED_DAYS * this.DAY;
            message = t('wolves.attack') + ' ' + this._scaredText(pen);
        }
        w.pressure = this.AFTER_ATTACK;
        w.hungry = true;
        EventsSystem._addKronikaKey('wolves.chronicleAttack');
        HouseVoices.deed('wolf');
        this._settle(message, true);
    },

    _scaredText: function (pen) {
        return t('wolves.scared_' + pen).replace('{h}', FarmyardSystem.penScaredHours(pen));
    },

    _baitItem: function () {
        return this.PIT.bait.find(id => (GameState.inventory[id] || 0) > 0);
    },

    digPit: function () {
        const w = GameState.wolf;
        if (w.pit.built) return;
        const missing = Object.entries(this.PIT.cost).filter(([id, n]) => (GameState.inventory[id] || 0) < n);
        if (missing.length) {
            UI.notify(t('wolves.digMissing').replace('{items}', missing.map(([id, n]) => `${n - (GameState.inventory[id] || 0)}× ${iName(id)}`).join(', ')), true);
            return;
        }
        if (!VigorSystem.canHeavy()) { UI.notify(t('wolves.tired'), true); return; }
        Object.entries(this.PIT.cost).forEach(([id, n]) => Game.removeItem(id, n));
        VigorSystem.addFatigue(this.PIT.fatigue);
        w.pit.built = true;
        UI.notify('🕳️ ' + t('wolves.digDone'));
        Game.save();
        FarmyardSystem.renderFarmyard();
    },

    baitPit: function () {
        const item = this._baitItem();
        if (!item) { UI.notify(t('wolves.noBait'), true); return; }
        Game.removeItem(item, 1);
        GameState.wolf.pit.baitedUntil = Date.now() + this.PIT.baitDays * this.DAY;
        UI.notify('🍖 ' + t('wolves.baitDone'));
        Game.save();
        FarmyardSystem.renderFarmyard();
    },

    // The wolf takes the bait with it.
    _pitCatch: function (key) {
        const w = GameState.wolf;
        w.pit.baitedUntil = 0;
        w.pressure = Math.max(0, w.pressure - this.PIT.pressure);
        Game.addItem('wolf_pelt', 1);
        EventsSystem._addKronikaKey('wolves.chroniclePit');
        this._settle(t('wolves.' + key).replace('{p}', Math.round(w.pressure)));
    },

    statusLine: function () {
        const w = GameState.wolf, peace = Math.ceil((w.peaceUntil - Date.now()) / this.DAY);
        if (peace > 0) return t('wolves.peace').replace('{d}', peace);
        const phase = t('wolves.phase' + w.phase).replace('{h}', Math.max(1, Math.ceil((w.attackAt - Date.now()) / 3600000)));
        return t('wolves.status').replace('{p}', Math.round(w.pressure)).replace('{phase}', phase);
    },

    // Rows for the Farmyard overview: a frightened pen, the pressure and what can be done.
    renderRow: function () {
        let h = this.PENS.filter(pen => FarmyardSystem.penScaredHours(pen) > 0)
            .map(pen => `<div style="font-size:0.8rem; color:#c0392b;">🐺 ${this._scaredText(pen)}</div>`).join('');
        if (!this.isVisible()) return h;
        const w = GameState.wolf;
        h += `<div style="font-size:0.8rem; ${w.phase >= 2 ? 'color:#c0392b;' : ''}">🐺 ${this.statusLine()}</div>`;
        if (w.phase === 3 && !CellariumSystem.mercenaryReady()) h += `<div style="font-size:0.76rem; opacity:0.8;">${CellariumSystem.mercenaryAwayText() || t('wolves.noMercenary')}</div>`;
        const buttons = this._actions().map(a => `<button class="craft-btn" onclick="WolfSystem.${a.call}()" ${a.off ? 'disabled' : ''} style="font-size:0.75rem; margin:0;">${a.label}</button>`);
        if (buttons.length) h += `<div style="display:flex; flex-wrap:wrap; gap:6px;">${buttons.join('')}</div>`;
        return h;
    },
};
