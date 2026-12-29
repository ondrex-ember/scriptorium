// HORTUS CONCLUSUS — Illuminated cloister garth skin v1.1.1 — permanent lantern fixtures.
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
    // Read the same weather cache as the cemetery; never fetch or change game state.
    function atmosphere(raw) {
        const dateKey = typeof TimeSys !== 'undefined' && typeof TimeSys.gameDateKey === 'function'
            ? TimeSys.gameDateKey() : new Date().toLocaleDateString('sv-SE', {timeZone:'Europe/Prague'});
        const date = new Date(dateKey+'T12:00:00Z');
        const day = Number.isFinite(date.getTime()) ? Math.floor((date - Date.UTC(date.getUTCFullYear(),0,1))/86400000)+1 : 90;
        // Seasonal fallback uses the WeatherSystem forecast coordinates (Olomouc
        // by default); cached daily forecast overrides it.
        const loc=typeof WeatherSystem!=='undefined'?WeatherSystem:{};
        const lat=(Number.isFinite(loc.lat)?Math.max(-66,Math.min(66,loc.lat)):49.5938)*Math.PI/180;
        const lon=Number.isFinite(loc.lon)?loc.lon:17.2509;
        const dec=23.44*Math.PI/180*Math.sin(2*Math.PI*(day-80)/365.25);
        const length=24*Math.acos(Math.max(-1,Math.min(1,(Math.sin(-.833*Math.PI/180)-Math.sin(lat)*Math.sin(dec))/(Math.cos(lat)*Math.cos(dec)))))/Math.PI;
        const dst=Number.isFinite(date.getTime()) && new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Prague',timeZoneName:'shortOffset'}).format(date).includes('GMT+2');
        const b=2*Math.PI*(day-81)/364;
        const equation=(9.87*Math.sin(2*b)-7.53*Math.cos(b)-1.5*Math.sin(b))/60;
        const noon=12+(15-lon)/15+(dst?1:0)-equation;
        let rise=noon-length/2, set=noon+length/2;
        const daily=typeof WeatherSystem!=='undefined' && WeatherSystem.cache && WeatherSystem.cache.daily;
        const solarHour=s=>{const m=typeof s==='string' && s.match(/T(\d{2}):(\d{2})/);return m?+m[1]+m[2]/60:NaN;};
        if (daily && Array.isArray(daily.time)) {
            const i=daily.time.indexOf(dateKey), r=solarHour(daily.sunrise?.[i]), s=solarHour(daily.sunset?.[i]);
            if (i>=0 && r>=0 && s<24 && s>r) {rise=r;set=s;}
        }
        const hour=Number.isFinite(raw.hourFrac)?raw.hourFrac:new Date().getHours();
        const morning=hour>=rise-.65 && hour<rise+1.15, evening=hour>=set-1.15 && hour<set+.65;
        const phase=morning?'morning':evening?'evening':hour<rise-.65||hour>=set+.65?'night':'day';
        const clamp=x=>Math.max(0,Math.min(1,x));
        const lights=clamp(Math.max((rise+.2-hour)/.6,(hour-set+.2)/.6));
        // Explicit WMO weather categories (including freezing precipitation and snow showers).
        const code=raw.weatherCode;
        let kind='unknown';
        if (code===0||code===1) kind='clear';
        else if (code===2) kind='partly';
        else if (code===3) kind='cloudy';
        else if (code===45||code===48) kind='fog';
        else if ([71,73,75,77,85,86].includes(code)||raw.isSnow) kind='snow';
        else if ([95,96,99].includes(code)) kind='storm';
        else if ([51,53,55,56,57].includes(code)) kind='drizzle';
        else if ([61,63,65,66,67,80,81,82].includes(code)) kind='rain';
        else if (raw.isFog) kind='fog';
        else if (raw.isCloudy) kind='cloudy';
        else if (raw.condition==='rain') kind='rain';
        return {...raw,kind,timeSlot:phase,isNight:phase==='night',isSnow:kind==='snow',lights,
            warmSeason:date.getUTCMonth()>=3&&date.getUTCMonth()<=8,sunAbove:hour>=rise&&hour<=set,solarProgress:clamp((hour-rise)/(set-rise)),moonProgress:clamp(((hour>=set?hour-set:hour+24-set))/(24-set+rise)),hourFrac:hour};
    }
    function palette(env) {
        const night=env.isNight, twilight=env.timeSlot==='morning'||env.timeSlot==='evening';
        const wet=['rain','drizzle','storm'].includes(env.kind), cloudy=env.kind==='cloudy', fog=env.kind==='fog';
        const brightness=night?.46:twilight?(.88-.42*env.lights):env.kind==='clear'?1.09:env.kind==='partly'?1.02:wet?.82:cloudy?.91:.96;
        const factor=night&&wet?.89:1;
        const b=brightness*factor;
        return {base:{sat:night?.65:wet?.68:cloudy?.82:1,r:b*(night?.76:twilight?1.07:wet?.94:1.02),g:b*(night?.92:1),b:b*(night?1.15:twilight?.89:wet?1.07:1)},
            object:{sat:night?.69:wet?.74:.95,r:(night?.54:b)*(night?.86:1),g:night?.62:b,b:night?.78:b},
            tint:night?'#111f37':fog?'#c3cdd0':wet?'#506879':twilight?'#bc8954':'#000000',
            alpha:night?.12:fog?.1:wet?.06:twilight?.045:0};
    }
    const colorFilter=(id,g)=>`<filter id="${id}" x="-3%" y="-3%" width="106%" height="106%" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="${g.sat}"/><feColorMatrix type="matrix" values="${f(g.r)} 0 0 0 0 0 ${f(g.g)} 0 0 0 0 0 ${f(g.b)} 0 0 0 0 0 1 0"/></filter>`;
    function skyStyle(env) {
        const n=env.isNight, tw=env.timeSlot==='morning'||env.timeSlot==='evening';
        const clear=env.kind==='clear', part=env.kind==='partly';
        if(n) return [clear?'#132238':'#233044',clear?'#506782':'#455369',clear?.88:part?.51:.27];
        if(tw) {
            if(env.lights>.72) return [clear?'#34455f':'#465469',clear?'#907e83':'#737780',clear?.86:part?.55:.30];
            return [clear?'#718da5':'#687685',clear?'#d8ad85':'#b0a7a0',clear?.9:part?.60:.30];
        }
        if(clear) return ['#7196b5','#b4cbd7',.87];
        if(part) return ['#7a92a8','#bac8d0',.46];
        if(env.kind==='storm') return ['#394555','#80909e',.38];
        if(env.kind==='fog') return ['#b2bcc0','#d3d9d8',.52];
        if(env.kind==='snow') return ['#8c9da9','#c9d4db',.26];
        if(['rain','drizzle'].includes(env.kind)) return ['#536474','#929faa',.34];
        return ['#76828d','#b2b9bc',.12];
    }
    function defs(id,env,season,detail=false) {
        const grade=palette(env), colors=skyStyle(env);
        return `<defs data-hortus-role="defs">${colorFilter(id+'-base',grade.base)}${colorFilter(id+'-object',grade.object)}
          <radialGradient id="${id}-fog"><stop stop-color="#b9c9cd" stop-opacity=".85"/><stop offset="1" stop-color="#b9c9cd" stop-opacity="0"/></radialGradient>
          <radialGradient id="${id}-vig"><stop offset=".46" stop-color="#10140e" stop-opacity="0"/><stop offset="1" stop-color="#10140e" stop-opacity=".36"/></radialGradient>
          <radialGradient id="${id}-halo"><stop stop-color="#ffdc99" stop-opacity=".85"/><stop offset=".24" stop-color="#ffc16a" stop-opacity=".43"/><stop offset=".58" stop-color="#de8a35" stop-opacity=".15"/><stop offset="1" stop-color="#d98635" stop-opacity="0"/></radialGradient>
          <radialGradient id="${id}-pool"><stop stop-color="#ffd59b" stop-opacity=".32"/><stop offset=".5" stop-color="#edb46e" stop-opacity=".13"/><stop offset="1" stop-color="#efac58" stop-opacity="0"/></radialGradient>
          <radialGradient id="${id}-moon"><stop stop-color="#d5e5f5" stop-opacity=".42"/><stop offset="1" stop-color="#bccfe6" stop-opacity="0"/></radialGradient>
          <radialGradient id="${id}-glass"><stop stop-color="#ffe2a2"/><stop offset=".75" stop-color="#c99455"/><stop offset="1" stop-color="#7e5634"/></radialGradient>
          <radialGradient id="${id}-sun"><stop stop-color="#fff5ce" stop-opacity=".75"/><stop offset=".35" stop-color="#fae8b3" stop-opacity=".22"/><stop offset="1" stop-color="#fff3c8" stop-opacity="0"/></radialGradient>
          <linearGradient id="${id}-sky" x1="0%" x2="0%" y1="0%" y2="100%"><stop stop-color="${colors[0]}"/><stop offset="1" stop-color="${colors[1]}"/></linearGradient>
          ${detail?'':`<mask id="${id}-sky-mask" x="0" y="0" width="680" height="230" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" style="mask-type:alpha">${pic('effects/sky-'+season,0,0,680,230,'','none')}</mask>`}
          </defs>`;
    }
    function sky(env,id) {
        const opacity=skyStyle(env)[2], clear=env.kind==='clear', part=env.kind==='partly';
        let art=`<rect width="680" height="75" fill="url(#${id}-sky)" opacity="${opacity}"/>`;
        if(env.isNight && (clear||part)) {
            for(let i=0;i<35;i++) art+=`<circle cx="${f(36+rnd(i+95)*608)}" cy="${f(2+rnd(i+135)*37)}" r="${f(.28+rnd(i+270)*.4)}" fill="#e1e9ee" opacity="${f((clear?.68:.27)*(.35+rnd(i+75)*.65))}"/>`;
            const x=f(246+180*env.moonProgress),y=f(13+9*(1-Math.sin(Math.PI*env.moonProgress)));
            art+=`<circle cx="${x}" cy="${y}" r="16" fill="url(#${id}-moon)" opacity="${clear?.9:.4}"/><path d="M${x+1.6} ${y-4.8} A5 5 0 1 0 ${x+4.3} ${y+2.7} A4.7 4.7 0 0 1 ${x+1.6} ${y-4.8}Z" fill="#e1e9ee" opacity="${clear?.95:.42}"/>`;
        }
        if(!env.isNight && env.sunAbove && (clear||part)) {
            const x=f(90+500*env.solarProgress);
            art+=`<ellipse cx="${x}" cy="3" rx="90" ry="40" fill="url(#${id}-sun)" opacity="${clear?.65:.27}"/>`;
        }
        return `<g mask="url(#${id}-sky-mask)">${art}</g>`;
    }
    function lantern(x,y,id,a,detail=false) {
        const s=detail?1.15:1;
        // The fixed iron housing and its unlit window are present all day.
        // Only the emitted light (reflection, glowing glass and flame) fades.
        return `<g class="hortus-lantern" data-hortus-lamp="${a>0?'lit':'unlit'}" transform="translate(${x} ${y}) scale(${s})">
          ${a>0?`<g opacity="${a}"><ellipse cx="0" cy="14" rx="24" ry="30" fill="url(#${id}-pool)"/>
          <circle class="hortus-lamp-glow" r="17" fill="url(#${id}-halo)" style="animation-delay:-${f(rnd(x)*3)}s"/></g>`:''}
          <path d="M0 -9V-5 M-3 -4L0 -6 3 -4 3 3 0 5 -3 3Z" fill="#32261b" stroke="#1b1917" stroke-width=".65"/>
          <path d="M-2 -3H2V2.5L0 3.8 -2 2.5Z" fill="#343a37"/>
          <path d="M-1.6 -2.7V2.1M-1.5 -2.7H1.5" stroke="#9eaaa5" stroke-width=".37" opacity=".65" fill="none"/>
          <path d="M0 -2.5V3.3" stroke="#201d19" stroke-width=".45"/>
          ${a>0?`<g opacity="${a}"><path d="M-2 -3H2V2.5L0 3.8 -2 2.5Z" fill="url(#${id}-glass)"/>
          <path d="M0 -2.5V3.3" stroke="#b1743a" stroke-width=".45"/>
          <path class="hortus-flame" d="M0 -2 Q-1.6 0 -.65 2 Q1.6 2 0 -2Z" fill="#fff2b7" opacity=".92"/></g>`:''}
          </g>`;
    }
    function lights(env,id,detail=false) {
        // Oil lanterns and illuminated stone windows, not new clickable entities.
        // Keep the architecture and lanterns independent of the lighting state.
        const a=f(env.lights);
        let art='';
        if(!detail) {
            if(a>0) {
                const pairedX=env.isSnow?488:477.5;
                let windows='';
                for(const [x,y,w,h] of [[121.6,55,3,7],[176,55,3,7],[257,60,3.8,6.6],[320,60,3.8,6.6],[398,60,3.8,6.6],[pairedX,50,3.5,12],[pairedX+7.5,50,3.5,12]]) {
                    windows+=`<ellipse cx="${x}" cy="${y}" rx="14" ry="14" fill="url(#${id}-halo)" opacity=".4"/><path d="M${x-w} ${y+h}V${y-h*.25}Q${x-w} ${y-h} ${x} ${y-h}Q${x+w} ${y-h} ${x+w} ${y-h*.25}V${y+h}Z" fill="url(#${id}-glass)" opacity=".68"/><path d="M${x} ${y-h*.7}V${y+h}" stroke="#75543c" stroke-width=".8"/>`;
                }
                art+=`<g opacity="${a}">${windows}</g>`;
            }
            for(const x of [143,286,394,546]) {
                if(a>0)art+=`<ellipse cx="${x}" cy="150" rx="35" ry="10" fill="url(#${id}-pool)" opacity="${a}"/>`;
                art+=lantern(x,102,id,a);
            }
            if(a>0)art+=`<g opacity="${a}"><ellipse cx="340" cy="154" rx="38" ry="15" fill="url(#${id}-pool)" opacity=".5"/></g>`;
        } else {
            for(const x of [66,254]) {
                if(a>0)art+=`<ellipse cx="${x}" cy="108" rx="62" ry="22" fill="url(#${id}-pool)" opacity="${a}"/>`;
                art+=lantern(x,44,id,a,true);
            }
        }
        return art;
    }
    const sceneCSS = `<style>
      .hortus-scroll{width:100%;min-width:0;max-width:100%;overflow-x:auto;overflow-y:hidden;scrollbar-color:var(--accent-gold) var(--leather-dark);background:#242820}
      .hortus-atmo{font-size:10px;line-height:1.4;padding:2px 9px;color:#d9d1b3;text-align:right;background:#262821;letter-spacing:.015em}
      .hortus-scene{display:block;width:100%;height:auto;box-sizing:border-box;border:3px double var(--accent-gold);border-radius:8px 8px 0 0;isolation:isolate}
      .hortus-scene .garth-grave{cursor:pointer;outline:none}
      .hortus-scene .hortus-focus{opacity:0;fill:none;stroke:#e6cc91;stroke-width:1.2;pointer-events:none}
      .hortus-scene .garth-grave:hover .hortus-focus,.hortus-scene .garth-grave:focus-visible .hortus-focus{opacity:.9}
      .hortus-water-flow{stroke-dasharray:3 2;animation:hortusFlow 1.15s linear infinite}
      .hortus-water-ring{transform-box:fill-box;transform-origin:center;animation:hortusRipple 2.45s ease-out infinite}
      .hortus-rain{animation:hortusRain .95s linear infinite}
      .hortus-snow{animation:hortusSnow 6s linear infinite}
      .hortus-fog{animation:hortusFog 14s ease-in-out infinite alternate}
      .hortus-flame{transform-box:fill-box;transform-origin:center bottom;animation:hortusFlame .85s ease-in-out infinite alternate}
      @keyframes hortusFlame{from{transform:skewX(-7deg) scale(.8,.9)}to{transform:skewX(5deg) scale(1.05,1.14)}}
      .hortus-lamp-glow{animation:hortusLamp 3.7s ease-in-out infinite alternate}
      @keyframes hortusLamp{from{opacity:.75}to{opacity:1}}
      .hortus-fly{animation:hortusFirefly 4.5s ease-in-out infinite alternate}
      @keyframes hortusFirefly{0%{opacity:.04;transform:translate(0,0)}60%{opacity:.52}100%{opacity:.12;transform:translate(6px,-9px)}}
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
    function graveArt(grave, x, y, expanded, front, season, id) {
        const name = assetFor(grave), winter = season === 'snow';
        const width = expanded ? (front ? 65 : 54) : 65;
        const height = expanded ? (front ? 38 : 32) : 38;
        const shadow = `<ellipse cx="${x+1}" cy="${y-1}" rx="${f(width*.44)}" ry="${f(height*.13)}" fill="#14190f" opacity=".37"/>`;
        const art = `<g pointer-events="none" data-hortus-asset="${name}" filter="url(#${id}-object)">${shadow}${pic('graves/' + name + (winter ? '-snow' : ''),x-width/2,y-height,width,height,'','none')}</g>`;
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
        } else if (['rain','drizzle','storm'].includes(env.kind)) {
            const count=env.kind==='drizzle'?30:env.kind==='storm'?108:70;
            for(let i=0;i<(detail?Math.ceil(count*.46):count);i++) {
                const x=rnd(i+10)*(width+40), y=rnd(i+56)*height;
                out += `<line class="hortus-rain" x1="${f(x)}" y1="${f(y)}" x2="${f(x-6)}" y2="${f(y+(env.kind==='drizzle'?7:env.kind==='storm'?19:14))}" stroke="#bfd0da" stroke-width=".7" opacity="${env.kind==='drizzle'?.25:.45}" style="animation-delay:-${f(rnd(i+40)*.95)}s"/>`;
            }
        } else if (env.kind==='fog') {
            out += `<ellipse class="hortus-fog" cx="${width*.28}" cy="${height*.67}" rx="${width*.35}" ry="${height*.2}" fill="url(#${id}-fog)"/><ellipse class="hortus-fog" cx="${width*.73}" cy="${height*.79}" rx="${width*.34}" ry="${height*.17}" fill="url(#${id}-fog)" style="animation-delay:-6s"/>`;
        }
        if(!detail && env.isNight && ['clear','partly'].includes(env.kind) && gardenSeason(env)==='bloom') {
            for(let i=0;i<8;i++) out+=`<circle class="hortus-fly" cx="${f(45+rnd(i+600)*590)}" cy="${f(137+rnd(i+700)*42)}" r=".7" fill="#f3dba0" opacity=".26" style="animation-delay:-${f(rnd(i+800)*4.5)}s"/>`;
        }
        return out;
    }
    function fountain(env) {
        if (env.isSnow) return ''; // snow/frost plate, no exposed animated jet
        const opacity=env.isNight?.42:.58;
        return `<g pointer-events="none" opacity="${opacity}" stroke-linecap="round" fill="none">
          <path class="hortus-water-flow" d="M326 132 Q324 142 324 152 M354 132 Q356 142 356 152 M340 120 Q339 125 340 131" stroke="${env.lights>.5?'#ded3ae':'#d7e5df'}" stroke-width=".7"/>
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
            const env=atmosphere(this._getCemeteryEnv()), season=gardenSeason(env), grade=palette(env);
            const art=entities.map((g,i)=>graveArt(g,coords[i][0],coords[i][1],!!isExpanded,i>=6,season,'hortus-map')).join('');
            const label=lang==='en'?'Cloister Garth':'Rajský dvůr';
            const view=isExpanded?'0 0 680 230':'0 0 680 206';
            return `${sceneCSS}<div class="hortus-scroll" data-expanded="${!!isExpanded}" ${isExpanded?'tabindex="0" role="region" aria-label="'+label+'"':''}>
              <svg class="hortus-scene" xmlns="http://www.w3.org/2000/svg" viewBox="${view}" width="100%" role="group" aria-label="${label}" data-hortus-mode="map" data-hortus-lang="${lang==='en'?'en':'cs'}" data-hortus-state="${signature(env,season)}">
                ${defs('hortus-map',env,season)}
                <rect width="680" height="230" fill="#33382a"/>
                <g data-hortus-role="base" filter="url(#hortus-map-base)">${pic('environment/'+season,0,0,680,230)}</g>
                <g data-hortus-role="sky" pointer-events="none">${sky(env,'hortus-map')}</g>
                <rect data-hortus-role="tint" width="680" height="230" fill="${grade.tint}" opacity="${grade.alpha}" pointer-events="none"/>
                <g data-hortus-role="lights" pointer-events="none">${lights(env,'hortus-map')}</g>
                <g data-hortus-role="fountain" pointer-events="none">${fountain(env)}</g>
                ${art}
                <g data-hortus-role="weather" pointer-events="none">${weather(env,'hortus-map',680,230)}</g>
              </svg><div class="hortus-atmo" data-hortus-role="label" aria-live="off">${atmosphereLabel(env,lang)}</div></div>`;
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
            const env=atmosphere(C._getCemeteryEnv()), season=gardenSeason(env), grade=palette(env);
            const sprite=assetFor(grave)+(season==='snow'?'-snow':'');
            const scene=`<div class="hortus-detail-scene" aria-hidden="true"><svg viewBox="0 0 320 183" xmlns="http://www.w3.org/2000/svg" focusable="false" data-hortus-mode="detail" data-hortus-state="${signature(env,season)}">
              ${defs('hortus-detail',env,season,true)}
              <g data-hortus-role="base" filter="url(#hortus-detail-base)">${pic('detail/'+season,0,0,320,183)}</g>
              <rect data-hortus-role="tint" width="320" height="183" fill="${grade.tint}" opacity="${grade.alpha}" pointer-events="none"/>
              <g data-hortus-role="lights" pointer-events="none">${lights(env,'hortus-detail',true)}</g>
              <ellipse cx="160" cy="148" rx="68" ry="14" fill="#151a10" opacity=".26"/>
              <g data-hortus-asset="${assetFor(grave)}" filter="url(#hortus-detail-object)">${pic('graves/'+sprite,100,68,120,91)}</g>
              <rect width="320" height="183" fill="url(#hortus-detail-vig)"/>
              <g data-hortus-role="weather" pointer-events="none">${weather(env,'hortus-detail',320,183,true)}</g>
              <g stroke="#b79b63" stroke-width=".65" fill="none" opacity=".8"><path d="M5 22V5H22 M298 5H315V22 M5 161V178H22 M298 178H315V161"/></g>
            </svg></div>`;
            return Object.assign({},detail,{bodyHtml:sceneCSS+detailCSS+'<div class="hortus-detail">'+scene+'<div class="hortus-detail-record">'+detail.bodyHtml+'</div></div>'});
        } catch(error) {
            console.warn('[Hortus] Original necrology detail retained:',error);
            return detail;
        }
    };
    function atmosphereLabel(env,lang) {
        const english=lang==='en';
        const names=english?{clear:'Clear',partly:'Partly cloudy',cloudy:'Overcast',fog:'Fog',snow:'Snow',storm:'Thunderstorm',rain:'Rain',drizzle:'Drizzle',unknown:'Weather unavailable'}:
            {clear:'Jasno',partly:'Polojasno',cloudy:'Zataženo',fog:'Mlha',snow:'Sněžení',storm:'Bouřka',rain:'Déšť',drizzle:'Mrholení',unknown:'Počasí nedostupné'};
        const phases=english?{morning:'Morning',day:'Day',evening:'Evening',night:'Night'}:{morning:'Ráno',day:'Den',evening:'Soumrak',night:'Noc'};
        return phases[env.timeSlot]+' · '+names[env.kind];
    }
    function signature(env,season) {
        return [season,env.kind,env.timeSlot,Math.round(env.lights*20),Math.floor(env.hourFrac*6)].join(':');
    }
    // Refresh only decorative layers, never the existing grave group, handler,
    // keyboard focus, scroll container, expanded state or modal record.
    function refreshAtmosphere() {
        if(!enabled() || document.hidden) return;
        const svgs=document.querySelectorAll('svg[data-hortus-mode]');
        if(!svgs.length) return;
        const env=atmosphere(C._getCemeteryEnv()),season=gardenSeason(env),grade=palette(env),sig=signature(env,season);
        for(const svg of svgs) {
            if(svg.getAttribute('data-hortus-state')===sig) continue;
            const detail=svg.getAttribute('data-hortus-mode')==='detail',id=detail?'hortus-detail':'hortus-map';
            const find=role=>svg.querySelector('[data-hortus-role="'+role+'"]');
            const change=(role,html)=>{const el=find(role);if(el) el.innerHTML=html;};
            const def=find('defs'); if(def) def.innerHTML=defs(id,env,season,detail).replace(/^<defs[^>]*>|<\/defs>$/g,'');
            const base=find('base')?.querySelector('image');
            if(base) base.setAttribute('href',root+(detail?'detail/':'environment/')+season+'.webp');
            const tint=find('tint'); if(tint){tint.setAttribute('fill',grade.tint);tint.setAttribute('opacity',grade.alpha);}
            change('lights',lights(env,id,detail));
            change('weather',weather(env,id,detail?320:680,detail?183:230,detail));
            if(!detail) {
                change('sky',sky(env,id)); change('fountain',fountain(env));
                const label=svg.parentElement.querySelector('[data-hortus-role="label"]');
                if(label) label.textContent=atmosphereLabel(env,svg.getAttribute('data-hortus-lang'));
            }
            for(const art of svg.querySelectorAll('[data-hortus-asset]')) {
                const name=art.getAttribute('data-hortus-asset');
                if(assets.includes(name)) art.querySelector('image')?.setAttribute('href',root+'graves/'+name+(season==='snow'?'-snow':'')+'.webp');
            }
            svg.setAttribute('data-hortus-state',sig);
        }
    }
    C._illuminatedAtmo = Object.freeze({compute:atmosphere,palette,skyStyle,signature,label:atmosphereLabel,colorFilter});
    if(typeof window!=='undefined' && typeof window.setInterval==='function') {
        const tick=()=>{try{refreshAtmosphere();}catch(e){console.warn('[Hortus] Atmosphere refresh skipped:',e);}};
        window.setInterval(tick,30000);
        document.addEventListener('visibilitychange',tick);
    }
})();
