// SCRIPTORIUM — Illuminated Bibliotheca / Studovna v1.2
// Presentation only; original unlock/build, guest expiry, and history logic retained.
const StudovnaSystem = {
    isUnlocked: function() {
        return !!(GameState.researchedTechs && GameState.researchedTechs.includes('tech_studovna'));
    },
    isBuilt: function() {
        return !!(GameState.storage && GameState.storage.knihovna_grade_i && GameState.storage.knihovna_grade_i.built);
    },
    _clearExpiredGuest: function() {
        const g = GameState.studovnaGuest;
        if (g && g.until && Date.now() >= g.until) {
            GameState.studovnaGuest = null;
            if (typeof Game !== 'undefined' && Game.save) Game.save();
        }
    },
    _text: function(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    },
    _art: function(name, cls = '') {
        return `<img class="s12-art ${cls}" src="/ui/illuminated/library/study/${name}.webp" alt="" decoding="async">`;
    },
    _gate: function(art, title, description) {
        return `<div class="s12-gate">${this._art(art)}<div class="s12-gate-copy"><h3>${this._text(title)}</h3><p>${this._text(description)}</p></div></div>`;
    },
    _slot: function(art, role, name, status, occupied, portrait = '') {
        return `<div class="s12-slot ${occupied ? 's12-occupied' : 's12-vacant'}">
            ${this._art(art, 's12-mobile-art')}
            <div class="s12-plaque">
                ${portrait ? this._art(portrait, 's12-portrait') : ''}
                <div class="s12-plaque-text">
                    ${name !== role ? `<div class="s12-role">${this._text(role)}</div>` : ''}
                    <h4>${this._text(name)}</h4>
                    <div class="s12-status"><span aria-hidden="true" class="s12-diamond"></span>${this._text(status)}</div>
                </div>
            </div>
        </div>`;
    },
    _reader: function(v, lang) {
        const d = new Date(v.date);
        const monthLat = (typeof CalendarSystem !== 'undefined') ? CalendarSystem.MONTHS_LAT[d.getMonth()] : '';
        const book = v.bookId ? LibraryHelpers.bookTitle(v.bookId, lang) : v.bookTitle;
        return `<li><strong>${this._text(LibraryHelpers.storedName(v, 'name', lang))}</strong><em>${this._text(book)}</em><span class="s12-date">(${this._text(monthLat)} ${d.getDate()})</span></li>`;
    },
    render: function() {
        const el = document.getElementById('library-studovna-content');
        if (!el) return;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const en = lang === 'en';
        const title = en ? 'Study Room' : 'Studovna';
        if (!this.isUnlocked()) {
            el.innerHTML = `<div class="s12-room">${this._gate('locked', title, en ? 'The study room has not yet been built.' : 'Studovna zatím nestojí.')}</div>`;
            return;
        }
        if (!this.isBuilt()) {
            el.innerHTML = `<div class="s12-room">${this._gate('construction', title, en ? 'The study room has been discovered but not yet built. Build it in Cellarium → Buildings.' : 'Studovna byla objevena, ale ještě nebyla postavena. Postav ji v Cellarium → Budovy.')}</div>`;
            return;
        }
        this._clearExpiredGuest();
        const lector = ((GameState.dormitorium && GameState.dormitorium.brothers) || []).find(b => b.assignedTab === 'studovna');
        const guest = GameState.studovnaGuest;
        let guestSub = en ? 'vacant' : 'volné';
        if (guest) {
            const hoursLeft = Math.max(0, Math.ceil((guest.until - Date.now()) / 3600000));
            guestSub = en ? `${hoursLeft}h remaining` : `zbývá ${hoursLeft}h`;
        }
        let h = `<div class="s12-room"><div class="s12-heading"><h3>${title}</h3><p>${en
            ? 'A quiet room by the library, kept for reading — by brothers, by you, and now and then by a guest from outside the walls.'
            : 'Tichá místnost při knihovně, vyhrazená ke čtení — bratry, tebou, a čas od času i hostem zvenčí kláštera.'}</p></div>`;
        h += `<div class="s12-scene">${this._art('room-v12','s12-wide-art')}<div class="s12-slots">
            ${this._slot('player-v12', en ? 'You' : 'Ty', en ? 'You' : 'Ty', en ? 'always at your desk' : 'vždy u svého pultu', true)}
            ${this._slot(lector ? 'lector-reading' : 'lector-vacant-v12', 'Lector', lector ? lector.name : 'Lector', lector ? (en ? 'reading' : 'čte') : (en ? 'vacant' : 'volné'), !!lector, lector ? 'lector-portrait' : '')}
            ${this._slot(guest ? 'guest-reading' : 'guest-vacant-v12', en ? 'Guest' : 'Host', guest ? LibraryHelpers.storedName(guest, 'name', lang) : (en ? 'Guest' : 'Host'), guestSub, !!guest, guest ? 'guest-portrait' : '')}
        </div></div>`;
        const visitors = (GameState.library && GameState.library.studovnaVisitors) || [];
        const recent = visitors.slice(-5).reverse();
        // Real HTML entries, in chronological display order across the two facing pages.
        const left = recent.slice(0, Math.ceil(recent.length / 2));
        const right = recent.slice(left.length);
        h += `<div class="s12-register"><div class="s12-book"><div class="s12-page s12-page-left"><h4>${en ? 'Readers’ register' : 'Registr čtenářů'}</h4><div class="s12-book-sub">${en ? 'Recent readers' : 'Nedávní návštěvníci'}</div>`;
        if (left.length) h += `<ul class="s12-readers">${left.map(v => this._reader(v,lang)).join('')}</ul>`;
        else h += `<p class="s12-empty">${en ? 'No readers recorded yet.' : 'Zatím žádní zaznamenaní čtenáři.'}</p>`;
        h += `</div><div class="s12-page s12-page-right">${right.length ? `<ul class="s12-readers">${right.map(v => this._reader(v,lang)).join('')}</ul>` : '<span class="s12-page-flourish" aria-hidden="true">❦</span>'}</div></div></div></div>`;
        el.innerHTML = h;
    },
};
