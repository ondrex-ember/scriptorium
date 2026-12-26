// ═══════════════════════════════════════════════════════════════════════════
// SUBTERRANEUM BRIDGE — expeditions to the dungeon game.
// subterraneum-scriptorium-bridge-gaps-2026-12-25.md
//
// The entrance is still hidden: five quick taps on the player's picture in Persona → Retinue
// show it, five more hide it again. Opens the dungeon in a full-screen frame, sends the hired
// man and the supplies down, takes over the result and credits it exactly once.
// Everything lives in GameState.subterraneum, so it is saved together with the stores:
//   { lastDay, open: { id, seed, source, man, mercName, tools, supplies, gear, scribe, bodies, life, metallurgia } | null, lastId, found: { itemId: true },
//     xp: { player | archetype: n }, worn, plan }   XP belongs to the name, so it outlives a dismissal; worn and plan: RetinueSystem.js
//
//   -> <dungeon>?expedition=<id>&seed=<n>&mercenary=<hanus|marik>&tools=<pickaxes>&metallurgia=<0|1>
//                 &torches=<n>&bread=<n>&found=<unique pieces already brought out>&gear=<worn pieces from the stores>&scribe=<those of them on the scribe>
//                 &player=<hp>,<ac>,<level>,<xp to the next notch>&man=<the same>,<sil>,<obr>&life=<the scribe's stats raised by 1>
//   <- { type: 'subterraneum:result', result: { schema, expeditionId, outcome, items, grose, xp, injuryDays, ... } }
//      the dungeon's docs/scriptorium-receiver.md describes the result
//   -> { type: 'subterraneum:ack', expeditionId }
// ═══════════════════════════════════════════════════════════════════════════

