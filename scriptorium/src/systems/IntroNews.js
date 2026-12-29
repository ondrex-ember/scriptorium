// ═══ IntroNews — title screen: what is new in this version and what happened since the last visit ═══
// Both come from what the game already keeps: the release notes in the help window and the
// messages of the monastery. Reading them here does not mark anything as read.
const IntroNews = {
    MAX_MESSAGES: 8,
    _visit: null,       // { since, ms }: the previous visit and how long the player was away
    _kind: null,        // 'away' | 'release' while the sheet is open
    _timer: null,

    mount: function (visit) {
        this._visit = visit;
        this.close();
        clearInterval(this._timer);
        // The game catches up after loading, so messages can still arrive while the screen is up.
        this._timer = setInterval(() => this.render(), 2000);
    },

    stop: function () {
        clearInterval(this._timer);
        this._timer = null;
        this._kind = null;
        const sheet = document.getElementById('intro-sheet');
        if (sheet) sheet.hidden = true;
    },

    _messages: function () {
        const since = this._visit ? this._visit.since : 0;
        if (!since) return [];
        return (GameState.notifications || []).filter(n => n.time > since).sort((a, b) => b.time - a.time);
    },

    // The first release block of the help window is the one source of the version notes.
    _release: function () {
        return document.querySelector('#about-modal .release-block');
    },

    _version: function () {
        const block = this._release();
        const heading = block && block.querySelector('strong');
        const match = heading && heading.textContent.match(/v(\d+(\.\d+)*)/);
        return match ? match[1] : '';
    },

    // The two buttons above "Enter the game".
    render: function () {
        const row = document.getElementById('intro-news');
        if (!row || !IntroScreen._open) return;
        row.hidden = !!GameState.flags.firstVisit;   // a new player has nothing to catch up on
        const away = document.getElementById('intro-news-away');
        const release = document.getElementById('intro-news-release');
        const count = this._messages().length;
        away.hidden = !(this._visit && this._visit.since);
        away.textContent = '🕰️ ' + t('intro.news.away') + (count ? ' · ' + count : '');
        release.textContent = '📓 ' + t('intro.news.release') + ' ' + this._version();
    },

    open: function (kind) {
        const sheet = document.getElementById('intro-sheet');
        const body = document.getElementById('intro-sheet-body');
        if (!sheet || !body) return;
        this._kind = kind;
        document.getElementById('intro-sheet-title').textContent = t(kind === 'away' ? 'intro.news.awayTitle' : 'intro.news.releaseTitle');
        body.replaceChildren();
        if (kind === 'away') this._fillAway(body);
        else this._fillRelease(body);
        const close = document.getElementById('intro-sheet-close');
        close.setAttribute('aria-label', t('intro.news.close'));
        sheet.hidden = false;
        body.scrollTop = 0;
        close.focus({ preventScroll: true });
    },

    close: function () {
        const sheet = document.getElementById('intro-sheet');
        const kind = this._kind;
        this._kind = null;
        if (sheet) sheet.hidden = true;
        if (!kind) return;
        const button = document.getElementById('intro-news-' + kind);
        if (button) button.focus({ preventScroll: true });
    },

    _add: function (parent, tag, text, className) {
        const el = document.createElement(tag);
        el.textContent = text;
        if (className) el.className = className;
        parent.appendChild(el);
        return el;
    },

    _awayText: function () {
        const ms = this._visit ? this._visit.ms : 0;
        const days = Math.floor(ms / 86400000);
        const hours = Math.floor(ms / 3600000);
        if (!hours) return t('intro.away.moment');
        const n = days || hours;
        const unit = days ? ['day', 'daysFew', 'daysMany'] : ['hour', 'hoursFew', 'hoursMany'];
        return t('intro.away.' + unit[n === 1 ? 0 : n < 5 ? 1 : 2]).replace('{n}', n);
    },

    _fillAway: function (body) {
        this._add(body, 'p', this._awayText());
        if (GameState.flags.fireoutDue && !GameState.flags.fireplaceLit) this._add(body, 'p', t('intro.away.hearth'));
        const pending = (GameState.pendingDecisionEvents || []).length;
        if (pending) this._add(body, 'p', t('intro.away.pending').replace('{n}', pending));

        const messages = this._messages();
        if (!messages.length) {
            this._add(body, 'p', t('intro.away.none'), 'intro-sheet-muted');
            return;
        }
        this._add(body, 'h3', t('intro.away.messages'));
        const list = this._add(body, 'ul', '', 'intro-sheet-messages');
        messages.slice(0, this.MAX_MESSAGES).forEach(n => {
            // Messages may carry markup; only their text is shown here.
            let text = new DOMParser().parseFromString(n.msg, 'text/html').body.textContent.trim();
            if (!/^\p{Extended_Pictographic}/u.test(text)) text = NotificationSystem._catIcon(n.category) + ' ' + text;
            const item = this._add(list, 'li', '');
            this._add(item, 'span', text + (n.count > 1 ? ' (' + n.count + ')' : ''), 'intro-msg-text');
            this._add(item, 'span', NotificationSystem._relTime(n.time), 'intro-msg-time');
        });
        const rest = messages.length - this.MAX_MESSAGES;
        if (rest > 0) this._add(body, 'p', t('intro.away.more').replace('{n}', rest), 'intro-sheet-muted');
    },

    _fillRelease: function (body) {
        const source = this._release();
        if (source) {
            const notes = source.cloneNode(true);
            notes.removeAttribute('class');
            notes.removeAttribute('style');
            notes.querySelectorAll('[data-i18n]').forEach(el => { el.innerHTML = t(el.getAttribute('data-i18n')); });
            body.appendChild(notes);
        }
        const more = this._add(body, 'a', t('about.fullChangelog'));
        more.href = '/about.html';
        more.target = '_blank';
    }
};
