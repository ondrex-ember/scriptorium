// ─────────────────────────────────────────────────────────────
// HouseBonds — who gets along with whom in the house (BrotherBondsDB).
// Text only: nothing here changes any number.
// living-community-mrd-2026-12-24 (step L-1)
// ─────────────────────────────────────────────────────────────

const HouseBonds = {

    // Abbots who have already died, including the one just mourned (vacant see).
    _deadAbbotIds: function () {
        const names = (GameState.abbotLineageExtra || []).map(a => a.name);
        const current = GameState.knownAbbotId || 'bernard';
        const all = [{ id: 'bernard', name: AbbotSystem.CURRENT.name }].concat(AbbotSystem.CANDIDATES);
        return all.filter(a => names.includes(a.name) || (a.id === current && AbbotSystem._isVacant())).map(a => a.id);
    },

    // { name, icon | portraitUrl, role, state: 'here' | 'absent' | 'dead' } or null.
    _person: function (id) {
        if (id.startsWith('b_')) {
            const rec = DormitoriumRosterDB[id];
            const here = ((GameState.dormitorium && GameState.dormitorium.brothers) || []).some(b => b.rosterId === id);
            return rec ? { name: rec.name, icon: rec.icon, role: '', state: here ? 'here' : 'absent' } : null;
        }
        if (id.startsWith('k_')) {
            const rec = ConversiRosterDB[id];
            const here = (GameState.conversi || []).some(k => k.rosterId === id);
            return rec ? { name: rec.name, icon: rec.icon, role: 'lay', state: here ? 'here' : 'absent' } : null;
        }
        if (id === 'augustin') {
            return { name: AbbotSystem.CURRENT.deputyName, portraitUrl: AbbotSystem.CURRENT.deputyPortraitUrl,
                role: AbbotSystem._playerIsPrior() ? 'chaplain' : AbbotSystem.getCurrentAbbot().deputyName === AbbotSystem.CURRENT.deputyName ? 'prior' : 'scribe', state: 'here' };
        }
        const rec = id === 'bernard' ? AbbotSystem.CURRENT : AbbotSystem.CANDIDATES.find(c => c.id === id);
        if (!rec) return null;
        const isAbbot = id === (GameState.knownAbbotId || 'bernard');
        return { name: rec.name, portraitUrl: rec.portraitUrl, icon: '📿', role: isAbbot ? 'abbot' : 'elder',
            state: this._deadAbbotIds().includes(id) ? 'dead' : 'here' };
    },

    _face: function (p) {
        return p.portraitUrl
            ? `<img src="${p.portraitUrl}" alt="" style="width:22px; height:22px; border-radius:50%; object-fit:cover; object-position:50% 20%; vertical-align:middle;">`
            : p.icon;
    },

    _label: function (p) {
        return `${this._face(p)} ${p.name}${p.role ? ` <span style="font-weight:normal; opacity:0.6;">(${t('houseBonds.role.' + p.role)})</span>` : ''}`;
    },

    _html: function (bonds, meId, title) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const waiting = [];
        const cards = bonds.map(bd => {
            const people = [bd.a, bd.b].filter(id => id !== meId).map(id => this._person(id));
            if (people.some(p => !p || p.state === 'dead')) return '';
            const absent = people.filter(p => p.state === 'absent');
            if (absent.length) {
                absent.forEach(p => { if (!waiting.includes(p.name)) waiting.push(p.name); });
                return '';
            }
            const tension = bd.type === 'tension';
            return `<div style="padding:6px 8px; background:rgba(0,0,0,0.03); border-radius:6px; border-left:2px solid ${tension ? '#c0392b' : '#5a9a5a'};">
                      <div style="font-size:0.74rem; font-weight:bold;">${tension ? '⚡' : '🤍'} ${people.map(p => this._label(p)).join(tension ? ' × ' : ' + ')}</div>
                      <div style="font-size:0.72rem; opacity:0.8; font-style:italic; margin-top:2px; line-height:1.4;">${lang === 'en' ? bd.desc_en : bd.desc_cs}</div>
                    </div>`;
        }).join('');
        if (!cards && !waiting.length) return '';
        return `<div style="font-size:0.7rem; font-weight:bold; opacity:0.7; text-transform:uppercase; letter-spacing:0.06em;">${title}</div>
            <div style="font-size:0.7rem; opacity:0.6; margin:2px 0 6px;">${t('houseBonds.note')}</div>
            ${cards ? `<div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(min(100%, 260px), 1fr)); gap:6px;">${cards}</div>` : ''}
            ${waiting.length ? `<div style="font-size:0.7rem; opacity:0.65; margin-top:6px;">${t('houseBonds.waiting').replace('{names}', waiting.join(', '))}</div>` : ''}`;
    },

    // Detail of a brother (b_*) or a lay brother (k_*).
    forPerson: function (rosterId) {
        if (!rosterId) return '';
        const html = this._html(BrotherBondsDB.filter(bd => bd.a === rosterId || bd.b === rosterId), rosterId,
            t(rosterId.startsWith('k_') ? 'houseBonds.titleLay' : 'houseBonds.title'));
        return html ? `<div style="border-top:1px solid rgba(197,160,89,0.3); margin-top:8px; padding-top:8px;">${html}</div>` : '';
    },

    // Opat tab: bonds with at least one man from the head of the house.
    forHead: function () {
        const isHead = id => !/^[bk]_/.test(id);
        const html = this._html(BrotherBondsDB.filter(bd => isHead(bd.a) || isHead(bd.b)), null, t('houseBonds.titleHead'));
        return html ? `<div style="margin-bottom:16px;">${html}</div>` : '';
    },
};
