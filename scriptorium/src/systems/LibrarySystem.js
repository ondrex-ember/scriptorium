// ─────────────────────────────────────────────────────────────
// LibrarySystem — Library screen rendering (Books tab, book modal,
// Loans tab with the lending-window SVG scene).
// Extracted verbatim from core/ui.js (pure move, no behaviour change).
// UI keeps one-line delegates (UI.renderLibrary, UI.renderVypujckyTab,
// UI.showBookModal, UI.filterLibrary, UI.toggleLibraryCategory), so all
// existing callers and inline onclick handlers keep working.
// Game logic lives in LibraryHelpers (data/library-helpers.js),
// data in LibraryDB (data/library.js). Studovna: StudovnaSystem.js.
// ─────────────────────────────────────────────────────────────

const LibrarySystem = {

    // Filtr Knihovny (tech_bibliotheca_catalogus) — přegeneruje celý blok,
    // aktivní tlačítko se spočítá znovu z LibrarySystem.currentLibraryFilter, žádná
    // ruční manipulace tříd netřeba (na rozdíl od filterCrafting výše).
    filterLibrary: function (key) {
        this.currentLibraryFilter = key;
        this.renderLibrary();
    },
    // Sbalovací kategorie v Knihovně — stejný vzor jako toggleInventoryCategory.
    toggleLibraryCategory: function (cat) {
        if (!GameState.uiPrefs) GameState.uiPrefs = {};
        if (!GameState.uiPrefs.libCollapsed) GameState.uiPrefs.libCollapsed = {};
        const collapsed = !GameState.uiPrefs.libCollapsed[cat];
        GameState.uiPrefs.libCollapsed[cat] = collapsed;
        const body = document.getElementById('lib-cat-body-' + cat);
        if (body) body.style.display = collapsed ? 'none' : '';
        const chevron = document.getElementById('lib-cat-chevron-' + cat);
        if (chevron) chevron.style.transform = collapsed ? 'rotate(0deg)' : 'rotate(90deg)';
        if (typeof Game !== 'undefined' && Game.save) Game.save();
    },
    renderLibrary: function () {
        const el = document.getElementById('library-books-content');
        const lang = (GameState.settings && GameState.settings.language) || 'cs';

        // Check unlocks
        if (typeof LibraryHelpers !== 'undefined') {
            LibraryHelpers.checkLibraryUnlocks();
        }

        const unlocked = GameState.library ? GameState.library.unlockedBooks.length : 0;
        const total = typeof LibraryDB !== 'undefined' ? LibraryDB.books.length : 0;
        const read = GameState.library ? GameState.library.readBooks.length : 0;

        // Skryté knihy (easter eggy z EasterEggsDB.achievements, unlockDay:0)
        // nejdou odemknout časem — zobrazit vysvětlení, dokud hráč nemá vše.
        let hiddenBookHints = '';
        if (unlocked < total) {
            const hasFaust = GameState.achievements && GameState.achievements.unlocked && GameState.achievements.unlocked.includes('faust_pact');
            const hasCodexGigas = GameState.achievements && GameState.achievements.unlocked && GameState.achievements.unlocked.includes('codex_gigas_summon');
            const hints = [];
            if (!hasFaust) hints.push(lang === 'en'
                ? 'Hold exactly <strong>666 research</strong> at once.'
                : 'Nasbírej a drž přesně <strong>666 výzkumu</strong> najednou.');
            if (!hasCodexGigas) hints.push(lang === 'en'
                ? 'Play between <strong>midnight and 3 AM</strong> real time with <strong>1000+ research</strong>.'
                : 'Hraj mezi <strong>půlnocí a 3:00</strong> reálného času s <strong>1000+ výzkumu</strong>.');
            if (hints.length) {
                hiddenBookHints = `<div class="codices-hints" style="text-align:center;margin-bottom:15px;padding:8px 12px;background:rgba(0,0,0,0.03);border-radius:6px;font-size:0.78rem;opacity:0.75;font-style:italic;">
                    ${lang === 'en'
                        ? 'A few books are not unlocked by time, but by unusual conditions:'
                        : 'Několik knih se neodemyká časem, ale neobvyklými podmínkami:'}
                    <br>${hints.join('<br>')}
                </div>`;
            }
        }

        let h = `
            <div class="codices-tally" style="text-align:center;margin-bottom:15px;border:1px solid var(--accent-gold);padding:10px;">
                📚 ${t('library_lore.lib_title')}: <strong>${unlocked}/${total}</strong> ${t('library_lore.lib_unlocked')} | 
                📖 ${t('library_lore.lib_read')}: <strong>${read}/${total}</strong>
            </div>
            ${hiddenBookHints}
            `;

        // Stationarius — univerzitní dealer knih/psacích potřeb. Vstup jen
        // zde v Knihovně (ne v Saeculum Clientela gridu). Gate: tech +
        // periodický interval (mirror Giacomo — viz checkStationariusEvent).
        {
            const researched = GameState.researchedTechs || [];
            const stat = (typeof ContactsDB !== 'undefined') ? ContactsDB.stationarius : null;
            const unlockedStat = stat && (!stat.unlockTech || researched.includes(stat.unlockTech));
            if (unlockedStat) {
                const present = (typeof CellariumSystem !== 'undefined') && CellariumSystem.isStationariusPresent();
                const activeContact = GameState.ui && GameState.ui.clientelaContact;
                let statusLine;
                if (present) {
                    statusLine = lang === 'en' ? 'In Olomouc now — the book fair caravan has arrived.' : 'Teď v Olomouci — dorazil s knižním veletrhem.';
                } else {
                    const lastVisit = (GameState.library && GameState.library.lastStationariusVisit) || 0;
                    const nextAt = lastVisit + CellariumSystem.STATIONARIUS_INTERVAL_MS;
                    const daysLeft = Math.max(0, Math.ceil((nextAt - Date.now()) / (24 * 3600000)));
                    statusLine = lang === 'en'
                        ? 'On the road between fairs — back in ' + daysLeft + ' d.'
                        : 'Na cestě mezi veletrhy — vrací se za ' + daysLeft + ' dní.';
                }
                h += `<div style="margin-bottom:20px;padding:12px 14px;background:rgba(197,160,89,0.07);border:1px solid rgba(197,160,89,0.3);border-radius:6px;">
                        <div style="display:flex;align-items:center;gap:10px;${present ? '' : 'opacity:0.6;'}">
                          <div style="font-size:1.6rem;">${stat.icon}</div>
                          <div style="flex:1;">
                            <strong>${lang === 'en' ? stat.name_en : stat.name}</strong>
                            <div class="text-sm" style="opacity:0.75;">${statusLine}</div>
                          </div>
                          ${present ? `<button class="craft-btn" onclick="SaeculumSystem.openContact('stationarius'); UI.renderLibrary();">📖 ${lang === 'en' ? 'Meeting' : 'Schůzka'}</button>` : ''}
                        </div>
                        ${(present && activeContact === 'stationarius' && typeof SaeculumSystem !== 'undefined') ? SaeculumSystem.renderContactPanel('stationarius') : ''}
                      </div>`;
            }
        }

        // Fyzická ochrana fondu — cluster-A-mrd (28.8.2026). Jen když je
        // aspoň Anathema vyzkoumaná, jinak by panel ukazoval na nic.
        if (GameState.researchedTechs && GameState.researchedTechs.includes('tech_anathema')) {
            const _protLang = (GameState.settings && GameState.settings.language) || 'cs';
            const prot = (GameState.library && GameState.library.protection) || {};
            const hasCatena = GameState.researchedTechs.includes('tech_catena');
            const hasSecreta = GameState.researchedTechs.includes('tech_libraria_secreta');
            const rank = GameState.rank && GameState.rank.monastic;
            const isArmarius = rank === 'armarius' || rank === 'prior';
            h += `<div style="margin-bottom:20px;padding:12px 14px;background:rgba(139,111,60,0.06);border:1px solid rgba(197,160,89,0.25);border-radius:6px;">
                    <div style="font-weight:bold;font-size:0.85rem;margin-bottom:8px;">${_protLang === 'en' ? '🛡️ Protection of the Fond' : '🛡️ Ochrana fondu'}</div>
                    <div style="display:flex;flex-direction:column;gap:6px;font-size:0.8rem;">
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                        <span>🖋️ ${_protLang === 'en' ? 'Anathema' : 'Anathema'} ${prot.anathema ? '✓' : ''}</span>
                        ${!prot.anathema ? `<button class="craft-btn" style="font-size:0.72rem;padding:3px 8px;min-width:auto;" onclick="LibraryHelpers.applyAnathema();UI.renderLibrary();">${_protLang === 'en' ? 'Write' : 'Napsat'} (${GameState.inventory.anathema_ink || 0}×)</button>` : ''}
                      </div>
                      ${hasCatena ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                        <span>⛓️ ${_protLang === 'en' ? 'Catena' : 'Catena'} ${prot.catena ? '✓ (' + t(`library_lore.categories.${prot.catena}`) + ')' : ''}</span>
                        ${!prot.catena ? `<button class="craft-btn" style="font-size:0.72rem;padding:3px 8px;min-width:auto;" onclick="LibraryHelpers.applyCatena();UI.renderLibrary();">${_protLang === 'en' ? 'Fit' : 'Osadit'} (${GameState.inventory.chain_lock || 0}×)</button>` : ''}
                      </div>` : ''}
                      ${hasSecreta ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                        <span>🗝️ ${_protLang === 'en' ? 'Libraria Secreta' : 'Libraria Secreta'} ${prot.secreta ? '✓' : ''} ${!isArmarius && !prot.secreta ? '<span style="opacity:0.6;font-style:italic;">(' + (_protLang === 'en' ? 'requires Armarius' : 'vyžaduje Armaria') + ')</span>' : ''}</span>
                        ${!prot.secreta && isArmarius ? `<button class="craft-btn" style="font-size:0.72rem;padding:3px 8px;min-width:auto;" onclick="LibraryHelpers.applyLibrariaSecreta();UI.renderLibrary();">${_protLang === 'en' ? 'Seal' : 'Uzamknout'} (${GameState.inventory.libraria_secreta_kit || 0}×)</button>` : ''}
                      </div>` : ''}
                    </div>
                  </div>`;
        }

        // Knižní nemocnice (D2) + Absenční výpůjčky (C2) — přesunuto do
        // samostatného subtabu "Výpůjčky" (28.8.2026), ať se hlavní seznam
        // knih neplní stavovými panely. Viz UI.renderVypujckyTab().


        const _bartolomejRel = (GameState.persona && GameState.persona.influence && GameState.persona.influence.bartolomej) || 0;
        const _libLang = (GameState.settings && GameState.settings.language) || 'cs';
        const _scribePrice = (typeof LibraryHelpers !== 'undefined' && LibraryHelpers.getScribePrice) ? LibraryHelpers.getScribePrice() : 10;
        h += `
            <div class="codices-scribe" style="margin-bottom:20px;padding:12px;background:var(--bg-card);border:1px solid var(--border-color);border-radius:5px;">
                <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
                    <div style="display:flex;align-items:center;gap:10px;min-width:180px;flex:1;">
                        <div style="font-size:1.8rem;flex-shrink:0;">🖋️</div>
                        <div>
                            <strong>${t('library_lore.npc_scribe.name')}</strong>
                            <div class="text-sm" style="color:var(--ink-secondary);">
                                ${t('library_lore.npc_scribe.scribe_short').replace('{cost}', _scribePrice)}
                            </div>
                        </div>
                    </div>
                    <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
                        <button class="craft-btn" style="font-size:0.75rem;padding:4px 8px;min-width:auto;min-height:32px;white-space:nowrap;" onclick="LibraryHelpers.scribeVisit()">
                            ${_libLang === 'en' ? '💬 Talk' : '💬 Promluvit'}
                        </button>
                        <button class="craft-btn" style="font-size:0.75rem;padding:4px 8px;min-width:auto;min-height:32px;white-space:nowrap;" onclick="LibraryHelpers.scribeAskTopic()">
                            ${_libLang === 'en' ? '🗣️ Ask' : '🗣️ Zeptat se'}
                        </button>
                        <button class="craft-btn" style="font-size:0.75rem;padding:4px 8px;min-width:auto;min-height:32px;white-space:nowrap;" onclick="LibraryHelpers.scribeAIChat()">
                            ${_libLang === 'en' ? '🗨️ Chat' : '🗨️ Pokecat'}
                        </button>
                        <button class="craft-btn" style="font-size:0.75rem;padding:4px 8px;min-width:auto;min-height:32px;white-space:nowrap;" onclick="LibraryHelpers.scribeTrade()">
                            ${t('library_lore.npc_scribe.opt_trade').replace('{cost}', _scribePrice)}
                        </button>
                        ${_bartolomejRel >= 25 ? `
                        <button class="craft-btn" style="font-size:0.75rem;padding:4px 8px;min-width:auto;min-height:32px;white-space:nowrap;" onclick="LibraryHelpers.scribeTradeChoice()">
                            ${_libLang === 'en' ? `🖋️ Choose Book (${_scribePrice}x Paper)` : `🖋️ Vybrat knihu (${_scribePrice}x Papír)`}
                        </button>` : ''}
                    </div>
                </div>
            </div>
        `;

        if (typeof LibraryDB === 'undefined' || typeof GameState.library === 'undefined') {
            el.innerHTML = h + `<p>${t('library_lore.lib_not_avail')}</p>`;
            return;
        }

        // tech_bibliotheca_catalogus — filtrování + sbalovací kategorie (Penum vzor, ui.js:508+)
        const hasCatalogus = GameState.researchedTechs && GameState.researchedTechs.includes('tech_bibliotheca_catalogus');
        const libFilter = hasCatalogus ? (this.currentLibraryFilter || 'all') : 'all';

        const matchesLibFilter = (book) => {
            if (!hasCatalogus) return true;
            const isUnlocked = GameState.library.unlockedBooks.includes(book.id);
            const isRead = GameState.library.readBooks.includes(book.id);
            switch (libFilter) {
                case 'read': return isUnlocked && isRead;
                case 'toread': return isUnlocked && !isRead;
                case 'locked': return !isUnlocked && book.unlockDay > 0;
                default: return true; // 'all'
            }
        };

        // Purely visual binding assignment: no book/state data is changed.
        const codicesCover = (book) => {
            const special = {
                book_ars_magna: 0, book_gutenberg_betrayal: 1,
                book_czech_glass: 7, book_pseudo_geber_fornacum: 7,
                book_mattioli_herbar: 4, book_cerny_herbar: 4,
                book_ruralia_apibus: 6, book_agricola: 7,
                book_physica_hildegardis: 11,
            };
            const palettes = {
                history: [0, 1, 2, 8], innovation: [1, 5, 0],
                conflict: [0, 8, 2], local: [2, 0, 8, 1],
                viticis: [9], technical: [5, 4, 6, 7, 2],
                coquina: [10], valetudo: [4, 11],
            };
            if (Object.prototype.hasOwnProperty.call(special, book.id)) return special[book.id];
            const palette = palettes[book.category] || [0, 1, 2, 8];
            const hash = Array.from(book.id).reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 0);
            return palette[hash % palette.length];
        };

        if (hasCatalogus) {
            const libFilters = [
                { key: 'all', label: lang === 'en' ? 'All' : 'Vše' },
                { key: 'read', label: lang === 'en' ? 'Read' : 'Přečteno' },
                { key: 'toread', label: lang === 'en' ? 'To Read' : 'Ke čtení' },
                { key: 'locked', label: lang === 'en' ? 'Unacquired' : 'Bez akvizice' },
            ];
            h += `<div class="codices-filters" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px;">`;
            libFilters.forEach(f => {
                h += `<button class="filter-btn${libFilter === f.key ? ' active' : ''}" onclick="UI.filterLibrary('${f.key}')">${f.label}</button>`;
            });
            h += `</div>`;
        }

        // Group by category
        Object.entries(LibraryDB.categories).forEach(([catId, catData]) => {
            const books = LibraryDB.books.filter(b => b.category === catId);
            const unlockedInCat = books.filter(b => GameState.library.unlockedBooks.includes(b.id));
            const visibleBooks = books.filter(matchesLibFilter);
            if (hasCatalogus && visibleBooks.length === 0) return; // prázdná kategorie po filtru — přeskočit
            const catName = t(`library_lore.categories.${catId}`); // Získáme přeložený název kategorie
            const collapsed = hasCatalogus && !!(GameState.uiPrefs && GameState.uiPrefs.libCollapsed && GameState.uiPrefs.libCollapsed[catId]);

            h += `<div class="codices-category" style="margin-top:20px;">`;
            if (hasCatalogus) {
                h += `<h3 class="codices-category-head" style="color:var(--accent-gold);border-bottom:2px solid var(--accent-gold);padding-bottom:5px;cursor:pointer;display:flex;align-items:center;gap:8px;" onclick="UI.toggleLibraryCategory('${catId}')">
                        <span id="lib-cat-chevron-${catId}" style="font-size:0.7rem;display:inline-block;transition:transform 0.15s;transform:rotate(${collapsed ? 0 : 90}deg);">▶</span>
                        <span class="codices-category-label">${catData.icon} ${catName}</span> <span class="codices-category-count">(${unlockedInCat.length}/${books.length})</span>
                      </h3>`;
                h += `<div id="lib-cat-body-${catId}" class="codices-grid" style="display:${collapsed ? 'none' : ''};">`;
            } else {
                h += `<h3 class="codices-category-head" style="color:var(--accent-gold);border-bottom:2px solid var(--accent-gold);padding-bottom:5px;">
                        <span class="codices-category-label">${catData.icon} ${catName}</span> <span class="codices-category-count">(${unlockedInCat.length}/${books.length})</span>
                      </h3>`;
                h += `<div class="lib-cat-body codices-grid">`;
            }

            visibleBooks.forEach(book => {
                const isUnlocked = GameState.library.unlockedBooks.includes(book.id);
                const isRead = GameState.library.readBooks.includes(book.id);

                if (isUnlocked) {
                    const currentLang = (typeof GameState !== 'undefined' && GameState.settings && GameState.settings.language) || 'cs';

                    // Fallback chain lives in LibraryHelpers: STRINGS_en → book._en → STRINGS_cs → LibraryDB
                    const bookTitle = LibraryHelpers.bookTitle(book, currentLang);
                    const bookAuthor = LibraryHelpers.bookAuthor(book, currentLang);

                    // eye_strain (monastery-decay-mrd) — 6h čtecí odpočet na pozadí
                    const readTimer = GameState.library.readingTimer;
                    let btnLabel = isRead ? t('library_lore.btn_read_again') : t('library_lore.btn_read');
                    let btnDisabled = '';
                    if (readTimer) {
                        if (readTimer.bookId === book.id) {
                            const remainMs = Math.max(0, readTimer.endTime - Date.now());
                            if (remainMs > 0) {
                                const hh = String(Math.floor(remainMs / 3600000)).padStart(2, '0');
                                const mm = String(Math.floor((remainMs % 3600000) / 60000)).padStart(2, '0');
                                const ss = String(Math.floor((remainMs % 60000) / 1000)).padStart(2, '0');
                                btnLabel = `🥴 ${hh}:${mm}:${ss}`;
                            } else {
                                btnLabel = currentLang === 'en' ? '📖 Claim' : '📖 Vyzvednout';
                            }
                        } else {
                            btnLabel = currentLang === 'en' ? '🔒 Locked' : '🔒 Zamčeno';
                            btnDisabled = 'disabled';
                        }
                    }

                    const _bookProt = (typeof LibraryHelpers !== 'undefined' && LibraryHelpers.getBookProtection) ? LibraryHelpers.getBookProtection(book) : null;
                    const _bookProtIcon = _bookProt === 'secreta' ? '🗝️' : _bookProt === 'catena' ? '⛓️' : _bookProt === 'anathema' ? '🖋️' : '';
                    const _bookProtTitle = _bookProt === 'secreta' ? (currentLang === 'en' ? 'Sealed in the Libraria Secreta' : 'Uzamčeno v Libraria Secreta')
                        : _bookProt === 'catena' ? (currentLang === 'en' ? 'Chained to the lectern' : 'Přikováno k pultu')
                            : _bookProt === 'anathema' ? (currentLang === 'en' ? 'Protected by a curse' : 'Chráněno kletbou') : '';
                    const _bookCond = GameState.library.bookCondition && GameState.library.bookCondition[book.id];
                    const _bookDamaged = _bookCond && LibraryHelpers.DAMAGE_THRESHOLD && _bookCond.condition < LibraryHelpers.DAMAGE_THRESHOLD;
                    const _bookLoan = GameState.library.loanedBooks && GameState.library.loanedBooks[book.id];
                    const _bookForgery = GameState.library.suspectedForgery && GameState.library.suspectedForgery[book.id];

                    h += `
                        <div class="card codices-card ${isRead ? 'codices-read' : 'codices-unread'}${hasCatalogus ? ' codices-has-catalog' : ''}" style="border-color:${isRead ? 'var(--accent-gold)' : 'var(--ink-secondary)'};">
                            <div class="item-icon codices-cover" data-codices-cover="${codicesCover(book)}" style="background:${isRead ? '#c5a059' : '#e8dec0'}">
                                ${book.icon}
                            </div>
                            <div class="codices-copy" style="flex:1;">
                                <strong>${bookTitle}</strong> ${isRead ? '✓' : ''} ${_bookProt ? `<span title="${_bookProtTitle}">${_bookProtIcon}</span>` : ''} ${_bookDamaged ? '<span title="' + (currentLang === 'en' ? 'Damaged — needs repair' : 'Poškozeno — potřebuje opravu') + '">📕</span>' : ''} ${_bookLoan ? (_bookLoan.internal ? `<span title="${currentLang === 'en' ? 'Being read by ' + _bookLoan.borrowerName : 'Čte si ji ' + _bookLoan.borrowerName}">📖</span>` : `<span title="${currentLang === 'en' ? 'Out on loan to ' + _bookLoan.borrowerName : 'Zapůjčeno: ' + _bookLoan.borrowerName}">📤</span>`) : ''} ${_bookForgery ? `<span title="${currentLang === 'en' ? 'Secundo folio mismatch — possible forgery' : 'Secundo folio nesedí — možný padělek'}">🔍</span>` : ''}
                                <div class="text-sm">${bookAuthor} (${LibraryHelpers.bookPeriod(book, currentLang).yearLabel})</div>
                                <span class="codices-status">${isRead ? (currentLang === 'en' ? '✓ Read' : '✓ Přečteno') : (currentLang === 'en' ? 'To read' : 'Ke čtení')}</span>
                            </div>
                            ${hasCatalogus ? `<button class="craft-btn codices-catalog-btn" style="font-size:0.75rem;padding:4px 8px;min-width:auto;" onclick="UI.showCatalogModal(LibraryDB.books.find(b=>b.id==='${book.id}'))" title="${t('library_lore.btn_catalog')}">📇</button>` : ''}
                            <button class="craft-btn codices-read-btn" onclick="LibraryHelpers.readBook('${book.id}')" ${btnDisabled}>
                                ${btnLabel}
                            </button>
                        </div>
                    `;
                } else if (book.unlockDay > 0) {
                    const daysToUnlock = book.unlockDay - Math.floor(
                        (Date.now() - GameState.library.startDate) / (24 * 60 * 60 * 1000)
                    );
                    const currentLang = (typeof GameState !== 'undefined' && GameState.settings && GameState.settings.language) || 'cs';
                    const researchBtn = book.unlockResearch
                        ? `<button class="craft-btn codices-research-btn" style="font-size:0.78rem;" onclick="LibraryHelpers.unlockBookByResearch('${book.id}')">
                               🔬 ${currentLang === 'en' ? 'Unlock' : 'Odemknout'} (${book.unlockResearch} ⚗️)
                           </button>`
                        : '';

                    h += `
                        <div class="card codices-card codices-locked" style="opacity:0.6;">
                            <div class="item-icon codices-cover" data-codices-cover="3" style="background:#666;">🔒</div>
                            <div class="codices-copy" style="flex:1;">
                                <strong>???</strong>
                                <div class="text-sm">${t('library_lore.lib_unlocks_in')} ${daysToUnlock} ${t('library_lore.lib_days')}</div>
                            </div>
                            ${researchBtn}
                        </div>
                    `;
                }
                // else: book.unlockDay <= 0 → secret/hidden book (e.g. book_faust_secret),
                // unlocks only via a hidden Easter egg condition, never by day count.
                // Intentionally renders nothing here until GameState.library.unlockedBooks
                // contains it — showing a "🔒 ??? unlocks in -N days" card was the bug.
            });

            h += `</div>`; // konec lib-cat-body-${catId} / .lib-cat-body
            h += `</div>`;
        });

        el.innerHTML = h;
    },

    showBookModal: function (book) {
        const modal = document.createElement('div');
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0,0,0,0.8);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10000;
            padding: 20px;
        `;

        const currentLang = (typeof GameState !== 'undefined' && GameState.settings && GameState.settings.language) || 'cs';
        const dict = currentLang === 'en' ? STRINGS_en : STRINGS_cs;

        // Robustní fallback: STRINGS_en → book._en pole → STRINGS_cs → LibraryDB
        const bookTitle = LibraryHelpers.bookTitle(book, currentLang);
        const bookAuthor = LibraryHelpers.bookAuthor(book, currentLang);
        const bookContent = dict.library_lore?.books?.[book.id]?.content ||
            (currentLang === 'en' && book.content_en) ||
            STRINGS_cs.library_lore?.books?.[book.id]?.content ||
            book.content;

        modal.innerHTML = `
            <div style="
                background: var(--bg-parchment);
                color: var(--ink-primary);
                max-width: 600px;
                max-height: 80vh;
                overflow-y: auto;
                padding: 30px;
                border: 2px solid var(--accent-gold);
                border-radius: 5px;
                position: relative;
            ">
                <button onclick="this.parentElement.parentElement.remove()" 
                        style="position:absolute;top:10px;right:10px;background:var(--accent-wax);color:white;border:none;padding:5px 10px;cursor:pointer;border-radius:3px;">
                    ✕
                </button>
                
                <div style="text-align:center;margin-bottom:20px;">
                    <div style="font-size:3rem;margin-bottom:10px;">${book.icon}</div>
                    <h2 style="margin:0;color:var(--accent-gold);">${bookTitle}</h2>
                    <div style="color:var(--ink-secondary);margin-top:5px;">
                        ${bookAuthor} | ${LibraryHelpers.bookPeriod(book, currentLang).yearLabel}
                    </div>
                </div>
                
                <div style="
                    font-family: 'Crimson Text', serif;
                    font-size: 1.1rem;
                    line-height: 1.8;
                    white-space: pre-wrap;
                ">
                    ${bookContent}
                </div>

                ${(() => {
                const spec = LibraryHelpers.localize(FontSpecimensDB.books[book.id], currentLang);
                if (!FontSpecimensDB.books[book.id]) return '';
                return `
                    <div class="font-specimen">
                        <div class="font-specimen-label">${t('fontSpec.title')}</div>
                        <div class="font-specimen-name">${spec.fontName}</div>
                        <div class="font-specimen-text ${spec.fontClass}">${spec.sample}</div>
                        <div class="font-specimen-context">${spec.context}</div>
                    </div>`;
            })()}
                
                <div style="text-align:center;margin-top:30px;">
                    <button onclick="this.parentElement.parentElement.parentElement.remove()" 
                            class="craft-btn">
                        ${t('fontSpec.close')}
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
    },

    // Subtab "Výpůjčky" (28.8.2026) — konsoliduje Knižní nemocnici (D2) a
    // Absenční výpůjčky (C2) na jedno místo, ať se hlavní seznam knih
    // neplní stavovými panely. Přesunuto z renderLibrary() beze změny
    // logiky, jen onclick reload teď volá renderVypujckyTab() místo
    // renderLibrary().
    // "Výpůjční okénko" — SVG scéna pultu (grafik, 29.8.2026), viewBox
    // 800×400. Text odstraněn z SVG (byl natvrdo česky, i18n neprošlo) —
    // nadpis se vykresluje jako skutečný HTML text přes stejné místo.
    // Výklenky pro tlačítka jsou v SVG prostoru na x=405,w=350 (řádky
    // y=115/177/239/301, h=52/52/52/45) — přepočteno na % z viewBoxu,
    // ať sedí responzivně při libovolné šířce kontejneru (aspect-ratio
    // 2/1 container + position:absolute uvnitř, žádné pevné px).
    _LENDING_WINDOW_NICHES: [
        { left: 50.625, top: 28.75, width: 43.75, height: 13 },
        { left: 50.625, top: 44.25, width: 43.75, height: 13 },
        { left: 50.625, top: 59.75, width: 43.75, height: 13 },
        { left: 50.625, top: 75.25, width: 43.75, height: 11.25 },
    ],

    _lendingWindowSVG: function () {
        return `<svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg" style="display:block;width:100%;height:100%;">
  <defs>
    <linearGradient id="lwWoodPlank" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="var(--leather-dark)" stop-opacity="0.95"/>
      <stop offset="50%" stop-color="var(--ink-secondary)" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="var(--leather-dark)" stop-opacity="0.95"/>
    </linearGradient>
    <radialGradient id="lwFireGlow" cx="50%" cy="60%" r="60%">
      <stop offset="0%" stop-color="#ffb066" stop-opacity="0.9"/>
      <stop offset="45%" stop-color="var(--accent-wax)" stop-opacity="0.6"/>
      <stop offset="100%" stop-color="var(--accent-wax)" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="lwRoomDark" cx="50%" cy="45%" r="70%">
      <stop offset="0%" stop-color="#3a2e22" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#1c1610" stop-opacity="0.97"/>
    </radialGradient>
    <linearGradient id="lwMetalHook" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="var(--accent-gold)"/>
      <stop offset="100%" stop-color="var(--ink-secondary)"/>
    </linearGradient>
    <filter id="lwRough" x="-20%" y="-20%" width="140%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency="0.012 0.04" numOctaves="2" seed="7" result="noise"/>
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="4"/>
    </filter>
    <filter id="lwWoodgrain" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.008 0.09" numOctaves="3" seed="12" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="6"/>
    </filter>
  </defs>

  <g opacity="0.35">
    <path d="M0 20 Q400 5 800 20" stroke="var(--ink-secondary)" stroke-width="1" fill="none" opacity="0.3"/>
    <path d="M0 380 Q400 395 800 380" stroke="var(--ink-secondary)" stroke-width="1" fill="none" opacity="0.3"/>
  </g>

  <g filter="url(#lwWoodgrain)">
    <rect x="15" y="15" width="770" height="370" rx="6" fill="url(#lwWoodPlank)" stroke="var(--ink-primary)" stroke-width="4"/>
    <g stroke="var(--ink-primary)" stroke-width="1.5" opacity="0.5" fill="none">
      <path d="M15 90 Q200 85 400 90 T785 88"/>
      <path d="M15 170 Q220 175 420 168 T785 172"/>
      <path d="M15 300 Q250 295 450 302 T785 298"/>
      <path d="M15 340 Q250 345 450 338 T785 342"/>
    </g>
    <g stroke="var(--ink-secondary)" stroke-width="0.8" opacity="0.4" fill="none">
      <path d="M40 30 Q60 120 45 220 Q35 300 55 375"/>
      <path d="M120 20 Q140 100 125 200 Q115 290 140 380"/>
      <path d="M660 25 Q680 110 665 210 Q655 300 675 375"/>
      <path d="M730 20 Q745 110 735 210 T745 380"/>
    </g>
  </g>

  <g fill="var(--ink-primary)" opacity="0.85">
    <path d="M18 18 L60 18 L60 26 L26 26 L26 60 L18 60 Z"/>
    <path d="M782 18 L740 18 L740 26 L774 26 L774 60 L782 60 Z"/>
    <path d="M18 382 L60 382 L60 374 L26 374 L26 340 L18 340 Z"/>
    <path d="M782 382 L740 382 L740 374 L774 374 L774 340 L782 340 Z"/>
  </g>
  <g fill="var(--accent-gold)" opacity="0.9">
    <circle cx="30" cy="30" r="3.5"/><circle cx="770" cy="30" r="3.5"/>
    <circle cx="30" cy="370" r="3.5"/><circle cx="770" cy="370" r="3.5"/>
  </g>

  <rect x="70" y="70" width="230" height="230" rx="10" fill="url(#lwRoomDark)" stroke="var(--ink-primary)" stroke-width="5" filter="url(#lwRough)"/>
  <ellipse cx="185" cy="230" rx="90" ry="55" fill="url(#lwFireGlow)"/>
  <g opacity="0.85">
    <rect x="95" y="95" width="180" height="90" fill="#241c14" opacity="0.6"/>
    <rect x="140" y="205" width="90" height="70" rx="6" fill="#241a12" stroke="var(--ink-primary)" stroke-width="2"/>
    <rect x="150" y="215" width="70" height="20" rx="3" fill="var(--accent-wax)" opacity="0.55"/>
    <rect x="158" y="217" width="54" height="12" rx="2" fill="#ffae56" opacity="0.85">
      <animate attributeName="opacity" values="0.6;0.95;0.6" dur="3.2s" repeatCount="indefinite"/>
    </rect>
    <rect x="178" y="150" width="14" height="60" fill="#2a2018" stroke="var(--ink-primary)" stroke-width="1"/>
    <circle cx="170" cy="200" r="2" fill="#ffb066" opacity="0.7">
      <animate attributeName="cy" values="200;170;150" dur="2.5s" repeatCount="indefinite"/>
      <animate attributeName="opacity" values="0.7;0.3;0" dur="2.5s" repeatCount="indefinite"/>
    </circle>
    <circle cx="200" cy="205" r="1.6" fill="#ffcf8a" opacity="0.6">
      <animate attributeName="cy" values="205;175;155" dur="3s" repeatCount="indefinite" begin="0.6s"/>
      <animate attributeName="opacity" values="0.6;0.25;0" dur="3s" repeatCount="indefinite" begin="0.6s"/>
    </circle>
  </g>

  <g stroke="var(--ink-primary)" stroke-width="6" stroke-linecap="round" filter="url(#lwRough)">
    <line x1="115" y1="70" x2="115" y2="300"/><line x1="185" y1="70" x2="185" y2="300"/><line x1="255" y1="70" x2="255" y2="300"/>
    <line x1="70" y1="130" x2="300" y2="130"/><line x1="70" y1="200" x2="300" y2="200"/><line x1="70" y1="260" x2="300" y2="260"/>
  </g>
  <g fill="var(--accent-gold)" opacity="0.8">
    <circle cx="115" cy="130" r="3"/><circle cx="185" cy="130" r="3"/><circle cx="255" cy="130" r="3"/>
    <circle cx="115" cy="200" r="3"/><circle cx="185" cy="200" r="3"/><circle cx="255" cy="200" r="3"/>
  </g>
  <rect x="60" y="60" width="250" height="250" rx="14" fill="none" stroke="var(--accent-gold)" stroke-width="2.5" opacity="0.55"/>
  <path d="M60 60 Q185 45 310 60" fill="none" stroke="var(--accent-gold)" stroke-width="2" opacity="0.4"/>

  <g transform="translate(345,110)">
    <path d="M0 0 L0 90 Q10 96 22 90 L22 0 Q11 -6 0 0 Z" fill="var(--leather-dark)" stroke="var(--ink-primary)" stroke-width="2.5" filter="url(#lwRough)"/>
    <path d="M11 20 Q40 20 44 45 Q46 60 30 62" fill="none" stroke="url(#lwMetalHook)" stroke-width="6" stroke-linecap="round"/>
    <circle cx="11" cy="15" r="2.5" fill="var(--accent-gold)" opacity="0.8"/>
    <circle cx="11" cy="75" r="2.5" fill="var(--accent-gold)" opacity="0.8"/>
    <ellipse cx="30" cy="63" rx="13" ry="7" fill="none" stroke="var(--ink-primary)" stroke-width="3"/>
    <ellipse cx="30" cy="61" rx="9" ry="4.5" fill="#1a140e" opacity="0.6"/>
    <path d="M25 58 Q30 50 35 58" stroke="var(--ink-secondary)" stroke-width="1" fill="none" opacity="0.5"/>
  </g>

  <g filter="url(#lwWoodgrain)">
    <rect x="60" y="300" width="290" height="26" rx="4" fill="var(--leather-dark)" stroke="var(--ink-primary)" stroke-width="3"/>
    <line x1="70" y1="313" x2="340" y2="313" stroke="var(--ink-primary)" stroke-width="1" opacity="0.4"/>
  </g>
  <g transform="translate(90,297)">
    <circle r="12" fill="var(--accent-wax)" stroke="var(--ink-primary)" stroke-width="1.5"/>
    <path d="M-6 -2 Q0 -8 6 -2 Q3 4 0 2 Q-3 4 -6 -2 Z" fill="var(--accent-gold)" opacity="0.7"/>
  </g>

  <g filter="url(#lwWoodgrain)">
    <rect x="390" y="60" width="380" height="300" rx="10" fill="var(--bg-parchment)" opacity="0.08" stroke="var(--ink-primary)" stroke-width="3"/>
    <rect x="390" y="60" width="380" height="300" rx="10" fill="none" stroke="var(--accent-gold)" stroke-width="1.5" opacity="0.5"/>
  </g>
  <g transform="translate(390,60)">
    <path d="M0 0 L380 0 L380 34 Q190 44 0 34 Z" fill="var(--leather-dark)" opacity="0.5" stroke="var(--ink-primary)" stroke-width="2"/>
  </g>

  <g stroke="var(--ink-primary)" stroke-width="2" fill="none" opacity="0.55" filter="url(#lwRough)">
    <rect x="405" y="115" width="350" height="52" rx="8"/>
    <rect x="405" y="177" width="350" height="52" rx="8"/>
    <rect x="405" y="239" width="350" height="52" rx="8"/>
    <rect x="405" y="301" width="350" height="45" rx="8"/>
  </g>
  <g fill="var(--accent-gold)" opacity="0.6">
    <circle cx="398" cy="141" r="2.5"/><circle cx="762" cy="141" r="2.5"/>
    <circle cx="398" cy="203" r="2.5"/><circle cx="762" cy="203" r="2.5"/>
    <circle cx="398" cy="265" r="2.5"/><circle cx="762" cy="265" r="2.5"/>
    <circle cx="398" cy="323" r="2.5"/><circle cx="762" cy="323" r="2.5"/>
  </g>

  <g stroke="var(--ink-primary)" stroke-width="1" fill="none" opacity="0.25">
    <path d="M40 45 Q45 200 38 355"/><path d="M760 45 Q756 200 762 355"/>
    <path d="M100 65 Q400 55 700 68"/><path d="M100 345 Q400 355 700 342"/>
  </g>
  <g stroke="var(--ink-secondary)" stroke-width="0.6" opacity="0.3">
    <line x1="330" y1="80" x2="360" y2="95"/><line x1="500" y1="90" x2="530" y2="70"/><line x1="600" y1="340" x2="640" y2="355"/>
  </g>
</svg>`;
    },

    // Sestaví celý pult — SVG na pozadí, skutečný HTML nadpis přes vyřezaný
    // pruh, tlačítka přesně ve výklencích (procenta z viewBoxu, responzivní).
    // buttons: [{label, onclick}], max 4 (tolik má SVG výklenků).
    _renderLendingWindow: function (headerText, buttons) {
        const niches = this._LENDING_WINDOW_NICHES;
        let btnHtml = '';
        buttons.slice(0, 4).forEach((b, i) => {
            const n = niches[i];
            btnHtml += `<button class="craft-btn" style="position:absolute;left:${n.left}%;top:${n.top}%;width:${n.width}%;height:${n.height}%;margin:0;font-size:0.8rem;${b.disabled ? 'opacity:0.45;cursor:not-allowed;' : ''}" ${b.disabled ? 'disabled' : `onclick="${b.onclick}"`}>${b.label}</button>`;
        });
        return `<div style="position:relative;width:100%;max-width:800px;margin:0 auto 20px;aspect-ratio:2/1;">
                  <div style="position:absolute;inset:0;">${this._lendingWindowSVG()}</div>
                  <div style="position:absolute;left:48.75%;top:15%;width:47.5%;height:8.5%;display:flex;align-items:center;justify-content:center;text-align:center;color:var(--accent-gold);font-weight:bold;font-size:clamp(0.6rem,1.6vw,1rem);letter-spacing:1px;padding:0 4%;overflow:hidden;">${headerText}</div>
                  ${btnHtml}
                </div>`;
    },

    renderVypujckyTab: function () {
        const el = document.getElementById('library-vypujcky-content');
        if (!el) return;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const hasD2 = GameState.researchedTechs && GameState.researchedTechs.includes('tech_conservatio');
        const hasC2 = GameState.researchedTechs && GameState.researchedTechs.includes('tech_absentee_lending');
        const hasInternal = GameState.researchedTechs && GameState.researchedTechs.includes('tech_lenten_reading');
        let h = '';

        // "Pult" — vyřízení konkrétní čekající žádosti, cíl navigace
        // z ChroniconSystem._showRequestGateModal() / "Vyřešit" volby.
        // vypujcky-notifikace-mrd (29.8.2026). Externí (Chronicon) i
        // interní (bratr) sdílí jednu kartu nahoře, ne dvě oddělené.
        // MUSÍ běžet PŘED "nic k správě" early-returnem níž — žádost může
        // dorazit z Chronicon strany nezávisle na tom, jaké techy má
        // hráč prostudované (soft-bounce řeší až samotné _resolveAdvisory).
        const adv = GameState.chroniconAdvisory;
        const extPending = adv && adv.pending && (adv.pending.kind === 'ctenar' || adv.pending.kind === 'vypujcka') ? adv.pending : null;
        const intPending = GameState.library && GameState.library.pendingInternalLoan;
        // Gate-fix (1.9.2026, nahlásil Bouvard) — okénko se v předchozí
        // úpravě omylem zobrazovalo VŽDY, bez ohledu na tech. Porušovalo
        // to vlastní hard rule "gatuj všechno". Bez aspoň jednoho ze tří
        // Výpůjčky-techů (D2/C2/interní) se okénko vůbec nestaví — jen
        // informace, co je potřeba prostudovat.
        // A pending request always gets its counter: the gate modal's "Resolve" leads here, and a
        // 'ctenar' request needs only tech_studovna — without this the player lands on a lock card.
        if (hasD2 || hasC2 || hasInternal || extPending || intPending) {
            let contextHtml = '';
            let windowButtons = [];
            if (extPending) {
                const title = lang === 'en' ? (extPending.title_en || extPending.title_cs) : extPending.title_cs;
                const text = lang === 'en' ? (extPending.text_en || extPending.text_cs) : extPending.text_cs;
                // Shared blocker check (ChroniconSystem.getAdvisoryBlockers): a blocked accept is
                // disabled and the reason stays visible on the card, not only in a toast.
                const blockedAccept = (c) => /^accept/.test(c.id) && ChroniconSystem.getAdvisoryBlockers(extPending, c.id).length > 0;
                const blockerMap = {};
                (extPending.choices || []).filter(c => /^accept/.test(c.id)).forEach(c => {
                    ChroniconSystem.getAdvisoryBlockers(extPending, c.id).forEach(b => { blockerMap[lang === 'en' ? b.en : b.cs] = true; });
                });
                const blockerNote = Object.keys(blockerMap).length
                    ? `<div style="font-size:0.8rem;margin-top:6px;padding:6px 8px;border-left:3px solid var(--accent-gold);background:rgba(197,160,89,0.1);"><em>${Object.keys(blockerMap).join(' ')}</em></div>`
                    : '';
                contextHtml = `<div style="margin-bottom:10px;"><strong>${title}</strong><div style="font-size:0.85rem;opacity:0.85;margin-top:4px;">${text || ''}</div>${blockerNote}</div>`;
                windowButtons = (extPending.choices || []).map(c => ({
                    label: lang === 'en' ? (c.label_en || c.label_cs) : c.label_cs,
                    disabled: blockedAccept(c),
                    onclick: `UI.notify(ChroniconSystem._resolveAdvisory('${adv.activeId}', '${c.id}', '${lang}') || '');UI.renderVypujckyTab();`,
                }));
                if (!(extPending.choices || []).some(c => c.id === 'defer')) {
                    windowButtons.push({
                        label: lang === 'en' ? 'Postpone' : 'Odložit',
                        onclick: `UI.notify(ChroniconSystem._resolveAdvisory('${adv.activeId}', 'defer', '${lang}'));`,
                    });
                }
            } else if (intPending) {
                const bTitle = lang === 'en' ? `${intPending.borrowerName} asks to read` : `${intPending.borrowerName} žádá o čtení`;
                const bText = lang === 'en' ? `"${intPending.bookTitle}", for ${intPending.days} days.` : `"${intPending.bookTitle}", na ${intPending.days} dní.`;
                contextHtml = `<div style="margin-bottom:10px;"><strong>${bTitle}</strong><div style="font-size:0.85rem;opacity:0.85;margin-top:4px;">${bText}</div></div>`;
                windowButtons = [
                    { label: lang === 'en' ? 'Approve' : 'Schválit', onclick: `LibraryHelpers.resolveInternalLoanRequest('approve');UI.renderVypujckyTab();` },
                    { label: lang === 'en' ? 'Deny' : 'Zamítnout', onclick: `LibraryHelpers.resolveInternalLoanRequest('deny');UI.renderVypujckyTab();` },
                    { label: lang === 'en' ? 'Postpone' : 'Odložit', onclick: `UI.notify('${lang === 'en' ? 'You decide to think it over. The brother can wait — for a while.' : 'Rozhodneš se to ještě promyslet. Bratr chvíli počká.'}');` },
                ];
            } else {
                // Klidový stav — okénko je trvalá součást tabu (Bouvard,
                // 29.8.2026: "chci hezký herní design", ne jen podmíněný
                // popup), ne něco, co se objeví jen při žádosti.
                contextHtml = `<div style="margin-bottom:10px;opacity:0.7;font-style:italic;">${lang === 'en' ? 'No one is waiting right now.' : 'Momentálně tu nikdo nečeká.'}</div>`;
            }
            const headerText = lang === 'en' ? 'LENDING WINDOW' : 'VÝPŮJČNÍ OKÉNKO';
            h += `<div style="margin-bottom:20px;">
                    <div style="font-weight:bold;font-size:0.9rem;margin-bottom:8px;">${lang === 'en' ? '🛎️ At the Counter' : '🛎️ Na pultu'}</div>
                    ${contextHtml}
                    ${this._renderLendingWindow(headerText, windowButtons)}
                  </div>`;
        } else {
            h += `<div style="margin-bottom:20px;padding:12px 14px;background:rgba(139,111,60,0.06);border:1px solid rgba(197,160,89,0.25);border-radius:6px;opacity:0.8;">
                    <div style="font-weight:bold;font-size:0.85rem;margin-bottom:6px;">${lang === 'en' ? '🔒 Lending Window' : '🔒 Výpůjční okénko'}</div>
                    <div style="font-size:0.8rem;">${lang === 'en'
                    ? 'Not built yet — research Book Infirmary, Absentee Lending, or Lenten Reading first.'
                    : 'Zatím nestojí — nejdřív vyzkoumej Knižní nemocnici, Výpůjčku mimo klášter, nebo Postní čtení.'}</div>
                  </div>`;
        }

        if (!hasD2 && !hasC2 && !hasInternal) {
            if (h) { el.innerHTML = h; return; } // pult karta existuje i bez techu — ukázat jen ji
            el.innerHTML = `<p style="opacity:0.7;font-style:italic;padding:12px;">${lang === 'en'
                ? 'Nothing to manage here yet — research Book Infirmary or Absentee Lending first.'
                : 'Zatím tu není co spravovat — nejdřív vyzkoumej Knižní nemocnici nebo Výpůjčku mimo klášter.'}</p>`;
            return;
        }

        if (hasD2) {
            const bc = (GameState.library && GameState.library.bookCondition) || {};
            const damaged = Object.keys(bc).filter(id => bc[id].condition < LibraryHelpers.DAMAGE_THRESHOLD);
            const worn = Object.keys(bc).filter(id => bc[id].condition < 100 && bc[id].condition >= LibraryHelpers.DAMAGE_THRESHOLD);
            h += `<div style="margin-bottom:20px;padding:12px 14px;background:rgba(139,111,60,0.06);border:1px solid rgba(197,160,89,0.25);border-radius:6px;">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
                      <div style="font-weight:bold;font-size:0.85rem;">${lang === 'en' ? '🏥 Book Infirmary' : '🏥 Knižní nemocnice'}</div>
                      <button class="craft-btn" style="font-size:0.72rem;padding:3px 8px;min-width:auto;" onclick="LibraryHelpers.maintainLibrary();UI.renderVypujckyTab();">${lang === 'en' ? 'Air & dust' : 'Vyvětrat a oprášit'} (${GameState.inventory.herb_blue || 0}× 🌿)</button>
                    </div>
                    <div style="font-size:0.78rem;opacity:0.8;">
                      ${damaged.length > 0 ? (lang === 'en' ? `📕 ${damaged.length} damaged, unreadable until repaired` : `📕 ${damaged.length} poškozeno, nelze číst do opravy`) : ''}
                      ${worn.length > 0 ? ` · ${lang === 'en' ? worn.length + ' worn' : worn.length + ' opotřebeno'}` : ''}
                      ${damaged.length === 0 && worn.length === 0 ? (lang === 'en' ? '✓ Holdings in good order' : '✓ Fond v pořádku') : ''}
                    </div>
                    ${damaged.length > 0 ? `<div style="margin-top:8px;display:flex;flex-direction:column;gap:4px;">
                      ${damaged.map(id => {
                const b = LibraryDB.books.find(bk => bk.id === id);
                const title = b ? LibraryHelpers.bookTitle(b, lang) : id;
                return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:0.75rem;">
                          <span>📕 ${title}</span>
                          <button class="craft-btn" style="font-size:0.7rem;padding:2px 6px;min-width:auto;" onclick="LibraryHelpers.repairBook('${id}');UI.renderVypujckyTab();">${lang === 'en' ? 'Repair' : 'Opravit'}</button>
                        </div>`;
            }).join('')}
                    </div>` : ''}
                  </div>`;
        }

        // Secundo Folio audit — Cluster B (knihovna-rozsireni-mrd,
        // 29.8.2026). Trvalá karta, ne popup event — objeví se, jakmile
        // je co řešit, žádné umělé zpoždění/cooldown navíc (Bouvard,
        // 29.8.2026: "chci ten tab, ne modal"). Gate na hasC2 — jen
        // absenční výpůjčky mohou vůbec vyprodukovat podezření.
        if (hasC2) {
            const forgeries = (GameState.library && GameState.library.suspectedForgery) || {};
            const forgeryIds = Object.keys(forgeries);
            if (forgeryIds.length > 0) {
                h += `<div style="margin-bottom:20px;padding:12px 14px;background:rgba(139,111,60,0.06);border:1px solid rgba(197,160,89,0.25);border-radius:6px;">
                        <div style="font-weight:bold;font-size:0.85rem;margin-bottom:8px;">${lang === 'en' ? '🔍 Secundo Folio Audit' : '🔍 Kontrola secundo folia'}</div>
                        <div style="display:flex;flex-direction:column;gap:8px;">
                          ${forgeryIds.map(id => {
                    const b = LibraryDB.books.find(bk => bk.id === id);
                    const title = b ? LibraryHelpers.bookTitle(b, lang) : id;
                    const rec = forgeries[id];
                    const note = lang === 'en'
                        ? `Returned from ${LibraryHelpers.borrowerName(rec, lang)} — the secundo folio does not quite match. A forgery?`
                        : `Vrácena od ${LibraryHelpers.borrowerName(rec, lang)} — secundo folio úplně nesedí. Padělek?`;
                    return `<div style="font-size:0.78rem;">
                              <div style="margin-bottom:4px;">📇 <strong>${title}</strong><br><span style="opacity:0.75;">${note}</span></div>
                              <div style="display:flex;gap:8px;">
                                <button class="craft-btn" style="font-size:0.72rem;padding:3px 8px;min-width:auto;" onclick="LibraryHelpers.confrontForgery('${id}');UI.renderVypujckyTab();">${lang === 'en' ? 'Confront' : 'Konfrontovat'}</button>
                                <button class="craft-btn" style="font-size:0.72rem;padding:3px 8px;min-width:auto;" onclick="LibraryHelpers.ignoreForgery('${id}');UI.renderVypujckyTab();">${lang === 'en' ? 'Let it go' : 'Nechat být'}</button>
                              </div>
                            </div>`;
                }).join('')}
                        </div>
                      </div>`;
            }
        }

        if (hasInternal) {
            const loans = (GameState.library && GameState.library.loanedBooks) || {};
            const internalIds = Object.keys(loans).filter(id => loans[id].internal);
            // konzistence-vypujcky-mrd (29.8.2026) — sekce se dřív schovala
            // úplně, když zrovna nikdo nic nepůjčoval, na rozdíl od "Výpůjčky
            // mimo klášter", co vždy ukazuje "Momentálně nic venku". Teď
            // hlavička + stavový řádek vždy, mirror stejného vzoru.
            h += `<div style="margin-bottom:20px;padding:12px 14px;background:rgba(139,111,60,0.06);border:1px solid rgba(197,160,89,0.25);border-radius:6px;">
                    <div style="font-weight:bold;font-size:0.85rem;margin-bottom:8px;">${lang === 'en' ? '📖 In the Monastery' : '📖 V klášteře'}</div>
                    <div style="font-size:0.78rem;opacity:0.8;${internalIds.length > 0 ? 'margin-bottom:6px;' : ''}">
                      ${internalIds.length > 0 ? (lang === 'en' ? `${internalIds.length} being read` : `${internalIds.length} zapůjčeno`) : (lang === 'en' ? 'No one has borrowed anything at present' : 'Momentálně si nikdo nic nepůjčil')}
                    </div>
                    ${internalIds.length > 0 ? `<div style="display:flex;flex-direction:column;gap:4px;">
                      ${internalIds.map(id => {
                const b = LibraryDB.books.find(bk => bk.id === id);
                const title = b ? LibraryHelpers.bookTitle(b, lang) : id;
                const daysLeft = Math.max(0, Math.ceil((loans[id].dueAt - Date.now()) / (24 * 3600000)));
                return `<div style="font-size:0.75rem;padding:2px 0;">📖 ${title} — <span style="opacity:0.7;">${LibraryHelpers.borrowerName(loans[id], lang)}, ${lang === 'en' ? daysLeft + 'd left' : 'zbývá ' + daysLeft + ' dní'}</span></div>`;
            }).join('')}
                    </div>` : ''}
                  </div>`;
        }

        if (hasC2 || hasInternal) {
            const loans = (GameState.library && GameState.library.loanedBooks) || {};
            const lostIds = Object.keys(loans).filter(id => loans[id].lost);
            const outIds = Object.keys(loans).filter(id => !loans[id].lost && !loans[id].internal);
            const history = ((GameState.library && GameState.library.loanHistory) || []).slice(-10).reverse();
            // Bez hasC2 se sekce ukazuje jen když je fakt co (historie z
            // interních půjček) — jinak prázdný orámovaný box (28.8.2026 fix,
            // nahlásil Bouvard — hasInternal samo o sobě netvoří obsah).
            if (hasC2 || history.length > 0) {
                h += `<div style="margin-bottom:20px;padding:12px 14px;background:rgba(139,111,60,0.06);border:1px solid rgba(197,160,89,0.25);border-radius:6px;">
                    ${hasC2 ? `<div style="font-weight:bold;font-size:0.85rem;margin-bottom:8px;">${lang === 'en' ? '📤 Absentee Loans' : '📤 Výpůjčky mimo klášter'}</div>
                    <div style="font-size:0.78rem;opacity:0.8;margin-bottom:6px;">
                      ${outIds.length > 0 ? (lang === 'en' ? `${outIds.length} out on loan` : `${outIds.length} zapůjčeno`) : ''}
                      ${lostIds.length > 0 ? ` · ${lang === 'en' ? lostIds.length + ' unreturned' : lostIds.length + ' nevráceno'}` : ''}
                      ${outIds.length === 0 && lostIds.length === 0 ? (lang === 'en' ? 'Nothing out at present' : 'Momentálně nic venku') : ''}
                    </div>
                    ${outIds.length > 0 ? `<div style="display:flex;flex-direction:column;gap:4px;margin-bottom:8px;">
                      ${outIds.map(id => {
                    const b = LibraryDB.books.find(bk => bk.id === id);
                    const title = b ? LibraryHelpers.bookTitle(b, lang) : id;
                    const daysLeft = Math.max(0, Math.ceil((loans[id].dueAt - Date.now()) / (24 * 3600000)));
                    return `<div style="font-size:0.75rem;padding:2px 0;">📤 ${title}${loans[id].cased ? ' 🧳' : ''} — <span style="opacity:0.7;">${LibraryHelpers.borrowerName(loans[id], lang)}, ${lang === 'en' ? daysLeft + 'd left' : 'zbývá ' + daysLeft + ' dní'}</span></div>`;
                }).join('')}
                    </div>` : ''}
                    ${lostIds.length > 0 ? `<div style="display:flex;flex-direction:column;gap:4px;margin-bottom:8px;">
                      ${lostIds.map(id => {
                    const b = LibraryDB.books.find(bk => bk.id === id);
                    const title = b ? LibraryHelpers.bookTitle(b, lang) : id;
                    const cost = ((typeof LibraryHelpers !== 'undefined' && LibraryHelpers.getScribePrice) ? LibraryHelpers.getScribePrice() : 10) * 2;
                    return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:0.75rem;">
                          <span>📕 ${title} <span style="opacity:0.6;">(${LibraryHelpers.borrowerName(loans[id], lang)})</span></span>
                          <button class="craft-btn" style="font-size:0.7rem;padding:2px 6px;min-width:auto;" onclick="LibraryHelpers.buybackLoanedBook('${id}');UI.renderVypujckyTab();">${lang === 'en' ? 'Recover' : 'Vykoupit'} (${cost}× 📜)</button>
                        </div>`;
                }).join('')}
                    </div>` : ''}` : ''}
                    ${history.length > 0 ? `<div style="border-top:1px solid rgba(197,160,89,0.2);padding-top:6px;">
                      <div style="font-size:0.72rem;opacity:0.6;margin-bottom:4px;">${lang === 'en' ? 'Recent history' : 'Nedávná historie'}</div>
                      ${history.map(hh => `<div style="font-size:0.7rem;opacity:0.65;padding:1px 0;">${hh.problem ? '⚠️' : (hh.internal ? '📖' : '✓')} ${hh.bookId ? LibraryHelpers.bookTitle(hh.bookId, lang) : hh.bookTitle} — ${LibraryHelpers.borrowerName(hh, lang)}</div>`).join('')}
                    </div>` : ''}
                  </div>`;
            }
        }

        // Fallback (28.8.2026 fix) — pokud vůbec nic výš nepřidalo obsah
        // (typicky: jen tech_lenten_reading vyzkoumaný, žádná interní půjčka
        // ještě nenastala, žádná historie), ukázat aspoň vysvětlující text
        // místo prázdného orámovaného boxu.
        if (!h) {
            h = `<p style="opacity:0.7;font-style:italic;padding:12px;">${lang === 'en'
                ? 'Nothing to report yet — the brothers have not yet reached for a book on their own.'
                : 'Zatím není co hlásit — bratři si ještě sami od sebe žádnou knihu nevzali.'}</p>`;
        }

        el.innerHTML = h;
    },

};

// SCRIPTORIUM — Illuminated lending counter v1.2
// Append AFTER the closing }; of src/systems/LibrarySystem.js.
// Presentation only; keeps existing renderVypujckyTab logic and handlers.
(function installIlluminatedLendingCounter(system) {
    'use strict';
    if (system._ilLoanVisualVersion === '1.2') return;
    system._ilLoanVisualVersion = '1.2';
    const STYLE_ID = 'scriptorium-loan-visual-v12';
    const art = '/ui/illuminated/library/lending-counter.webp';
    const escape = value => String(value == null ? '' : value).replace(/[&<>"']/g,
        c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    // Measured on the approved asset, in percentages of the 800 x 400 viewBox.
    system._LENDING_WINDOW_NICHES = [
        { left: 50.5, top: 28.0, width: 35.5, height: 7.5 },
        { left: 50.5, top: 38.3, width: 35.5, height: 7.5 },
        { left: 50.5, top: 48.5, width: 35.5, height: 7.5 },
        { left: 50.5, top: 58.8, width: 35.5, height: 7.5 }
    ];
    const css = `
#library-vypujcky-content .il-loan-window {
    width:100%; max-width:800px; min-width:0; margin:14px auto 0;
    box-sizing:border-box; container: il-loan / inline-size;
    font-family:'Crimson Text',Georgia,serif;
    color:var(--ink-primary);
}
#library-vypujcky-content .il-loan-window *,
#library-vypujcky-content .il-loan-window *::before,
#library-vypujcky-content .il-loan-window *::after {box-sizing:border-box;}
#library-vypujcky-content .il-loan-frame {
    position:relative; isolation:isolate; min-width:0;
    border:1px solid var(--accent-gold); border-radius:4px; overflow:hidden;
    background:var(--bg-parchment); box-shadow:0 4px 14px color-mix(in srgb,var(--leather-dark) 25%,transparent);
}
#library-vypujcky-content .il-loan-art {
    display:block; width:100%; aspect-ratio:2/1; background:var(--leather-dark); pointer-events:none;
}
#library-vypujcky-content .il-loan-art svg {display:block; width:100%; height:100%;}
#library-vypujcky-content .il-loan-title {
    position:relative; margin:0; padding:10px 12px;
    text-align:center; font:700 15px/1.3 'Cinzel Decorative',Georgia,serif;
    color:var(--ink-primary); background:var(--bg-parchment);
    border-top:1px solid var(--accent-gold); overflow-wrap:anywhere;
}
#library-vypujcky-content .il-loan-actions {display:grid; grid-template-columns:minmax(0,1fr); gap:8px; padding:0 12px 12px;}
#library-vypujcky-content .il-loan-choice.craft-btn {
    display:flex !important; align-items:center; justify-content:center; text-align:center;
    width:100%; min-width:0 !important; max-width:none !important; min-height:44px !important;
    margin:0 !important; padding:8px 10px !important;
    font:700 15px/1.16 'Crimson Text',Georgia,serif !important;
    white-space:normal !important; overflow-wrap:anywhere; text-transform:none !important;
    letter-spacing:normal !important; color:var(--ink-primary) !important;
    background:var(--bg-parchment) !important; border:1px solid var(--accent-gold) !important;
    border-radius:3px !important; box-shadow:none !important; text-shadow:none !important;
    transform:none !important; cursor:pointer;
}
#library-vypujcky-content .il-loan-choice.craft-btn::before,
#library-vypujcky-content .il-loan-choice.craft-btn::after {content:none !important; display:none !important;}
#library-vypujcky-content .il-loan-choice.craft-btn:hover:not(:disabled) {
    background:color-mix(in srgb,var(--bg-parchment) 80%,var(--accent-gold)) !important;
    border-color:var(--ink-primary) !important;
}
#library-vypujcky-content .il-loan-choice.craft-btn:focus-visible {outline:2px solid var(--ink-primary) !important; outline-offset:-3px;}
#library-vypujcky-content .il-loan-choice.craft-btn:disabled {opacity:.72 !important; color:var(--ink-secondary) !important; cursor:not-allowed;}
/* Container width, not viewport: the game rail reduces the usable space. */
@container il-loan (min-width:700px) {
    #library-vypujcky-content .il-loan-title {
        position:absolute; left:55.5%; top:17%; width:25.5%; height:6.5%;
        padding:0; border:0; background:none;
        display:flex; align-items:center; justify-content:center;
        color:var(--accent-gold); font-size:clamp(11px,1.65cqi,14px); line-height:1.04;
        text-shadow:0 1px 2px var(--leather-dark);
    }
    #library-vypujcky-content .il-loan-actions {position:absolute; inset:0; display:block; padding:0; pointer-events:none;}
    #library-vypujcky-content .il-loan-choice.craft-btn {
        position:absolute; left:var(--il-x); top:var(--il-y); width:var(--il-w); height:var(--il-h);
        min-height:0 !important; padding:1px 8px !important;
        font-size:clamp(12px,1.8cqi,15px) !important; pointer-events:auto;
        background:color-mix(in srgb,var(--bg-parchment) 82%,transparent) !important;
    }
    /* Long or multilingual choices get their own full-width rows rather than clipping. */
    #library-vypujcky-content .il-loan-frame.il-loan-long .il-loan-title {position:relative; left:auto; top:auto; width:auto; height:auto; padding:10px 12px; border-top:1px solid var(--accent-gold); background:var(--bg-parchment); color:var(--ink-primary); font-size:15px; text-shadow:none;}
    #library-vypujcky-content .il-loan-frame.il-loan-long .il-loan-actions {position:relative; inset:auto; display:grid; padding:0 12px 12px; pointer-events:auto;}
    #library-vypujcky-content .il-loan-frame.il-loan-long .il-loan-choice.craft-btn {position:relative; left:auto; top:auto; width:100%; height:auto; min-height:44px !important; padding:8px 10px !important;}
}
/* Only existing direct children of Loans, never other Library tabs. */
#library-vypujcky-content > .il-loan-counter-panel,
#library-vypujcky-content > .il-loan-info-panel {
    max-width:800px; box-sizing:border-box; margin:0 auto 16px !important; min-width:0;
    overflow-wrap:anywhere; color:var(--ink-primary); font-family:'Crimson Text',Georgia,serif;
}
#library-vypujcky-content > .il-loan-counter-panel {padding:8px 0 0 !important;}
#library-vypujcky-content > .il-loan-counter-panel > div:first-child,
#library-vypujcky-content > .il-loan-info-panel > div:first-child {
    font-family:'Cinzel Decorative',Georgia,serif; font-size:15px !important; line-height:1.35;
}
#library-vypujcky-content > .il-loan-counter-panel > div:nth-child(2) {font-size:15px; line-height:1.4;}
#library-vypujcky-content > .il-loan-info-panel {
    background:var(--bg-card) !important; padding:14px !important;
    border:1px solid var(--accent-gold) !important; border-radius:4px !important;
    box-shadow:inset 0 0 0 2px var(--bg-parchment);
}
#library-vypujcky-content > .il-loan-info-panel > div:first-child {padding-bottom:7px; border-bottom:1px solid var(--accent-gold);}
#library-vypujcky-content > .il-loan-info-panel div[style*="display:flex"] {flex-wrap:wrap;}
#library-vypujcky-content > .il-loan-info-panel .craft-btn {white-space:normal !important; max-width:100%; overflow-wrap:anywhere;}
@media (max-width:760px) {
    #library-vypujcky-content > .il-loan-info-panel .craft-btn {min-height:44px !important;}
}
`;
    function ensureStyle() {
        if (document.getElementById(STYLE_ID)) return;
        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = css;
        document.head.appendChild(style);
    }
    system._lendingWindowSVG = function () {
        return `<svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><image href="${art}" x="0" y="0" width="800" height="400" preserveAspectRatio="xMidYMid meet"/></svg>`;
    };
    system._renderLendingWindow = function (headerText, buttons) {
        ensureStyle();
        const choices = (buttons || []).slice(0, 4);
        const long = choices.some(b => String(b.label || '').length > 32);
        const actions = choices.map((b, i) => {
            const n = this._LENDING_WINDOW_NICHES[i];
            return `<button type="button" class="craft-btn il-loan-choice" style="--il-x:${n.left}%;--il-y:${n.top}%;--il-w:${n.width}%;--il-h:${n.height}%;" ${b.disabled ? 'disabled' : `onclick="${escape(b.onclick)}"`}>${escape(b.label)}</button>`;
        }).join('');
        return `<div class="il-loan-window"><div class="il-loan-frame${long ? ' il-loan-long' : ''}"><div class="il-loan-art">${this._lendingWindowSVG()}</div><div class="il-loan-title">${escape(headerText)}</div>${actions ? `<div class="il-loan-actions">${actions}</div>` : ''}</div></div>`;
    };
    const originalRender = system.renderVypujckyTab;
    system.renderVypujckyTab = function (...args) {
        ensureStyle();
        const result = originalRender.apply(this, args);
        const root = document.getElementById('library-vypujcky-content');
        if (root) for (const child of root.children) {
            if (child.tagName !== 'DIV') continue;
            child.classList.add(child.querySelector('.il-loan-window') ? 'il-loan-counter-panel' : 'il-loan-info-panel');
        }
        return result;
    };
})(LibrarySystem);
