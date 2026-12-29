// ═══ IntroPlayer — music on the title screen: all five tracks of Scriptorium ═══
// It has its own output, as loud as the music in the game. Choosing a track here does not change
// what the game plays; only the music volume is the game's own setting.
const IntroPlayer = {
    TRACK_KEY: 'scriptorium.intro.track',
    PAUSED_KEY: 'scriptorium.intro.musicPaused',
    // tier = the game's track number. IV and V are composed pieces with a beginning and an end.
    TRACKS: [
        { tier: 1, roman: 'I' },
        { tier: 2, roman: 'II' },
        { tier: 3, roman: 'III' },
        { tier: 4, roman: 'IV', piece: 'lumen' },
        { tier: 5, roman: 'V', piece: 'abyssi' }
    ],
    _tier: 1,
    _wanted: false,     // the player should sound: Play pressed, or started by itself
    _decided: false,    // whether to start by itself is settled once, at the first gesture
    _engine: null,
    _engineTier: 0,
    _gain: null,
    _repeat: 'all',
    _dragged: null,     // position under the finger while the slider is being dragged
    _timer: null,

    mount: function () {
        const root = document.getElementById('intro-player');
        if (!root) return;
        const saved = parseInt(this._read(this.TRACK_KEY), 10);
        this._tier = this._track(saved) ? saved : (AudioSystem.prototype.getStartMusicTier() || 1);
        this._wanted = false;
        this._decided = false;
        clearInterval(this._timer);
        this._timer = setInterval(() => this._tick(), 500);
        this.render();
    },

    // Called when the player leaves the title screen.
    stop: function () {
        clearInterval(this._timer);
        this._timer = null;
        this._wanted = false;
        this._drop();
    },

    // Title screen reopened in the middle of a game: the track the game was playing goes on here.
    continueFrom: function (tier) {
        if (!this._track(tier)) return;
        this._tier = tier;
        this._decided = true;
        this._wanted = true;
        this.sync();
    },

    // First gesture on the title screen (the browser allows sound only after one).
    // A new player hears the music; others only if they have music switched on and did not pause it here.
    onGesture: function () {
        if (!IntroScreen._open) return;
        if (!this._decided) {
            this._decided = true;
            const newPlayer = !!GameState.flags.firstVisit;
            this._wanted = this._read(this.PAUSED_KEY) !== '1' && (newPlayer || GameState.settings.musicEnabled !== false);
        }
        this.sync();
    },

    toggle: function () {
        this._decided = true;
        if (this._sounding()) {
            this._wanted = false;
            this._write(this.PAUSED_KEY, '1');
            this.sync();
            return;
        }
        this._wanted = true;
        this._write(this.PAUSED_KEY, null);
        if (!audioSys) audioSys = new AudioSystem();
        audioSys.start();
        if (GameState.settings.soundMuted) audioSys.toggleMute();
        audioSys.audioContext.resume().then(() => { this.sync(); IntroScreen.render(); });
    },

    select: function (value) {
        const tier = parseInt(value, 10);
        if (!this._track(tier)) return;
        this._tier = tier;
        this._dragged = null;
        this._write(this.TRACK_KEY, String(tier));
        this._drop();
        this.sync();
    },

    restart: function () {
        if (this._engine && this._engine.seek) this._engine.seek(0);
        this._tick();
    },

    toggleRepeat: function () {
        this._repeat = this._repeat === 'all' ? 'one' : 'all';
        if (this._engine && this._engine.setRepeat) this._engine.setRepeat(this._repeat);
        this.render();
    },

    drag: function (value) {
        this._dragged = Number(value);
        this._tick();
    },

    seek: function (value) {
        this._dragged = null;
        if (this._engine && this._engine.seek) this._engine.seek(Number(value));
        this._tick();
    },

    // While the slider moves: loudness only. saveVolume() stores it when the slider is released.
    setVolume: function (value) {
        GameState.settings.musicVolume = Number(value) / 100;
        this._applyVolume();
    },

    saveVolume: function (value) {
        Game.setMusicVolume(value);
        const settingsSlider = document.getElementById('music-volume-slider');
        if (settingsSlider) settingsSlider.value = value;
        this._applyVolume();
    },

    // Brings the sound in line with what is wanted: mute, a hidden tab and a stopped context silence it.
    sync: function () {
        if (!IntroScreen._open) return;
        if (this._sounding() && !document.hidden) this._play();
        else this._pause();
        this.render();
    },

    _sounding: function () {
        return this._wanted && !GameState.settings.soundMuted && !!audioSys && audioSys.audioContext.state === 'running';
    },

    _track: function (tier) {
        return this.TRACKS.find(track => track.tier === tier);
    },

    _level: function () {
        return (GameState.settings.volume ?? 0.17) * (GameState.settings.musicVolume ?? 0.5);
    },

    _applyVolume: function () {
        if (this._gain) this._gain.gain.setTargetAtTime(this._level(), audioSys.audioContext.currentTime, 0.1);
    },

    _play: function () {
        if (this._engine && this._engineTier === this._tier) {
            if (this._engine.resume) this._engine.resume();
            this._applyVolume();
            return;
        }
        this._drop();
        const ctx = audioSys.audioContext;
        const piece = this._track(this._tier).piece;
        try {
            const out = ctx.createGain();
            out.gain.value = this._level();
            out.connect(ctx.destination);
            this._gain = out;
            this._engine = piece ? ComposedMusic.create(ctx, out, piece, this._repeat)
                : this._tier === 1 ? new SacralCathedralGenerative(ctx, out)
                    : this._tier === 2 ? new AbyssalKeepGenerative(ctx, out)
                        : new ArsNovaGenerative(ctx, out);
            this._engineTier = this._tier;
            this._engine.start();
        } catch (e) {
            console.warn('[Intro] music unavailable', e);
            this._drop();
        }
    },

    // A composed piece keeps its place; a generative one has none, so it is simply ended.
    _pause: function () {
        if (!this._engine) return;
        if (this._engine.pause) this._engine.pause();
        else this._drop();
    },

    _drop: function () {
        const engine = this._engine;
        const gain = this._gain;
        this._engine = null;
        this._engineTier = 0;
        this._gain = null;
        if (engine) { try { engine.stop(); } catch (e) { } }
        // Notes already scheduled are cut off with the output.
        if (gain) { try { gain.disconnect(); } catch (e) { } }
    },

    _time: function (seconds) {
        const s = Math.floor(Math.max(0, seconds));
        return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    },

    _label: function (id, key) {
        const el = document.getElementById(id);
        if (!el) return;
        el.title = t(key);
        el.setAttribute('aria-label', t(key));
    },

    // Position of a composed piece; follows the player on to the next piece when both are repeated.
    _tick: function () {
        const root = document.getElementById('intro-player');
        if (!root || !IntroScreen._open) return;
        const track = this._track(this._tier);
        const movement = document.getElementById('intro-player-movement');
        const time = document.getElementById('intro-player-time');
        const slider = document.getElementById('intro-player-seek');
        root.dataset.kind = track.piece ? 'composed' : 'generative';
        root.dataset.state = this._sounding() ? 'playing' : 'paused';
        if (!track.piece) {
            movement.textContent = t('intro.player.endless');
            time.textContent = '';
            slider.value = 0;
            slider.disabled = true;
            return;
        }
        const info = this._engine && this._engine.info ? this._engine.info()
            : { id: track.piece, position: 0, movement: 1, duration: ComposedMusic.trackInfo(track.piece).duration };
        if (info.id !== track.piece) {   // repeat all: Lumen sub terra → Vox abyssi and back
            const next = this.TRACKS.find(item => item.piece === info.id);
            this._tier = next.tier;
            this._engineTier = next.tier;
            document.getElementById('intro-player-track').value = String(next.tier);
        }
        const position = this._dragged !== null ? this._dragged : info.position;
        movement.textContent = t('intro.player.' + info.id + '.' + (info.movement - 1));
        time.textContent = this._time(position) + ' / ' + this._time(info.duration);
        slider.max = info.duration;
        slider.disabled = !this._engine;
        if (this._dragged === null) slider.value = Math.floor(info.position);
    },

    // Texts and control states (called again after a language switch).
    render: function () {
        const root = document.getElementById('intro-player');
        if (!root || !IntroScreen._open) return;
        const select = document.getElementById('intro-player-track');
        this.TRACKS.forEach((track, i) => {
            select.options[i].text = track.roman + ' · ' + t('settingsUI.musicTier' + track.tier);
        });
        select.value = String(this._tier);
        root.setAttribute('aria-label', t('intro.player.label'));
        this._label('intro-player-play', this._sounding() ? 'intro.player.pause' : 'intro.player.play');
        this._label('intro-player-track', 'intro.player.track');
        this._label('intro-player-restart', 'intro.player.restart');
        this._label('intro-player-repeat', this._repeat === 'all' ? 'intro.player.repeatAll' : 'intro.player.repeatOne');
        this._label('intro-player-seek', 'intro.player.position');
        this._label('intro-player-volume', 'intro.player.volume');
        document.getElementById('intro-player-repeat').dataset.mode = this._repeat;
        const volume = document.getElementById('intro-player-volume');
        volume.value = Math.round((GameState.settings.musicVolume ?? 0.5) * 100);
        this._tick();
    },

    _read: function (key) {
        try { return localStorage.getItem(key); } catch (e) { return null; }
    },

    _write: function (key, value) {
        try {
            if (value === null) localStorage.removeItem(key);
            else localStorage.setItem(key, value);
        } catch (e) { }
    }
};
