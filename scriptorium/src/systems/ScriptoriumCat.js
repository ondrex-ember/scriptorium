// ═══════════════════════════════════════════════════════════════════════════
// SCRIPTORIUM CAT — Felis Monastica
// Animated pixel cat. Two actors share one behaviour engine:
//   garden — dwells on ONE garden subtab at a time (relocates every 3–8 min)
//   hearth — lies by the fire on the Foculus subtab while the hearth burns
// Behaviour = small state machine (needs × life stage × time of day), not timers.
// Life stage (kitten → young → adult → calm) comes from real days since adoption.
// Sprites: /cat/Cat-2-*.png, frame size 50×50px
// ═══════════════════════════════════════════════════════════════════════════

const ScriptoriumCat = {

    // ── Config ────────────────────────────────────────────────────────────
    FRAME_SIZE: 50,
    BASE_PATH: '/cat/',
    RELOCATE_MIN_MS: 3 * 60 * 1000,   // 3 min
    RELOCATE_MAX_MS: 8 * 60 * 1000,   // 8 min

    // Visible body inside a 50×50 frame (source px). The clickable area is derived
    // from it and never smaller than MIN_HIT_PX, whatever the sprite scale is.
    BODY_BOX: { x: 10, y: 14, w: 32, h: 22 },
    MIN_HIT_PX: 44,

    // Each state plays its sheets in order. once:true = play once, hold the last frame.
    SPRITES: {
        idle:       { sheets: [['Cat-2-Idle.png', 10]],       fps: 8 },
        walk:       { sheets: [['Cat-2-Walk.png', 8]],        fps: 10 },
        run:        { sheets: [['Cat-2-Run.png', 8]],         fps: 14 },
        sitting:    { sheets: [['Cat-2-Sitting.png', 1]],     fps: 1, breath: true },
        sleeping:   { sheets: [['Cat-2-Sleeping1.png', 1]],   fps: 1, breath: true },
        sleeping2:  { sheets: [['Cat-2-Sleeping2.png', 1]],   fps: 1, breath: true },
        laying:     { sheets: [['Cat-2-Laying.png', 8]],      fps: 6, once: true, breath: true },
        meow:       { sheets: [['Cat-2-Meow.png', 4]],        fps: 8 },
        stretching: { sheets: [['Cat-2-Stretching.png', 13]], fps: 8, once: true },
        grooming:   { sheets: [['Cat-2-Licking 1.png', 5], ['Cat-2-Licking 2.png', 5]], fps: 6 },
        itching:    { sheets: [['Cat-2-Itch.png', 2]],        fps: 6 },
    },

    // ── Coat colour (cat-coat-colour-mrd, 12/2026) ──────────────────────────
    // The sprite uses six body shades (SPRITE_SHADES, dark → light); a coat replaces them by a ramp of
    // six colours (palette swap, drawn once per coat into a canvas and cached). Eyes, mouth and the
    // semi-transparent pixels stay as they are, except the optional `eye` colour.
    // `stripe` recolours body shade 3 (flank) and 4 (back, head) on every 3rd pixel column of a frame
    // (mackerel stripes; the sprite's own shading moves with the body, the columns are fixed per frame).
    // weight = chance of the draw (%), latin = colour words of the chronicle line.
    // Basis: striped (mackerel) tabbies prevailed before the blotched pattern spread after the Middle Ages
    // (Ottoni et al. 2017); ginger is ancient but rare. Grey, and all weights, are game parameters.
    SPRITE_SHADES: [[16, 18, 18], [19, 22, 22], [23, 25, 25], [29, 32, 32], [45, 49, 49], [60, 65, 65]],
    SPRITE_EYE: [181, 170, 48],
    COAT_KEYS: ['brownTabby', 'black', 'greyTabby', 'gingerTabby'],
    COATS: {
        black: { weight: 25, latin: 'nigra' },
        brownTabby: {
            weight: 40, latin: 'fusca virgata',
            ramp: [[52, 36, 24], [64, 45, 30], [78, 55, 36], [112, 80, 52], [146, 108, 70], [170, 130, 90]],
            stripe: { 3: [70, 48, 30], 4: [98, 68, 42] }
        },
        greyTabby: {
            weight: 20, latin: 'cana virgata',
            ramp: [[70, 72, 76], [82, 84, 88], [96, 98, 102], [128, 130, 134], [160, 162, 166], [184, 186, 190]],
            stripe: { 3: [86, 88, 92], 4: [112, 114, 118] }
        },
        gingerTabby: {
            weight: 15, latin: 'fulva virgata',
            ramp: [[120, 60, 22], [140, 72, 28], [160, 86, 34], [200, 116, 48], [228, 148, 72], [244, 172, 100]],
            stripe: { 3: [150, 78, 30], 4: [178, 98, 40] },
            eye: [110, 150, 50]
        }
    },

    // Life stages. fromDay = real days since adoption (game parameter, not a historical datum).
    // walk/run = speed in source px per second (× scale = screen px/s).
    // weights = base chance of the next behaviour; dur = [min,max] ms per behaviour.
    STAGES: [
        { key: 'kitten', fromDay: 0, scale: 1.5, hearthScale: 2.25, walk: 26, run: 80, energyMul: 1.5,
          weights: { walk: 3, run: 4, idle: 1.5, sitting: 1, laying: 0.8, sleeping: 0.6, grooming: 1, itching: 1, stretching: 0.5, stalk: 0.4 },
          dur: { idle: [1500, 4000], sitting: [3000, 7000], rest: [7000, 16000], groom: [3000, 6000], itch: [2000, 4000] } },
        { key: 'young', fromDay: 14, scale: 1.75, hearthScale: 2.6, walk: 25, run: 70, energyMul: 1.2,
          weights: { walk: 3, run: 2.5, idle: 2, sitting: 1.5, laying: 1, sleeping: 0.8, grooming: 1.5, itching: 1, stretching: 1, stalk: 1.2 },
          dur: { idle: [2500, 6000], sitting: [4000, 10000], rest: [10000, 25000], groom: [3500, 7000], itch: [2000, 4500] } },
        { key: 'adult', fromDay: 45, scale: 2, hearthScale: 3, walk: 24, run: 60, energyMul: 1,
          weights: { walk: 2.5, run: 1, idle: 2.5, sitting: 2, laying: 1.5, sleeping: 1, grooming: 2, itching: 1, stretching: 1.2, stalk: 1.8 },
          dur: { idle: [3000, 8000], sitting: [6000, 15000], rest: [15000, 40000], groom: [4000, 8000], itch: [2500, 5000] } },
        { key: 'calm', fromDay: 120, scale: 2, hearthScale: 3, walk: 20, run: 50, energyMul: 0.6,
          weights: { walk: 1.5, run: 0.3, idle: 2.5, sitting: 2.5, laying: 2.5, sleeping: 2, grooming: 2, itching: 0.8, stretching: 1.2, stalk: 0.8 },
          dur: { idle: [4000, 10000], sitting: [8000, 20000], rest: [20000, 60000], groom: [4000, 9000], itch: [2500, 5000] } },
    ],

    // Energy change per second of a behaviour (× stage.energyMul). Runtime only, not saved.
    ENERGY_RATE: { run: -2.2, walk: -0.6, idle: -0.08, sitting: 0.2, grooming: 0.15, itching: 0, laying: 1, sleeping: 1.6, stretching: 0 },
    energy: 70,

    // ── State ─────────────────────────────────────────────────────────────
    el: null,              // garden actor element (kept for callers)
    relocateTimer: null,   // moving between garden subtabs
    currentTab: null,      // id of the garden subtab the cat dwells on, e.g. 'garden-tab-sad'
    _initialized: false,
    _relocating: false,
    _actors: null,

    // ── Life stage ────────────────────────────────────────────────────────
    isAdopted: function () {
        return !!(GameState.cat && GameState.cat.adoptedAt);
    },

    ageDays: function () {
        const c = GameState.cat;
        if (!c || !c.adoptedAt) return 0;
        return Math.max(0, (Date.now() - c.adoptedAt) / this.DAY_MS);
    },

    stageIndex: function () {
        const d = this.ageDays();
        let idx = 0;
        this.STAGES.forEach((s, i) => { if (d >= s.fromDay) idx = i; });
        return idx;
    },

    stageDef: function () {
        return this.STAGES[this.stageIndex()];
    },

    // ── Actors ────────────────────────────────────────────────────────────
    _actor: function (kind) {
        if (!this._actors) this._actors = {};
        if (!this._actors[kind]) {
            this._actors[kind] = {
                kind: kind, el: null, hit: null, state: 'idle', seq: 0, facingLeft: false,
                x: 10, y: 10, scale: 0, url: null, tf: null,
                frameTimer: null, actTimer: null, onceDone: null, locked: false, last: null, fps: null, doing: null,
            };
        }
        return this._actors[kind];
    },

    _scaleFor: function (kind) {
        const s = this.stageDef();
        return kind === 'hearth' ? s.hearthScale : s.scale;
    },

    // Binds a freshly created element (also after the host markup was re-rendered)
    _mountEl: function (a, el, onClick) {
        this._ensureStyles();
        const hit = document.createElement('div');
        hit.style.cssText = 'position:absolute; pointer-events:auto; cursor:pointer;';
        hit.addEventListener('click', onClick);
        el.appendChild(hit);
        a.el = el;
        a.hit = hit;
        a.scale = 0;
        a.url = null;
        a.tf = null;
        this._applyScale(a);
    },

    // Size of the sprite, the hearth offset and the (scale independent) hit area
    _applyScale: function (a) {
        if (!a.el) return;
        const scale = this._scaleFor(a.kind);
        if (a.scale === scale) return;
        a.scale = scale;
        const px = this.FRAME_SIZE * scale;
        a.el.style.width = px + 'px';
        a.el.style.height = px + 'px';
        a.el.style.backgroundSize = 'auto ' + px + 'px';
        if (a.kind === 'hearth') a.el.style.bottom = (-15 * scale) + 'px';
        if (a.hit) {
            const b = this.BODY_BOX;
            const w = Math.max(this.MIN_HIT_PX, b.w * scale);
            const h = Math.max(this.MIN_HIT_PX, b.h * scale);
            a.hit.style.left = ((b.x + b.w / 2) * scale - w / 2) + 'px';
            a.hit.style.top = ((b.y + b.h / 2) * scale - h / 2) + 'px';
            a.hit.style.width = w + 'px';
            a.hit.style.height = h + 'px';
        }
        this._paint(a);
    },

    // ── Coat colour ─────────────────────────────────────────────────────────
    _coatKey: function () {
        const k = GameState.cat && GameState.cat.coat;
        return this.COATS[k] ? k : 'black';
    },

    // Weighted draw of a coat (once per player, before the cat is first shown)
    _drawCoat: function () {
        let total = 0;
        this.COAT_KEYS.forEach(k => { total += this.COATS[k].weight; });
        let r = Math.random() * total;
        for (let i = 0; i < this.COAT_KEYS.length; i++) {
            r -= this.COATS[this.COAT_KEYS[i]].weight;
            if (r < 0) return this.COAT_KEYS[i];
        }
        return 'black';
    },

    // CSS background value of a sheet in the player's coat; the original file for black or while the
    // recoloured sheets are not ready (or failed). The strings are cached, so frames compare by reference.
    _sheetCss: function (file) {
        const coat = this._coatKey();
        const entry = coat !== 'black' && this._coatSheets && this._coatSheets[coat];
        const cache = (entry && entry.ready) ? entry.css : (this._origCss || (this._origCss = {}));
        if (!cache[file]) cache[file] = "url('" + this.BASE_PATH + encodeURI(file) + "')";
        return cache[file];
    },

    // Builds the recoloured sheets of one coat (async image load, then synchronous pixel swap)
    _ensureCoatSheets: function () {
        const coat = this._coatKey();
        if (coat === 'black') return;
        if (!this._coatSheets) this._coatSheets = {};
        if (this._coatSheets[coat]) return;
        const entry = this._coatSheets[coat] = { ready: false, css: {} };
        const def = this.COATS[coat];
        const files = [];
        Object.keys(this.SPRITES).forEach(s => this.SPRITES[s].sheets.forEach(sh => { if (files.indexOf(sh[0]) < 0) files.push(sh[0]); }));
        const self = this;
        let left = files.length, failed = false;
        const done = function () {
            if (--left > 0) return;
            if (failed) return;            // keep the original (black) sprite
            entry.ready = true;
            Object.keys(self._actors || {}).forEach(k => { const a = self._actors[k]; if (a) { a.url = null; self._paint(a); } });
            if (typeof PersonaSystem !== 'undefined' && PersonaSystem.rerenderIfOpen) PersonaSystem.rerenderIfOpen();
        };
        files.forEach(file => {
            const img = new Image();
            img.onload = function () {
                try {
                    const cv = document.createElement('canvas');
                    cv.width = img.width; cv.height = img.height;
                    const ctx = cv.getContext('2d');
                    ctx.drawImage(img, 0, 0);
                    const id = ctx.getImageData(0, 0, cv.width, cv.height), d = id.data;
                    self._recolorPixels(d, cv.width, def);
                    ctx.putImageData(id, 0, 0);
                    entry.css[file] = "url('" + cv.toDataURL('image/png') + "')";
                } catch (e) { failed = true; }
                done();
            };
            img.onerror = function () { failed = true; done(); };
            img.src = self.BASE_PATH + encodeURI(file);
        });
    },

    _recolorPixels: function (d, width, def) {
        const lookup = {};
        this.SPRITE_SHADES.forEach((s, i) => { lookup[(s[0] << 16) | (s[1] << 8) | s[2]] = i; });
        const eye = this.SPRITE_EYE;
        const eyeKey = (eye[0] << 16) | (eye[1] << 8) | eye[2];
        const F = this.FRAME_SIZE;
        for (let p = 0; p < d.length; p += 4) {
            if (d[p + 3] !== 255) continue;
            const key = (d[p] << 16) | (d[p + 1] << 8) | d[p + 2];
            let col = null;
            const i = lookup[key];
            if (i !== undefined) {
                col = def.ramp[i];
                if (def.stripe && def.stripe[i] && ((p / 4) % width) % F % 3 === 0) col = def.stripe[i];
            } else if (key === eyeKey && def.eye) {
                col = def.eye;
            }
            if (col) { d[p] = col[0]; d[p + 1] = col[1]; d[p + 2] = col[2]; }
        }
    },

    coatAdj: function () { return t('felis.coat.' + this._coatKey() + '.adj'); },
    coatName: function () { return t('felis.coat.' + this._coatKey() + '.name'); },

    // ── Sprite rendering ──────────────────────────────────────────────────
    _frameList: function (state) {
        const def = this.SPRITES[state] || this.SPRITES.idle;
        if (!def._frames) {
            def._frames = [];
            def.sheets.forEach(s => { for (let i = 0; i < s[1]; i++) def._frames.push([s[0], i]); });
        }
        return def._frames;
    },

    _paint: function (a) {
        if (!a.el) return;
        const list = this._frameList(a.state);
        const f = list[Math.min(a.seq, list.length - 1)];
        const px = this.FRAME_SIZE * (a.scale || this._scaleFor(a.kind));
        const url = this._sheetCss(f[0]);
        if (a.url !== url) { a.el.style.backgroundImage = url; a.url = url; }
        a.el.style.backgroundPosition = '-' + (f[1] * px) + 'px 0px';
        const tf = a.facingLeft ? 'scaleX(-1)' : 'scaleX(1)';
        if (a.tf !== tf) { a.el.style.transform = tf; a.tf = tf; }
    },

    // Visible = in the DOM, shown and not inside a hidden screen/tab
    _visible: function (a) {
        return !!(a.el && a.el.isConnected && a.el.style.display !== 'none' && a.el.offsetParent !== null);
    },

    // The frame loop stops itself when the cat is not visible (restarted by _pulse/_setState)
    _startFrames: function (a) {
        if (a.frameTimer) return;
        const def = this.SPRITES[a.state] || this.SPRITES.idle;
        const list0 = this._frameList(a.state);
        if (list0.length <= 1) return;                       // still frame, nothing to animate
        if (def.once && a.seq >= list0.length - 1) { if (def.breath) this._setBreath(a, true); return; }   // finished, holding the last frame
        const step = () => {
            a.frameTimer = null;
            if (!this._visible(a)) return;
            const d = this.SPRITES[a.state] || this.SPRITES.idle;
            const last = this._frameList(a.state).length - 1;
            if (a.seq < last) a.seq++;
            else if (d.once) {
                this._paint(a);                       // hold the last frame, the loop ends here
                if (d.breath) this._setBreath(a, true);
                const cb = a.onceDone;
                a.onceDone = null;
                if (cb) cb();
                return;
            } else a.seq = 0;
            this._paint(a);
            a.frameTimer = setTimeout(step, 1000 / (a.fps || d.fps));
        };
        a.frameTimer = setTimeout(step, 1000 / (a.fps || def.fps));
    },

    _stopFrames: function (a) {
        if (a.frameTimer) { clearTimeout(a.frameTimer); a.frameTimer = null; }
    },

    _setState: function (a, state, onceDone, fps) {
        if (!a || !this.SPRITES[state]) return;
        a.state = state;
        a.seq = 0;
        a.onceDone = onceDone || null;
        a.fps = fps || null;                                           // optional slower playback (creeping)
        this._setBreath(a, !!this.SPRITES[state].breath && this._frameList(state).length <= 1);
        this._stopFrames(a);
        this._paint(a);
        if (this._visible(a)) this._startFrames(a);
    },

    // ── Timers (one behaviour timer per actor, always cancellable) ────────
    _after: function (a, ms, fn) {
        if (a.actTimer) clearTimeout(a.actTimer);
        a.actTimer = setTimeout(() => { a.actTimer = null; fn(); }, ms);
    },

    _clearAct: function (a) {
        if (a.actTimer) { clearTimeout(a.actTimer); a.actTimer = null; }
        a.onceDone = null;
        a.doing = null;
    },

    _rand: function (range) {
        return range[0] + Math.random() * (range[1] - range[0]);
    },

    // ── Behaviour engine ──────────────────────────────────────────────────
    _isNight: function () {
        // cosmetic only → device time (hour-bound game mechanics use TimeSys)
        const hour = new Date().getHours();
        return hour >= 21 || hour < 6;
    },

    _weights: function (a, st) {
        const w = Object.assign({}, st.weights);
        const e = this.energy;
        if (e < 25) { w.sleeping *= 4; w.laying *= 3; w.run *= 0.1; w.walk *= 0.3; }
        else if (e > 75) { w.run *= 1.6; w.walk *= 1.4; w.sleeping *= 0.2; w.laying *= 0.4; }
        if (this._isNight()) { w.sleeping *= 5; w.laying *= 2; w.run *= 0.2; w.walk *= 0.4; }
        if (a.kind === 'hearth') { w.sleeping *= 2.5; w.laying *= 2; w.grooming *= 1.5; w.run *= 0.3; w.walk *= 0.5; }
        // stalk: only with mice about, not tired, never at the hearth; likelier at dawn and dusk (device time, cosmetic)
        const mice = (GameState.mice && GameState.mice.count) || 0;
        if (a.kind === 'hearth' || mice <= 0 || e < 35) w.stalk = 0;
        else {
            const h = new Date().getHours();
            if ((h >= 5 && h < 8) || (h >= 17 && h < 21)) w.stalk *= 2.5;
            else if (this._isNight()) w.stalk *= 0.5;
            if (e > 75) w.stalk *= 1.3;
        }
        if (a.last && w[a.last]) w[a.last] *= 0.4;   // avoid repeating the same thing
        return w;
    },

    _pick: function (w) {
        const keys = Object.keys(w);
        let sum = 0;
        keys.forEach(k => { sum += w[k]; });
        let r = Math.random() * sum;
        for (let i = 0; i < keys.length; i++) {
            r -= w[keys[i]];
            if (r <= 0) return keys[i];
        }
        return 'idle';
    },

    _gainEnergy: function (behaviour, ms, st) {
        const rate = this.ENERGY_RATE[behaviour] || 0;
        this.energy = Math.max(0, Math.min(100, this.energy + rate * (ms / 1000) * st.energyMul));
    },

    // Next behaviour. Chain: decide → perform (timer / animation end) → decide ...
    _decide: function (a) {
        if (a.locked) return;
        if (!this._visible(a)) { this._clearAct(a); this._stopFrames(a); return; }   // asleep until _pulse wakes it
        this._applyScale(a);
        const st = this.stageDef();
        const pick = this._pick(this._weights(a, st));
        a.last = pick;
        this._perform(a, pick, st);
    },

    _perform: function (a, b, st) {
        this._clearAct(a);
        const next = () => this._decide(a);
        let ms;
        switch (b) {
            case 'walk':
            case 'run': {
                const t = this._nextTarget(a, b);
                if (!t) { this._hold(a, 'idle', this._rand(st.dur.idle), st, next); break; }
                this._walkTo(a, t.x, t.y, b, st, next);
                break;
            }
            case 'sitting':
                this._hold(a, 'sitting', this._rand(st.dur.sitting), st, next);
                break;
            case 'grooming':
                this._hold(a, 'grooming', this._rand(st.dur.groom), st, next);
                break;
            case 'itching':
                this._hold(a, 'itching', this._rand(st.dur.itch), st, next);
                break;
            case 'stretching':
                this._setState(a, 'stretching', next);
                break;
            case 'stalk':
                this._stalk(a, st);
                break;
            case 'laying':
            case 'sleeping':
                ms = this._rand(st.dur.rest) * (b === 'sleeping' ? 1.6 : 1);
                this._gainEnergy(b, ms, st);
                this._after(a, ms, () => this._wakeUp(a));
                this._setState(a, 'laying', b === 'sleeping'
                    ? () => this._setState(a, Math.random() < 0.5 ? 'sleeping' : 'sleeping2')
                    : null);
                break;
            default:
                this._hold(a, 'idle', this._rand(st.dur.idle), st, next);
        }
    },

    // ── Stalk (cosmetic, cat-hunting layer 2) ────────────────────────────
    // Short phases only (creep → watch → creep …, then a dash), so she never looks frozen.
    STALK_CYCLES: [12, 24],   // creep+watch rounds, about 2-4 minutes in total (game parameter)
    STALK_CREEP_MUL: 0.4,     // creeping speed relative to walking
    STALK_CREEP_FPS: 4,       // walk animation slowed to match

    _stalk: function (a, st) {
        this._stalkCreep(a, st, Math.round(this._rand(this.STALK_CYCLES)));
    },

    _stalkCreep: function (a, st, left) {
        if (left <= 0) { this._stalkDash(a, st); return; }
        const b = this._tabBounds(this._activeTabEl());
        if (!b) { this._hold(a, 'idle', this._rand(st.dur.idle), st, () => this._decide(a)); return; }
        const ms = this._rand([2500, 5000]);
        const reach = st.walk * (a.scale || 2) * this.STALK_CREEP_MUL * ms / 1000;
        let dir = a.facingLeft ? -1 : 1;
        let tx = this._clamp(a.x + dir * reach, b.minX, b.maxX);
        if (Math.abs(tx - a.x) < 8) { dir = -dir; tx = this._clamp(a.x + dir * reach, b.minX, b.maxX); }
        const ty = this._clamp(a.y + (Math.random() * 2 - 1) * 12, b.minY, b.maxY);
        a.doing = 'stalkCreep';
        this._walkTo(a, tx, ty, 'walk', st, () => this._stalkWatch(a, st, left), { speedMul: this.STALK_CREEP_MUL, fps: this.STALK_CREEP_FPS });
    },

    _stalkWatch: function (a, st, left) {
        a.doing = 'stalkWatch';
        this._hold(a, 'idle', this._rand([2000, 4000]), st, () => {
            if (Math.random() < 0.6) { a.facingLeft = !a.facingLeft; this._paint(a); }   // turns her head
            a.doing = 'stalkWatch';
            this._hold(a, 'idle', this._rand([1500, 3000]), st, () => this._stalkCreep(a, st, left - 1));
        });
    },

    _stalkDash: function (a, st) {
        const b = this._tabBounds(this._activeTabEl());
        let tx = a.x + (a.facingLeft ? -1 : 1) * this._rand([110, 190]);
        if (b) tx = this._clamp(tx, b.minX, b.maxX);
        a.doing = 'dash';
        this._walkTo(a, tx, a.y, 'run', st, () => {
            const after = ['grooming', 'grooming', 'itching', 'idle'][Math.floor(Math.random() * 4)];
            a.last = after;
            this._perform(a, after, st);
        });
    },

    // ── Play (cat-play-mrd, 12/2026): a short chase from existing frames; run → pounce pause → run …
    PLAY_ROUNDS: [3, 4],
    PLAY_RUN: [60, 120],      // px per run
    PLAY_PAUSE: [1000, 1600], // ms of the pounce pause

    _play: function (a, st) {
        this._playRound(a, st, Math.round(this._rand(this.PLAY_ROUNDS)));
    },

    _playBounds: function (a) {
        if (a.kind === 'hearth') {
            const lane = document.getElementById('cat-lane-top');
            const laneW = Math.min((lane && lane.clientWidth) || 300, 300);
            return { minX: 10, maxX: Math.max(10, laneW - this.FRAME_SIZE * a.scale - 10), minY: 0, maxY: 0 };
        }
        return this._tabBounds(this._activeTabEl());
    },

    _playRound: function (a, st, left) {
        const b = this._playBounds(a);
        if (left <= 0 || !b) { a.doing = null; this._decide(a); return; }
        const dist = this._rand(this.PLAY_RUN);
        let dir = a.facingLeft ? -1 : 1;
        let tx = this._clamp(a.x + dir * dist, b.minX, b.maxX);
        if (Math.abs(tx - a.x) < 8) { dir = -dir; tx = this._clamp(a.x + dir * dist, b.minX, b.maxX); }
        const ty = a.kind === 'hearth' ? 0 : this._clamp(a.y + (Math.random() * 2 - 1) * 20, b.minY, b.maxY);
        a.doing = 'play';
        this._walkTo(a, tx, ty, 'run', st, () => {
            a.doing = 'play';
            this._hold(a, 'idle', this._rand(this.PLAY_PAUSE), st, () => {
                if (Math.random() < 0.6) { a.facingLeft = !a.facingLeft; this._paint(a); }
                this._playRound(a, st, left - 1);
            });
        });
    },

    // Gentle "breathing" for single-frame states (CSS `scale`, independent of the facing transform)
    _ensureStyles: function () {
        if (document.getElementById('cat-fx-style')) return;
        const el = document.createElement('style');
        el.id = 'cat-fx-style';
        el.textContent = '@keyframes catBreath{0%,100%{scale:1 1}50%{scale:1 1.03}}'
            + '.cat-breath{animation:catBreath 3s ease-in-out infinite;transform-origin:50% 72%}'
            + '@media (prefers-reduced-motion:reduce){.cat-breath{animation:none}}';
        document.head.appendChild(el);
    },

    _setBreath: function (a, on) {
        if (a && a.el) a.el.classList.toggle('cat-breath', !!on);
    },

    // Stay in one animation for ms, then continue
    _hold: function (a, state, ms, st, done) {
        this._gainEnergy(state, ms, st);
        this._setState(a, state);
        this._after(a, ms, done);
    },

    _wakeUp: function (a) {
        if (a.locked) return;
        if (Math.random() < 0.7) this._setState(a, 'stretching', () => this._decide(a));
        else this._decide(a);
    },

    // Constant speed: duration = distance / speed, so the animation never glides
    _walkTo: function (a, tx, ty, kind, st, done, opts) {
        const dx = tx - a.x;
        const dy = ty - a.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 8) { this._hold(a, 'idle', this._rand(st.dur.idle), st, done); return; }
        const speed = (kind === 'run' ? st.run : st.walk) * (a.scale || 2) * ((opts && opts.speedMul) || 1);   // px per second
        const ms = Math.max(500, Math.min(12000, dist / speed * 1000));
        if (Math.abs(dx) > 1) a.facingLeft = dx < 0;
        this._setState(a, kind, null, opts && opts.fps);
        a.x = tx;
        a.y = ty;
        if (a.el) {
            a.el.style.transition = 'left ' + ms + 'ms linear, top ' + ms + 'ms linear';
            a.el.style.left = tx + 'px';
            if (a.kind === 'garden') a.el.style.top = ty + 'px';
        }
        this._gainEnergy(kind, ms, st);
        this._after(a, ms, done);
    },

    _clamp: function (v, lo, hi) {
        return Math.max(lo, Math.min(hi, v));
    },

    // Nearby target (wandering, not teleporting across the whole tab)
    _nextTarget: function (a, kind) {
        const reach = kind === 'run' ? 320 : 200;
        const jitter = () => (Math.random() * 2 - 1) * reach;
        if (a.kind === 'hearth') {
            const lane = document.getElementById('cat-lane-top');
            const laneW = Math.min((lane && lane.clientWidth) || 300, 300);
            const maxX = Math.max(10, laneW - this.FRAME_SIZE * a.scale - 10);
            return { x: this._clamp(a.x + jitter(), 10, maxX), y: 0 };
        }
        const b = this._tabBounds(this._activeTabEl());
        if (!b) return null;
        return { x: this._clamp(a.x + jitter(), b.minX, b.maxX), y: this._clamp(a.y + jitter(), b.minY, b.maxY) };
    },

    // Reactions to the player (click, feeding). Return true when the cat reacted.
    _react: function (a, kind) {
        if (!a || a.locked || !this._visible(a)) return false;
        this._clearAct(a);
        const st = this.stageDef();
        const next = () => this._decide(a);
        if (kind === 'meow') {
            this._setState(a, 'meow');
            this._after(a, 1800, next);
        } else if (kind === 'purr') {
            this._setState(a, 'laying');
            this._after(a, 3500, () => this._wakeUp(a));
        } else if (kind === 'play') {
            this._play(a, st);
        } else if (kind === 'groom') {
            this._setState(a, 'grooming');
            this._after(a, 3000, next);
        } else if (kind === 'flee') {
            const t = this._nextTarget(a, 'run');
            if (t) this._walkTo(a, t.x, t.y, 'run', st, next);
            else this._setState(a, 'meow');
        }
        return true;
    },

    // The actor the player currently sees (garden or hearth)
    _seenActor: function () {
        const g = this._actors && this._actors.garden;
        const h = this._actors && this._actors.hearth;
        if (g && this._visible(g)) return g;
        if (h && this._visible(h)) return h;
        return null;
    },

    // Called every second (warmthTick): wakes sleeping loops, relaxes energy when unseen
    _pulse: function () {
        let seen = false;
        ['garden', 'hearth'].forEach(k => {
            const a = this._actors && this._actors[k];
            if (!a || a.locked || !this._visible(a)) return;
            seen = true;
            if (!a.actTimer && !a.onceDone) this._decide(a);      // behaviour chain ended while hidden → restart
            else if (!a.frameTimer) this._startFrames(a);          // chain alive, frame loop stopped while hidden
        });
        if (!seen) this.energy += (65 - this.energy) * 0.01;
    },

    // ── Init ──────────────────────────────────────────────────────────────
    init: function () {
        if (this._initialized) return;
        this._initialized = true;

        if (!GameState.cat) GameState.cat = { name: 'Bezejmenný myšilov' };

        this.currentTab = this.currentTab || this._pickRandomTab();
        this._createEl();
        this._scheduleRelocate();
    },

    // ── Subtab helpers ────────────────────────────────────────────────────
    _allTabs: function () {
        const screen = document.getElementById('screen-garden');
        if (!screen) return [];
        return Array.from(screen.querySelectorAll('div[id^="garden-tab-"]'));
    },

    _pickRandomTab: function (excludeId) {
        const tabs = this._allTabs().filter(t => t.id !== excludeId);
        if (!tabs.length) return null;
        return tabs[Math.floor(Math.random() * tabs.length)].id;
    },

    _activeTabEl: function () {
        // Viditelný subtab (display !== 'none')
        return this._allTabs().find(t => t.style.display !== 'none') || null;
    },

    _isCatTabActive: function () {
        const active = this._activeTabEl();
        return !!(active && this.currentTab && active.id === this.currentTab);
    },

    _createEl: function () {
        if (document.getElementById('scriptorium-cat')) return;

        const a = this._actor('garden');
        const el = document.createElement('div');
        el.id = 'scriptorium-cat';
        el.title = this._catName();
        el.style.cssText = `
            position: absolute;
            background-repeat: no-repeat;
            image-rendering: pixelated;
            z-index: 50;
            left: ${a.x}px;
            top: ${a.y}px;
            pointer-events: none;
            display: none;
        `;

        const screen = document.getElementById('screen-garden');
        if (screen) {
            screen.style.position = 'relative';
            screen.appendChild(el);
        }

        this.el = el;
        this._mountEl(a, el, () => this._onCatClick('garden'));
    },

    // Allowed area of a garden subtab (coordinates relative to screen-garden)
    _tabBounds: function (tabEl) {
        const screen = document.getElementById('screen-garden');
        if (!screen || !tabEl) return null;
        const screenRect = screen.getBoundingClientRect();
        const tabRect = tabEl.getBoundingClientRect();
        if (tabRect.width < 20 || tabRect.height < 20) return null;
        const offTop = tabRect.top - screenRect.top + screen.scrollTop;
        const offLeft = tabRect.left - screenRect.left;
        const size = this.FRAME_SIZE * (this._actor('garden').scale || 2);
        return {
            minX: offLeft + 10,
            maxX: offLeft + 10 + Math.max(10, tabRect.width - size - 20),
            minY: offTop + 10,
            maxY: offTop + 10 + Math.max(10, tabRect.height - size - 10),
        };
    },

    // Random position in the given subtab element
    _randomPosInTab: function (tabEl) {
        const b = this._tabBounds(tabEl);
        if (!b) return null;
        return { x: b.minX + Math.random() * (b.maxX - b.minX), y: b.minY + Math.random() * (b.maxY - b.minY) };
    },

    // ── Moving between subtabs ────────────────────────────────────────────
    _scheduleRelocate: function () {
        const delay = this.RELOCATE_MIN_MS + Math.random() * (this.RELOCATE_MAX_MS - this.RELOCATE_MIN_MS);
        this.relocateTimer = setTimeout(() => {
            this._relocate();
            this._scheduleRelocate();
        }, delay);
    },

    _relocate: function () {
        const newTab = this._pickRandomTab(this.currentTab);
        if (!newTab) return;
        const a = this._actor('garden');

        if (this._isCatTabActive() && this.el && this.el.style.display !== 'none') {
            // Hráč se dívá → odejde walk animací k okraji a zmizí
            this._relocating = true;
            a.locked = true;
            this._clearAct(a);
            const screen = document.getElementById('screen-garden');
            const goRight = Math.random() < 0.5;
            a.facingLeft = !goRight;
            this._setState(a, 'walk');
            const exitX = goRight ? (screen ? screen.clientWidth : a.x + 300) : -this.FRAME_SIZE * a.scale;
            this.el.style.transition = 'left 2600ms linear';
            this.el.style.left = exitX + 'px';
            setTimeout(() => {
                this._relocating = false;
                a.locked = false;
                this.currentTab = newTab;
                if (this.el) this.el.style.display = 'none';
                this._clearAct(a);
                this._stopFrames(a);
                this._settleInCurrentTab();
            }, 2700);
        } else {
            // Nikdo se nedívá → tiché přemístění
            this.currentTab = newTab;
            this._settleInCurrentTab();
            this.onTabSwitch();
        }
    },

    // Usadí kočku na náhodné pozici v jejím (možná skrytém) subtabu — bez animace
    _settleInCurrentTab: function () {
        const a = this._actor('garden');
        const tabEl = document.getElementById(this.currentTab);
        const pos = this._randomPosInTab(tabEl);
        if (pos && this.el) {
            this.el.style.transition = 'none';
            a.x = pos.x;
            a.y = pos.y;
            this.el.style.left = pos.x + 'px';
            this.el.style.top = pos.y + 'px';
            void this.el.offsetWidth;   // force reflow, then walks may animate again
        }
    },

    // ── Reakce na přepnutí garden subtabu ─────────────────────────────────
    onTabSwitch: function () {
        if (!this._initialized || !this.el || this._relocating) return;
        const a = this._actor('garden');

        // Single source of truth: pokud je kočka u ohně, v zahradě není
        const c = GameState.cat || {};
        if (c.location === 'fire') { this.el.style.display = 'none'; this._clearAct(a); this._stopFrames(a); return; }

        if (this._isCatTabActive()) {
            // Kočka sídlí na právě otevřeném subtabu → ukázat
            // Pokud nemá platnou pozici v rámci tabu, usadit
            const tabEl = document.getElementById(this.currentTab);
            const screen = document.getElementById('screen-garden');
            if (tabEl && screen) {
                const screenRect = screen.getBoundingClientRect();
                const tabRect = tabEl.getBoundingClientRect();
                const offTop = tabRect.top - screenRect.top + screen.scrollTop;
                const inTab = a.y >= offTop - 5 && a.y <= offTop + tabRect.height;
                if (!inTab) this._settleInCurrentTab();
            }
            this.el.style.display = 'block';
            this._applyScale(a);
            this._clearAct(a);
            this._setState(a, 'idle');
            this._after(a, 600 + Math.random() * 1400, () => this._decide(a));
        } else {
            this.el.style.display = 'none';
            this._clearAct(a);
            this._stopFrames(a);
        }
    },

    // ── Interakce ─────────────────────────────────────────────────────────
    // 1st click → info bubble (with the tech: what she does + where; without it: what she does), then
    // without the tech: meow; with it: 2nd click → flee, 3rd → meow, 4th → purr (+Vigor 1×/day).
    _fleeUntil: 0,
    _clickCount: 0,
    _lastClick: 0,
    _CLICK_RESET_MS: 10000,  // reset counteru po 10s bez kliku

    // The old stored default ("Bezejmenný myšilov", masculine) is shown as the current default name
    LEGACY_DEFAULT_NAME: 'Bezejmenný myšilov',
    _catName: function () {
        const c = GameState.cat || {};
        return (c.name && c.name !== this.LEGACY_DEFAULT_NAME) ? c.name : t('felis.defaultName');
    },

    _clickMsg: function (key, name, extra) {
        return t('felis.' + key).replace('{name}', name) + (extra || '');
    },

    _onCatClick: function (kind) {
        const a = this._actor(kind === 'hearth' ? 'hearth' : 'garden');
        const c = (typeof this._ensureCatState === 'function') ? this._ensureCatState() : (GameState.cat || {});
        const name = this._catName();
        const now = Date.now();

        // Not adopted yet → the first click opens the adoption card
        if (!this.isAdopted()) { this.openAdoptModal(); return; }

        const hasTech = !!(this.hasFelisTech && this.hasFelisTech());

        // Reset counteru po 10s bez kliku
        if (now - this._lastClick > this._CLICK_RESET_MS) {
            this._clickCount = 0;
        }
        this._lastClick = now;
        this._clickCount++;

        if (this._clickCount === 1) {
            // Klik 1 → bublina s informací (stav v okamžiku kliku; s technem i místo)
            this._showBubble(a, hasTech);
            return;
        }

        // Bez tech_cura_felium → dál jen meow (původní chování)
        if (!hasTech) {
            this._meowAndToast(a, name);
            return;
        }

        if (this._clickCount === 2) {
            // Klik 2 → útěk
            this._react(a, 'flee');

        } else if (this._clickCount === 3) {
            // Klik 3 → meow
            this._meowAndToast(a, name);

        } else {
            // Klik 4+ → vrní + vigor (1× denně)
            this._clickCount = 0;
            c.affection = Math.min(100, (c.affection || 0) + 3);
            const today = new Date().setHours(0, 0, 0, 0);
            const petDay = new Date(c.lastPet || 0).setHours(0, 0, 0, 0);
            let vigorMsg = '';
            if (today !== petDay) {
                c.lastPet = now;
                this._addVigor(1);
                vigorMsg = t('felis.vigorTag');
            }
            this._react(a, 'meow');
            try { if (!window.AudioSystem?.isMuted) new Audio('/sounds/cat-purr.mp3').play().catch(() => { }); } catch (e) { }
            const key = Math.random() < 0.5 ? 'clickPurr1' : 'clickPurr2';
            if (typeof UI !== 'undefined' && UI.notify) UI.notify('🐈‍⬛ ' + this._clickMsg(key, name, vigorMsg));
            if (typeof Game !== 'undefined' && Game.save) Game.save();
        }
    },

    // ── Activity bubble (1st click) ───────────────────────────────────────
    _doingKey: function (a) {
        if (a.doing) return a.doing;
        const map = { idle: 'idle', walk: 'walk', run: 'run', sitting: 'sitting', laying: 'laying', sleeping: 'sleeping',
            sleeping2: 'sleeping', meow: 'meow', stretching: 'stretching', grooming: 'grooming', itching: 'itching' };
        return map[a.state] || 'idle';
    },

    _bubbleEl: null, _bubbleFollow: null, _bubbleTimer: null, _bubbleOutside: null,

    _closeBubble: function () {
        if (this._bubbleFollow) { clearInterval(this._bubbleFollow); this._bubbleFollow = null; }
        if (this._bubbleTimer) { clearTimeout(this._bubbleTimer); this._bubbleTimer = null; }
        if (this._bubbleOutside) { document.removeEventListener('pointerdown', this._bubbleOutside, true); this._bubbleOutside = null; }
        if (this._bubbleEl) { this._bubbleEl.remove(); this._bubbleEl = null; }
    },

    // What she is doing now (and, with the tech, where). Follows her while she moves; ~4.5 s or a tap elsewhere closes it.
    _showBubble: function (a, withPlace) {
        this._closeBubble();
        const el = document.createElement('div');
        el.id = 'cat-bubble';
        el.setAttribute('role', 'status');
        el.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;z-index:900;max-width:220px;padding:7px 10px;'
            + 'border-radius:10px;border:1px solid var(--accent-gold,#c5a059);background:var(--bg-header,#f4ecd6);'
            + 'color:var(--ink-primary,#2c241b);font-size:13px;line-height:1.35;box-shadow:0 2px 10px rgba(0,0,0,.35);pointer-events:none;';
        const l1 = document.createElement('div');
        l1.textContent = t('felis.doing.' + this._doingKey(a)).replace('{name}', this._catName());
        el.appendChild(l1);
        if (withPlace) {
            const l2 = document.createElement('div');
            l2.style.cssText = 'margin-top:3px;font-size:11px;opacity:.75;';
            l2.textContent = '📍 ' + this.locationLabel();
            el.appendChild(l2);
        }
        document.body.appendChild(el);
        this._bubbleEl = el;
        const place = () => {
            const r = (a.hit || a.el) && (a.hit || a.el).getBoundingClientRect();
            if (!r || !this._visible(a)) { this._closeBubble(); return; }
            const bw = el.offsetWidth, bh = el.offsetHeight;
            const left = this._clamp(r.left + r.width / 2 - bw / 2, 4, Math.max(4, window.innerWidth - bw - 4));
            let top = r.top - bh - 8;
            if (top < 4) top = r.bottom + 8;
            el.style.left = left + 'px';
            el.style.top = top + 'px';
            el.style.visibility = 'visible';
        };
        place();
        if (!this._bubbleEl) return;
        this._bubbleFollow = setInterval(place, 100);
        this._bubbleTimer = setTimeout(() => this._closeBubble(), 4500);
        this._bubbleOutside = () => this._closeBubble();
        setTimeout(() => { if (this._bubbleOutside) document.addEventListener('pointerdown', this._bubbleOutside, true); }, 0);
    },

    _meowAndToast: function (a, name) {
        this._react(a, 'meow');
        try { if (!window.AudioSystem?.isMuted) new Audio('/sounds/meow.mp3').play().catch(() => { }); } catch (e) { }
        const key = 'clickMeow' + (1 + Math.floor(Math.random() * 3));
        if (typeof UI !== 'undefined' && UI.notify) UI.notify('🐈‍⬛ ' + this._clickMsg(key, name));
    },

    // ── Adoption (first contact) ────────────────────────────────────────────
    // Portrait cropped from the sitting sprite (the sprite body fills only a small part of the 50 px frame)
    portraitHtml: function (px) {
        const k = px / 18;
        const sheet = this._sheetCss(this.SPRITES.sitting.sheets[0][0]);
        return `<div style="width:${px}px;height:${px}px;flex-shrink:0;background-image:${sheet};` +
            `background-repeat:no-repeat;background-size:${this.FRAME_SIZE * k}px ${this.FRAME_SIZE * k}px;` +
            `background-position:${-15 * k}px ${-15 * k}px;image-rendering:pixelated;"></div>`;
    },

    openAdoptModal: function () {
        if (typeof NotificationSystem === 'undefined' || !NotificationSystem.modal) return;
        if (document.getElementById('ns-modal-overlay')) return;   // never stack on another decision
        const self = this;
        NotificationSystem.modal({
            title: t('felis.adoptTitle'),
            text: `<div style="display:flex;justify-content:center;margin:4px 0 12px;">${this.portraitHtml(96)}</div>` + t('felis.adoptText').replace('{coat}', this.coatAdj()),
            choices: [
                { label: t('felis.adoptStroke'), type: 'primary', effect: function () { self._adopt(); } },
                { label: t('felis.adoptLeave'), type: 'default' }   // Postpone: no penalty, the card returns on the next click
            ]
        });
    },

    _adopt: function () {
        const c = this._ensureCatState();
        if (this.isAdopted()) return;
        c.adoptedAt = Date.now();
        this._pendingName = '';
        if (typeof Game !== 'undefined' && Game.save) Game.save();
        this._react(this._seenActor(), 'purr');
        this._openNameModal();
        if (typeof PersonaSystem !== 'undefined' && PersonaSystem.rerenderIfOpen) PersonaSystem.rerenderIfOpen();
    },

    _pendingName: '',

    _openNameModal: function () {
        if (typeof NotificationSystem === 'undefined' || !NotificationSystem.modal) return;
        const self = this;
        const cur = this._catName().replace(/"/g, '&quot;');
        NotificationSystem.modal({
            title: t('felis.nameTitle'),
            text: `<div style="display:flex;justify-content:center;margin:4px 0 12px;">${this.portraitHtml(72)}</div>` + t('felis.nameText') +
                `<input type="text" maxlength="30" placeholder="${cur}" oninput="ScriptoriumCat._pendingName=this.value" ` +
                `style="width:100%;box-sizing:border-box;margin-top:12px;padding:8px;border:1px solid rgba(0,0,0,0.25);border-radius:4px;font-family:'Cinzel',serif;font-size:0.9rem;">`,
            choices: [{ label: t('felis.nameBtn'), type: 'primary' }],
            // Fires on a choice and on an outside click alike: an empty name keeps the default one
            onClose: function () { self._commitAdoption(); }
        });
    },

    _commitAdoption: function () {
        const c = this._ensureCatState();
        const typed = (this._pendingName || '').trim();
        this._pendingName = '';
        if (typed) { c.name = typed; this.rename(typed); }
        const name = this._catName();
        const coat = this._coatKey();
        if (typeof Game !== 'undefined' && Game.addKronikaEntry) {
            Game.addKronikaEntry('minor',
                tIn('felis.chronAdopt', 'cs').replace('{coat}', tIn('felis.coat.' + coat + '.adj', 'cs')).replace('{name}', name),
                tIn('felis.chronAdopt', 'en').replace('{coat}', tIn('felis.coat.' + coat + '.adj', 'en')).replace('{name}', name),
                'Cattula ' + this.COATS[coat].latin + ' in claustrum venit; frater eam ' + name + ' appellavit.');
        }
        if (typeof UI !== 'undefined' && UI.notify) UI.notify('🐈‍⬛ ' + t('felis.toastAdopt').replace('{name}', name));
        if (typeof Game !== 'undefined' && Game.save) Game.save();
        if (typeof PersonaSystem !== 'undefined' && PersonaSystem.rerenderIfOpen) PersonaSystem.rerenderIfOpen();
    },

    // Where the cat can be found right now (for the Persona hint) — a visible place name, not an id
    locationLabel: function () {
        const c = GameState.cat || {};
        if (c.location === 'fire') return t('felis.placeHearth');
        if (!this.currentTab) this.currentTab = this._pickRandomTab();   // before the first garden visit she has no tab yet
        const btn = this.currentTab && document.getElementById(this.currentTab.replace('garden-tab-', 'garden-tab-btn-'));
        return btn ? btn.textContent.trim() : t('felis.placeGarden');
    },

    // Mood derived from the current state (no stored value)
    getMood: function () {
        const c = GameState.cat || {};
        if (typeof c.warmth === 'number' && c.warmth < 25) return 'Cold';
        if ((c.satiety || 0) < 25) return 'Hungry';
        if (this.energy < 25 || this._isNight()) return 'Sleepy';
        if (this.energy > 75) return 'Playful';
        if (typeof c.warmth === 'number' && c.warmth >= 80) return 'Warm';
        return 'Content';
    },

    moodLine: function () {
        return t('felis.mood' + this.getMood()).replace('{name}', this._catName());
    },

    // Purely cosmetic stroke before the research (no stat change, runtime cooldown only)
    _lastCosmeticStroke: 0,
    strokeCosmetic: function () {
        if (!this.isAdopted()) return;
        const now = Date.now();
        if (now - this._lastCosmeticStroke < 5000) return;
        this._lastCosmeticStroke = now;
        this._react(this._seenActor(), 'purr');
        try { if (!window.AudioSystem?.isMuted) new Audio('/sounds/cat-purr.mp3').play().catch(() => { }); } catch (e) { }
        if (typeof UI !== 'undefined' && UI.notify) UI.notify('🐈‍⬛ ' + t('felis.strokeDone').replace('{name}', this._catName()));
    },

    // Care actions of the full panel (Cura Felium). Shared daily limit, resets with the calendar day.
    CARE_DAILY_LIMIT: 5,
    CARE_ACTIONS: {
        stroke:  { affection: 3, msg: 'careStrokeMsg' },
        scratch: { affection: 2, msg: 'careScratchMsg' },
        // Play (cat-play-mrd): affection by life stage [kitten, young, adult, calm]; she must have energy to play
        play:    { affectionByStage: [4, 4, 3, 2], minEnergy: 35, energyCost: 15, react: 'play', purr: false },
    },

    careLeft: function () {
        const c = GameState.cat || {};
        const day = new Date().toDateString();
        const used = (c.care && c.care.day === day) ? c.care.n : 0;
        return Math.max(0, this.CARE_DAILY_LIMIT - used);
    },

    care: function (actionId) {
        const def = this.CARE_ACTIONS[actionId];
        if (!def || !this.hasFelisTech() || !this.isAdopted()) return false;
        const c = this._ensureCatState();
        const name = this._catName();
        if (this.careLeft() <= 0) {
            if (typeof UI !== 'undefined' && UI.notify) UI.notify('🐈‍⬛ ' + t('felis.careLimit').replace('{name}', name));
            return false;
        }
        // A tired cat does not play; the daily limit is not used up
        if (def.minEnergy && this.energy < def.minEnergy) {
            if (typeof UI !== 'undefined' && UI.notify) UI.notify('🐈‍⬛ ' + t('felis.carePlayTired').replace('{name}', name));
            return false;
        }
        const day = new Date().toDateString();
        const used = (c.care && c.care.day === day) ? c.care.n : 0;
        c.care = { day: day, n: used + 1 };
        const gain = def.affectionByStage ? def.affectionByStage[this.stageIndex()] : def.affection;
        c.affection = Math.min(100, (c.affection || 0) + gain);
        if (def.energyCost) this.energy = Math.max(0, this.energy - def.energyCost);
        this._react(this._seenActor(), def.react || 'purr');
        if (def.purr !== false) {
            try { if (!window.AudioSystem?.isMuted) new Audio('/sounds/cat-purr.mp3').play().catch(() => { }); } catch (e) { }
        }
        const msgKey = def.msg || ['carePlayMsgKitten', 'carePlayMsgActive', 'carePlayMsgActive', 'carePlayMsgCalm'][this.stageIndex()];
        if (typeof UI !== 'undefined' && UI.notify) UI.notify('🐈‍⬛ ' + t('felis.' + msgKey).replace('{name}', name));
        if (typeof Game !== 'undefined' && Game.save) Game.save();
        if (typeof PersonaSystem !== 'undefined' && PersonaSystem.rerenderIfOpen) PersonaSystem.rerenderIfOpen();
        return true;
    },

    // Days left until the next life stage (null in the last stage)
    daysToNextStage: function () {
        const i = this.stageIndex();
        if (i >= this.STAGES.length - 1) return null;
        return Math.max(1, Math.ceil(this.STAGES[i + 1].fromDay - this.ageDays()));
    },

    stageLabel: function () {
        return t('felis.stage' + ['Kitten', 'Young', 'Adult', 'Calm'][this.stageIndex()]);
    },

    // ── Zobrazit/skrýt (vstup/odchod ze Zahrady) ──────────────────────────
    show: function () {
        if (!this._initialized) { this.init(); this.onTabSwitch(); return; }
        if (!this.relocateTimer) this._scheduleRelocate();
        this.onTabSwitch();
    },

    hide: function () {
        const a = this._actor('garden');
        if (this.el) this.el.style.display = 'none';
        this._clearAct(a);
        this._stopFrames(a);
        if (this.relocateTimer) { clearTimeout(this.relocateTimer); this.relocateTimer = null; }
    },

    // ── Přejmenovat ───────────────────────────────────────────────────────
    rename: function (newName) {
        if (!newName || !newName.trim()) return;
        if (!GameState.cat) GameState.cat = {};
        GameState.cat.name = newName.trim();
        if (this.el) this.el.title = newName.trim();
        const h = document.getElementById('cat-by-fire');
        if (h) h.title = newName.trim();
        if (typeof Game !== 'undefined') Game.save();
    },
};

