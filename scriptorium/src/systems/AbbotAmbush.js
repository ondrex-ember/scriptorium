// ═══════════════════════════════════════════════════════════════════════════
// ABBOT AMBUSH — the travelling abbot may be waylaid and held for ransom.
// combat-encounters-mrd-2026-12-24.md, chapter 3 (step S-2). Fiction; every
// number is a game parameter [hypothesis].
//
// The abbot never dies here: he is shared by the whole Chronicon world, the
// captivity exists only in the player's own game. While it lasts he is at the
// fourth location, 'captive', so everything that asks whether he is at home
// already knows he is not, and petitions wait for his return (PetitionManager.replyAt).
//
// State: GameState.abbotAmbush = { attackAt, lastAt, captive: null | { freeAt, by, fought } }
//   by: 'prior' = the player has not decided yet; at freeAt the Prior pays from the treasury.
// ═══════════════════════════════════════════════════════════════════════════

const AbbotAmbush = {

    HOUR: 3600000,
    DAY: 24 * 3600000,

    CHANCE: 0.12,               // each time he sets out on the road
    UNREST_CHANCE: 0.05,        // added when the regional tension (Chronicon) is above UNREST_TENSION
    UNREST_TENSION: 50,
    DELAY_H: [12, 48],          // the attack comes this long after he set out
    COOLDOWN_DAYS: 60,
    CARRIAGE_ESCAPE: 0.5,       // with the gifted carriage he gets away

    DECIDE_DAYS: 7,
    RANSOM: 100,
    RANSOM_H: 24,
    BISHOP_DAYS: 5,
    LETTER: { pigeon: 1, paper: 1, ink: 1 },
    FIGHT_FATIGUE: 15,
    // favour and influence with the abbot, by the way he came home
    ENDS: { fight: { favor: 8, influence: 5 }, ransom: { favor: 3 }, bishop: { favor: 2 }, prior: { favor: -5 } },

    _fighting: false,

    _state: function () {
        if (!GameState.abbotAmbush) GameState.abbotAmbush = { attackAt: 0, lastAt: 0, captive: null };
        return GameState.abbotAmbush;
    },

    isCaptive: function () {
        return !!(GameState.abbotAmbush && GameState.abbotAmbush.captive);
    },

    // A captive abbot answers petitions only after he is back and has had his usual time.
    replyAfter: function () {
        return this._state().captive.freeAt + AbbotSystem.REPLY_HOURS.present * this.HOUR;
    },

    // Remembered since this step; an older gift is recognised by its entry in the Chronicle.
    hasCarriage: function () {
        if (GameState.abbotCarriage === undefined) {
            GameState.abbotCarriage = (GameState.kronika || []).some(e => (e.la || '').includes('Currus novus abbati'));
        }
        return GameState.abbotCarriage;
    },

    // He is already on his way home when the player asked him to visit (Porta).
    _comingHome: function () {
        const l = GameState.letters || {}, id = 'opat_pozadat_navstevu';
        return (l.outgoing || []).some(e => e.topicId === id)
            || (l.dynamic || []).some(e => e.id.startsWith('reply_' + id) && !(l.readIds || {})[e.id]);
    },

    // Called by AbbotSystem.locationTick when he sets out on the road.
    onDeparture: function () {
        const st = this._state(), pet = GameState.abbotPetition && GameState.abbotPetition.mercenaries;
        if (!pet || pet.status !== 'approved' || AbbotSystem._isVacant()) return;
        if (Date.now() - st.lastAt < this.COOLDOWN_DAYS * this.DAY) return;
        const chance = this.CHANCE + (ChroniconSystem.getBuffs().tension > this.UNREST_TENSION ? this.UNREST_CHANCE : 0);
        if (Math.random() >= chance) return;
        const [min, max] = this.DELAY_H;
        st.attackAt = Date.now() + (min + Math.random() * (max - min)) * this.HOUR;
    },

    // Every minute, from AbbotSystem.locationTick. True = he is held and goes nowhere.
    tick: function () {
        this.hasCarriage();
        const st = this._state(), now = Date.now();
        if (!st.captive) {
            if (!st.attackAt || now < st.attackAt) return false;
            st.attackAt = 0;
            if (GameState.abbotLocation === 'traveling' && !AbbotSystem._isVacant() && !this._comingHome()) this.attack();
            return this.isCaptive();
        }
        if (this._fighting) return true;
        if (AbbotSystem._isVacant()) {
            this.cancel();
            AbbotSystem._announce('abbotAmbush.ended', {}, 'Raptores abbatem dimiserunt.', '⛓️');
            Game.save();
        } else if (now >= st.captive.freeAt) {
            this._release(st.captive.by);
        }
        return true;
    },

    attack: function () {
        const st = this._state();
        st.lastAt = Date.now();
        if (this.hasCarriage() && Math.random() < this.CARRIAGE_ESCAPE) {
            AbbotSystem._announce('abbotAmbush.fled', this._vars(), 'Abbas latrones curru effugit.', '🛺');
            Game.save();
            return;
        }
        st.captive = { freeAt: Date.now() + this.DECIDE_DAYS * this.DAY, by: 'prior', fought: false };
        GameState.abbotLocation = 'captive';
        AbbotSystem._announce('abbotAmbush.captured', this._vars(), 'Abbas a raptoribus captus est.', '⛓️');
        UI.notify('⛓️ ' + t('abbotAmbush.where'), true);
        NotificationSystem.pendingEvent({ id: 'abbot_ambush', icon: '⛓️', title: t('abbotAmbush.title'), source: 'abbot_ambush' });
        this._redraw();
    },

    // While the player is Prior, Augustin travels with the abbot as his chaplain.
    _messenger: function () {
        return AbbotSystem._playerIsPrior() ? AbbotSystem.CURRENT.deputyName : AbbotSystem.getCurrentAbbot().deputyName;
    },

    _vars: function (extra) {
        return Object.assign({ abbot: AbbotSystem.getCurrentAbbot().name, name: this._messenger(), n: String(this.RANSOM) }, extra);
    },

    _fill: function (key, extra) {
        const vars = this._vars(extra);
        return Object.keys(vars).reduce((s, v) => s.replace('{' + v + '}', vars[v]), t('abbotAmbush.' + key));
    },

    _redraw: function () {
        AbbotSystem.renderPill();
        AbbotSystem.render();
        Game.save();
    },

    // ── The decision ────────────────────────────────────────────────────────
    _undecided: function () {
        return this.isCaptive() && this._state().captive.by === 'prior';
    },

    _missingForLetter: function () {
        const missing = [];
        if (((GameState.columbarium && GameState.columbarium.trainedCount) || 0) < this.LETTER.pigeon) missing.push(t('abbotAmbush.pigeon'));
        ['paper', 'ink'].forEach(id => { if ((GameState.inventory[id] || 0) < this.LETTER[id]) missing.push(iName(id)); });
        return missing;
    },

    openDecision: function () {
        if (!this._undecided()) { NotificationSystem.resolvePendingEvent('abbot_ambush'); return; }
        const c = this._state().captive;
        const grose = CellariumSystem.getGrose(), letter = this._missingForLetter();
        const option = (key, call, type) => ({
            label: this._fill(key, { f: this.FIGHT_FATIGUE }) + `<br><small style="opacity:0.7; font-weight:normal; text-transform:none; letter-spacing:0;">${this._fill(key + 'Desc', { f: this.FIGHT_FATIGUE, r: MercenaryBattle.ENCOUNTERS.kidnappers.rounds, d: this.BISHOP_DAYS })}</small>`,
            type: type || 'default', effect: () => this[call](),
        });
        const choices = [], closed = [];
        if (c.fought) closed.push(t('abbotAmbush.fought'));
        else if (CellariumSystem.mercenaryReady()) choices.push(option('fight', 'fight', 'primary'));
        else closed.push(CellariumSystem.mercenaryAwayText() || t('abbotAmbush.noMercenary'));
        if (grose >= this.RANSOM) choices.push(option('ransom', 'payRansom'));
        else closed.push(this._fill('noMoney', { n: this.RANSOM - grose }));
        if (!letter.length) choices.push(option('bishop', 'writeBishop'));
        else closed.push(this._fill('noLetter', { what: letter.join(', ') }));
        choices.push({ label: t('abbotAmbush.postpone'), type: 'default', effect: () => {} });
        // No big icon and the deadline first: on a phone the window has little room above the buttons.
        const p = html => `<div style="margin-bottom:8px;">${html}</div>`;
        NotificationSystem.modal({
            title: '⛓️ ' + t('abbotAmbush.title'), choices: choices,
            text: `<div style="font-size:0.88rem; line-height:1.4;">${p(`<strong>${this._deadline()}</strong>`)}${p(`<em>${this._fill(AbbotSystem._playerIsPrior() ? 'letterChaplain' : 'letter')}</em>`)}${closed.map(s => p(s)).join('')}</div>`,
        });
    },

    _deadline: function () {
        const days = Math.max(1, Math.ceil((this._state().captive.freeAt - Date.now()) / this.DAY));
        return this._fill('deadline', { d: days });
    },

    payRansom: function () {
        if (!this._undecided() || CellariumSystem.getGrose() < this.RANSOM) { this.openDecision(); return; }
        this._pay(this.RANSOM);
        this._decided('ransom', this.RANSOM_H * this.HOUR, 'Pretium redemptionis missum est.');
    },

    writeBishop: function () {
        if (!this._undecided() || this._missingForLetter().length) { this.openDecision(); return; }
        GameState.columbarium.count -= this.LETTER.pigeon;
        GameState.columbarium.trainedCount -= this.LETTER.pigeon;
        Game.removeItem('paper', this.LETTER.paper);
        Game.removeItem('ink', this.LETTER.ink);
        this._decided('bishop', this.BISHOP_DAYS * this.DAY, 'Episcopus divina cessare iussit.');
    },

    _pay: function (n) {
        CellariumSystem.addGrose(-n, { title: t('abbotAmbush.ledger'), source: tIn('abbotAmbush.kidnappers', 'cs'), source_en: tIn('abbotAmbush.kidnappers', 'en') });
    },

    _decided: function (by, ms, la) {
        Object.assign(this._state().captive, { by: by, freeAt: Date.now() + ms });
        NotificationSystem.resolvePendingEvent('abbot_ambush');
        AbbotSystem._announce('abbotAmbush.' + by + 'Sent', this._vars(), la, '⛓️');
        this._redraw();
    },

    // One attempt. Leaving before the first blow gives no result, so nothing is spent.
    fight: function () {
        if (!this._undecided() || this._state().captive.fought || !CellariumSystem.mercenaryReady()) { this.openDecision(); return; }
        this._fighting = true;
        MercenaryBattle.open(outcome => {
            this._fighting = false;
            if (!['victory', 'escape', 'defeat', 'gone'].includes(outcome.result)) return;
            VigorSystem.addFatigue(this.FIGHT_FATIGUE);
            if (!this.isCaptive()) return; // a new abbot was elected meanwhile
            if (outcome.result === 'victory') { this._release('fight'); return; }
            this._state().captive.fought = true;
            AbbotSystem._announce('abbotAmbush.fightFailed', {}, 'Abbas alio abductus est.', '⛓️');
            this._redraw();
        }, null, { id: 'kidnappers' });
    },

    // ── The return ──────────────────────────────────────────────────────────
    _release: function (by) {
        const c = this._state().captive, end = this.ENDS[by];
        const paid = by === 'prior' ? Math.min(this.RANSOM, CellariumSystem.getGrose()) : 0;
        if (paid > 0) this._pay(paid);
        c.freeAt = Math.min(c.freeAt, Date.now());
        PetitionManager.holdUntilReturn();
        GameState.secrets = GameState.secrets || {};
        GameState.secrets.abbotFavor = (GameState.secrets.abbotFavor || 0) + end.favor;
        if (end.influence) PersonaSystem.addInfluence('abbot', end.influence);
        this.cancel();
        AbbotSystem._announce('abbotAmbush.home_' + (by === 'prior' && !paid ? 'priorPoor' : by), this._vars({ n: String(paid) }), 'Abbas domum rediit.', '🏠');
        ChroniconSystem._reportActorFavorIfNewDay('klaster');
        this._redraw();
    },

    // Ends the captivity without any consequence (return, vacant see, new abbot).
    cancel: function () {
        const st = this._state();
        st.attackAt = 0;
        if (!st.captive) return;
        st.captive = null;
        GameState.abbotLocation = 'present';
        GameState.abbotLocationNextTick = Date.now() + 2 * this.DAY;
        NotificationSystem.resolvePendingEvent('abbot_ambush');
        AbbotSystem.renderPill();
    },

    // Box on the Opat tab.
    cardHtml: function () {
        if (!this.isCaptive()) return '';
        const c = this._state().captive, left = c.freeAt - Date.now();
        const text = c.by === 'prior' ? this._fill('card') + ' ' + this._deadline()
            : this._fill(c.by + 'Card', { h: Math.max(1, Math.ceil(left / this.HOUR)), d: Math.max(1, Math.ceil(left / this.DAY)) });
        return `<div style="font-size:0.85rem; text-align:center; padding:10px 12px; margin-bottom:12px; border-radius:6px; background:rgba(192,57,43,0.10);">⛓️ ${text}
            ${c.by === 'prior' ? `<div style="margin-top:8px;"><button class="craft-btn" onclick="AbbotAmbush.openDecision()">${t('abbotAmbush.decide')}</button></div>` : ''}</div>`;
    },
};
