// ─────────────────────────────────────────────────────────────
// NecrologySystem — record and presentation of the dead of the community.
// Phase 1a (MRD cloister-garth-necrology-mrd-2026-12-16): Cloister Garth only.
//   - recordDeath   : builds the garth grave record at the moment of death
//   - garthDetail   : content of the grave modal (opened by TemplumManager.showGraveDetail)
//   - garthGraveGroup: clickable wrapper for a grave drawn on the garth map
//   - renderGarthList: the "who is laid to rest" list under the map, with paging
// Later phases (not built yet): post-succession line, family tree, parish
// and normal-cemetery graves. Chronicon: ids only (personId), no write-back.
// ─────────────────────────────────────────────────────────────

const NecrologySystem = {

    GARTH_LIST_PAGE: 15,
    _garthListLimit: 15,

    _esc: function (v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    },

    _lang: function () {
        return (GameState.settings && GameState.settings.language) || 'cs';
    },

    // Garth grave record written when a brother / lay brother dies.
    // The first five fields are the original record; personId, hiredAt and
    // post are additive (older graves simply lack them).
    recordDeath: function (entity, isBrother, cause) {
        const rec = {
            name: entity.name,
            rosterId: entity.rosterId || null,
            ts: Date.now(),
            cause: cause,
            wasBrother: isBrother,
        };
        if (entity.id) rec.personId = entity.id;
        if (entity.hiredAt) rec.hiredAt = entity.hiredAt;
        const post = isBrother ? entity.assignedTab : entity.task;
        if (post) rec.post = post;
        return rec;
    },

    // The 3 historical graves seeded by SaveManager store the Czech title in
    // the name ("Bratr …", "Konvrš …"). The standing is shown separately and
    // localised, so the title is dropped at display time (save untouched).
    displayName: function (grave) {
        return String((grave && grave.name) || '').replace(/^(Bratr|Konvrš)\s+/, '');
    },

    _causeName: function (grave, lang) {
        const def = (typeof HealthConditionsDB !== 'undefined') ? HealthConditionsDB[grave.cause] : null;
        return def ? (lang === 'en' ? def.name_en : def.name) : (grave.cause || '');
    },

    _plural: function (n, forms, lang) {
        const f = String(forms).split('|');
        if (lang === 'en') return n === 1 ? f[0] : f[1];
        if (n === 1) return f[0];
        return (n >= 2 && n <= 4) ? f[1] : f[2];
    },

    // Length of service in whole real-time units, same scale as TemplumSystem._timeAgo.
    _spanText: function (ms, lang) {
        const days = Math.floor(ms / (24 * 3600000));
        if (days < 1) return t('necrology.span.lessThanDay');
        let n, forms;
        if (days < 30) { n = days; forms = t('necrology.span.day'); }
        else if (days < 365) { n = Math.round(days / 30); forms = t('necrology.span.month'); }
        else { n = Math.round(days / 365); forms = t('necrology.span.year'); }
        return n + ' ' + this._plural(n, forms, lang);
    },

    _postLabel: function (grave) {
        if (!grave.post) return '';
        if (grave.wasBrother) {
            const spec = (typeof DormitoriumSpecializationDB !== 'undefined') ? DormitoriumSpecializationDB[grave.post] : null;
            if (spec) return (spec.icon ? spec.icon + ' ' : '') + (this._lang() === 'en' ? spec.name_en : spec.name);
            return grave.post;
        }
        const key = grave.post === 'trapline' ? 'trapline.taskLabel' : 'necrology.workplace.' + grave.post;
        const label = t(key);
        return label === key ? grave.post : label;
    },

    _rosterRec: function (grave) {
        if (!grave.rosterId) return null;
        if (grave.wasBrother) return (typeof DormitoriumRosterDB !== 'undefined') ? DormitoriumRosterDB[grave.rosterId] || null : null;
        return (typeof ConversiRosterDB !== 'undefined') ? ConversiRosterDB[grave.rosterId] || null : null;
    },

    // Roster bonds exist for lay brothers only (ConversiBondsDB).
    _bonds: function (grave, lang) {
        if (grave.wasBrother || !grave.rosterId || typeof ConversiBondsDB === 'undefined') return [];
        const out = [];
        ConversiBondsDB.forEach(function (bd) {
            if (bd.a !== grave.rosterId && bd.b !== grave.rosterId) return;
            const otherId = bd.a === grave.rosterId ? bd.b : bd.a;
            const other = (typeof ConversiRosterDB !== 'undefined') ? ConversiRosterDB[otherId] : null;
            if (!other) return;
            out.push({ name: other.name, desc: lang === 'en' ? bd.desc_en : bd.desc_cs });
        });
        return out;
    },

    // Content for the grave modal. Returns { icon, title, bodyHtml }.
    garthDetail: function (grave, lang) {
        const self = this;
        const row = function (label, value) {
            return '<div><strong>' + self._esc(label) + ':</strong> ' + value + '</div>';
        };
        const rest = (typeof TemplumSystem !== 'undefined') ? TemplumSystem._timeAgo(grave.ts, lang) : '';
        let body = '<div style="font-size:0.85rem; line-height:1.8;">';
        body += row(t('necrology.standingLabel'), this._esc(grave.wasBrother ? t('necrology.standing.brother') : t('necrology.standing.lay')));
        const post = this._postLabel(grave);
        if (post) body += row(t('necrology.postLabel'), this._esc(post));
        if (grave.hiredAt && grave.ts > grave.hiredAt) {
            body += row(t('necrology.servedLabel'), this._esc(this._spanText(grave.ts - grave.hiredAt, lang)));
        }
        body += row(t('necrology.causeLabel'), this._esc(this._causeName(grave, lang)));
        body += row(t('necrology.restLabel'), this._esc(rest));
        body += '</div>';

        const rec = this._rosterRec(grave);
        const origin = rec ? (lang === 'en' ? rec.origin_en : rec.origin_cs) : '';
        if (origin) {
            body += '<div style="margin-top:10px; font-size:0.78rem; line-height:1.5; font-style:italic; opacity:0.85;">' + this._esc(origin) + '</div>';
        }
        const bonds = this._bonds(grave, lang);
        if (bonds.length) {
            body += '<div style="margin-top:10px; font-size:0.78rem; line-height:1.5;"><strong>' + this._esc(t('necrology.bondsLabel')) + ':</strong>';
            bonds.forEach(function (b) {
                body += '<div style="margin-top:3px;"><strong>' + self._esc(b.name) + '</strong> — <span style="opacity:0.85;">' + self._esc(b.desc) + '</span></div>';
            });
            body += '</div>';
        }
        body += '<div style="margin-top:10px; font-style:italic; opacity:0.7; font-size:0.78rem;">Requiescat in pace.</div>';

        return { icon: grave.wasBrother ? '📿' : '✝️', title: this.displayName(grave), bodyHtml: body };
    },

    // Wraps a garth-map grave (already drawn as innerSvg) into a clickable group.
    garthGraveGroup: function (grave, innerSvg, cx, cy) {
        const ts = Number(grave.ts);
        if (!Number.isFinite(ts)) return innerSvg;
        const name = this._esc(this.displayName(grave));
        const call = "Game.showGraveDetail(" + ts + ", 'cloister')";
        return '<g class="garth-grave" role="button" tabindex="0" aria-label="' + name + '"' +
            ' onclick="' + call + '"' +
            ' onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();' + call + ';}"' +
            ' style="cursor:pointer;">' +
            '<title>' + name + '</title>' + innerSvg +
            '<rect x="' + (cx - 20) + '" y="' + (cy - 12) + '" width="40" height="26" fill="transparent"/></g>';
    },

    // List under the garth map. graves = newest first.
    renderGarthList: function (graves, lang) {
        const self = this;
        const limit = Math.max(this.GARTH_LIST_PAGE, this._garthListLimit);
        let h = graves.slice(0, limit).map(function (g) {
            const icon = g.wasBrother ? '📿' : '✝️';
            const ago = (typeof TemplumSystem !== 'undefined') ? TemplumSystem._timeAgo(g.ts, lang) : '';
            return `<div onclick="Game.showGraveDetail(${g.ts}, 'cloister')" style="cursor:pointer; font-size:0.72rem; opacity:0.8; margin-top:6px;">
                          ${icon} <strong>${self._esc(self.displayName(g))}</strong> <span style="opacity:0.65;">— ${self._esc(self._causeName(g, lang))} · ${ago}</span>
                          <div style="font-size:0.62rem; opacity:0.5; font-style:italic;">Requiescat in pace.</div>
                        </div>`;
        }).join('');
        const more = graves.length - limit;
        if (more > 0) {
            h += `<div onclick="NecrologySystem.showOlder()" style="cursor:pointer; margin-top:10px; font-size:0.72rem; font-weight:bold; color:#5a7a5a;">▼ ${self._esc(t('necrology.showOlder').replace('{n}', more))}</div>`;
        }
        return h;
    },

    showOlder: function () {
        this._garthListLimit += this.GARTH_LIST_PAGE;
        const el = document.getElementById('home-templum-content');
        if (el && typeof TemplumSystem !== 'undefined') el.innerHTML = TemplumSystem.renderTemplumTab();
    },
};
