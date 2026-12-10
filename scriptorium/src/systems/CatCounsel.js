// ═══════════════════════════════════════════════════════════════════════════
// CatCounsel — the monastery cat points the player to something already visible
// in the game (cat-guide-counsel-mrd-2026-12-10, approved 10.12.2026).
//
// RULES
//  - Read-only: never changes stats, stores or rewards. The cat points, the player acts.
//  - Only data the player can already see (mice stay fuzzy: tiers, never exact counts).
//  - One counsel at a time: the highest-priority advisor that matches, is unlocked by the
//    cat's life stage and is not snoozed.
//  - Snooze = cooldown only (Postpone semantics, no penalty). Stored in GameState.cat.counsel.seen.
//  - Gate: adopted + tech_cura_felium, silent while the first-day tutorial runs.
//  - Result is cached for CACHE_MS, so the per-second pill sync stays cheap.
//  - Not a historical claim: wording is narrator style about the cat; hints report game state only.
// ═══════════════════════════════════════════════════════════════════════════
const CatCounsel = {
    CACHE_MS: 30000,
    HOUR_MS: 3600000,

    // minStage: 0 kitten, 1 young, 2 adult, 3 calm (ScriptoriumCat.STAGES order)
    // go: navigation target key (see _go)
    ADVISORS: [
        { id: 'hungry', minStage: 0, priority: 100, cooldownH: 2, go: 'felis',
            when: function (x) { return (x.c.satiety || 0) < 25; } },
        { id: 'cold', minStage: 0, priority: 90, cooldownH: 2, go: 'foculus',
            when: function (x) { return typeof x.c.warmth === 'number' && x.c.warmth < 25 && !(GameState.flags && GameState.flags.fireplaceLit); } },
        { id: 'winterFood', minStage: 2, priority: 80, cooldownH: 24, go: 'winter',
            when: function (x) { const r = x.W && x.W.isVisible() && x.W.refectory(new Date()); return !!(r && r.warn); } },
        { id: 'winterFuel', minStage: 2, priority: 75, cooldownH: 24, go: 'winter',
            when: function (x) { return !!(x.W && x.W.isVisible() && x.W.fuel().hours < 0.05); } },
        { id: 'winterWater', minStage: 2, priority: 74, cooldownH: 24, go: 'winter',
            when: function (x) { return !!(x.W && x.W.isVisible() && ((GameState.inventory && GameState.inventory.water) || 0) <= 0); } },
        { id: 'mice', minStage: 1, priority: 70, cooldownH: 12, go: 'cellarium',
            when: function () { return ((GameState.mice && GameState.mice.count) || 0) > 6; } },   // fuzzy tiers 3-4 of miceFuzzy
        { id: 'winterFruit', minStage: 2, priority: 60, cooldownH: 24, go: 'winter',
            when: function (x) {
                if (!(x.W && x.W.isVisible())) return false;
                const m = new Date().getMonth();                       // same window as the winter card (Dec - Mar)
                return (m === 11 || m <= 2) && x.W.fruitCount() < x.W.FRUIT_NEEDED;
            } },
    ],

    _cache: null,   // { at, id }

    isActive: function () {
        if (typeof ScriptoriumCat === 'undefined') return false;
        if (!ScriptoriumCat.hasFelisTech() || !ScriptoriumCat.isAdopted()) return false;
        if (GameState.tutorial && GameState.tutorial.active) return false;
        return true;
    },

    _seen: function () {
        const c = GameState.cat;
        if (!c.counsel || typeof c.counsel !== 'object') c.counsel = { seen: {} };
        if (!c.counsel.seen) c.counsel.seen = {};
        return c.counsel.seen;
    },

    _pick: function () {
        const Cat = ScriptoriumCat;
        const x = {
            c: Cat._ensureCatState(),
            stage: Cat.stageIndex(),
            W: (typeof WinterReadinessSystem !== 'undefined') ? WinterReadinessSystem : null,
        };
        const seen = this._seen();
        const now = Date.now();
        let best = null;
        for (const a of this.ADVISORS) {
            if (x.stage < a.minStage) continue;
            if (seen[a.id] && now - seen[a.id] < a.cooldownH * this.HOUR_MS) continue;
            if (best && best.priority >= a.priority) continue;
            let ok = false;
            try { ok = !!a.when(x); } catch (e) { ok = false; }
            if (ok) best = a;
        }
        return best;
    },

    // Current counsel { id, text, go } or null. Cached; pass force to bypass the cache.
    current: function (force) {
        if (!this.isActive()) return null;
        const now = Date.now();
        if (force || !this._cache || now - this._cache.at > this.CACHE_MS) {
            const a = this._pick();
            this._cache = { at: now, id: a ? a.id : null };
        }
        if (!this._cache.id) return null;
        const adv = this.ADVISORS.find(a => a.id === this._cache.id);
        if (!adv) return null;
        return { id: adv.id, go: adv.go, text: t('felis.counsel.' + adv.id).replace('{name}', ScriptoriumCat._catName()) };
    },

    // "Later": cooldown only, no penalty
    snooze: function (id) {
        if (!this.ADVISORS.some(a => a.id === id)) return;
        this._seen()[id] = Date.now();
        this._cache = null;
        if (typeof Game !== 'undefined' && Game.save) Game.save();
        this._refreshViews();
    },

    // Jump to the place the cat points at, then snooze that hint
    go: function (id) {
        const adv = this.ADVISORS.find(a => a.id === id);
        if (!adv) return;
        if (typeof window.pillClose === 'function') window.pillClose();
        this._go(adv.go);
        this.snooze(id);
    },

    _go: function (target) {
        const el = id => document.getElementById(id);
        if (typeof UI === 'undefined') return;
        if (target === 'felis') {
            UI.switchScreen('lore', el('nav-lore'));
            UI.switchLoreTab('persona', el('lore-tab-persona'));
            if (typeof PersonaSystem !== 'undefined') PersonaSystem.switchTab('felis', el('persona-tab-felis'));
        } else if (target === 'foculus') {
            UI.switchScreen('home', el('nav-home'));
            UI.switchHomeTab('foculus', el('home-tab-foculus'));
        } else if (target === 'winter') {
            UI.navigateToCellarium('winter');
        } else if (target === 'cellarium') {
            UI.navigateToCellarium();
        }
    },

    _refreshViews: function () {
        if (typeof ScriptoriumCat !== 'undefined') {
            if (ScriptoriumCat.syncCatPill) ScriptoriumCat.syncCatPill();
            if (document.getElementById('cat-counsel-pill') && ScriptoriumCat.renderCatPillDetail) ScriptoriumCat.renderCatPillDetail();   // pill panel is open on the cat
        }
        if (typeof PersonaSystem !== 'undefined' && PersonaSystem.rerenderIfOpen) PersonaSystem.rerenderIfOpen();
    },

    // HTML block with the text and the two buttons (Persona section and pill detail).
    // opts.hideGo: omit the "look" button (e.g. when the player is already at the target).
    renderBlock: function (opts) {
        const cu = this.current();
        if (!cu) return '';
        const o = opts || {};
        const go = (o.hideGo && cu.go === o.hideGo) ? '' :
            `<button class="craft-btn" style="padding:4px 10px;font-size:0.78rem;" onclick="CatCounsel.go('${cu.id}')">${t('felis.counselGo')}</button>`;
        return `<div style="margin:0 0 14px;padding:10px 12px;background:rgba(197,160,89,0.10);border-radius:8px;border-left:3px solid rgba(197,160,89,0.5);">
            <div style="font-size:0.72rem;font-weight:bold;letter-spacing:0.06em;text-transform:uppercase;opacity:0.6;margin-bottom:4px;">🐾 ${t('felis.counselTitle')}</div>
            <div style="font-size:0.85rem;font-style:italic;margin-bottom:8px;">${cu.text}</div>
            <div style="display:flex;gap:6px;">${go}
                <button class="craft-btn" style="padding:4px 10px;font-size:0.78rem;opacity:0.8;" onclick="CatCounsel.snooze('${cu.id}')">${t('felis.counselLater')}</button>
            </div>
        </div>`;
    },
};
