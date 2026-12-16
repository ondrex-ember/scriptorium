// HORTUS CONCLUSUS — Illuminated cloister garth skin v1.0.
// Presentation only: keep CemeterySystem, NecrologySystem, the save and Game actions intact.
// Loaded immediately AFTER NecrologySystem.js.
(() => {
    'use strict';
    if (typeof CemeterySystem === 'undefined' || typeof NecrologySystem === 'undefined') return;
    const C = CemeterySystem, N = NecrologySystem;
    if (C._hortusSkinV1) return;
    C._hortusSkinV1 = true;
    const originalScene = C.renderCloisterScene;
    const originalDetail = N.garthDetail;
    const root = '/ui/illuminated/cloister/';
    const assets = ['stone-chest', 'plain-slab', 'gothic-chest', 'stone-curb', 'moss-slab', 'trefoil-chest'];
    const enabled = () => typeof document !== 'undefined' && document.body &&
        document.body.classList.contains('design-iluminovana');
    const rnd = i => { const n = Math.sin(i * 127.1 + 31.7) * 43758.5453; return n - Math.floor(n); };
    const f = n => Number(n.toFixed(2));
    const pic = (file, x, y, w, h, extra = '', aspect = 'xMidYMid meet') =>
        `<image href="${root}${file}.webp" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" preserveAspectRatio="${aspect}" ${extra}/>`;
    const assetFor = grave => assets[Math.abs(Number(grave.ts)) % assets.length];
    // Same astronomical boundaries as the header. Snow weather always wins.
    function gardenSeason(env) {
        if (env.isSnow) return 'snow';
        let month, day;
        if (typeof TimeSys !== 'undefined' && typeof TimeSys.gameDateKey === 'function') {
            const parts = TimeSys.gameDateKey().split('-').map(Number);
            month = parts[1]; day = parts[2];
        } else {
            const now = new Date();
            month = now.getMonth() + 1; day = now.getDate();
        }
        const md = month * 100 + day;
        if (md >= 923 && md < 1221) return 'autumn';
        if (md >= 1221 || md < 320) return 'winter';
        // Spring and summer share the flowering approved landscape.
        return 'bloom';
    }
    function palette(env) {
        const night = env.isNight, morning = env.timeSlot === 'morning', evening = env.timeSlot === 'evening';
        const rain = !env.isSnow && env.condition === 'rain';
        const base = night ? 'brightness(.52) saturate(.58)' :
            morning ? 'brightness(.92) saturate(.82) sepia(.08)' :
            evening ? 'brightness(.78) saturate(.78) sepia(.19)' :
            'brightness(1.02) saturate(.91)';
        const object = night ? 'brightness(.6) saturate(.63)' :
            evening ? 'brightness(.8) saturate(.83) sepia(.12)' : 'brightness(.94) saturate(.86)';
        return { base: base + (rain ? ' brightness(.85) saturate(.85)' : ''),
            object: object + (rain ? ' brightness(.88)' : ''),
            tint: night ? '#22354f' : rain ? '#647988' : morning ? '#d2bc9f' : '#c69a62',
            alpha: night ? .18 : rain ? .11 : morning || evening ? .07 : 0 };
    }
    const sceneCSS = `<style>
      .hortus-scroll{width:100%;min-width:0;max-width:100%;overflow-x:auto;overflow-y:hidden;scrollbar-color:var(--accent-gold) var(--leather-dark);background:#242820}
      .hortus-scene{display:block;width:100%;height:auto;box-sizing:border-box;border:3px double var(--accent-gold);border-radius:8px 8px 0 0;isolation:isolate}
      .hortus-scene .garth-grave{cursor:pointer;outline:none}
      .hortus-scene .hortus-focus{opacity:0;fill:none;stroke:#e6cc91;stroke-width:1.2;pointer-events:none}
      .hortus-scene .garth-grave:hover .hortus-focus,.hortus-scene .garth-grave:focus-visible .hortus-focus{opacity:.9}
      .hortus-water-flow{stroke-dasharray:3 2;animation:hortusFlow 1.15s linear infinite}
      .hortus-water-ring{transform-box:fill-box;transform-origin:center;animation:hortusRipple 2.45s ease-out infinite}
      .hortus-rain{animation:hortusRain .95s linear infinite}
      .hortus-snow{animation:hortusSnow 6s linear infinite}
      .hortus-fog{animation:hortusFog 14s ease-in-out infinite alternate}
      .hortus-sway{animation:hortusSway 9s ease-in-out infinite alternate}
      @keyframes hortusFlow{to{stroke-dashoffset:-10}}
      @keyframes hortusRipple{from{transform:scale(.3);opacity:.73}to{transform:scale(1.25);opacity:0}}
      @keyframes hortusRain{from{transform:translate(24px,-230px)}to{transform:translate(-36px,230px)}}
      @keyframes hortusSnow{from{transform:translate(-8px,-240px)}to{transform:translate(16px,240px)}}
      @keyframes hortusFog{from{transform:translateX(-22px);opacity:.13}to{transform:translateX(26px);opacity:.37}}
      @keyframes hortusSway{from{opacity:.4}to{opacity:.65}}
      @media(max-width:750px){.hortus-scroll[data-expanded="true"] .hortus-scene{min-width:720px}}
      @media(prefers-reduced-motion:reduce){.hortus-scene *,.hortus-detail *{animation:none!important}}
    </style>`;
    // Real entities are recovered from the original render, not from a new list.
    // The positions below affect appearance only (same 4 / 10 original slots).
    const expandedCoords = [
        [65,180],[147,180],[229,180],[451,180],[533,180],[615,180],
        [115,226],[222,226],[458,226],[565,226]
    ];
    const collapsedCoords = [[112,184],[568,184],[221,184],[459,184]];
    function graveArt(grave, x, y, expanded, front, season, grade) {
        const name = assetFor(grave), winter = season === 'snow';
        const width = expanded ? (front ? 65 : 54) : 65;
        const height = expanded ? (front ? 38 : 32) : 38;
        const shadow = `<ellipse cx="${x+1}" cy="${y-1}" rx="${f(width*.44)}" ry="${f(height*.13)}" fill="#14190f" opacity=".37"/>`;
        const art = `<g pointer-events="none" style="filter:${grade}">${shadow}${pic('graves/' + name + (winter ? '-snow' : ''),x-width/2,y-height,width,height,'','none')}</g>`;
        const focus = `<rect class="hortus-focus" fill="none" stroke="#e6cc91" opacity="0" x="${f(x-width/2-3)}" y="${f(y-height-3)}" width="${width+6}" height="${height+6}" rx="7"/>`;
        // Original wrapper retains its own transparent hit rect, aria label,
        // inline click + keyboard handlers. This adds a larger, non-overlapping target.
        const hit = expanded
            ? `<rect x="${x-39}" y="${front ? 188 : 127}" width="78" height="${front ? 42 : 60}" fill="transparent"/>`
            : `<rect x="${x-52}" y="91" width="104" height="105" fill="transparent"/>`;
        return N.garthGraveGroup(grave, art + focus + hit, x, y-7);
    }
    function weather(env, id, width, height, detail=false) {
        let out = '';
        if (env.isSnow) {
            for(let i=0;i<(detail?22:48);i++) {
                out += `<circle class="hortus-snow" cx="${f(rnd(i+8)*width)}" cy="${f(rnd(i+92)*height)}" r="${f(.55+rnd(i+30)*1.1)}" fill="#eaf0f3" opacity="${f(.32+rnd(i+86)*.43)}" style="animation-delay:-${f(rnd(i+70)*6)}s"/>`;
            }
        } else if (env.condition === 'rain') {
            for(let i=0;i<(detail?24:56);i++) {
                const x=rnd(i+10)*(width+40), y=rnd(i+56)*height;
                out += `<line class="hortus-rain" x1="${f(x)}" y1="${f(y)}" x2="${f(x-6)}" y2="${f(y+14)}" stroke="#bfd0da" stroke-width=".7" opacity=".32" style="animation-delay:-${f(rnd(i+40)*.95)}s"/>`;
            }
        } else if (env.isFog) {
            out += `<ellipse class="hortus-fog" cx="${width*.28}" cy="${height*.67}" rx="${width*.35}" ry="${height*.2}" fill="url(#${id}-fog)"/><ellipse class="hortus-fog" cx="${width*.73}" cy="${height*.79}" rx="${width*.34}" ry="${height*.17}" fill="url(#${id}-fog)" style="animation-delay:-6s"/>`;
        }
        return out;
    }
    const defs = id => `<defs><radialGradient id="${id}-fog"><stop stop-color="#b9c9cd" stop-opacity=".8"/><stop offset="1" stop-color="#b9c9cd" stop-opacity="0"/></radialGradient><radialGradient id="${id}-vig"><stop offset=".46" stop-color="#10140e" stop-opacity="0"/><stop offset="1" stop-color="#10140e" stop-opacity=".36"/></radialGradient></defs>`;
    function fountain(env) {
        if (env.isSnow) return ''; // snow/frost plate, no exposed animated jet
        const opacity=env.isNight?.38:.62;
        return `<g pointer-events="none" opacity="${opacity}" stroke-linecap="round" fill="none">
          <path class="hortus-water-flow" d="M326 132 Q324 142 324 152 M354 132 Q356 142 356 152 M340 120 Q339 125 340 131" stroke="#d7e5df" stroke-width=".7"/>
          <ellipse class="hortus-water-ring" cx="340" cy="152" rx="14" ry="3" stroke="#d9e8dd" stroke-width=".6"/>
          <ellipse class="hortus-water-ring" cx="340" cy="152" rx="14" ry="3" stroke="#d9e8dd" stroke-width=".5" style="animation-delay:-1.2s"/>
        </g>`;
    }
    C.renderCloisterScene = function(cem,lang,isExpanded) {
        const originalMarkup = originalScene.apply(this, arguments);
        if (!enabled()) return originalMarkup;
        try {
            const graves = cem && Array.isArray(cem.graves) ? cem.graves : [];
            const slots = isExpanded ? this.CLOISTER_MAP_SLOTS : this.CLOISTER_MAP_COORDS_COLLAPSED.length;
            const coords = isExpanded ? expandedCoords : collapsedCoords;
            if (slots !== coords.length) return originalMarkup;
            // Bind the new hit targets to precisely the groups upstream created.
            const calls = Array.from(originalMarkup.matchAll(/<g class="garth-grave"[^>]*\bonclick="Game\.showGraveDetail\((\d+), 'cloister'\)"/g));
            const totalGroups = (originalMarkup.match(/<g class="garth-grave"/g)||[]).length;
            if (calls.length !== totalGroups || calls.length !== Math.min(graves.length,slots)) return originalMarkup;
            const byTs = new Map(graves.map(g => [String(g.ts),g]));
            if (byTs.size !== graves.length) return originalMarkup;
            const seen = new Set();
            const entities = calls.map(m => {
                if (seen.has(m[1]) || !byTs.has(m[1]) || !Number.isSafeInteger(Number(m[1]))) throw new Error('Unrecognized garth entity');
                seen.add(m[1]); return byTs.get(m[1]);
            });
            const env=this._getCemeteryEnv(), season=gardenSeason(env), grade=palette(env);
            const art=entities.map((g,i)=>graveArt(g,coords[i][0],coords[i][1],!!isExpanded,i>=6,season,grade.object)).join('');
            const label=lang==='en'?'Cloister Garth':'Rajský dvůr';
            const view=isExpanded?'0 0 680 230':'0 62 680 168';
            return `${sceneCSS}<div class="hortus-scroll" data-expanded="${!!isExpanded}" ${isExpanded?'tabindex="0" role="region" aria-label="'+label+'"':''}>
              <svg class="hortus-scene" xmlns="http://www.w3.org/2000/svg" viewBox="${view}" width="100%" role="group" aria-label="${label}">
                ${defs('hortus-map')}
                <rect width="680" height="230" fill="#33382a"/>
                <g style="filter:${grade.base}">${pic('environment/'+season,0,0,680,230)}</g>
                <rect width="680" height="230" fill="${grade.tint}" opacity="${grade.alpha}" pointer-events="none"/>
                ${fountain(env)}
                ${art}
                <g pointer-events="none">${weather(env,'hortus-map',680,230)}</g>
              </svg></div>`;
        } catch (error) {
            console.warn('[Hortus] Original cloister view retained:',error);
            return originalMarkup;
        }
    };
    const detailCSS = `<style>
      #ns-modal-overlay .ns-modal:has(.hortus-detail){border:4px double var(--accent-gold);border-radius:12px;box-shadow:0 12px 45px rgba(0,0,0,.68)}
      #ns-modal-overlay .ns-modal:has(.hortus-detail) .ns-modal-title{font-family:'Cinzel Decorative',Georgia,serif;font-size:clamp(16px,4.7vw,21px);letter-spacing:.035em;overflow-wrap:anywhere}
      #ns-modal-overlay .ns-modal:has(.hortus-detail) .ns-modal-btn{border:3px double var(--accent-gold);border-radius:8px;min-height:44px}
      .hortus-detail{white-space:normal;text-align:center;color:var(--ink-primary)}
      .hortus-detail-scene{width:100%;aspect-ratio:1.75;overflow:hidden;border:3px double var(--accent-gold);border-radius:10px 10px 5px 5px;background:#282c22;margin-bottom:12px;box-sizing:border-box}
      .hortus-detail-scene svg{width:100%;height:100%;display:block}
      .hortus-detail-record{padding:10px 12px;text-align:left;border-block:1px solid var(--accent-gold);background:var(--bg-card);border-radius:3px;overflow-wrap:anywhere}
      .hortus-detail-record > div > div{padding:3px 0}
    </style>`;
    N.garthDetail = function(grave,lang) {
        const detail=originalDetail.apply(this,arguments);
        if (!enabled() || !detail || typeof detail.bodyHtml !== 'string') return detail;
        try {
            if (!grave || !Number.isSafeInteger(Number(grave.ts))) return detail;
            const env=C._getCemeteryEnv(), season=gardenSeason(env), grade=palette(env);
            const sprite=assetFor(grave)+(season==='snow'?'-snow':'');
            const scene=`<div class="hortus-detail-scene" aria-hidden="true"><svg viewBox="0 0 320 183" xmlns="http://www.w3.org/2000/svg" focusable="false">
              ${defs('hortus-detail')}
              <g style="filter:${grade.base}">${pic('detail/'+season,0,0,320,183)}</g>
              <ellipse cx="160" cy="148" rx="68" ry="14" fill="#151a10" opacity=".26"/>
              <g style="filter:${grade.object}">${pic('graves/'+sprite,100,68,120,91)}</g>
              <rect width="320" height="183" fill="url(#hortus-detail-vig)"/>
              <g pointer-events="none">${weather(env,'hortus-detail',320,183,true)}</g>
              <g stroke="#b79b63" stroke-width=".65" fill="none" opacity=".8"><path d="M5 22V5H22 M298 5H315V22 M5 161V178H22 M298 178H315V161"/></g>
            </svg></div>`;
            return Object.assign({},detail,{bodyHtml:sceneCSS+detailCSS+'<div class="hortus-detail">'+scene+'<div class="hortus-detail-record">'+detail.bodyHtml+'</div></div>'});
        } catch(error) {
            console.warn('[Hortus] Original necrology detail retained:',error);
            return detail;
        }
    };
})();