const SubterraneumBridge = {

    SHOWN_KEY: 'scriptorium_subterraneum_shown',
    TAPS: 5,
    TAP_MS: 700,                                // longest pause between two taps
    SOURCES: {
        local: 'http://127.0.0.1:8080/',        // START_SUBTERRANEUM.bat
        pages: 'https://ondrex-ember.github.io/Subterraneum-v0.1/',
    },
    MEN: { strazce: 'hanus', lovec: 'marik' },  // archetype -> name known to the dungeon
    MAX_ANTIMONY: 2,
    FATIGUE: 15,
    SUPPLIES: { torch_resin: 3, bread: 2 },     // taken from the stores, at most this many
    UNIQUE: ['pavise', 'mail_shirt', 'silvered_sword', 'silver_ring', 'scapular', 'worn_iron_pickaxe'],   // each once per game
    // The bodies that go down [hypothesis: the first expedition as hard as with levels gained below, 26.12.2026].
    // hp and own ac at the start; `grow` = hp gained per level, spread over its notches; a full level adds 1 ac.
    BODIES: {
        player: { hp: 29, ac: 13, grow: 5 },
        strazce: { hp: 43, ac: 12, grow: 7, stats: [3, 0] },   // stats: sil, obr
        lovec: { hp: 33, ac: 12, grow: 7, stats: [3, 3] },
    },
    NOTCH_XP: 600,
    LEVEL_NOTCHES: 4,
    MAX_NOTCHES: 8,                             // = level 3
    PICKAXES: ['iron_pickaxe', 'stone_pickaxe', 'worn_iron_pickaxe'],   // open the breach at once

    _frame: null,
    _opened: null,                              // { id, origin } of the expedition in the frame

    _taps: 0,
    _lastTap: 0,

    isVisible: function () {
        try { return localStorage.getItem(this.SHOWN_KEY) === '1'; } catch (e) { return false; }
    },

    tap: function () {
        const now = Date.now();
        this._taps = now - this._lastTap <= this.TAP_MS ? this._taps + 1 : 1;
        this._lastTap = now;
        if (this._taps < this.TAPS) return;
        this._taps = 0;
        const show = !this.isVisible();
        localStorage.setItem(this.SHOWN_KEY, show ? '1' : '0');
        RetinueSystem.settle();
        UI.notify(t(show ? 'subterraneum.shown' : 'subterraneum.hidden') + (show && !CellariumSystem.mercenaries().length ? ' ' + t('subterraneum.needsMan') : ''));
        PersonaSystem.render();
    },

    _state: function () {
        if (!GameState.subterraneum) GameState.subterraneum = { lastDay: null, open: null, lastId: null, found: {} };
        return GameState.subterraneum;
    },
    isOpen: function () {
        return !!(GameState.subterraneum && GameState.subterraneum.open);
    },

    // Archetype of the man who is down there now, or undefined
    manBelow: function () {
        return this.isOpen() ? Object.keys(this.MEN).find(id => this.MEN[id] === GameState.subterraneum.open.man) : undefined;
    },

    // Why no expedition can start with this man now, '' when it can
    _blocked: function (merc) {
        const say = key => t('subterraneum.' + key).replace('{name}', merc.name);
        if (!(GameState.researchedTechs || []).includes('tech_conventual_spaces') && !GameState.oldCellarsFound) return say('needsTech');
        if (!this.MEN[merc.id]) return say('onlyMen');
        if (CellariumSystem.mercenaryAway(merc)) return CellariumSystem.mercenaryAwayText(merc);
        if (this._state().lastDay === TimeSys.gameDateKey()) return say('doneToday');
        if (!VigorSystem.canHeavy()) return say('tired').replace('{n}', VigorSystem.VIGOR_THRESHOLD_HEAVY);
        return '';
    },

    // Where the XP brought home has got him
    body: function (id) {
        const b = this.BODIES[id], xp = (this._state().xp || {})[id] || 0;
        const notches = Math.min(this.MAX_NOTCHES, Math.floor(xp / this.NOTCH_XP)), levels = Math.floor(notches / this.LEVEL_NOTCHES);
        return {
            notches: notches, level: 1 + levels, next: this.NOTCH_XP - xp % this.NOTCH_XP,
            hp: b.hp + Math.round(notches * b.grow / this.LEVEL_NOTCHES), ac: b.ac + levels,
        };
    },

    _names: function (items) {
        return Object.keys(items).filter(id => items[id] > 0).map(id => `${iName(id)} ×${items[id]}`);
    },

    // Block in Persona → Retinue, on each mercenary's card; during an expedition only on the card of the man below
    renderEntry: function (merc) {
        const open = this.isOpen();
        if (open ? this.manBelow() !== merc.id : !this.isVisible()) return '';
        const btn = (call, label) => `<button class="craft-btn" style="margin:6px 6px 0 0;" onclick="SubterraneumBridge.${call}">${t('subterraneum.' + label)}</button>`;
        const why = open ? '' : this._blocked(merc);
        let body;
        if (open) body = btn('open()', 'resume') + btn('abandon()', 'abandon');
        else if (why) body = `<div style="margin-top:6px;">${why}</div>`;
        else {
            const gear = RetinueSystem.fromStores(merc.id).concat(RetinueSystem.fromStores('player')), tool = RetinueSystem.tool(), life = RetinueSystem.lifeOn();
            const taken = this._names(RetinueSystem.supplies()).concat(tool ? iName(tool) : []);
            // The dungeon started from the author's own computer is of use only there
            const local = ['localhost', '127.0.0.1'].includes(location.hostname);
            body = `<div style="margin-top:6px;">${taken.length ? t('subterraneum.supplies').replace('{list}', taken.join(', ')) : t('subterraneum.noSupplies')}${gear.length ? ' ' + t('subterraneum.gear').replace('{list}', gear.map(id => iName(id)).join(', ')) : ''}${life.length ? ' ' + t('retinue.lifeTaken').replace('{list}', life.map(s => t('retinue.stat_' + s) + ' +1').join(', ')) : ''}</div>`
                + (local ? btn(`start('local', '${merc.id}')`, 'startLocal') : '') + btn(`start('pages', '${merc.id}')`, local ? 'startPages' : 'start');
        }
        return `<div style="margin-top:12px; padding:10px; border:1px dashed rgba(197,160,89,0.5); border-radius:6px; font-size:0.8rem; line-height:1.45;">
            <b>🕯️ ${t('subterraneum.entryTitle')}</b><div style="opacity:0.75;">${t('subterraneum.entryNote').replace('{f}', this.FATIGUE)}</div>${body}
        </div>`;
    },

    start: function (source, manId) {
        const merc = CellariumSystem.mercenary(manId);
        if (this.isOpen() || !merc) return;
        const why = this._blocked(merc);
        if (why) { UI.notify(why, true); PersonaSystem.render(); return; }
        const st = this._state(), supplies = RetinueSystem.supplies(), tool = RetinueSystem.tool(), scribe = RetinueSystem.fromStores('player'), life = RetinueSystem.lifeOn();
        st.open = {
            id: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10),
            seed: 1 + Math.floor(Math.random() * 2000000000),
            source: source,
            man: this.MEN[merc.id],
            mercName: merc.name,
            tools: tool ? [tool] : [],
            supplies: supplies,
            gear: RetinueSystem.fromStores(merc.id).concat(scribe),   // they stay in the stores meanwhile, so they cannot be lost
            scribe: scribe,
            bodies: { player: this.body('player'), man: this.body(merc.id) },
            life: life,
            metallurgia: (GameState.researchedTechs || []).includes('tech_metallurgia_rara'),
        };
        st.lastDay = TimeSys.gameDateKey();
        Object.keys(supplies).forEach(id => { if (supplies[id]) Game.removeItem(id, supplies[id]); });
        VigorSystem.addFatigue(this.FATIGUE);
        Game.save();
        UI.renderAll();
        this.open();
    },

    abandon: function () {
        NotificationSystem.modal({
            icon: '🕯️', title: t('subterraneum.abandon'), text: t('subterraneum.abandonText'),
            choices: [
                { label: t('subterraneum.abandon'), type: 'danger', effect: () => {
                    this._state().open = null;
                    Game.save();
                    PersonaSystem.render();
                } },
                { label: t('subterraneum.abandonKeep'), type: 'default', effect: () => {} },
            ],
        });
    },

    open: function () {
        if (!this.isOpen() || this._frame) return;
        const st = this._state(), x = st.open;
        const el = document.createElement('div');
        el.id = 'subterraneum-overlay';
        el.style.cssText = 'position:fixed; inset:0; z-index:20000; display:flex; flex-direction:column; background:#0c0906;';
        el.innerHTML = `
            <div style="display:flex; align-items:center; gap:12px; padding:6px 12px; color:#cbbba0; font-size:0.8rem;">
                <b style="color:#f1d395;">${t('subterraneum.frameTitle')}</b>
                <span style="flex:1; opacity:0.75;">${t('subterraneum.closeNote')}</span>
                <button class="craft-btn" onclick="SubterraneumBridge.close()">${t('subterraneum.close')}</button>
            </div>`;
        const frame = document.createElement('iframe');
        frame.title = t('subterraneum.frameTitle');
        frame.allow = 'autoplay';
        frame.style.cssText = 'flex:1; width:100%; border:0;';
        frame.onload = () => frame.focus();
        frame.src = `${this.SOURCES[x.source]}?expedition=${x.id}&seed=${x.seed}&mercenary=${x.man}&tools=${x.tools.join(',')}&metallurgia=${x.metallurgia ? 1 : 0}`
            + `&torches=${x.supplies.torch_resin}&bread=${x.supplies.bread}&found=${Object.keys(st.found).join(',')}&gear=${(x.gear || []).join(',')}&scribe=${(x.scribe || []).join(',')}`;
        if (x.bodies) {
            const body = b => [b.hp, b.ac, b.level, b.next].join(',');
            frame.src += `&player=${body(x.bodies.player)}&man=${body(x.bodies.man)},${this.BODIES[this.manBelow()].stats.join(',')}&life=${(x.life || []).join(',')}`;
        }
        el.appendChild(frame);
        document.body.appendChild(el);
        this._frame = frame;
        this._opened = { id: x.id, origin: new URL(this.SOURCES[x.source]).origin };
        if (audioSys) audioSys.audioContext.suspend();
        window.addEventListener('message', this._onMessage);
    },

    close: function () {
        window.removeEventListener('message', this._onMessage);
        document.getElementById('subterraneum-overlay').remove();
        this._frame = null;
        if (audioSys) audioSys.audioContext.resume();
        PersonaSystem.render();
    },

    // The dungeon repeats the result until it is confirmed, and it is confirmed only after it was saved.
    // A second copy is confirmed too, but credited only once.
    _onMessage: function (e) {
        const self = SubterraneumBridge, now = self._opened;
        if (!self._frame || e.source !== self._frame.contentWindow || e.origin !== now.origin) return;
        const r = e.data && e.data.type === 'subterraneum:result' && self._clean(e.data.result);
        if (!r || r.expeditionId !== now.id) return;
        const st = self._state();
        if (st.open && st.open.id === r.expeditionId) {
            const x = st.open, report = self._settle(r, x);
            self._showReport(r, x.mercName, report, Game.save());
            UI.renderAll();
        }
        if (st.lastId === r.expeditionId && Game.save()) e.source.postMessage({ type: 'subterraneum:ack', expeditionId: r.expeditionId }, e.origin);
    },

    // Credits the result to GameState; the caller saves it. Returns what really happened, for the report.
    _settle: function (r, x) {
        const st = this._state(), inv = GameState.inventory, lost = r.outcome === 'defeat';
        const report = { gained: {}, used: {}, owned: [], leftBelow: false, folio: null, growth: [], worn: [] };
        const merc = CellariumSystem.mercenary(this.manBelow());
        const add = {};
        st.open = null;
        st.lastId = r.expeditionId;

        // Both learn the same, also from a defeat
        if (r.xp) {
            st.xp = st.xp || {};
            [['player', t('subterraneum.you')], [merc.id, merc.name]].forEach(([id, name]) => {
                const before = this.body(id);
                st.xp[id] = (st.xp[id] || 0) + r.xp;
                const after = this.body(id), key = after.level > before.level ? 'grewLevel' : after.notches > before.notches ? 'grew' : after.notches === this.MAX_NOTCHES ? 'grewTop' : 'grewNot';
                report.growth.push(t('subterraneum.' + key).replace('{name}', name).replace('{hp}', after.hp - before.hp).replace('{level}', after.level).replace('{xp}', after.next));
            });
        }

        // Supplies: what was not used up comes back
        Object.keys(x.supplies).forEach(id => {
            const back = Math.max(0, x.supplies[id] + Math.min(0, r.items[id] || 0));
            if (back) add[id] = back;
            if (x.supplies[id] > back) report.used[id] = x.supplies[id] - back;
        });
        // The pickaxe stayed in the stores the whole time; one lost below is gone here too
        x.tools.forEach(id => {
            if (r.items[id] < 0 && inv[id] > 0) { Game.removeItem(id, 1); report.used[id] = 1; }
        });
        Object.keys(r.items).filter(id => r.items[id] > 0 && id !== 'forbidden_folio').forEach(id => {
            const def = ItemsDB[id], unique = this.UNIQUE.includes(id);
            if (!def) { report.leftBelow = true; return; }
            const room = unique ? (st.found[id] ? 0 : 1) : def.maxStack ? Math.max(0, def.maxStack - (inv[id] || 0)) : Infinity;
            const n = Math.min(r.items[id], room);
            if (!n) { report.owned.push(id); return; }
            if (unique) st.found[id] = true;
            add[id] = (add[id] || 0) + n;
            report.gained[id] = n;
        });
        ScavengeManager._scavenging = true;     // one report instead of a toast for every piece
        try { Object.keys(add).forEach(id => Game.addItem(id, add[id])); } finally { ScavengeManager._scavenging = false; }
        Game.checkAchievements();
        Object.keys(report.gained).filter(id => this.UNIQUE.includes(id)).forEach(id => {
            const name = RetinueSystem.dressFound(id, merc.id);
            if (name) report.worn.push(t('retinue.dressed').replace('{name}', name).replace('{piece}', iName(id)));
        });

        if (r.grose) CellariumSystem.addGrose(r.grose, { title: t('subterraneum.reportTitle'), source: tIn('subterraneum.entryTitle', 'cs'), source_en: tIn('subterraneum.entryTitle', 'en') });
        if (r.items.forbidden_folio) {
            const folios = (GameState.scrinium && GameState.scrinium.folios) || {};
            const next = ScriniumDB.folios.find(f => f.subtab === 'kroniky' && !(folios[f.id] && folios[f.id].found));
            report.folio = next ? t(next.titleKey) : t('subterraneum.folioKnown');
            if (next) SecretsSystem.unlockFolioById(next.id);
        }
        if (lost) {
            GameState.satiety = 0;
            VigorSystem.addFatigue(VigorSystem.MAX_FATIGUE);
            merc.injuredUntil = Date.now() + r.injuryDays * 86400000;
        }
        Game.addKronikaEntry('important', ...['cs', 'en'].map(l => tIn('subterraneum.chronicle.' + r.outcome, l).replace('{name}', x.mercName)), 'Expeditio subterranea.');
        return report;
    },

    // What comes from the frame is only data: known shape, whole numbers, sane limits. Null = not a result.
    _clean: function (r) {
        if (!r || r.schema !== 'subterra-expedition-result/1' || !['victory', 'returned', 'retreat', 'defeat'].includes(r.outcome) || typeof r.items !== 'object' || !r.items) return null;
        const whole = (n, max) => Number.isInteger(n) ? Math.max(-max, Math.min(max, n)) : 0;
        const lost = r.outcome === 'defeat', items = {};
        Object.keys(r.items).filter(id => /^[a-z_]{1,40}$/.test(id)).forEach(id => {
            let n = whole(r.items[id], 99);
            if (id === 'antimony') n = Math.min(n, this.MAX_ANTIMONY);
            if (lost) n = Math.min(n, 0);           // a defeat loses everything found
            if (n) items[id] = n;
        });
        const grose = whole(r.grose, 500);
        return {
            expeditionId: r.expeditionId, outcome: r.outcome === 'returned' ? 'retreat' : r.outcome, items: items,
            grose: lost ? 0 : Math.max(0, grose),   // coins spent below were not from the treasury
            xp: Math.max(0, whole(r.xp, 1000)),     // null from a dungeon that levels below
            injuryDays: lost ? Math.max(1, Math.min(2, whole(r.injuryDays, 2))) : 0,
        };
    },

    // The notice the player gets when the man is hurt: how long, where he lies, what he cannot do.
    injuryNotice: function (name, days) {
        const inf = GameState.infirmarium || { beds: 3, patients: [] };
        const where = !InfirmariumSystem.isUnlocked() ? 'noInfirmary' : (inf.patients || []).length >= inf.beds ? 'noBed' : 'bed';
        return t('mercenaries.injured').replace('{name}', name).replace('{days}', t('mercenaries.days' + days)) + ' ' + t('mercenaries.' + where)
            + ' ' + t('mercenaries.tonicHint').replace('{h}', CellariumSystem.TONIC_HOURS);
    },

    _showReport: function (r, mercName, report, saved) {
        const list = (label, rows) => `<div class="mb-statline"><span>${t('subterraneum.' + label)}</span><b style="text-align:right;">${rows.join('<br>') || t('subterraneum.nothing')}</b></div>`;
        const el = document.createElement('div');
        el.style.cssText = 'position:absolute; inset:0; overflow-y:auto; padding:16px; background:#0d0906e6; font-family:Georgia,serif; color:#f2e5c9;';
        el.innerHTML = `<div class="mb-panel" data-testid="subterraneum-report" role="dialog" aria-label="${t('subterraneum.reportTitle')}" style="max-width:520px; margin:6vh auto 0;">
            <h3 class="mb-h">${t('subterraneum.reportTitle')}</h3>
            <p>${t('subterraneum.outcome.' + r.outcome)}</p>
            ${saved ? '' : `<p>⚠️ ${t('subterraneum.saveFailed')}</p>`}
            ${list('found', this._names(report.gained))}
            ${report.worn.length ? `<div class="mb-muted" style="margin-top:8px;">${report.worn.join('<br>')}</div>` : ''}
            ${list('used', this._names(report.used))}
            ${list('groats', r.grose ? ['+' + r.grose] : [])}
            ${r.xp ? list('xp', ['+' + r.xp]) + `<div class="mb-muted" style="margin-top:8px;">${report.growth.map(s => `🕯️ ${s}`).join('<br>')}</div>` : ''}
            ${report.folio ? list('folio', [report.folio]) : ''}
            ${report.owned.length ? list('owned', report.owned.map(id => iName(id))) : ''}
            ${report.leftBelow ? `<div class="mb-muted">${t('subterraneum.leftBelow')}</div>` : ''}
            ${r.outcome === 'defeat' ? `<p>😵 ${t('subterraneum.exhausted')}</p><p>🩹 ${this.injuryNotice(mercName, r.injuryDays)}</p>` : ''}
            <div class="mb-actions"><button class="mb-btn" onclick="SubterraneumBridge.close()">${t('subterraneum.close')}</button></div>
        </div>`;
        MercenaryBattle._injectStyles();
        document.getElementById('subterraneum-overlay').appendChild(el);
    },
};
