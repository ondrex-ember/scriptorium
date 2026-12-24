// ─────────────────────────────────────────────
// SCRIBE KIT — quill, quill case, scribe's belt, cushion, book case
// scribe-tools-mrd-2026-12-24. Nothing here is a condition: without the kit copying works as before.
// All numbers are game parameters [hypothesis]. Sources: quills were re-cut 3-4 times (Cadw, Tudor
// writing); leather pen cases hung from the belt (V&A O133556, O324195). The ink saved is a game
// abstraction (fewer blots).
// State: GameState.scribeKit { uses, recuts } — the quill now in hand. Its wear is not kept in
// toolUses, because crafting a new quill would reset it there.
// ─────────────────────────────────────────────
const ScribeKit = {
    QUILL_FOLIOS: 10,
    CASE_FOLIOS: 15,
    FREE_INK_EVERY: 5,
    RECUTS: 3,
    CUSHION_MULT: 0.8,
    BOOK_CASE_LOSS_MULT: 0.7,

    has: function (id) {
        return ((GameState.inventory && GameState.inventory[id]) || 0) > 0;
    },

    quillLife: function () {
        return this.has('quill_case') ? this.CASE_FOLIOS : this.QUILL_FOLIOS;
    },

    // Folios left in the quill in hand; 0 without a quill.
    usesLeft: function () {
        if (!this.has('quill')) return 0;
        return GameState.scribeKit ? GameState.scribeKit.uses : this.quillLife();
    },

    hasKnife: function () {
        return this.has('stone_knife') || this.has('iron_knife');
    },

    recutsLeft: function () {
        if (!this.has('scribes_belt') || !this.hasKnife()) return 0;
        return this.RECUTS - ((GameState.scribeKit && GameState.scribeKit.recuts) || 0);
    },

    nextFolioFreeInk: function () {
        return this.has('quill') && (this.usesLeft() - 1) % this.FREE_INK_EVERY === 0;
    },

    // One folio written with the quill. Returns 'recut', 'spent' or null.
    writeFolio: function () {
        if (!this.has('quill')) { delete GameState.scribeKit; return null; }
        const kit = GameState.scribeKit || (GameState.scribeKit = { uses: this.quillLife(), recuts: 0 });
        kit.uses--;
        if (kit.uses > 0) return null;
        if (this.recutsLeft() > 0) {
            kit.recuts++;
            kit.uses = this.quillLife();
            return 'recut';
        }
        Game.removeItem('quill', 1);
        delete GameState.scribeKit;
        return 'spent';
    },

    fatigue: function (base) {
        return this.has('cushion') ? base * this.CUSHION_MULT : base;
    },

    // A book lent outside the walls leaves in the case, if there is one and the loan carries any risk.
    packLoan: function (loan) {
        if (!(loan.lossChance > 0) || !this.has('scrinium_case')) return false;
        Game.removeItem('scrinium_case', 1);
        loan.lossChance *= this.BOOK_CASE_LOSS_MULT;
        loan.cased = true;
        return true;
    },

    // The case comes home with the book; with a lost book it is lost too.
    unpackLoan: function (loan) {
        if (loan.cased) Game.addItem('scrinium_case', 1);
    },

    renderStatus: function () {
        const part = (id, on, note) => `<span style="opacity:${on ? 1 : 0.45};white-space:nowrap;">${ItemsDB[id].icon} ${iName(id)}${note ? ': <strong>' + note + '</strong>' : (on ? ' ✓' : '')}</span>`;
        const quill = this.has('quill');
        const belt = this.has('scribes_belt');
        return `<div style="padding:8px 16px; margin:-8px 0 16px; display:flex; flex-wrap:wrap; gap:6px 16px; font-size:0.8rem;">`
            + part('quill', quill, quill ? t('scribeKit.folios').replace('{n}', this.usesLeft()).replace('{max}', Math.max(this.usesLeft(), this.quillLife())) : t('scribeKit.none'))
            + part('quill_case', this.has('quill_case'))
            + part('scribes_belt', belt, belt ? (this.hasKnife() ? t('scribeKit.recuts').replace('{n}', this.recutsLeft()) : t('scribeKit.noKnife')) : '')
            + part('cushion', this.has('cushion'))
            + `</div>`;
    },
};