// ═══════════════════════════════════════════════════════════════════════════
// FELIS MONASTICA — logická vrstva (tech_cura_felium)
// Sytost, přízeň, lov myší, krádeže, krmení, hlazení
// ═══════════════════════════════════════════════════════════════════════════

Object.assign(ScriptoriumCat, {

    // Co kočka žere: { satiety, affection }
    FEED_TABLE: {
        cream: { satiety: 30, affection: 15 },
        fish: { satiety: 25, affection: 12 },
        carp: { satiety: 25, affection: 12 },
        meat: { satiety: 25, affection: 8 },
        cured_meat: { satiety: 20, affection: 10 },
        cooked_fish: { satiety: 20, affection: 10 },
        cooked_meat: { satiety: 20, affection: 8 },
        chicken_meat: { satiety: 20, affection: 8 },
        mouse: { satiety: 20, affection: 5 },
        milk: { satiety: 15, affection: 8 },
        goat_milk: { satiety: 15, affection: 8 },
        cheese: { satiety: 15, affection: 6 },
        lard: { satiety: 15, affection: 4 },
        buttermilk: { satiety: 12, affection: 6 },
        butter: { satiety: 10, affection: 8 },
        fat: { satiety: 10, affection: 3 },
    },

    // Potraviny, které hladová kočka krade ze zásob
    STEALABLE: ['cured_meat', 'lard', 'fish', 'carp', 'meat', 'cheese', 'butter', 'cream', 'chicken_meat', 'cooked_fish', 'cooked_meat'],

    DAY_MS: 24 * 60 * 60 * 1000,

    hasFelisTech: function () {
        return !!(GameState.researchedTechs && GameState.researchedTechs.includes('tech_cura_felium'));
    },

    _ensureCatState: function () {
        if (!GameState.cat) GameState.cat = {};
        const c = GameState.cat;
        if (c.name === undefined) c.name = 'Bezejmenný myšilov';
        if (c.satiety === undefined) c.satiety = 50;
        if (c.affection === undefined) c.affection = 20;
        if (c.caught === undefined) c.caught = 0;
        if (!Array.isArray(c.stolen)) c.stolen = [];
        if (!c.bornAt) c.bornAt = Date.now();
        if (c.lastPet === undefined) c.lastPet = 0;
        if (c.lastTick === undefined) c.lastTick = 0;
        // Life-cycle reset (12/2026): every save starts again as an unadopted kitten.
        // Name, satiety, affection, caught, stolen and warmth stay untouched.
        if (c.lifeVer !== 1) { c.adoptedAt = 0; c.lifeVer = 1; }
        if (typeof c.adoptedAt !== 'number') c.adoptedAt = 0;
        // Coat colour (12/2026): drawn once, before the cat is first shown. A cat adopted before this
        // update was shown as black and stays black; an unknown stored value falls back to black.
        if (c.coat === undefined) c.coat = c.adoptedAt > 0 ? 'black' : this._drawCoat();
        else if (!this.COATS[c.coat]) c.coat = 'black';
        this._ensureCoatSheets();
        if (!GameState.mice) GameState.mice = { count: 3, lastTick: 0 };
        return c;
    },

    _lang: function () {
        return (GameState.settings && GameState.settings.language) || 'cs';
    },

    // ── Denní tick (volán z game.js intervalu, self-guarded) ─────────────
    // ── Hunting (cat-hunting-mrd v0.2) — game parameters, not historical data ──
    HUNT_MAX_SESSIONS: [1, 3, 5, 2],      // per day, by life stage (kitten, young, adult, calm)
    HUNT_SESSION_MIN: 0.4,                // actual sessions = 40-100 % of the maximum (she also eats, sleeps, grooms, rests)
    HUNT_FIRST_MOUSE_SATIETY: 30,         // hungry cat: first mouse of the day gives this much, further ones +15 each
    HUNT_P_BASE: 0.15, HUNT_P_PER_MOUSE: 0.03, HUNT_P_MAX: 0.60,   // more mice = easier prey

    _huntStage: function () {
        // saves with the tech but no adoption yet keep hunting like the old cat (adult table)
        return this.isAdopted() ? this.stageIndex() : 2;
    },

    // Runs the day's hunting sessions, removes the caught mice, returns their number
    _huntNight: function () {
        const m = GameState.mice;
        if (!m || m.count <= 0) return 0;
        const max = this.HUNT_MAX_SESSIONS[this._huntStage()];
        const sessions = Math.round(max * (this.HUNT_SESSION_MIN + (1 - this.HUNT_SESSION_MIN) * Math.random()));
        let caught = 0;
        for (let i = 0; i < sessions && m.count > 0; i++) {
            const p = Math.min(this.HUNT_P_MAX, this.HUNT_P_BASE + this.HUNT_P_PER_MOUSE * m.count);
            if (Math.random() < p) { m.count -= 1; caught += 1; }
        }
        const c = GameState.cat;
        c.caught = (c.caught || 0) + caught;
        return caught;
    },

    _miceWord: function (n, lang) {
        if (lang === 'en') return n + (n === 1 ? ' mouse' : ' mice');
        return n === 1 ? 'myš' : n + (n <= 4 ? ' myši' : ' myší');
    },

    // A fed cat's catch: quiet line in the notification panel (no toast), prey is not simply eaten
    _huntLog: function (c, n) {
        const key = ['huntPlay', 'huntHide', 'huntLeave'][Math.floor(Math.random() * 3)];
        const msg = '🐈‍⬛ ' + t('felis.' + key).replace('{name}', this._catName()).replace('{mice}', this._miceWord(n, this._lang()));
        if (typeof UI !== 'undefined' && UI.notifyPanel) UI.notifyPanel(msg, 'system');
    },

    // How keen she is to hunt right now (0-100, derived, not stored): stage x energy x time of day x mice
    huntDrive: function () {
        const max = [20, 60, 100, 40][this._huntStage()];
        const energyF = 0.4 + 0.6 * Math.max(0, Math.min(100, this.energy)) / 100;
        const h = new Date().getHours();                       // cats are most active at dawn and dusk (ethology, cosmetic: device time)
        const timeF = ((h >= 5 && h < 8) || (h >= 17 && h < 21)) ? 1 : (h >= 21 || h < 5) ? 0.8 : 0.6;
        const n = (GameState.mice && GameState.mice.count) || 0;
        const miceF = n === 0 ? 0.1 : n <= 1 ? 0.4 : n <= 6 ? 0.7 : 1;
        return Math.round(max * energyF * timeF * miceF);
    },

    dailyTick: function () {
        if (!this.hasFelisTech()) return;
        const c = this._ensureCatState();
        const now = Date.now();
        if (now - c.lastTick < this.DAY_MS) return;
        c.lastTick = now;

        const lang = this._lang();
        const hungry = c.satiety < 30;

        // 1) Sytost klesá (denní úbytek)
        c.satiety = Math.max(0, c.satiety - 25);
        // 2) Přízeň pomalu eroduje
        c.affection = Math.max(0, c.affection - 2);

        // 3) Hunting does not depend on hunger (cat-hunting-mrd v0.2): stage-based sessions, a fed cat kills without eating
        const hunted = this._huntNight();
        if (hunted > 0 && !hungry) this._huntLog(c, hunted);

        // 4) Hladová kočka → nažere se myšmi, přinese dar + krade
        if (hungry) {
            if (hunted > 0) {
                c.satiety = Math.min(100, c.satiety + this.HUNT_FIRST_MOUSE_SATIETY + (hunted - 1) * 15); // hungry: the first mouse of the day nourishes more
                const msg = lang === 'en'
                    ? `🐈‍⬛ ${this._catName()} caught ${this._miceWord(hunted, 'en')} in the night.`
                    : `🐈‍⬛ ${this._catName()} v noci chytila ${this._miceWord(hunted, 'cs')}.`;
                if (typeof UI !== 'undefined' && UI.notify) {
                    UI.notify(msg);
                    if (UI.notifyPanel) UI.notifyPanel(msg, 'system');
                }
                // Občas přinese myš jako dar (vysoká přízeň)
                if (c.affection >= 60 && Math.random() < 0.3) {
                    GameState.inventory['mouse'] = (GameState.inventory['mouse'] || 0) + 1;
                    const giftMsg = lang === 'en'
                        ? `🐭 ${this._catName()} left a mouse at your door. A gift.`
                        : `🐭 ${this._catName()} ti přinesla myš ke dveřím. Dar.`;
                    if (typeof UI !== 'undefined' && UI.notify) {
                        UI.notify(giftMsg);
                        if (UI.notifyPanel) UI.notifyPanel(giftMsg, 'system');
                    }
                }
            }
            // Krádež ze zásob (7%)
            if (Math.random() < 0.07) {
                const candidates = this.STEALABLE.filter(id => (GameState.inventory[id] || 0) > 0);
                if (candidates.length) {
                    const id = candidates[Math.floor(Math.random() * candidates.length)];
                    GameState.inventory[id] -= 1;
                    c.stolen.push({ item: id, ts: now });
                    if (c.stolen.length > 20) c.stolen.shift();
                    c.satiety = Math.min(100, c.satiety + 15);
                    const iname = (typeof iName === 'function') ? iName(id) : id;
                    const msg = lang === 'en'
                        ? `😼 ${this._catName()} stole ${iname} from the stores!`
                        : `😼 ${this._catName()} ukradla ze zásob: ${iname}!`;
                    if (typeof UI !== 'undefined' && UI.notify) {
                        UI.notify(msg, true);
                        if (UI.notifyPanel) UI.notifyPanel(msg, 'warning');
                    }
                    if (typeof Game !== 'undefined' && Game.addKronikaEntry) {
                        Game.addKronikaEntry('important',
                            `😼 Kočka ${this._catName()} ukradla ze zásob: ${iname}.`,
                            `😼 The cat ${this._catName()} stole ${iname} from the stores.`,
                            `😼 Felis ${this._catName()} furata est.`);
                    }
                }
            }
        }

        // Myší spawn řeší DecaySystem.miceTick (skladová mechanika)

        if (typeof Game !== 'undefined' && Game.save) Game.save();
    },

    // Fuzzy popis myší populace (přesné číslo hra neukazuje)
    miceFuzzy: function () {
        const n = (GameState.mice && GameState.mice.count) || 0;
        const lang = this._lang();
        if (n <= 1) return lang === 'en' ? 'The cloister is quiet. No scurrying to be heard.' : 'V klášteře je ticho. Žádný šramot.';
        if (n <= 6) return lang === 'en' ? 'A faint scurrying in the walls at night...' : 'V noci je za zdmi slyšet slabý šramot...';
        if (n <= 15) return lang === 'en' ? 'Mice have been seen near the granary. The cellarius frowns.' : 'U sýpky byly vidět myši. Cellarius se mračí.';
        return lang === 'en' ? 'A mouse paradise! Droppings in the flour, holes in the sacks.' : 'Myší ráj! Trus v mouce, díry v pytlích.';
    },

    // ── Krmení ────────────────────────────────────────────────────────────
    feed: function (itemId) {
        if (!this.hasFelisTech() || !this.isAdopted()) return false;
        const entry = this.FEED_TABLE[itemId];
        if (!entry) return false;
        if ((GameState.inventory[itemId] || 0) < 1) return false;

        const c = this._ensureCatState();
        GameState.inventory[itemId] -= 1;
        c.satiety = Math.min(100, c.satiety + entry.satiety);
        c.affection = Math.min(100, c.affection + entry.affection);
        c.fedDay = new Date().toDateString();   // counts as care for the bond, see SubterraneumBridge

        const lang = this._lang();
        const iname = (typeof iName === 'function') ? iName(itemId) : itemId;
        const feedMsg = lang === 'en'
            ? `🐈‍⬛ ${this._catName()} devoured the ${iname} and purrs.`
            : `🐈‍⬛ ${this._catName()} zhltla: ${iname}. Spokojeně přede.`;
        if (typeof UI !== 'undefined' && UI.notify) {
            UI.notify(feedMsg);
            if (UI.notifyPanel) UI.notifyPanel(feedMsg, 'system');
        }

        this._react(this._seenActor(), 'meow');
        if (typeof Game !== 'undefined' && Game.save) Game.save();
        if (typeof PersonaSystem !== 'undefined' && PersonaSystem.rerenderIfOpen) PersonaSystem.rerenderIfOpen();
        return true;
    },

    // ── Titul dle přízně a úlovků ─────────────────────────────────────────
    getTitle: function () {
        const c = this._ensureCatState();
        const lang = this._lang();
        if (c.affection >= 80 && c.caught >= 50) return 'Custos Penarii';
        if (c.affection >= 60 || c.caught >= 25) return 'Felis Monastica';
        if (c.caught >= 5) return lang === 'en' ? 'Mouser' : 'Myšilov';
        return 'Felis Vagans';
    },

    // ── Vigor helper ──────────────────────────────────────────────────────
    // ── Warmth systém ─────────────────────────────────────────────────────
    warmthTick: function () {
        const c = this._ensureCatState ? this._ensureCatState() : (GameState.cat || {});
        if (typeof c.warmth !== 'number') { c.warmth = 50; }
        if (!c.location) c.location = 'garden';
        if (!GameState.cat) GameState.cat = c;

        const fireLit = GameState.flags && GameState.flags.fireplaceLit;

        // Warmth dynamika podle KDE kočka je (ne podle aktivního tabu)
        if (c.location === 'fire') {
            c.warmth = Math.min(100, c.warmth + 2);
        } else {
            c.warmth = Math.max(0, c.warmth - 1);
        }

        // Přehřátá u ohně → odejde do zahrady
        if (c.location === 'fire' && c.warmth >= 90) {
            c.location = 'garden';
            this._foculusLeave();
        }

        // Vychladlá v zahradě + hoří → přijde k ohni
        if (c.location === 'garden' && c.warmth <= 20 && fireLit) {
            c.location = 'fire';
            if (this.el) this.el.style.display = 'none';
        }

        // Pokud krb zhasl a kočka byla u ohně → vrátí se do zahrady
        if (c.location === 'fire' && !fireLit) {
            c.location = 'garden';
        }

        this.renderFoculusVisit();
        this._pulse();
        this.syncCatPill();
        // save-coalesce (7.12.2026): warmth changes every tick, so mark dirty instead of
        // writing the whole save once per second.
        if (typeof SaveManager !== 'undefined' && SaveManager.markDirty) SaveManager.markDirty();
    },

    // ── Cat Pill ──────────────────────────────────────────────────────────
    _warmthEmoji: function (warmth) {
        if (warmth >= 80) return '🔥';
        if (warmth >= 50) return '😺';
        if (warmth >= 25) return '🐱';
        return '🥶';
    },

    syncCatPill: function () {
        const pill = document.getElementById('cat-pill');
        if (!pill) return;
        const hasTech = GameState.researchedTechs && GameState.researchedTechs.includes('tech_cura_felium');
        if (!hasTech) { pill.style.display = 'none'; return; }
        pill.style.display = 'flex';

        const c = this._ensureCatState ? this._ensureCatState() : (GameState.cat || {});
        if (typeof c.warmth !== 'number') c.warmth = 50;
        const warmth = c.warmth;
        const emoji = this._warmthEmoji(warmth);
        const name = this._catName();

        const label = document.getElementById('cat-pill-label');
        const bar = document.getElementById('cat-pill-warmth-bar');
        const counsel = (typeof CatCounsel !== 'undefined' && CatCounsel.current()) ? ' ●' : '';   // dot = the cat has a hint
        if (label) label.textContent = (window.innerWidth <= 750 ? emoji : emoji + ' ' + name) + counsel;
        if (bar) bar.style.width = warmth + '%';
        const place = document.getElementById('cat-pill-place');   // open detail: keep the location live
        if (place) place.textContent = '📍 ' + this._placeLine();
    },

    _placeLine: function () {
        return t('felis.locationLine').replace('{place}', this.locationLabel());
    },

    renderCatPillDetail: function () {
        const panel = document.getElementById('pill-panel-body');
        if (!panel) return;
        const c = this._ensureCatState ? this._ensureCatState() : (GameState.cat || {});
        const lang = this._lang ? this._lang() : 'cs';
        const warmth = typeof c.warmth === 'number' ? c.warmth : 50;
        const warmthLabel = lang === 'en'
            ? ['Freezing', 'Cold', 'Comfortable', 'Warm', 'Very warm', 'Roasting']
            : ['Zmrzlá', 'Zima', 'Pohoda', 'Teplo', 'Velmi teplo', 'Úplně rozpálená'];
        const wi = Math.min(5, Math.floor(warmth / 20));
        const counselHtml = (typeof CatCounsel !== 'undefined') ? CatCounsel.renderBlock() : '';
        panel.innerHTML = (counselHtml ? `<div id="cat-counsel-pill">${counselHtml}</div>` : '') + `
            <div style="font-weight:bold; margin-bottom:2px;">🐈 ${this._catName()}</div>
            <div id="cat-pill-place" style="font-size:0.78rem; opacity:0.75; margin-bottom:6px;">📍 ${this._placeLine()}</div>
            <div style="font-size:0.8rem; margin-bottom:4px;">
                ${lang === 'en' ? 'Warmth' : 'Teplo'}: ${this._warmthEmoji(warmth)} ${warmthLabel[wi]} (${warmth}/100)
            </div>
            <div style="height:5px; background:rgba(0,0,0,0.15); border-radius:3px; margin-bottom:8px;">
                <div style="height:100%; width:${warmth}%; background:${warmth >= 80 ? '#ef4444' : warmth >= 40 ? '#ffbd40' : '#60a5fa'}; border-radius:3px; transition:width 0.5s;"></div>
            </div>
            <div style="font-size:0.78rem; opacity:0.75;">
                ${lang === 'en' ? 'Affection' : 'Přízeň'}: ${'❤️'.repeat(Math.round((c.affection || 0) / 20))} (${c.affection || 0}/100)<br>
                ${lang === 'en' ? 'Mice caught' : 'Myší chyceno'}: ${c.caught || 0}
            </div>
        `;
    },

    _addVigor: function (n) {
        try {
            if (typeof VigorSystem === 'undefined') return;
            GameState.satiety = Math.min(VigorSystem.MAX_SATIETY, (GameState.satiety || 0) + n);
            VigorSystem.renderMiniDisplay();
        } catch (e) { /* no-op */ }
    },

    // ── Návštěva u ohně (Ohniště/Foculus) ──────────────────────────────────
    // Nezávislé na zahradním roamingu — samostatný actor se stejným behaviour
    // enginem. Element žije v #cat-lane-top, viditelný jen když je krb hořící
    // a kočka je u ohně.
    _foculusLeave: function () {
        const a = this._actor('hearth');
        if (a.locked) return;
        if (GameState.cat) GameState.cat.warmth = 60;
        const el = document.getElementById('cat-by-fire');
        const lane = document.getElementById('cat-lane-top');
        if (!el || !lane) return;
        a.locked = true;
        this._clearAct(a);
        a.facingLeft = false;
        this._setState(a, 'walk');
        const laneWidth = Math.min(lane.clientWidth || 300, 300);
        el.style.transition = 'left 2600ms linear';
        el.style.left = (laneWidth + 20) + 'px';
        setTimeout(() => {
            a.locked = false;
            el.style.display = 'none';
            this._clearAct(a);
            this._stopFrames(a);
            if (!this._initialized) this.init();
            this.show();
        }, 2700);
    },

    renderFoculusVisit: function () {
        const lane = document.getElementById('cat-lane-top');
        let el = document.getElementById('cat-by-fire');
        const a = this._actor('hearth');
        const catLoc = (GameState.cat && GameState.cat.location) || 'garden';

        if (!lane || !GameState.flags || !GameState.flags.fireplaceLit || a.locked || catLoc !== 'fire') {
            if (a.locked) return;   // walking out of the lane, _foculusLeave finishes it
            if (el) el.style.display = 'none';
            this._clearAct(a);
            this._stopFrames(a);
            return;
        }

        let fresh = false;
        if (!el) {
            el = document.createElement('div');
            el.id = 'cat-by-fire';
            el.title = this._catName();
            el.style.cssText = `
                position: absolute;
                left: ${a.x}px;
                background-repeat: no-repeat;
                image-rendering: pixelated;
                z-index: 10;
                pointer-events: none;
            `;
            lane.appendChild(el);
        }
        if (a.el !== el) {
            this._mountEl(a, el, () => this._onCatClick('hearth'));
            fresh = true;
        }
        if (el.style.display === 'none') fresh = true;
        this._applyScale(a);
        if (fresh) {
            // (re)appears: back inside the lane, lying down
            const maxX = Math.max(10, Math.min(lane.clientWidth || 300, 300) - this.FRAME_SIZE * a.scale - 10);
            a.x = this._clamp(a.x, 10, maxX);
            el.style.transition = 'none';
            el.style.left = a.x + 'px';
            el.style.display = 'block';
            a.last = null;
            this._perform(a, 'laying', this.stageDef());
        } else if (!a.actTimer && !a.onceDone) {
            this._decide(a);
        } else if (!a.frameTimer) {
            this._startFrames(a);
        }
    },
});
// Myší spawn/mortalita/pastičky řeší výhradně DecaySystem.miceTick()
// (25.7.2026 sprint — smazána duplicitní/nikdy neproběhlá verze zde,
// co blokovala DecaySystem přes sdílený GameState.mice.lastTick gate).