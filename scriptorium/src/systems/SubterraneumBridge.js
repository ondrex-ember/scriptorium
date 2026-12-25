// ═══════════════════════════════════════════════════════════════════════════
// SUBTERRANEUM BRIDGE — hidden test of the link to the dungeon game.
// subterraneum-scriptorium-bridge-gaps-2026-12-25.md
//
// Hidden: five quick taps on the player's picture in Persona → Retinue show the entrance,
// five more hide it again. Opens the dungeon in a full-screen frame, gives it an
// expedition ID, a map and the hired man, takes over the result and LISTS it.
// Nothing here writes to GameState; the open expedition lives under its own key.
//
//   -> <dungeon>?expedition=<id>&seed=<n>&mercenary=<hanus|marik>&tools=<pickaxes>&metallurgia=<0|1>
//   <- { type: 'subterraneum:result', result: { schema, expeditionId, outcome, items, grose, injuryDays, ... } }
//      the dungeon's docs/scriptorium-receiver.md describes the result
//   -> { type: 'subterraneum:ack', expeditionId }
// ═══════════════════════════════════════════════════════════════════════════

const SubterraneumBridge = {

    KEY: 'scriptorium_subterraneum_test',
    SHOWN_KEY: 'scriptorium_subterraneum_shown',
    TAPS: 5,
    TAP_MS: 700,                                // longest pause between two taps
    SOURCES: {
        local: 'http://127.0.0.1:8080/',        // START_SUBTERRANEUM.bat
        pages: 'https://ondrex-ember.github.io/Subterraneum-v0.1/',
    },
    MEN: { strazce: 'hanus', lovec: 'marik' },  // archetype -> name known to the dungeon
    MAX_ANTIMONY: 2,
    PICKAXES: ['iron_pickaxe', 'stone_pickaxe', 'worn_iron_pickaxe'],   // open the breach at once

    _frame: null,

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
        UI.notify(t(show ? 'subterraneum.shown' : 'subterraneum.hidden') + (show && !GameState.mercenary ? ' ' + t('subterraneum.needsMan') : ''));
        PersonaSystem.render();
    },

    // { id, seed, source, man, mercName, tools, metallurgia, done }
    _load: function () {
        try { return JSON.parse(localStorage.getItem(this.KEY)); } catch (e) { return null; }
    },
    _store: function (x) {
        localStorage.setItem(this.KEY, JSON.stringify(x));
    },

    // Block in Persona → Retinue, on the mercenary's card
    renderEntry: function () {
        if (!this.isVisible()) return '';
        const merc = GameState.mercenary, open = this._load();
        const btn = (call, label) => `<button class="craft-btn" style="margin:6px 6px 0 0;" onclick="SubterraneumBridge.${call}">${t('subterraneum.' + label)}</button>`;
        let body;
        if (open && !open.done) body = btn('open()', 'resume') + btn('abandon()', 'abandon');
        else if (!this.MEN[merc.id]) body = `<div>${t('subterraneum.onlyMen').replace('{name}', merc.name)}</div>`;
        else if (HaulageSystem._escortBusy()) body = `<div>${t('subterraneum.withWagon').replace('{name}', merc.name)}</div>`;
        else {
            // The dungeon started from the author's own computer is of use only there
            const local = ['localhost', '127.0.0.1'].includes(location.hostname);
            body = (local ? btn("start('local')", 'startLocal') : '') + btn("start('pages')", local ? 'startPages' : 'start');
        }
        return `<div style="margin-top:12px; padding:10px; border:1px dashed rgba(197,160,89,0.5); border-radius:6px; font-size:0.8rem; line-height:1.45;">
            <b>🕯️ ${t('subterraneum.entryTitle')}</b><div style="opacity:0.75;">${t('subterraneum.entryNote')}</div>${body}
        </div>`;
    },

    start: function (source) {
        this._store({
            id: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10),
            seed: 1 + Math.floor(Math.random() * 2000000000),
            source: source,
            man: this.MEN[GameState.mercenary.id],
            mercName: GameState.mercenary.name,
            tools: this.PICKAXES.filter(id => GameState.inventory[id] > 0).slice(0, 1),
            metallurgia: (GameState.researchedTechs || []).includes('tech_metallurgia_rara'),
            done: false,
        });
        this.open();
    },

    abandon: function () {
        if (!confirm(t('subterraneum.abandonConfirm'))) return;
        localStorage.removeItem(this.KEY);
        PersonaSystem.render();
    },

    open: function () {
        const x = this._load();
        if (!x || this._frame) return;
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
        frame.src = `${this.SOURCES[x.source]}?expedition=${x.id}&seed=${x.seed}&mercenary=${x.man}&tools=${x.tools.join(',')}&metallurgia=${x.metallurgia ? 1 : 0}`;
        el.appendChild(frame);
        document.body.appendChild(el);
        this._frame = frame;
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

    // The dungeon repeats the result until it is confirmed. A second copy is confirmed too, but listed only once.
    _onMessage: function (e) {
        const self = SubterraneumBridge, x = self._load();
        if (!x || !self._frame || e.source !== self._frame.contentWindow || e.origin !== new URL(self.SOURCES[x.source]).origin) return;
        const r = e.data && e.data.type === 'subterraneum:result' && self._clean(e.data.result);
        if (!r || r.expeditionId !== x.id) return;
        e.source.postMessage({ type: 'subterraneum:ack', expeditionId: x.id }, e.origin);
        if (x.done) return;
        x.done = true;
        self._store(x);
        self._showReport(r, x.mercName);
    },

    // What comes from the frame is only data: known shape, whole numbers, sane limits. Null = not a result.
    _clean: function (r) {
        if (!r || r.schema !== 'subterra-expedition-result/1' || !['victory', 'returned', 'retreat', 'defeat'].includes(r.outcome) || typeof r.items !== 'object' || !r.items) return null;
        const whole = (n, max) => Number.isInteger(n) ? Math.max(-max, Math.min(max, n)) : 0;
        const lost = r.outcome === 'defeat', items = {};
        Object.keys(r.items).filter(id => /^[a-z_]{1,40}$/.test(id)).forEach(id => {
            let n = whole(r.items[id], 99);
            if (id === 'antimony') n = Math.min(n, this.MAX_ANTIMONY);
            if (lost) n = Math.min(n, 0);
            if (n) items[id] = n;
        });
        const grose = whole(r.grose, 500);
        return {
            expeditionId: r.expeditionId, outcome: r.outcome === 'returned' ? 'retreat' : r.outcome, items: items,
            grose: lost ? Math.min(grose, 0) : grose,
            injuryDays: lost ? Math.max(1, Math.min(2, whole(r.injuryDays, 2))) : 0,
        };
    },

    // The notice the player gets when the man is hurt: how long, where he lies, what he cannot do.
    injuryNotice: function (name, days) {
        const inf = GameState.infirmarium || { beds: 3, patients: [] };
        const where = !InfirmariumSystem.isUnlocked() ? 'noInfirmary' : (inf.patients || []).length >= inf.beds ? 'noBed' : 'bed';
        return t('mercenaries.injured').replace('{name}', name).replace('{days}', t('mercenaries.days' + days)) + ' ' + t('mercenaries.' + where);
    },

    _showReport: function (r, mercName) {
        const ids = Object.keys(r.items), known = ids.filter(id => ItemsDB[id]), unknown = ids.filter(id => !ItemsDB[id]);
        const list = (label, rows) => `<div class="mb-statline"><span>${label}</span><b style="text-align:right;">${rows.join('<br>') || t('subterraneum.nothing')}</b></div>`;
        const local = id => t('subterraneum.local.' + id) === 'subterraneum.local.' + id ? id : t('subterraneum.local.' + id);
        const sign = n => (n > 0 ? '+' : '−') + Math.abs(n);
        const lost = r.outcome === 'defeat';
        const el = document.createElement('div');
        el.style.cssText = 'position:absolute; inset:0; overflow-y:auto; padding:16px; background:#0d0906e6; font-family:Georgia,serif; color:#f2e5c9;';
        el.innerHTML = `<div class="mb-panel" data-testid="subterraneum-report" role="dialog" aria-label="${t('subterraneum.reportTitle')}" style="max-width:520px; margin:6vh auto 0;">
            <h3 class="mb-h">${t('subterraneum.reportTitle')}</h3>
            <div class="mb-muted">${t('subterraneum.reportNote')}</div>
            <p>${t('subterraneum.outcome.' + r.outcome)}</p>
            ${list(t('subterraneum.found'), known.filter(id => r.items[id] > 0).map(id => `${iName(id)} ×${r.items[id]}`))}
            ${list(t('subterraneum.used'), known.filter(id => r.items[id] < 0).map(id => `${iName(id)} ×${-r.items[id]}`))}
            ${list(t('subterraneum.groats'), r.grose ? [sign(r.grose)] : [])}
            ${unknown.length ? list(t('subterraneum.unknown'), unknown.map(id => `${local(id)} ${sign(r.items[id])}`)) : ''}
            ${lost ? `<p>😵 ${t('subterraneum.exhausted')}</p><p>🩹 ${this.injuryNotice(mercName, r.injuryDays)}</p>` : ''}
            <div class="mb-actions"><button class="mb-btn" onclick="SubterraneumBridge.close()">${t('subterraneum.close')}</button></div>
        </div>`;
        MercenaryBattle._injectStyles();
        document.getElementById('subterraneum-overlay').appendChild(el);
    },
};
