// ============================================================
// VIEW MEMORY (24.12.2026)
// The player returns to the place he left: every tab keeps its own scroll position,
// and after the game is reopened the last screen and tab come back.
// Kept per device in localStorage (screen sizes differ) — it is no part of the save.
// Navigation functions report through mark(slot, value); nothing else is needed.
// ============================================================

const ViewMemory = {
    KEY: 'scriptorium_view',
    SETTLE_MS: 1500,      // pictures and late renders may still be growing the page

    _view: { screen: 'home', home: 'main', workshop: 'scavenge', garden: 'dvur', dvur: 'kurnik', lore: 'research', persona: 'persona', craft: 'all', inv: 'all' },
    _pos: {},             // view key → scrollTop
    _key: 'home/main/scavenge',
    _target: null,        // position still being restored
    _targetUntil: 0,
    _timer: null,
    _ready: false,
    _queued: false,

    _main: function () { return document.getElementById('main-content'); },

    // One string per tab the player can stand on, e.g. 'home/cellarium/pozemky'.
    _currentKey: function () {
        const v = this._view, ui = GameState.ui || {};
        if (v.screen === 'home') {
            const sub = { main: v.workshop, cellarium: ui.cellariumEntity, saeculum: ui.saeculumEntity, templum: ui.templumEntity }[v.home];
            return 'home/' + v.home + (sub ? '/' + sub : '');
        }
        if (v.screen === 'garden') return 'garden/' + v.garden + (v.garden === 'dvur' ? '/' + v.dvur : '');
        if (v.screen === 'lore') return 'lore/' + v.lore + (v.lore === 'persona' ? '/' + v.persona : '');
        if (v.screen === 'library') return 'library/' + (ui.libraryTab || 'books');
        if (v.screen === 'craft') return 'craft/' + v.craft;
        if (v.screen === 'inv') return 'inv/' + v.inv;
        return v.screen;
    },

    // Called at the end of every navigation function. One click may call several of them
    // (screen → tab → sub-tab), so the move is judged once, when the whole click is done.
    mark: function (slot, value) {
        this._view[slot] = value;
        if (!this._ready || this._queued) return;
        this._queued = true;
        Promise.resolve().then(() => { this._queued = false; this._moved(); });
    },

    // A re-render of the same tab changes nothing.
    _moved: function () {
        const key = this._currentKey();
        if (key === this._key) return;
        const place = k => k.split('/').slice(0, k.startsWith('home/') ? 2 : 1).join('/');
        const newPlace = place(key) !== place(this._key);
        this._key = key;
        // Not visited yet: a new place starts at the top, a sub-tab stays where the player clicked.
        if (key in this._pos) this._scrollTo(this._pos[key]);
        else if (newPlace) this._scrollTo(0);
        else this._target = null;
        this._store();
    },

    lastWorkshop: function () { return this._view.workshop; },

    _scrollTo: function (top) {
        this._target = top;
        this._targetUntil = Date.now() + this.SETTLE_MS;
        this._settle();
    },

    // Repeats until the page is tall enough; any touch, wheel or key of the player ends it.
    _settle: function () {
        const main = this._main();
        if (!main || this._target === null) return;
        main.scrollTop = this._target;
        if (Math.abs(main.scrollTop - this._target) < 2 || Date.now() > this._targetUntil) { this._target = null; return; }
        setTimeout(() => this._settle(), 100);
    },

    _store: function () {
        clearTimeout(this._timer);
        this._timer = setTimeout(() => this._write(), 300);
    },

    _write: function () {
        try { localStorage.setItem(this.KEY, JSON.stringify({ view: this._view, pos: this._pos })); } catch (e) { }
    },

    // Called once, after the first render of the UI.
    init: function () {
        const main = this._main();
        if (!main) return;
        // In the dark the game is frozen and the hearth is within reach on the home screen only.
        const box = document.getElementById('game-container');
        const dark = !!box && box.classList.contains('mode-frozen');
        let saved = null;
        try { saved = JSON.parse(localStorage.getItem(this.KEY)); } catch (e) { }
        if (saved && saved.view && !GameState.flags.firstVisit) {
            this._pos = saved.pos || {};
            if (!dark) this._restore(saved.view);
        }
        this._ready = true;
        this._key = this._currentKey();
        if (!dark) this._scrollTo(this._pos[this._key] || 0);

        main.addEventListener('scroll', () => {
            if (this._target !== null) return;
            this._pos[this._key] = Math.round(main.scrollTop);
            this._store();
        }, { passive: true });
        ['pointerdown', 'wheel', 'touchstart', 'keydown'].forEach(ev =>
            window.addEventListener(ev, () => { this._target = null; }, { passive: true, capture: true }));
        window.addEventListener('pagehide', () => this._write());
    },

    // A tab is opened only if its button is there and not locked away.
    _open: function (btnId, fn) {
        const btn = document.getElementById(btnId);
        if (btn && btn.style.display !== 'none') fn(btn);
    },

    _restore: function (v) {
        const chest = GameState.inventory && (GameState.inventory.truhla_i > 0 || GameState.inventory.truhla_ii > 0);
        if (v.persona && (v.persona !== 'truhla' || chest)) PersonaSystem._activeTab = this._view.persona = v.persona;
        if (v.dvur) FarmyardSystem._dvurTab = this._view.dvur = v.dvur;
        if (v.craft && v.craft !== 'all') this._open('craft-filter-' + v.craft, btn => UI.filterCrafting(v.craft, btn));
        UI._updateInvFilterBar();   // shows the filters the player has unlocked
        if (v.inv && v.inv !== 'all') this._open('inv-filter-' + v.inv, btn => UI.filterInventory(v.inv, btn));
        if (v.workshop) this._open('home-sub-' + v.workshop, btn => UI.switchHomeSubTab(v.workshop, btn));
        if (v.home && v.home !== 'main') this._open('home-tab-' + v.home, btn => UI.switchHomeTab(v.home, btn));
        if (v.garden) this._open('garden-tab-btn-' + v.garden, () => { GardenSystem._activeTab = this._view.garden = v.garden; });
        if (v.lore && v.lore !== 'research') this._open('lore-tab-' + v.lore, btn => UI.switchLoreTab(v.lore, btn));
        if (v.screen && v.screen !== 'home') this._open('nav-' + v.screen, btn => UI.switchScreen(v.screen, btn));
    },
};
