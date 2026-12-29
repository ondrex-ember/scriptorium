// ═══ IntroScreen — title screen shown once per browser session ═══
// Start-up windows (consent bar, hearth, daily reward, calendar) wait here until the player enters.
const IntroScreen = {
    SESSION_KEY: 'scriptorium.intro.entered',
    TIME_MODE_KEY: 'scriptorium.intro.timeMode',
    VISIT_KEY: 'scriptorium.intro.visit',
    SCENE_SRC: '/intro/intro-scene.js',
    // Hour (Olomouc) from which each everyday name applies; same bounds as the Subterra title.
    DAY_PARTS: [[0, 'night'], [5, 'daybreak'], [7, 'morning'], [10, 'forenoon'], [12, 'midday'],
        [14, 'afternoon'], [17, 'eventide'], [19, 'evening'], [21, 'night']],
    WEATHER_GLYPHS: { cloudy: '☁', fog: '≋', rain: '🌧', snow: '❄', storm: '⛈' },
    _open: false,
    _queue: [],
    _scene: null,           // animated backdrop, built from Subterra (public/intro/intro-scene.js)
    _atmo: null,
    _preview: false,
    _weatherAudio: null,
    _listening: false,
    _visit: { since: 0, ms: 0 },   // the player's previous visit (IntroNews)
    _reopened: false,      // opened by the player in the middle of a game
    _resumeTier: 0,        // the game's track to return to

    // Called early in Game.init: decide whether this session starts on the title screen.
    boot: function () {
        const newPlayer = GameState.flags.firstVisit && !GameState.settings.langChosen;   // also after a game reset
        const entered = this._hasEntered() && !newPlayer;
        if (!newPlayer) this._visit = this._findVisit(entered);
        if (!entered) this.show();
        this._watchHomeButton();
    },

    // The sharp 🏠 for the dark (shell.html) follows the real button, wherever the layout puts it.
    _watchHomeButton: function () {
        const game = document.getElementById('game-container');
        const real = document.getElementById('intro-home-btn');
        const copy = document.getElementById('intro-home-dark');
        if (!game || !real || !copy) return;
        const place = () => {
            if (!game.classList.contains('mode-frozen')) return;
            const rect = real.getBoundingClientRect();
            copy.style.left = rect.left + 'px';
            copy.style.top = rect.top + 'px';
        };
        const classes = new MutationObserver(place);   // darkness falls; a design style or theme changes the layout
        [game, document.body].forEach(el => classes.observe(el, { attributes: true, attributeFilter: ['class'] }));
        window.addEventListener('resize', place);
        game.addEventListener('transitionend', place);   // some styles animate the header's margins
        if (window.ResizeObserver) {   // the title's font arrives late and moves the button
            const sizes = new ResizeObserver(place);
            [real.parentElement, ...real.parentElement.children].forEach(el => sizes.observe(el));
        }
        place();
    },

    // Read before anything saves over lastSeen. Until the player enters it is also kept in the save,
    // so that reloading or leaving from the title screen does not lose it.
    _findVisit: function (entered) {
        if (entered) {
            try { return JSON.parse(sessionStorage.getItem(this.VISIT_KEY)) || this._visit; } catch (e) { return this._visit; }
        }
        const since = GameState.flags.introLastVisit || GameState.lastSeen || 0;
        if (since) GameState.flags.introLastVisit = since;
        return { since: since, ms: since ? Date.now() - since : 0 };
    },

    // 🏠 in the header and the button in Settings: back to the title screen in the middle of a game.
    reopen: function () {
        if (this._open) return;
        const playing = !!audioSys && audioSys.musicEnabled && audioSys.musicTier > 0;
        this._reopened = true;
        this._resumeTier = playing ? audioSys.musicTier : 0;
        this.show();
        if (!playing) return;
        audioSys.switchMusicTier(0);                  // the game's music stops …
        IntroPlayer.continueFrom(this._resumeTier);   // … and this screen's player carries on with the same track
    },

    _hasEntered: function () {
        try { return sessionStorage.getItem(this.SESSION_KEY) === '1'; } catch (e) { return false; }
    },

    // Runs fn now, or when the player leaves the title screen.
    afterEntry: function (fn) {
        if (this._open) this._queue.push(fn);
        else fn();
    },

    show: function () {
        const root = document.getElementById('intro-screen');
        if (!root) return;
        this._open = true;
        root.querySelectorAll('img[data-src]').forEach(img => { img.src = img.dataset.src; img.removeAttribute('data-src'); });
        root.hidden = false;
        root.scrollTop = 0;
        document.body.classList.add('intro-open');
        const game = document.getElementById('game-container');
        if (game) game.inert = true;
        const enterBtn = document.getElementById('intro-enter');
        if (enterBtn) {
            const label = enterBtn.querySelector('span');
            label.setAttribute('data-i18n', this._reopened ? 'intro.back' : 'intro.enter');
            if (this._reopened) label.textContent = t('intro.back');
            enterBtn.focus({ preventScroll: true });
        }
        this._listen(root);
        this._startScene();
        IntroPlayer.mount();
        IntroNews.mount(this._visit);
        if (this._reopened) this.render();   // at start-up the game renders it once the texts are ready
    },

    // The browser lets sound start only after a gesture: follow it with the weather sound and the button label.
    _listen: function (root) {
        if (this._listening) return;
        this._listening = true;
        root.addEventListener('click', () => setTimeout(() => {
            if (!audioSys) return;
            audioSys.audioContext.resume().then(() => {
                this._syncWeatherAudio();
                IntroPlayer.onGesture();
                this.render();
            });
        }, 0));
        document.addEventListener('visibilitychange', () => { this._syncWeatherAudio(); IntroPlayer.sync(); });
        document.addEventListener('keydown', e => { if (e.key === 'Escape') IntroNews.close(); });
    },

    // The script is loaded only when the title screen is shown. Until then (or offline) the still image stays.
    _startScene: function () {
        if (window.IntroScene) { this._mountScene(); return; }
        if (document.getElementById('intro-scene-script')) return;
        const script = document.createElement('script');
        script.id = 'intro-scene-script';
        script.src = this.SCENE_SRC;
        script.onload = () => this._mountScene();
        script.onerror = () => script.remove();
        document.head.appendChild(script);
    },

    _mountScene: function () {
        const stage = document.querySelector('#intro-screen .intro-stage');
        if (!this._open || this._scene || !stage || !window.IntroScene) return;
        this._scene = window.IntroScene.mount(stage, {
            onChange: (atmo, preview) => {
                this._atmo = atmo;
                this._preview = preview;
                this._renderAtmosphere();
                this._syncWeatherAudio();
            },
            onLightning: () => {
                if (this._weatherAudio) this._weatherAudio.triggerThunder(1.4 + Math.random() * 1.15);
            }
        });
    },

    _stopScene: function () {
        if (this._scene) { this._scene.destroy(); this._scene = null; }
        const audio = this._weatherAudio;
        if (audio) {
            this._weatherAudio = null;
            audio.setState(false, 0, 0);
            setTimeout(() => audio.dispose(), 1000);   // let it fade out first
        }
    },

    _audioRunning: function () {
        return !!audioSys && audioSys.audioContext.state === 'running';
    },

    // Rain and wind get their own output at the game's volume: the game's master gain stays silent
    // until the hearth is lit. Mute is handled by switching the weather sound off.
    _syncWeatherAudio: function () {
        const atmo = this._atmo;
        if (!this._open || !atmo || !this._scene) return;
        const active = !document.hidden && !GameState.settings.soundMuted && this._audioRunning();
        const wanted = atmo.rainIntensity > 0.01 || atmo.windIntensity > 0.01;
        if (!this._weatherAudio && active && wanted) {
            try {
                const out = audioSys.audioContext.createGain();
                out.gain.value = audioSys.volume;
                out.connect(audioSys.audioContext.destination);
                this._weatherAudio = window.IntroScene.createWeatherAudio(audioSys.audioContext, out);
            } catch (e) { console.warn('[Intro] weather sound unavailable', e); }
        }
        if (this._weatherAudio) this._weatherAudio.setState(active, atmo.rainIntensity, atmo.windIntensity);
    },

    _timeMode: function () {
        try {
            const mode = localStorage.getItem(this.TIME_MODE_KEY);
            if (mode === 'canonical' || mode === 'everyday') return mode;
        } catch (e) { }
        return 'both';
    },

    cycleTimeMode: function () {
        const next = { both: 'canonical', canonical: 'everyday', everyday: 'both' }[this._timeMode()];
        try { localStorage.setItem(this.TIME_MODE_KEY, next); } catch (e) { }
        this._renderAtmosphere();
    },

    cyclePreview: function () {
        if (this._scene) this._scene.cyclePreview();
    },

    // Canonical hour by the game's own schedule (systems/canonical.js): the last one already rung.
    _canonicalName: function (hour) {
        const hours = CanonicalHours.hours;
        const rung = hours.filter(h => h.time <= hour).pop() || hours[hours.length - 1];
        return GameState.settings.language === 'en' ? rung.nameEN : rung.name;
    },

    _renderAtmosphere: function () {
        const atmo = this._atmo;
        const btn = document.getElementById('intro-atmosphere');
        if (!atmo || !btn) return;
        const part = this.DAY_PARTS.filter(p => p[0] <= atmo.hour).pop() || this.DAY_PARTS[0];
        const everyday = t('intro.dayPart.' + part[1]);
        const canonical = this._canonicalName(atmo.hour);
        const mode = this._timeMode();
        const glyph = this.WEATHER_GLYPHS[atmo.weather] || (atmo.dayPhase === 'night' ? '☾' : '☀');
        const parts = [
            mode === 'canonical' ? canonical : mode === 'everyday' ? everyday : everyday + ' · ' + canonical,
            t('intro.weather.' + atmo.weather)
        ];
        if (atmo.temperatureC !== null) parts.push(atmo.temperatureC + ' °C');
        if (this._preview) parts.push(t('intro.preview'));
        btn.textContent = glyph + ' ' + parts.join(' · ');
        btn.title = t('intro.previewHint');
        const cross = document.getElementById('intro-time-mode');
        if (cross) { cross.title = t('intro.timeModeHint'); cross.setAttribute('aria-label', t('intro.timeModeHint')); }
    },

    // Parts that depend on the save (static texts are translated through data-i18n).
    render: function () {
        if (!this._open) return;
        const newPlayer = !!GameState.flags.firstVisit && !this._reopened;
        // A new player has nothing to download yet, and the settings screen can wait.
        ['intro-export', 'intro-settings'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.hidden = newPlayer;
        });
        const lang = GameState.settings.language || 'cs';
        document.querySelectorAll('#intro-screen [data-lang]').forEach(btn => {
            btn.setAttribute('aria-pressed', String(btn.dataset.lang === lang));
        });
        const sound = document.getElementById('intro-sound');
        if (sound) {
            // muted / standby (allowed, but the browser has not started it yet) / on
            const state = GameState.settings.soundMuted ? 'muted' : this._audioRunning() ? 'on' : 'standby';
            const label = { muted: 'intro.soundOff', standby: 'intro.soundStart', on: 'intro.soundOn' }[state];
            const text = document.createElement('span');   // narrow phones show the icon only
            text.textContent = ' ' + t(label);
            sound.replaceChildren(state === 'muted' ? '🔇' : '🔊', text);
            sound.setAttribute('aria-label', t(label));
            sound.dataset.state = state;
            sound.setAttribute('aria-pressed', String(state === 'on'));
        }
        this._renderAtmosphere();
        IntroPlayer.render();
        IntroNews.render();
        IntroTales.render();
    },

    setLanguage: function (lang) {
        if (GameState.settings.langChosen) {
            Game.setLanguage(lang);
        } else {
            // First choice of a new player: apply it without the "language switched" notice and event.
            GameState.settings.language = lang;
            LangSystem.apply(lang);
            document.querySelectorAll('[data-i18n]').forEach(el => { el.innerHTML = t(el.getAttribute('data-i18n')); });
            document.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.getAttribute('data-i18n-title')); });
            UI._hashActions = null;   // the action cards are rebuilt in the new language
            UI.renderAll();
            Game.save();
        }
        this.render();
    },

    toggleSound: function () {
        const muted = !!GameState.settings.soundMuted;
        const running = this._audioRunning();
        if (!audioSys) audioSys = new AudioSystem();
        audioSys.start();
        // The first press on a silent, unmuted screen only starts the sound.
        if (muted || running) audioSys.toggleMute();
        this._syncWeatherAudio();
        IntroPlayer.sync();
        this.render();
    },

    // Save buttons answer with a toast, which has to show above the title screen.
    downloadSave: function () {
        document.body.classList.add('intro-toasts');
        Game.exportSave();
    },

    loadSave: function () {
        document.body.classList.add('intro-toasts');
        Game.triggerImport();
    },

    openSettings: function () {
        this.enter();
        UI.switchScreen('settings');
    },

    enter: function () {
        if (!this._open) return;
        this._open = false;
        this._stopScene();
        IntroPlayer.stop();
        IntroNews.stop();
        IntroTales.stop();
        if (audioSys) audioSys.resumeGameMusic(this._resumeTier);   // the game's own track, held back until now
        this._reopened = false;
        this._resumeTier = 0;
        try {
            sessionStorage.setItem(this.SESSION_KEY, '1');
            sessionStorage.setItem(this.VISIT_KEY, JSON.stringify(this._visit));
        } catch (e) { }
        const root = document.getElementById('intro-screen');
        if (root) root.hidden = true;
        document.body.classList.remove('intro-open', 'intro-toasts');
        const game = document.getElementById('game-container');
        if (game) game.inert = false;
        // What is shown on the title screen is the player's language from now on.
        const visitKept = !!GameState.flags.introLastVisit;
        delete GameState.flags.introLastVisit;   // this visit counts now
        if (!GameState.settings.langChosen) {
            GameState.settings.langChosen = true;
            if (typeof ChroniconSystem !== 'undefined') ChroniconSystem.init();
            Game.save();
        } else if (visitKept) {
            Game.save();
        }
        const queue = this._queue;
        this._queue = [];
        queue.forEach(fn => fn());
    }
};
