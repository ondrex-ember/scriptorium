// ═══ IntroTales — title screen: records that write themselves, one after another ═══
// What is told in the monastery, around it and far away. Read-only: the player's chronicle,
// the Chronicon snapshot and a copy of the gossip state; nothing in the save changes.
const IntroTales = {
    NARROW: '(max-width: 680px) and (orientation: portrait)',
    MAX_OWN: 8,            // newest entries of the player's chronicle
    MAX_GOSSIP: 6,
    LEAD_MS: 7000,         // narrow phones: the lead text is read first, then the records take its place
    LETTER_MS: 42,
    SOURCES: ['local_events', 'distant_events', 'monastery_internal', 'engine', 'gm'],
    _on: false,
    _lang: null,
    _queue: [],
    _snap: null,           // own copy of the Chronicon (a new player has none loaded before entering)
    _snapSeen: null,       // the snapshot the queue was built from
    _fetching: false,
    _slots: [],            // places where a record may appear
    _cards: [],            // the record now in each place
    _slot: 0,
    _order: 0,
    _timer: null,
    _step: null,           // what the timer will do, kept while the tab is hidden
    _delay: 0,
    _size: null,
    _listening: false,

    // Called by IntroScreen.render(): starts the records, or writes them again in another language.
    render: function () {
        const lang = GameState.settings.language || 'cs';
        if (!this._on) {
            this._on = true;
            this._lang = lang;
            this._listen();
            this._loadFeed();
            this._layout();
            this._wait(() => this._next(), this._inline() ? this.LEAD_MS : 1200);
        } else if (lang !== this._lang) {
            this._lang = lang;
            this._restart();
        }
    },

    stop: function () {
        this._on = false;
        clearTimeout(this._timer);
        this._timer = null;
        this._step = null;
        this._clear();
        this._queue = [];
    },

    _listen: function () {
        if (this._listening) return;
        this._listening = true;
        document.addEventListener('visibilitychange', () => {
            clearTimeout(this._timer);
            if (!document.hidden && this._on && this._step) this._timer = setTimeout(this._step, this._delay);
        });
        let resizing = null;
        window.addEventListener('resize', () => {
            clearTimeout(resizing);
            resizing = setTimeout(() => {
                // A phone's address bar coming and going is not a reason to start over.
                if (this._on && (window.innerWidth !== this._size.w || Math.abs(window.innerHeight - this._size.h) > 110)) this._restart();
            }, 300);
        });
    },

    // One timer for everything, so that there is never more than one thing being written.
    _wait: function (step, ms) {
        clearTimeout(this._timer);
        this._step = step;
        this._delay = ms;
        this._timer = document.hidden ? null : setTimeout(step, ms);
    },

    _calm: function () { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; },

    _inline: function () { return !!(this._slots[0] && this._slots[0].inline); },

    _clear: function () {
        this._cards.forEach(card => card && card.el.remove());
        this._cards = [];
        this._slot = 0;
        const lead = document.querySelector('#intro-screen .intro-lead');
        if (lead) { lead.classList.remove('telling'); lead.style.height = ''; }
    },

    // Another language or another window size: the records on show are written again, newest first.
    _restart: function () {
        const shown = this._cards.filter(Boolean).sort((a, b) => b.order - a.order).map(card => card.tale);
        this._clear();
        this._queue = shown.concat(this._queue.filter(tale => shown.indexOf(tale) === -1));
        this._layout();
        this._wait(() => this._next(), shown.length || !this._inline() ? 300 : this.LEAD_MS);
    },

    // ── where the records appear ──
    _layout: function () {
        const screen = document.getElementById('intro-screen');
        const layer = document.getElementById('intro-tales');
        const line = document.getElementById('intro-tale-line');
        const lead = screen.querySelector('.intro-lead');
        this._size = { w: window.innerWidth, h: window.innerHeight };
        lead.style.height = '';
        const beside = window.matchMedia(this.NARROW).matches ? null : this._beside(screen);
        screen.classList.toggle('tales-inline', !beside);
        if (beside) {
            this._slots = beside.map(slot => Object.assign({ parent: layer }, slot));
        } else {
            // The place of the lead text gets a fixed height, so that nothing around it moves.
            const text = lead.querySelector('.intro-text');
            const lines = window.innerHeight >= 780 ? 5 : window.innerHeight >= 640 ? 4 : 3;
            const height = Math.ceil(Math.max(text.offsetHeight, 16 + lines * parseFloat(getComputedStyle(text).lineHeight)));
            lead.style.height = height + 'px';
            this._slots = [{ parent: line, maxH: height, inline: true }];
        }
        this._cards = this._slots.map(() => null);
        this._slot = 0;
    },

    // Free room right of the title column. The middle of the right side stays clear for the cross.
    // Screens larger than a phone also keep free the left 37 % of the width and the top right
    // corner (right quarter, upper 30 % of the height).
    _beside: function (screen) {
        const rect = selector => screen.querySelector(selector).getBoundingClientRect();
        const large = window.matchMedia('(min-width: 681px) and (min-height: 521px)').matches;
        const left = Math.max(rect('.intro-lockup').right + 20, large ? window.innerWidth * .37 : 0);
        const right = rect('.intro-header').right;
        const top = rect('.intro-header').bottom + 14;
        const bottom = rect('.intro-footer').top - 14;
        const w = right - left, h = bottom - top, fromBottom = window.innerHeight - bottom;
        if (w < 220 || h < 130) return null;
        if (large) {
            const two = w >= 580, vh = window.innerHeight;
            const width = Math.min(350, two ? (w - 40) / 2 : w);
            const x = right - width;
            // On the right: under the corner and above the window with the cross, then below its candles.
            const under = Math.max(top, vh * .3), low = bottom - vh * .67;
            const slots = [{ x: x, width: width, top: under, maxH: Math.max(105, vh * .45 - under), tilt: 1 }];
            if (two) slots.unshift({ x: left, width: width, top: top + h * .1, maxH: h * .44, tilt: -1.2 });
            if (low >= 105) slots.push({ x: x, width: width, bottom: fromBottom, maxH: low, tilt: -.5 });
            return slots;
        }
        const width = Math.min(350, w);
        if (h >= 360) {
            return [
                { x: left, width: width, top: top + h * .04, maxH: h * .45, tilt: -1 },
                { x: right - width, width: width, bottom: fromBottom, maxH: h * .45, tilt: .8 },
            ];
        }
        return [{ x: left, width: width, top: top, maxH: h, tilt: -.6 }];
    },

    // ── what is told ──
    _loadFeed: function () {
        if (typeof ChroniconSystem === 'undefined' || this._snapshot() || this._fetching) return;
        this._fetching = true;
        fetch(ChroniconSystem.URL)
            .then(r => (r.ok ? r.json() : null))
            .then(snap => { this._snap = snap; })
            .catch(() => { })   // offline: the monastery's own records are enough
            .then(() => { this._fetching = false; });
    },

    _snapshot: function () {
        return (typeof ChroniconSystem !== 'undefined' && ChroniconSystem._snap) || this._snap;
    },

    // Records are plain text: no markup and no leading pictogram.
    _plain: function (text) {
        if (!text) return '';
        const bare = new DOMParser().parseFromString(String(text), 'text/html').body.textContent;
        return bare.replace(/\s+/g, ' ').replace(/^[\p{Extended_Pictographic}\uFE0F\u200D ]+/u, '').trim();
    },

    _tale: function (cs, en, rubric) {
        return { cs: this._plain(cs), en: this._plain(en), rubric: rubric };
    },

    _collect: function () {
        const own = (GameState.kronika || []).slice(-this.MAX_OWN).reverse()
            .map(e => this._tale(e.cs, e.en, () => t('intro.tales.own')));

        const snap = this._snapSeen = this._snapshot();
        const seen = new Set();
        const news = !snap ? [] : [].concat(snap.chronicle_local || [], snap.chronicle_distant || [], snap.chronicle || [])
            .filter(e => {
                const key = e.text_cs || e.text;
                if (!key || seen.has(key)) return false;
                seen.add(key);
                return true;
            })
            .map(e => this._tale(e.text_cs || e.text, e.text_en, () => {
                const source = this.SOURCES.indexOf(e.source) === -1 ? 'engine' : e.source;
                const season = this._lang === 'en' ? e.season_en : e.season;
                const when = season && e.year ? ' · ' + season + ' ' + t('intro.tales.year').replace('{year}', e.year) : '';
                return t('kronika.chroniconSrc.' + source) + when;
            }));
        for (let i = news.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const swap = news[i]; news[i] = news[j]; news[j] = swap;
        }

        // By turns: the monastery's own, the world's, the hearth's, the world's.
        const turns = [own, news, this._gossip(), news];
        const queue = [];
        while (turns.some(list => list.length)) turns.forEach(list => { if (list.length) queue.push(list.shift()); });
        return queue;
    },

    // Rumours composed on a copy of the gossip state: what the hearth has yet to tell stays untold.
    _gossip: function () {
        const tales = [];
        try {
            const state = JSON.parse(JSON.stringify(GameState.gossip || GossipMill._newState()));
            const context = GossipMill._context();
            for (let i = 0; i < this.MAX_GOSSIP; i++) {
                const rumour = GossipMill.compose(GossipTemplatesDB, context, state, Date.now(), Math.random);
                if (!rumour) break;
                tales.push(this._tale(rumour.text_cs, rumour.text_en, () => t('intro.tales.hearsay')));
            }
        } catch (e) { console.warn('[IntroTales]', e); }
        return tales;
    },

    _take: function () {
        const lang = this._lang;
        const onShow = this._cards.filter(Boolean).map(card => card.tale[lang]);
        const fits = tale => tale[lang] && onShow.indexOf(tale[lang]) === -1;
        if (this._snapshot() !== this._snapSeen || !this._queue.some(fits)) this._queue = this._collect();
        const i = this._queue.findIndex(fits);
        return i === -1 ? null : this._queue.splice(i, 1)[0];
    },

    // ── writing ──
    _next: function () {
        if (!this._on) return;
        const tale = this._take();
        if (!tale) { this._wait(() => this._next(), 5000); return; }
        const i = this._slot;
        this._slot = (i + 1) % this._slots.length;
        const old = this._cards[i];
        if (!old) { this._place(i, tale); return; }
        old.el.classList.add('gone');
        this._wait(() => {
            old.el.remove();
            this._cards[i] = null;
            this._place(i, tale);
        }, this._calm() ? 200 : 900);
    },

    _place: function (i, tale) {
        const slot = this._slots[i];
        const el = document.createElement('article');
        el.className = 'intro-tale';
        if (!slot.inline) {
            el.style.left = slot.x + 'px';
            el.style.width = slot.width + 'px';
            if (slot.bottom !== undefined) el.style.bottom = slot.bottom + 'px';
            else el.style.top = slot.top + 'px';
            el.style.setProperty('--tilt', slot.tilt + 'deg');
        }
        const rubric = document.createElement('span');
        rubric.className = 'tale-rubric';
        rubric.textContent = tale.rubric();
        const body = document.createElement('p');
        body.className = 'tale-body';
        el.append(rubric, body);
        slot.parent.appendChild(el);

        const quoted = this._lang === 'en' ? '“' + tale.en + '”' : '„' + tale.cs + '“';
        const leaves = this._leaves(el, body, quoted, slot.maxH);
        this._cards.forEach(card => card && card.el.classList.add('past'));
        this._cards[i] = { el: el, tale: tale, order: ++this._order };
        if (slot.inline) document.querySelector('#intro-screen .intro-lead').classList.add('telling');
        this._ink(body, leaves[0]);
        void el.offsetWidth;   // lets the record surface from the blur
        el.classList.add('emerged');
        this._wait(() => this._write(body, leaves, 0), this._calm() ? 0 : 700);
    },

    // A long record is cut into leaves that fit its place, after a sentence where possible.
    _leaves: function (el, body, text, maxH) {
        const words = text.split(' ');
        const leaves = [];
        let from = 0;
        while (from < words.length) {
            const lead = from ? '… ' : '';
            let to = from + 1;
            while (to < words.length) {
                this._ink(body, lead + words.slice(from, to + 1).join(' ') + ' …');
                if (el.offsetHeight > maxH) break;
                to++;
            }
            if (to < words.length) {
                for (let k = to; k > from + (to - from) / 2; k--) {
                    if (/[.!?;]$/.test(words[k - 1])) { to = k; break; }
                }
            }
            const more = to < words.length && !/[.!?]$/.test(words[to - 1]) ? ' …' : '';
            leaves.push(lead + words.slice(from, to).join(' ') + more);
            from = to;
        }
        return leaves;
    },

    // Lays the whole leaf down unseen, so lines do not move while it is written. Returns its letters.
    _ink: function (body, text) {
        const letters = [];
        body.replaceChildren();
        text.split(' ').forEach((word, i) => {
            if (i) body.append(' ');
            const box = document.createElement('span');
            box.className = 'w';
            Array.from(word).forEach(ch => {
                const letter = document.createElement('span');
                letter.textContent = ch;
                box.appendChild(letter);
                letters.push(letter);
            });
            body.appendChild(box);
        });
        return letters;
    },

    _write: function (body, leaves, page) {
        const letters = this._ink(body, leaves[page]);
        const calm = this._calm();
        const done = () => {
            // Time to finish reading. A record beside the column stays on after the next one begins.
            const stays = !this._inline() && page + 1 === leaves.length;
            const hold = calm ? 2600 + leaves[page].length * 55 : stays ? 2200 + leaves[page].length * 6 : 2600 + leaves[page].length * 18;
            if (page + 1 < leaves.length) this._wait(() => this._write(body, leaves, page + 1), hold);
            else this._wait(() => this._next(), hold);
        };
        if (calm) {
            letters.forEach(letter => { letter.className = 'ink'; });
            done();
            return;
        }
        let k = 0;
        const stroke = () => {
            if (k) letters[k - 1].classList.remove('tip');
            if (k === letters.length) { done(); return; }
            const letter = letters[k++];
            letter.className = 'ink tip';
            const ch = letter.textContent;
            const pause = /[.!?]/.test(ch) ? 420 : /[,;:–—]/.test(ch) ? 200 : letter.nextSibling ? 0 : 40;
            this._wait(stroke, this.LETTER_MS + Math.random() * 24 + pause);
        };
        stroke();
    }
};
