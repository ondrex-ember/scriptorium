// ─────────────────────────────────────────────────────────────
// HouseVoices — a brother speaks up when the player does something that concerns
// him (BrotherVoicesDB). Text only: no number in the game changes.
//   deed(id) → the deed is noted at most once per DEED_COOLDOWN_H (the fireside rumour
//              reads it via heard()), and the brother says a line at once, at most one
//              line per LINE_COOLDOWN_H in the whole house.
// living-community-mrd-2026-12-24 (step L-2)
// ─────────────────────────────────────────────────────────────

const HouseVoices = {

    H: 3600e3,
    LINE_COOLDOWN_H: 1,
    DEED_COOLDOWN_H: 12,

    // { name, icon } of the brother, or null when he is not in the house or will not speak.
    _speaker: function (who) {
        if (who === 'augustin') {
            // as the abbot's chaplain he travels with him
            const away = AbbotSystem._playerIsPrior() && (GameState.abbotLocation || 'present') !== 'present';
            return away ? null : { name: AbbotSystem.CURRENT.deputyName, icon: '✉️' };
        }
        const b = ((GameState.dormitorium && GameState.dormitorium.brothers) || []).find(x => x.rosterId === who);
        if (!b || HouseChapter.trustOf(b) <= HouseChapter.TRUST_SILENT) return null; // he does not trust the player: silent
        return DormitoriumRosterDB[who];
    },

    deed: function (id) {
        const voice = BrotherVoicesDB[id];
        const speaker = this._speaker(voice.who);
        if (!speaker) return;
        if (!GameState.houseVoices) GameState.houseVoices = { lastLineAt: 0, deeds: {}, nextLine: {} };
        const st = GameState.houseVoices, now = Date.now();
        if (now - (st.deeds[id] || 0) < this.DEED_COOLDOWN_H * this.H) return;
        st.deeds[id] = now;
        if (now - st.lastLineAt < this.LINE_COOLDOWN_H * this.H) return;
        st.lastLineAt = now;
        const i = (st.nextLine[id] || 0) % voice.lines.length;
        st.nextLine[id] = i + 1;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const line = lang === 'en' ? voice.lines[i].en : voice.lines[i].cs;
        UI.notifyPanel(`${speaker.icon} ${speaker.name}: ${lang === 'en' ? `“${line}”` : `„${line}“`}`, 'udalost');
    },

    // Deeds for GossipMill, same shape as its Chronicle events.
    heard: function () {
        const deeds = (GameState.houseVoices && GameState.houseVoices.deeds) || {};
        return Object.keys(deeds).filter(id => BrotherVoicesDB[id]).map(id => {
            const speaker = this._speaker(BrotherVoicesDB[id].who);
            return speaker ? { key: 'deed_' + id, subject: speaker.name, ts: deeds[id] } : null;
        }).filter(Boolean);
    },
};
