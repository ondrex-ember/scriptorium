// ═══════════════════════════════════════════════════════════
// ORIENTATION LOCK — optional portrait / landscape lock (Settings)
// ───────────────────────────────────────────────────────────
// GameState.settings.orientationLock: 'auto' | 'portrait' | 'landscape'
// (absent = 'auto'). Uses screen.orientation.lock(), which is not
// available everywhere (e.g. iOS Safari) and may be refused outside an
// installed app / fullscreen. When the lock cannot be applied the
// Settings card says so — it never fails silently.
// ═══════════════════════════════════════════════════════════

const OrientationLock = {
    MODES: ['auto', 'portrait', 'landscape'],

    // 'ok' | 'unsupported' | 'rejected'
    _state: 'ok',
    _retryBound: false,

    getMode: function () {
        const m = GameState.settings && GameState.settings.orientationLock;
        return this.MODES.includes(m) ? m : 'auto';
    },

    isSupported: function () {
        return !!(window.screen && screen.orientation && typeof screen.orientation.lock === 'function');
    },

    // Called on boot, after the saved settings are loaded.
    init: function () {
        this.apply();
    },

    // Called by the Settings <select>.
    set: function (mode) {
        if (!this.MODES.includes(mode)) return;
        GameState.settings.orientationLock = mode;
        if (typeof Game !== 'undefined' && Game.save) Game.save();
        this.apply();
    },

    apply: function () {
        const mode = this.getMode();
        this._state = 'ok';

        if (!this.isSupported()) {
            // Only matters when the player asked for a lock.
            if (mode !== 'auto') this._state = 'unsupported';
            this.renderStatus();
            return;
        }

        if (mode === 'auto') {
            try { screen.orientation.unlock(); } catch (e) { /* nothing locked */ }
            this.renderStatus();
            return;
        }

        const self = this;
        let p;
        try {
            p = screen.orientation.lock(mode);
        } catch (e) {
            self._state = 'rejected';
            self.renderStatus();
            self._retryOnNextTap();
            return;
        }
        if (p && typeof p.then === 'function') {
            p.then(function () {
                self._state = 'ok';
                self.renderStatus();
            }).catch(function () {
                self._state = 'rejected';
                self.renderStatus();
                self._retryOnNextTap();
            });
        } else {
            self.renderStatus();
        }
    },

    // Some browsers only accept lock() right after a user gesture:
    // try once more on the next tap, then leave the status line as it is.
    _retryOnNextTap: function () {
        if (this._retryBound) return;
        this._retryBound = true;
        const self = this;
        document.addEventListener('pointerdown', function retry() {
            document.removeEventListener('pointerdown', retry, true);
            self._retryBound = false;
            if (self.getMode() === 'auto' || !self.isSupported()) return;
            try {
                screen.orientation.lock(self.getMode()).then(function () {
                    self._state = 'ok';
                    self.renderStatus();
                }).catch(function () { /* stays rejected, status already shown */ });
            } catch (e) { /* stays rejected */ }
        }, true);
    },

    // Updates the Settings card: selector value and the "why not" line.
    renderStatus: function () {
        const sel = document.getElementById('orientation-lock-selector');
        if (sel) sel.value = this.getMode();

        const el = document.getElementById('orientation-lock-status');
        if (!el) return;
        // Text comes from data-i18n (follows the language switch); only visibility changes here.
        el.style.display = (this._state === 'ok') ? 'none' : 'block';
    }
};
