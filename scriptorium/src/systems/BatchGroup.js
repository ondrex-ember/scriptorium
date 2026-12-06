// ═══════════════════════════════════════════════════════════════════════════
// BatchGroup — render-only helper. A craft registers one aging instance per
// output unit (craftQty × registerInstance), all within the same millisecond
// loop. The UI shows one row per BATCH, not per unit: this clusters
// instances that share a key (e.g. baseType + phase) and were created within
// gapMs of each other. Never mutates state, so old saves work unchanged.
// pivovar-ui-batches (6.12.2026), schváleno Bouvard.
// ═══════════════════════════════════════════════════════════════════════════

const BatchGroup = {
    // list: instances with .createdAt; keyFn(inst) -> string (same key = may merge).
    // Returns [{ key, createdAt, count, first }] sorted by createdAt ascending.
    cluster: function (list, keyFn, gapMs) {
        const gap = (gapMs === undefined) ? 5000 : gapMs;
        const sorted = list.slice().sort((a, b) => a.createdAt - b.createdAt);
        const batches = [];
        sorted.forEach(inst => {
            const key = keyFn(inst);
            // Merge into the most recent batch with the same key if close enough
            for (let i = batches.length - 1; i >= 0; i--) {
                const b = batches[i];
                if (inst.createdAt - b.last > gap) break;
                if (b.key === key) { b.count++; b.last = inst.createdAt; return; }
            }
            batches.push({ key: key, createdAt: inst.createdAt, last: inst.createdAt, count: 1, first: inst });
        });
        return batches;
    },

    // One compact batch row: ×count · label | progress bar | days left.
    // o: { count, label, pct (0-100), remainDays }
    row: function (o) {
        const days = o.remainDays > 0 ? t('brewery.daysShort').replace('{n}', o.remainDays) : t('brewery.dueNow');
        return `<div style="display:grid; grid-template-columns:auto 1fr auto; gap:8px; align-items:center; margin-bottom:6px; font-size:0.78rem;">
            <span style="white-space:nowrap;">×${o.count}${o.label ? ' · ' + o.label : ''}</span>
            <div style="background:rgba(0,0,0,0.1); border-radius:4px; height:8px;"><div style="width:${o.pct}%; background:var(--accent-gold); height:8px; border-radius:4px;"></div></div>
            <span style="opacity:0.65; white-space:nowrap;">${days}</span>
        </div>`;
    },
};
