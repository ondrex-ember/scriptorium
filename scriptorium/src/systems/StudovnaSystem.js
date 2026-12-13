// SCRIPTORIUM — Illuminated Bibliotheca / Study Room, phase 2.
// Presentation replacement for StudovnaSystem.js (main: ac0c76b4e448a838a4ccd0353a0cd0cdfb363a5a).
// Occupancy, guest expiry, unlock/build gates and visitor history unchanged.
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
    // Values rendered as text, never as markup. Artwork is decorative.
    _text: function(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    },
    _art: function(name, cls = '') {
        return `<img class="study-art ${cls}" src="/ui/illuminated/library/study/${name}.webp" alt="" decoding="async" width="508" height="380">`;
    },
    _gate: function(art, title, description) {
        return `<section class="study-gate">${this._art(art)}<div class="study-gate-copy"><h3>${this._text(title)}</h3><p>${this._text(description)}</p></div></section>`;
    },
    _slot: function(art, role, name, status, occupied, showRole = false) {
        return `<article class="study-slot ${occupied ? 'is-occupied' : 'is-vacant'}">
            <div class="study-slot-image">${this._art(art)}</div>
            <div class="study-slot-copy">
                ${showRole ? `<div class="study-slot-role">${this._text(role)}</div>` : ''}
                <h4>${this._text(name)}</h4>
                <div class="study-slot-status"><span class="study-status-mark" aria-hidden="true"></span>${this._text(status)}</div>
            </div>
        </article>`;
    },
    render: function() {
        const el = document.getElementById('library-studovna-content');
        if (!el) return;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const en = lang === 'en';
        const title = en ? 'Study Room' : 'Studovna';
        if (!this.isUnlocked()) {
            el.innerHTML = `<div class="study-room">${this._gate('locked', title, en ? 'The study room has not yet been built.' : 'Studovna zatím nestojí.')}</div>`;
            return;
        }
        if (!this.isBuilt()) {
            el.innerHTML = `<div class="study-room">${this._gate('construction', title, en ? 'The study room has been discovered but not yet built. Build it in Cellarium → Buildings.' : 'Studovna byla objevena, ale ještě nebyla postavena. Postav ji v Cellarium → Budovy.')}</div>`;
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
        let h = `<div class="study-room"><header class="study-heading"><h3>${title}</h3><p>${en
            ? 'A quiet room by the library, kept for reading — by brothers, by you, and now and then by a guest from outside the walls.'
            : 'Tichá místnost při knihovně, vyhrazená ke čtení — bratry, tebou, a čas od času i hostem zvenčí kláštera.'}</p></header>`;
        h += `<div class="study-slots">
            ${this._slot('player', en ? 'You' : 'Ty', en ? 'You' : 'Ty', en ? 'always at your desk' : 'vždy u svého pultu', true)}
            ${this._slot(lector ? 'lector-reading' : 'lector-vacant', 'Lector', lector ? lector.name : 'Lector', lector ? (en ? 'reading' : 'čte') : (en ? 'vacant' : 'volné'), !!lector, !!lector)}
            ${this._slot(guest ? 'guest-reading' : 'guest-vacant', en ? 'Guest' : 'Host', guest ? LibraryHelpers.storedName(guest, 'name', lang) : (en ? 'Guest' : 'Host'), guestSub, !!guest, !!guest)}
        </div>`;
        // Register remains read-only, five latest entries, newest first.
        const visitors = (GameState.library && GameState.library.studovnaVisitors) || [];
        const recent = visitors.slice(-5).reverse();
        h += `<section class="study-register"><div class="study-register-art">${this._art('register')}</div><div class="study-register-copy"><h4>${en ? 'Recent readers' : 'Nedávní návštěvníci'}</h4>`;
        if (recent.length) {
            h += '<ul class="study-readers">';
            recent.forEach(v => {
                const d = new Date(v.date);
                const monthLat = (typeof CalendarSystem !== 'undefined') ? CalendarSystem.MONTHS_LAT[d.getMonth()] : '';
                const book = v.bookId ? LibraryHelpers.bookTitle(v.bookId, lang) : v.bookTitle;
                h += `<li><div class="study-reader-name">${this._text(LibraryHelpers.storedName(v, 'name', lang))}</div><em>${this._text(book)}</em><span class="study-reader-date">(${this._text(monthLat)} ${d.getDate()})</span></li>`;
            });
            h += '</ul>';
        } else {
            h += `<p class="study-register-empty">${en ? 'No readers recorded yet.' : 'Zatím žádní zaznamenaní čtenáři.'}</p>`;
        }
        h += '</div></section></div>';
        el.innerHTML = h;
    },
};
