// ─────────────────────────────────────────────────────────────
// HouseChapter — the chapter of the brothers and their requests for people
// in the region. living-community-mrd-2026-12-24 (steps L-4, L-5)
//
//   Chapter : about once a month (30 ± 7 days) two brothers bring a dispute (ChapterCasesDB). A player who
//             is Prior decides; otherwise he only gives his opinion and the Prior follows
//             it with HEED_CHANCE, or reconciles the two.
//   Request : a brother whose man in the region (Chronicon actor) is short of stores or
//             in crisis asks the player to help. Helping is the existing actor quest, so
//             the same goods change hands and the same favour is reported to Chronicon.
//   Trust   : brother.trust, -3 … +3. From +2 he tells what he knows; at -2 and below he
//             stays silent (HouseVoices too). No other effect, never permanent.
//
// Nothing opens by itself: a waiting matter is pinned in the bell panel and shown in
// the Dormitorium, and "Postpone" leaves it there.
// State: GameState.houseChapter = { nextAt, used, pending: { id, a, b } | null,
//                                   nextRequestAt, request: rosterId | null }
// ─────────────────────────────────────────────────────────────

const HouseChapter = {

    DAY: 24 * 3600e3,
    CHAPTER_DAYS: 30,        // average gap between two disputes
    FIRST_CHAPTER_DAYS: 14,  // average wait for the first one
    CHAPTER_SPREAD_DAYS: 7,  // both vary by this much either way
    REQUEST_DAYS: 5,
    HEED_CHANCE: 0.5,
    TRUST_MAX: 3,
    TRUST_TELLS: 2,
    TRUST_SILENT: -2,
    STRESS_RELIEF: 5,
    LOW_STORES: 5,

    _state: function () {
        if (!GameState.houseChapter) {
            const now = Date.now();
            GameState.houseChapter = { nextAt: this._chapterIn(this.FIRST_CHAPTER_DAYS), used: {}, pending: null, nextRequestAt: now + this.DAY, request: null };
        }
        return GameState.houseChapter;
    },

    // A moment about `days` from now, up to a week sooner or later.
    _chapterIn: function (days) {
        return Date.now() + (days + (Math.random() * 2 - 1) * this.CHAPTER_SPREAD_DAYS) * this.DAY;
    },

    _lang: function () {
        return (GameState.settings && GameState.settings.language) === 'en' ? 'en' : 'cs';
    },

    _brothers: function () {
        return ((GameState.dormitorium && GameState.dormitorium.brothers) || []).filter(b => DormitoriumRosterDB[b.rosterId]);
    },

    _brother: function (rosterId) {
        return this._brothers().find(b => b.rosterId === rosterId);
    },

    _fill: function (text, a, b) {
        return text.replace(/\{(a|b)(?::(gen|dat|acc|loc|ins))?\}/g, (m, who, cs) => {
            const name = DormitoriumRosterDB[who === 'a' ? a : b].name;
            return cs ? GossipNamesDB[name][cs] : name;
        });
    },

    // Same text in both languages for the Chronicle, the current one for the player.
    _announce: function (key, fill, la, icon) {
        Game.addKronikaEntry('minor', icon + ' ' + fill(tIn(key, 'cs'), 'cs'), icon + ' ' + fill(tIn(key, 'en'), 'en'), la);
        UI.notifyPanel(icon + ' ' + fill(tIn(key, this._lang()), this._lang()), 'udalost');
    },

    // ── trust ───────────────────────────────────────────────────────────────
    trustOf: function (b) {
        return b.trust || 0;
    },

    _addTrust: function (b, d) {
        b.trust = Math.max(-this.TRUST_MAX, Math.min(this.TRUST_MAX, this.trustOf(b) + d));
    },

    _actor: function (id) {
        const snap = ChroniconSystem._snap;
        return (snap && Array.isArray(snap.actors) && snap.actors.find(a => a.id === id)) || null;
    },

    // What a trusting brother tells: true facts only (Chronicon snapshot or the house).
    _news: function (b) {
        const lang = this._lang();
        if (b.rosterId === 'b_borek') {
            const region = ChroniconSystem._snap && ChroniconSystem._snap.region;
            return region && typeof region.tension === 'number'
                ? t('houseChapter.newsTension').replace('{n}', Math.round(region.tension)) : t('houseChapter.newsNone');
        }
        const kin = KinRequestsDB[b.rosterId];
        if (kin) {
            const a = this._actor(kin.actor);
            return a ? t('houseChapter.newsActor').replace('{who}', lang === 'en' ? (a.label_en || a.label) : a.label)
                .replace('{mood}', Math.round(a.mood)).replace('{stores}', Math.round(a.stores)) : t('houseChapter.newsNone');
        }
        const worst = this._brothers().filter(x => x !== b).sort((x, y) => (y.stress || 0) - (x.stress || 0))[0];
        return worst && worst.stress > 0
            ? t('houseChapter.newsStress').replace('{who}', worst.name).replace('{n}', Math.round(worst.stress)) : t('houseChapter.newsCalm');
    },

    // Block in the detail of a brother.
    trustHtml: function (b) {
        if (!DormitoriumRosterDB[b.rosterId]) return '';
        const v = this.trustOf(b);
        const color = v > 0 ? '#5a9a5a' : v < 0 ? '#c0392b' : 'inherit';
        const note = v >= this.TRUST_TELLS ? t('houseChapter.tells') + ' ' + this._news(b)
            : v <= this.TRUST_SILENT ? t(KinRequestsDB[b.rosterId] ? 'houseChapter.silentKin' : 'houseChapter.silent')
            : t('houseChapter.howTrust');
        return `<div style="border-top:1px solid rgba(197,160,89,0.3); margin-top:8px; padding-top:8px;">
            <div style="font-size:0.78rem;">🤝 ${t('houseChapter.trustLabel')}: <strong style="color:${color};">${v > 0 ? '+' : ''}${v}</strong> — ${t('houseChapter.trust.' + (v < 0 ? 'm' + -v : 'p' + v))}</div>
            <div style="font-size:0.72rem; opacity:0.7; margin-top:3px; line-height:1.4;">${note}</div>
        </div>`;
    },

    // ── tick (game.js) ──────────────────────────────────────────────────────
    tick: function () {
        const list = this._brothers();
        if (!list.length) return;
        const st = this._state(), now = Date.now();

        // a brother in the matter has left or died → the matter is closed
        if (st.pending && !(this._brother(st.pending.a) && this._brother(st.pending.b))) this._closeCase();
        if (st.request && !this._brother(st.request)) this._closeRequest();

        if (!st.pending && now >= st.nextAt && list.length >= 2) this._openCase();
        if (!st.request && now >= st.nextRequestAt) this._openRequest();
    },

    // ── chapter ─────────────────────────────────────────────────────────────
    _openCase: function () {
        const st = this._state();
        const ids = this._brothers().map(b => b.rosterId);
        const possible = () => ChapterCasesDB.filter(c => !st.used[c.id] && (!c.a || (ids.includes(c.a) && ids.includes(c.b))));
        let pool = possible();
        if (!pool.length) { st.used = {}; pool = possible(); }
        const own = pool.filter(c => c.a);          // quarrelling pairs come first
        const c = this._pick(own.length ? own : pool);
        st.used[c.id] = true;
        const a = c.a || this._pick(ids);
        st.pending = { id: c.id, a: a, b: c.b || this._pick(ids.filter(x => x !== a)) };
        const title = this._title(st.pending);
        NotificationSystem.pendingEvent({ id: 'house_chapter', icon: '⚖️', title: title, source: 'house_chapter' });
        UI.notify('⚖️ ' + title + '. ' + t('houseChapter.where'));
        Game.save();
    },

    _pick: function (arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    },

    _title: function (p) {
        return this._fill(t('houseChapter.title'), p.a, p.b);
    },

    _closeCase: function () {
        const st = this._state();
        st.pending = null;
        st.nextAt = this._chapterIn(this.CHAPTER_DAYS);
        NotificationSystem.resolvePendingEvent('house_chapter');
    },

    openCase: function () {
        const p = this._state().pending;
        const c = p && ChapterCasesDB.find(x => x.id === p.id);
        if (!c || !this._brother(p.a) || !this._brother(p.b)) { this._closeCase(); return; }
        const lang = this._lang();
        const prior = AbbotSystem._playerIsPrior();
        const fill = s => this._fill(s, p.a, p.b);
        const who = prior ? t('houseChapter.youDecide') : t('houseChapter.priorDecides').replace('{prior}', AbbotSystem.getCurrentAbbot().deputyName);
        const side = x => ({ label: fill(t(prior ? 'houseChapter.rule' : 'houseChapter.stand').replace(/\{x/g, '{' + x)), type: 'default', effect: () => this._resolve(x) });
        NotificationSystem.modal({
            icon: '⚖️',
            title: t('houseChapter.modalTitle'),
            text: `<div style="font-size:0.85rem; line-height:1.5;"><strong>${fill('{a} × {b}')}</strong><br>${fill(c[lang])}<br><br><span style="opacity:0.8;">🕊️ ${t('houseChapter.peaceLabel')}: ${fill(c['peace_' + lang])}</span><br><br><span style="opacity:0.75;">${who} ${t('houseChapter.effects')}</span></div>`,
            choices: [side('a'), side('b'),
                { label: '🕊️ ' + t(prior ? 'houseChapter.peace' : 'houseChapter.suggestPeace'), type: 'default', effect: () => this._resolve('peace') },
                { label: t('houseChapter.postpone'), type: 'default', effect: () => {} }],
        });
    },

    _resolve: function (choice) {
        const p = this._state().pending;
        if (!p) return;
        const prior = AbbotSystem._playerIsPrior();
        const deputy = AbbotSystem.getCurrentAbbot().deputyName;
        const heeded = prior || choice === 'peace' || Math.random() < this.HEED_CHANCE;
        const A = this._brother(p.a), B = this._brother(p.b);
        let key;
        if (choice !== 'peace' && heeded) {
            const won = choice === 'a' ? A : B, lost = choice === 'a' ? B : A;
            this._addTrust(won, 1);
            this._addTrust(lost, -1);
            key = prior ? 'houseChapter.doneRuled' : 'houseChapter.doneHeeded';
        } else {
            [A, B].forEach(b => { b.stress = Math.max(0, (b.stress || 0) - this.STRESS_RELIEF); });
            key = choice !== 'peace' ? 'houseChapter.doneNotHeeded' : prior ? 'houseChapter.donePeace' : 'houseChapter.donePeacePrior';
        }
        // {w} = the one the player stood by, {l} = the other
        const w = choice === 'b' ? p.b : p.a, l = choice === 'b' ? p.a : p.b;
        this._announce(key, s => this._fill(s.replace(/\{w/g, '{a').replace(/\{l/g, '{b'), w, l).replace('{prior}', deputy), 'Capitulum fratrum.', '⚖️');
        this._closeCase();
        Game.save();
        if (UI.renderAll) UI.renderAll();
    },

    // ── request for a man in the region ─────────────────────────────────────
    _openRequest: function () {
        const st = this._state();
        const local = id => GameState.chroniconLocal && GameState.chroniconLocal.actors[id];
        const inNeed = this._brothers().filter(b => {
            const kin = KinRequestsDB[b.rosterId];
            const a = kin && this._actor(kin.actor);
            if (!a || a.status === 'mrtvy') return false;
            if (local(kin.actor) && Date.now() < (local(kin.actor).questCooldownUntil || 0)) return false; // helped just now
            return a.status === 'krize' || a.status === 'zanikajici' || a.stores < this.LOW_STORES;
        });
        if (!inNeed.length) return;                 // checked again at the next tick
        const others = inNeed.filter(b => b.rosterId !== st.lastRequest);
        const b = this._pick(others.length ? others : inNeed);
        st.request = st.lastRequest = b.rosterId;
        const title = t('houseChapter.requestTitle').replace('{name}', b.name);
        NotificationSystem.pendingEvent({ id: 'house_request', icon: DormitoriumRosterDB[b.rosterId].icon, title: title, source: 'house_request' });
        UI.notify(DormitoriumRosterDB[b.rosterId].icon + ' ' + title + '. ' + t('houseChapter.where'));
        Game.save();
    },

    _closeRequest: function () {
        const st = this._state();
        st.request = null;
        st.nextRequestAt = Date.now() + this.REQUEST_DAYS * this.DAY;
        NotificationSystem.resolvePendingEvent('house_request');
    },

    _itemName: function (id) {
        return id === 'gold' ? t('houseChapter.groats') : iName(id);
    },

    openRequest: function () {
        const id = this._state().request;
        const b = id && this._brother(id);
        if (!b) { this._closeRequest(); return; }
        const lang = this._lang(), kin = KinRequestsDB[id], a = this._actor(kin.actor), q = ChroniconSystem.QUEST_TYPES[kin.actor];
        const label = a ? (lang === 'en' ? (a.label_en || a.label) : a.label) : kin.actor;
        // The modal turns every line break into <br>, so the text stays on one line.
        const give = q.giveItem === 'script_notes' ? '' : `${q.giveQty}× ${this._itemName(q.giveItem)}`;
        NotificationSystem.modal({
            icon: DormitoriumRosterDB[id].icon,
            title: t('houseChapter.requestTitle').replace('{name}', b.name),
            text: `<div style="font-size:0.85rem; line-height:1.5;"><em>${lang === 'en' ? `“${kin.en}”` : `„${kin.cs}“`}</em><br><br>${a ? `🌍 ${t('houseChapter.newsActor').replace('{who}', label).replace('{mood}', Math.round(a.mood)).replace('{stores}', Math.round(a.stores))}<br>` : ''}📦 ${t('houseChapter.needs')}: <strong>${q.needQty}× ${this._itemName(q.needItem)}</strong><br>🎁 ${t('houseChapter.gives')}: ${give}<br><br><span style="opacity:0.75;">${t('houseChapter.requestEffects').replace('{name}', b.name)}</span></div>`,
            choices: [
                { label: t('houseChapter.help'), type: 'primary', effect: () => this._help(kin.actor) },
                { label: t('houseChapter.postpone'), type: 'default', effect: () => {} },
                { label: t('houseChapter.refuse'), type: 'default', effect: () => this._refuse() },
            ],
        });
    },

    // The existing actor quest does the exchange, the missing-goods message and the
    // report to Chronicon; onActorHelped() below then answers for the brother.
    _help: function (actorId) {
        ChroniconSystem.initLocalState();
        const actor = GameState.chroniconLocal.actors[actorId];
        if (!actor.quest) ChroniconSystem._generateActorQuest(actorId, actor);
        ChroniconSystem.interactWithActor(actorId, 'quest');
    },

    // Called by ChroniconSystem.interactWithActor after a fulfilled quest, so helping
    // straight from the region view counts as well.
    onActorHelped: function (actorId) {
        const id = this._state().request;
        const b = id && KinRequestsDB[id].actor === actorId && this._brother(id);
        if (!b) return;
        this._addTrust(b, 1);
        this._announce('houseChapter.helped', s => s.replace('{name}', b.name), 'Frater gratias egit.', DormitoriumRosterDB[id].icon);
        this._closeRequest();
    },

    _refuse: function () {
        const id = this._state().request;
        const b = id && this._brother(id);
        if (!b) return;
        this._addTrust(b, -1);
        this._announce('houseChapter.refused', s => s.replace('{name}', b.name), 'Preces fratris repulsae sunt.', DormitoriumRosterDB[id].icon);
        this._closeRequest();
        Game.save();
        if (UI.renderAll) UI.renderAll();
    },

    // Waiting matters in the Dormitorium.
    bannerHtml: function () {
        const st = GameState.houseChapter;
        if (!st) return '';
        const row = (icon, text, fn) => `<div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center; justify-content:space-between; margin-bottom:8px; padding:8px 10px; border-radius:6px; background:rgba(197,160,89,0.14); border-left:3px solid var(--accent-gold);">
            <span style="font-size:0.8rem; flex:1 1 160px;">${icon} ${text}</span>
            <button class="craft-btn" style="font-size:0.74rem; padding:6px 10px;" onclick="HouseChapter.${fn}()">${t('houseChapter.open')}</button></div>`;
        const req = st.request && this._brother(st.request);
        return (st.pending && this._brother(st.pending.a) && this._brother(st.pending.b) ? row('⚖️', this._title(st.pending), 'openCase') : '')
            + (req ? row(DormitoriumRosterDB[st.request].icon, t('houseChapter.requestTitle').replace('{name}', req.name), 'openRequest') : '');
    },
};
