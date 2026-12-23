// Scriptorium — Coemeterium / Sepulcrum 1.4: surface-anchored votive offerings. Presentation only.
// Coemeterium v1.4 — calibrated candles, grave offerings and reflected light.
// Based on deployed CemeterySkin blob ed2e61c8e34f92035f2094c1d3ff300b2cc320a7.
// Replace the deployed CemeterySkin.js; shared atmosphere is provided by GarthSkin.js.
// Append once after the existing CemeterySystem declaration. No save changes.
(() => {
    'use strict';
    const C = CemeterySystem;
    if (C._coemeteriumV12Installed) return;
    if (C._coemeteriumV11Installed) { console.warn("[Coemeterium] Remove v1.1 append before installing v1.2."); return; }
    if (C._coemeteriumV1Installed) { console.warn("[Coemeterium] Remove v1.0 append before installing v1.1."); return; }
    C._coemeteriumV12Installed = true;
    const original = C.renderCemeteryScene;
    const root = '/ui/illuminated/cemetery/';
    const bases = ['stone-curb','earth','stone-slab','wood-frame','sunken','fieldstone'];
    const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const rnd = i => { const n = Math.sin(i*127.1+31.7)*43758.5453; return n-Math.floor(n); };
    const clamp = (n,a,b) => Math.min(b,Math.max(a,n));
    const pic = (file,x,y,w,h,cls='') => `<image href="${root}${file}.webp" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" class="${cls}"/>`;
    // Every point is calibrated on the visible surface of its transparent sprite.
    // The stone slab keeps its engraved cross clear: use the lower side corners.
    const tributePoints = Object.freeze({
        'stone-curb': {candle:[.60,.38],flowers:[.43,.57]},
        'earth':      {candle:[.61,.41],flowers:[.44,.65]},
        'stone-slab': {candle:[.76,.70],flowers:[.30,.70]},
        'wood-frame': {candle:[.61,.36],flowers:[.43,.65],frontCandle:[.50,.36],frontFlowers:[.50,.66]},
        'sunken':     {candle:[.55,.53],flowers:[.39,.70]},
        'fieldstone': {candle:[.61,.40],flowers:[.43,.62]}
    });
    const rr=n=>Number(n.toFixed(3));
    const rotated=(p,c,deg)=>{
        const a=deg*Math.PI/180,dx=p[0]-c[0],dy=p[1]-c[1];
        return [rr(c[0]+dx*Math.cos(a)-dy*Math.sin(a)),rr(c[1]+dx*Math.sin(a)+dy*Math.cos(a))];
    };
    const pedestalPoint=(x,y,w,h)=>[rr(x+.55*w),rr(y+.34*h)]; // measured stone top face
    function tributeVariant(index,neglected,env) {
        if(neglected||index%5===3||index%5===4)return null;
        if(env.isSnow||!env.warmSeason)return 'evergreen';
        return index%5===0?'wreath':'posy';
    }
    function tributeArt(point,variant,detail=false,protectedLid=false) {
        if(!variant)return '';
        const [x,y]=point;
        const w=detail?(protectedLid?23:variant==='wreath'?34:32):(protectedLid?12:variant==='wreath'?17:15);
        const h=detail?(variant==='wreath'?17:16):(variant==='wreath'?8:7.5);
        return `<g class="cv1-grave-offering" data-offering="${variant}" pointer-events="none"><ellipse cx="${rr(x)}" cy="${rr(y+h*.19)}" rx="${rr(w*.44)}" ry="${rr(h*.34)}" fill="#12110b" opacity=".29"/>${pic('graves/offerings/'+variant,rr(x-w/2),rr(y-h/2),w,h)}</g>`;
    }
    // A masked, warmly graded copy of the exact existing sprite group: the
    // reflection illuminates the stone and soil rather than painting a yellow
    // disc over empty ground. No duplicate touch target or data model entity.
    function candleReflection(artId,prefix,point,lit,detail=false) {
        const [x,y]=point, rad=detail?43:23, cy=y-(detail?11:6);
        const id=artId+'-illum';
        return `<defs><radialGradient id="${id}-falloff" gradientUnits="userSpaceOnUse" cx="${rr(x)}" cy="${rr(cy)}" r="${rad}"><stop stop-color="#fff" stop-opacity=".88"/><stop offset=".45" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><mask id="${id}" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="${rr(x-rad)}" y="${rr(cy-rad)}" width="${rad*2}" height="${rad*2}" style="mask-type:alpha"><rect x="${rr(x-rad)}" y="${rr(cy-rad)}" width="${rad*2}" height="${rad*2}" fill="url(#${id}-falloff)"/></mask></defs><g class="cv1-candle-reflection" mask="url(#${id})" opacity="${lit?.9:.34}" pointer-events="none"><use href="#${artId}" filter="url(#${prefix}-reflection)"/></g>`;
    }
    function candleArt(point,prefix,lit,detail=false,index=0,support='grave') {
        const [x,y]=point,s=detail?1.12:.64;
        const cls=detail?'sepulcrum-v1':'cv1';
        // Low clay dish, short beeswax taper, a dark wick and a tiny lively flame.
        return `<g class="${detail?'sepulcrum-candle':'cv1-grave-candle'}" data-support="${support}" data-contact-x="${rr(x)}" data-contact-y="${rr(y)}" transform="translate(${rr(x)} ${rr(y)}) scale(${s})" opacity="${lit?1:.73}" pointer-events="none">
          <ellipse cx="0" cy="-1" rx="8.5" ry="3.1" fill="url(#${prefix}-glow)" opacity=".37"/>
          <circle class="${cls}-glow" cx="0" cy="-11.7" r="15" fill="url(#${prefix}-glow)" opacity=".62" style="animation-delay:-${index*.17}s"/>
          <ellipse cy=".2" rx="4.3" ry="1.55" fill="#110d08" opacity=".6"/>
          <path d="M-4.1 -.7 Q-3.7 1.1 0 1.2 Q3.7 1.1 4.1 -.7Z" fill="#67503b" stroke="#392c23" stroke-width=".28"/>
          <ellipse cy="-.7" rx="4.1" ry="1.25" fill="#a5865a" stroke="#5b452d" stroke-width=".3"/>
          <rect x="-1.7" y="-8.2" width="3.4" height="7.5" rx=".55" fill="url(#${prefix}-wax)" stroke="#83613c" stroke-width=".22"/>
          <path d="M-1.6 -7.5 Q-.6 -6.8 -.6 -5.3 M1.1 -7.4V-5.8" fill="none" stroke="#e8c996" stroke-width=".48" stroke-linecap="round"/>
          <ellipse cy="-8.1" rx="1.6" ry=".53" fill="#f3d9a8"/><path d="M0 -8.1L.12 -9.5" stroke="#412b1a" stroke-width=".5"/>
          <path class="${cls}-flame" d="M.25 -16 Q-2.8 -11.6 -1.6 -9.6 Q0 -8.2 1.5 -9.8 Q2.5 -12 .25 -16Z" fill="#ffb856" style="animation-delay:-${index*.11}s"/>
          <path d="M.15 -13 Q-1 -11.1 -.5 -9.8 Q.8 -9.2 1 -10.6Z" fill="#fff0bd"/>
        </g>`;
    }
    const waxGradient=prefix=>`<linearGradient id="${prefix}-wax"><stop stop-color="#987342"/><stop offset=".37" stop-color="#e4c28a"/><stop offset=".7" stop-color="#d5aa6e"/><stop offset="1" stop-color="#9a713e"/></linearGradient>`;
    C._cv1Offerings=Object.freeze({points:tributePoints,variant:tributeVariant,art:tributeArt,reflection:candleReflection,candle:candleArt,pedestalPoint,waxGradient});
    const css = `<style>
      .coem-v1-scroll {width:100%; min-width:0; overflow-x:auto; overflow-y:hidden; background:#141719; scrollbar-color:var(--accent-gold) var(--leather-dark);}
      .coem-v1-scene {display:block; width:100%; height:auto; border:3px double var(--accent-gold); box-sizing:border-box; border-radius:8px 8px 0 0; isolation:isolate;}
      .coem-v1-scene .cv1-grave {cursor:pointer; outline:none;}
      .coem-v1-scene .cv1-focus {fill:none;stroke:#c6a674;stroke-width:1;opacity:0;pointer-events:none;}
      .coem-v1-scene .cv1-grave:hover .cv1-focus,.coem-v1-scene .cv1-grave:focus-visible .cv1-focus {opacity:.85;}
      .coem-v1-scene .cv1-rain {animation:coemV1Rain .85s linear infinite;}
      .coem-v1-scene .cv1-snow {animation:coemV1Snow 5s linear infinite;}
      .coem-v1-scene .cv1-fog {animation:coemV1Fog 18s ease-in-out infinite alternate;}
      .coem-v1-scene .cv1-cloud {animation:coemV1Cloud 38s ease-in-out infinite alternate;}
      .coem-v1-scene .cv1-flame {transform-box:fill-box;transform-origin:50% 100%;animation:coemV1Flame .9s ease-in-out infinite alternate;}
      .coem-v1-scene .cv1-glow {animation:coemV1Glow 1.8s ease-in-out infinite alternate;}
      .coem-v1-scene .cv1-fly {animation:coemV1Firefly 4.4s ease-in-out infinite alternate;}
      @keyframes coemV1Rain {from {transform:translate(12px,-260px)} to {transform:translate(-57px,260px)}}
      @keyframes coemV1Snow {from {transform:translate(-5px,-245px)} to {transform:translate(13px,245px)}}
      @keyframes coemV1Fog {from{transform:translateX(-35px);opacity:.28}to{transform:translateX(40px);opacity:.57}}
      @keyframes coemV1Cloud {from{transform:translateX(-24px)}to{transform:translateX(35px)}}
      @keyframes coemV1Flame {0%{transform:scale(.88,.9) skewX(-5deg)} 100%{transform:scale(1.06,1.14) skewX(5deg)}}
      @keyframes coemV1Glow {from{opacity:.55}to{opacity:.92}}
      @keyframes coemV1Firefly {0%{opacity:.05;transform:translate(0,0)}60%{opacity:.62}100%{opacity:.17;transform:translate(8px,-9px)}}
      @media(max-width:600px){.coem-v1-scroll[data-expanded="true"] .coem-v1-scene{min-width:560px;}}
      @media(prefers-reduced-motion:reduce){.coem-v1-scene *{animation:none!important;}}
    </style>`;
    C.renderCemeteryScene = function(cem, lang, isExpanded) {
      if (typeof document === 'undefined' || !document.body || !document.body.classList.contains('design-iluminovana')) return original.call(this,cem,lang,isExpanded);
      const originalMarkup = original.call(this,cem,lang,isExpanded);
      try {
        // Read the original entity groups, not a second independently selected list.
        const template=document.createElement('template');
        template.innerHTML=originalMarkup;
        const originalGroups=Array.from(template.content.querySelectorAll('svg g[onclick]'));
        const atmo=C._illuminatedAtmo; if(!atmo) return originalMarkup;
        const env=atmo.compute(this._getCemeteryEnv()), graves=(cem && cem.graves)||[], now=Date.now();
        const cond=cem && cem.condition != null ? cem.condition :100;
        const night=env.isNight, snow=env.isSnow, rain=['drizzle','rain','storm'].includes(env.kind), fog=env.kind==='fog';
        const cloudy=env.kind==='cloudy', partly=env.kind==='partly', clear=env.kind==='clear';
        const morning=env.timeSlot==='morning', evening=env.timeSlot==='evening', lit=env.lights>.45;
        const h=isExpanded?230:168;
        const p=atmo.palette(env);
        // Cemetery's photographic plate is naturally darker than the garth.
        const amplify=(g,f)=>({...g,r:g.r*f,g:g.g*f,b:g.b*f});
        const baseGrade=amplify(p.base,night?1.12:clear?1.16:1.04);
        const graveGrade=amplify(p.object,night?1.08:1);
        const src=snow?'environment/master-snow':'environment/master';
        const weatherTint=p.tint,tintOpacity=p.alpha;
        const colors=atmo.skyStyle(env);
        let sky=`<rect width="680" height="90" fill="url(#cv1-sky)" opacity="${colors[2]}"/>`, overlay='', graveArt='';
        // Same WMO logic as Hortus. Sun follows the seasonal daylight window;
        // the decorative Moon moves across the open sky, behind trees/architecture.
        if(clear||partly){
          const t=night?env.moonProgress:env.solarProgress;
          const x=72+t*536,y=9+(1-Math.sin(t*Math.PI))*39;
          if(night){
            for(let i=0;i<42;i++)sky+=`<circle cx="${(rnd(i+100)*660+10).toFixed(2)}" cy="${(rnd(i+200)*56+4).toFixed(2)}" r="${i%5===0?.67:.35}" fill="#e2e8ec" opacity="${(partly?.4:1)*(.35+rnd(i)*.45)}"/>`;
            sky+=`<g opacity="${partly?.45:1}"><circle cx="${x}" cy="${y}" r="23" fill="url(#cv1-moon-glow)"/><path d="M ${x+2} ${y-7} A 7 7 0 1 0 ${x+5} ${y+5} A 6.3 6.3 0 0 1 ${x+2} ${y-7}Z" fill="#e2e8ee" opacity=".96"/></g>`;
          } else if(env.sunAbove) {
            sky+=`<g opacity="${partly?.32:.9}"><circle cx="${x}" cy="${y}" r="37" fill="url(#cv1-sun-glow)"/><circle cx="${x}" cy="${y}" r="5.3" fill="#fff1d2" opacity=".76"/></g>`;
          }
        }
        // Real cloud texture comes from the approved environment plate.
        // Moving diffuse veils keep the scene alive without cartoon cloud shapes.
        if(cloudy||partly||rain||snow){for(let i=0;i<5;i++)sky+=`<ellipse class="cv1-cloud" cx="${55+i*145}" cy="${21+rnd(i+77)*23}" rx="98" ry="17" fill="url(#cv1-cloud-grad)" opacity="${partly?.4:.8}" style="animation-delay:-${i*5}s"/>`;}
        // Real graves are still selected in the same order as the original, then drawn back to front.
        const coords=isExpanded?this.CEMETERY_MAP_COORDS_EXPANDED:this.CEMETERY_MAP_COORDS_COLLAPSED;
        const slots=isExpanded?this.CEMETERY_MAP_SLOTS:6;
        // If a future upstream changes the entity contract, keep its original map.
        if(originalGroups.length !== Math.min(graves.length,slots)) return originalMarkup;
        const byTs=new Map(graves.map(g=>[String(g.ts),g]));
        if(byTs.size!==graves.length) return originalMarkup;
        const seen=new Set();
        const entities=originalGroups.map(group=>{
          const action=group.getAttribute('onclick')||'';
          if(Array.from(group.attributes).some(a=>!['onclick','style','onkeydown','class','role','tabindex','aria-label'].includes(a.name))) throw new Error('New upstream grave attributes');
          const match=action.match(/^Game\.showGraveDetail\((\d+),\s*['"]cemetery['"]\)\s*;?$/);
          if(!match || seen.has(match[1]) || !byTs.has(match[1])) throw new Error('Unrecognized grave binding');
          seen.add(match[1]);
          return {g:byTs.get(match[1]),group};
        });
        const shown=entities.map(({g,group},i)=>{
          const c=coords[i]; if(!c)throw new Error('Missing grave slot');
          const row=c.y<130?0:c.y<175?1:2;
          const y=isExpanded?[141,179,217][row]+(c.y-[113,150,198][row])*.18:143+(c.y-88)*.35;
          const scale=isExpanded?[.70,.84,1.00][row]:.80;
          // Shift the front inner rows a little away from the widening path.
          const pathMargin=48+clamp((y-140)/76,0,1)*65;
          const x=c.x<340?Math.min(c.x,340-pathMargin):Math.max(c.x+(isExpanded&&row===2&&c.x>=480?35:0),340+pathMargin);
          return {g,group,i,x,y,scale,tilt:c.tilt||0};
        }).filter(Boolean).sort((a,b)=>a.y-b.y);
        for(const {g,group,i,x,y,scale,tilt} of shown){
          const ts=Number(g.ts);if(!Number.isFinite(ts))continue;
          const baseIdx=Math.abs(ts)%6, markerIdx=Math.abs(Math.floor(ts/7))%6;
          const neglected=cond<40||i%3===1||(cond<75&&i%2===0);
          const recent=(now-ts)<this.CEMETERY_RECENT_DAYS*86400000;
          const marker=g.nahrobek?(markerIdx<2?'stone-arch':markerIdx<4?'stone-gable':'stone-pedestal'):(markerIdx===4?'cross-carved':markerIdx===2?'cross-twine':'cross-simple');
          const pedestal=marker==='stone-pedestal';
          const w=g.nahrobek?(pedestal?26:19):17, mh=pedestal?14:g.nahrobek?25:29;
          const protectedLid=baseIdx===2;
          // Original sprites are stretched into a 50×24 cell on the map.
          // The rear of the lid is x≈12, y≈-18. Paint the marker first.
          const rearX=12, rearY=-16;
          const rearFoot=pedestal?.869:.997;
          const rearArt=`<g class="cv1-marker" transform="rotate(${tilt*.5} ${rearX} ${rearY})">${pic('graves/markers/'+marker,rearX-w*(pedestal?.445:.5),rearY-mh*rearFoot,w,mh)}</g>`;
          const points=tributePoints[bases[baseIdx]];
          const basePoint=([u,v])=>[rr(-25+50*u),rr(-18+24*v)];
          const contact=pedestal
              ? (protectedLid
                  ? rotated(pedestalPoint(rearX-w*.445,rearY-mh*rearFoot,w,mh),[rearX,rearY],tilt*.5)
                  : rotated(pedestalPoint(-w/2,-mh-10,w,mh),[0,-12],tilt*.5))
              : basePoint(points.candle);
          const tribute=tributeArt(basePoint(points.flowers),tributeVariant(i,neglected,env),false,protectedLid);
          const artId='cv1-grave-art-'+ts;
          // Votive candles on tended graves light at dusk, independent of timestamp parity.
          const candle=!neglected&&(recent||lit);
          const title=esc(g.surname|| (lang==='en'?'Grave':'Hrob'));
          graveArt+=`<g class="cv1-grave" role="button" tabindex="0" aria-label="${title}" onclick="${esc(group.getAttribute('onclick'))}" onkeydown="${esc(group.getAttribute('onkeydown') || "if(event.key==='Enter'||event.key===' '){event.preventDefault();this.dispatchEvent(new MouseEvent('click',{bubbles:true}));}")}" transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${scale.toFixed(3)})">
            <title>${title}</title><rect x="-26" y="-39" width="52" height="47" fill="transparent"/>
            <g id="${artId}" filter="url(#cv1-object${neglected?'-neglected':''})">
              <ellipse cx="0" cy="1" rx="25" ry="7" fill="#10110e" opacity=".4"/>
              ${protectedLid?rearArt:''}
              <g class="cv1-base" data-base="${bases[baseIdx]}">${pic('graves/bases/'+bases[baseIdx]+(snow?'-snow':''),-25,-18,50,24)}</g>
              ${neglected&&baseIdx!==4&&!protectedLid?`<g opacity=".44">${pic('graves/bases/sunken'+(snow?'-snow':''),-26,-19,52,25)}</g>`:''}
              ${protectedLid?'':`<g class="cv1-marker" transform="rotate(${tilt*.5} 0 -12)">${pic('graves/markers/'+marker,-w/2,-mh-10,w,mh)}</g>`}
              ${tribute}
            </g>
            ${candle?candleReflection(artId,'cv1',contact,lit)+candleArt(contact,'cv1',lit,false,i,pedestal?'pedestal':protectedLid?'slab':'grave'):''}
            <rect class="cv1-focus" x="-26" y="-39" width="52" height="47" rx="4" fill="none" stroke="#c6a674" opacity="0" pointer-events="none"/>
          </g>`;
        }
        if(snow){for(let i=0;i<48;i++){const x=rnd(i+23)*680,y=rnd(i+87)*230;overlay+=`<circle class="cv1-snow" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(.55+rnd(i+10)*.9).toFixed(2)}" fill="#dce5e8" opacity="${(.35+rnd(i+4)*.5).toFixed(2)}" style="animation-duration:${(4+rnd(i+9)*4).toFixed(2)}s;animation-delay:-${(rnd(i+2)*8).toFixed(2)}s"/>`;}}
        else if(rain){for(let i=0;i<(env.kind==='storm'?105:env.kind==='drizzle'?32:72);i++){const x=rnd(i+31)*760-35,y=rnd(i+41)*230;overlay+=`<line class="cv1-rain" x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x-3).toFixed(1)}" y2="${(y+12+rnd(i)*9).toFixed(1)}" stroke="#b6c8d3" stroke-width="${i%4===0?.65:.35}" opacity="${(.16+rnd(i+5)*.24).toFixed(2)}" style="animation-duration:${(.65+rnd(i+9)*.35).toFixed(2)}s;animation-delay:-${(rnd(i+2)*1.1).toFixed(2)}s"/>`;}}
        else if(fog){for(let i=0;i<5;i++)overlay+=`<ellipse class="cv1-fog" cx="${i*165-20}" cy="${114+i%2*37}" rx="145" ry="32" fill="url(#cv1-fog-grad)" style="animation-delay:-${i*3}s"/>`;}
        else if(night&&(clear||partly)&&env.warmSeason){for(let i=0;i<6;i++)overlay+=`<circle class="cv1-fly" cx="${[120,220,450,530,180,490][i]}" cy="${133+i%3*20}" r="1" fill="#eac78b" style="animation-delay:-${i*.7}s"/>`;}
        const chapelLit=env.lights>0||rain;
        const window=chapelLit?`<g pointer-events="none" opacity="${Math.max(env.lights,rain?.5:0)}"><ellipse cx="341" cy="44" rx="18" ry="17" fill="url(#cv1-candle-glow)" opacity=".7"/><circle cx="341" cy="44" r="4.2" fill="#dca75f" opacity=".75"/><circle cx="341" cy="44" r="2" fill="#ffdeb0" opacity=".67"/><path d="M341 40V48 M337 44H345" stroke="#47372c" stroke-width=".8"/>${[316,366].map((x,i)=>`<g transform="translate(${x} 85)"><ellipse cy="15" rx="22" ry="25" fill="url(#cv1-candle-glow)" opacity=".38"/><circle class="cv1-glow" r="18" fill="url(#cv1-candle-glow)" style="animation-delay:-${i*.8}s"/><path d="M0 -8V-5 M-3 -4L0 -6 3 -4 3 3 0 5 -3 3Z" fill="#3c3026" stroke="#1b1917" stroke-width=".65"/><path d="M-2 -3H2V2.5L0 3.8 -2 2.5Z" fill="url(#cv1-candle-cup)"/><path class="cv1-flame" d="M0 -2.6Q-1.8 0 -.5 2.3Q1.5 2.2 0 -2.6Z" fill="#fff3c4"/></g>`).join('')}</g>`:'';
        const label=lang==='en'?'Parish cemetery':'Farní hřbitov';
        return `${css}<div class="coem-v1-scroll" data-expanded="${!!isExpanded}" ${isExpanded?'tabindex="0"':''} aria-label="${label}"><svg class="coem-v1-scene" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 ${h}" role="group" aria-label="${label}" data-cv1-map-atmo="${atmo.signature(env,snow?'snow':'plain')}" data-cv1-lang="${lang==='en'?'en':'cs'}" style="display:block;width:100%;height:auto;overflow:hidden">
        <defs data-cv1-layer="defs">
          ${atmo.colorFilter('cv1-base-grade',baseGrade)}${atmo.colorFilter('cv1-object',graveGrade)}${atmo.colorFilter('cv1-object-neglected',amplify(graveGrade,.88))}${atmo.colorFilter('cv1-reflection',{sat:1,r:2.35,g:1.5,b:.74})}${waxGradient('cv1')}
          <radialGradient id="cv1-glow"><stop stop-color="#ffdc9b" stop-opacity=".83"/><stop offset=".3" stop-color="#eeab5c" stop-opacity=".3"/><stop offset="1" stop-color="#d18a37" stop-opacity="0"/></radialGradient>
          <linearGradient id="cv1-sky" x1="0%" y1="0%" x2="0%" y2="100%"><stop stop-color="${colors[0]}"/><stop offset="1" stop-color="${colors[1]}"/></linearGradient>
          <linearGradient id="cv1-candle-cup"><stop stop-color="#6e4428"/><stop offset=".45" stop-color="#e7a954"/><stop offset="1" stop-color="#9a5430"/></linearGradient>
          <mask id="cv1-sky-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="680" height="230" style="mask-type:alpha">${pic('effects/sky-mask',0,0,680,230)}</mask>
          <radialGradient id="cv1-candle-glow"><stop stop-color="#ffd18c" stop-opacity=".89"/><stop offset=".36" stop-color="#e9a34b" stop-opacity=".39"/><stop offset="1" stop-color="#c38b38" stop-opacity="0"/></radialGradient>
          <radialGradient id="cv1-moon-glow"><stop stop-color="#c2d4e5" stop-opacity=".53"/><stop offset="1" stop-color="#c2d4e5" stop-opacity="0"/></radialGradient>
          <radialGradient id="cv1-sun-glow"><stop stop-color="#e8d9b4" stop-opacity=".35"/><stop offset="1" stop-color="#e8d9b4" stop-opacity="0"/></radialGradient>
          <radialGradient id="cv1-cloud-grad"><stop stop-color="#323b45" stop-opacity=".36"/><stop offset="1" stop-color="#323b45" stop-opacity="0"/></radialGradient>
          <radialGradient id="cv1-fog-grad"><stop stop-color="#b6bfc2" stop-opacity=".65"/><stop offset="1" stop-color="#b6bfc2" stop-opacity="0"/></radialGradient>
        </defs>
        <rect width="680" height="230" fill="#1c2325"/>
        <g data-cv1-layer="base" filter="url(#cv1-base-grade)">${pic(src,0,0,680,230)}</g>
        <rect data-cv1-layer="tint" width="680" height="230" fill="${weatherTint}" opacity="${tintOpacity}" pointer-events="none"/>
        <g data-cv1-layer="sky" mask="url(#cv1-sky-mask)" pointer-events="none">${sky}</g><g data-cv1-layer="window" pointer-events="none">${window}</g>
        ${graveArt}<g data-cv1-layer="weather" pointer-events="none">${overlay}</g></svg></div>`;
      } catch(err) {console.warn('[Coemeterium] fallback to original map',err);return originalMarkup;}
    };
})();

// Sepulcrum v1.4 — presentation-only extension to CemeterySystem.
// Install after the CemeterySystem declaration; independent of map skin.
(() => {
    'use strict';
    const C = CemeterySystem;
    // Replaces v1.0 if accidentally appended after it; repeated v1.2 is harmless.
    if (C.decorateGraveDetail && C.decorateGraveDetail.anchorVersion === '1.2') return;
    const root = '/ui/illuminated/cemetery/';
    const bases = ['stone-curb', 'earth', 'stone-slab', 'wood-frame', 'sunken', 'fieldstone'];
    // A carved lid is a protected surface, never a support for a marker.
    const basePolicies = Object.freeze({
        'stone-curb':'full', 'earth':'full', 'stone-slab':'rear-only',
        'wood-frame':'full', 'sunken':'full', 'fieldstone':'full'
    });
    const style = `<style>
      #ns-modal-overlay .ns-modal:has(.sepulcrum-v1) { border:4px double var(--accent-gold); border-radius:12px; box-shadow:0 12px 45px rgba(0,0,0,.68),inset 0 0 18px color-mix(in srgb,var(--accent-gold) 19%,transparent); }
      #ns-modal-overlay .ns-modal:has(.sepulcrum-v1) .ns-modal-content { padding:18px 20px 16px; }
      #ns-modal-overlay .ns-modal:has(.sepulcrum-v1) .ns-modal-icon { font-size:1.15rem; line-height:1.2; margin-bottom:5px; }
      #ns-modal-overlay .ns-modal:has(.sepulcrum-v1) .ns-modal-title { color:var(--ink-primary); font-family:'Cinzel Decorative',Georgia,serif; font-size:clamp(16px,4.7vw,21px); letter-spacing:.035em; overflow-wrap:anywhere; margin-bottom:10px; }
      #ns-modal-overlay .ns-modal:has(.sepulcrum-v1) .ns-modal-body { margin-bottom:10px; }
      #ns-modal-overlay .ns-modal:has(.sepulcrum-v1) .ns-modal-btn { border:3px double var(--accent-gold); border-radius:8px; min-height:44px; }
      #ns-modal-overlay .sepulcrum-v1 { white-space:normal; text-align:center; color:var(--ink-primary); }
      #ns-modal-overlay .sepulcrum-v1-scene { position:relative; isolation:isolate; overflow:hidden; width:100%; aspect-ratio:1.75; border:3px double var(--accent-gold); border-radius:12px 12px 6px 6px; background:var(--leather-dark); box-sizing:border-box; }
      #ns-modal-overlay .sepulcrum-v1-scene svg { display:block; width:100%; height:100%; }
      #ns-modal-overlay .sepulcrum-v1-inscription { display:flex; align-items:center; justify-content:center; gap:9px; margin:9px 0; font:italic 14px/1.3 'IM Fell English',Georgia,serif; color:var(--ink-secondary); }
      #ns-modal-overlay .sepulcrum-v1-inscription::before, #ns-modal-overlay .sepulcrum-v1-inscription::after { content:''; flex:1; height:1px; background:linear-gradient(90deg,transparent,var(--accent-gold)); }
      #ns-modal-overlay .sepulcrum-v1-inscription::after { transform:scaleX(-1); }
      #ns-modal-overlay .sepulcrum-v1-record { padding:8px 12px; border-block:1px solid var(--accent-gold); text-align:left; overflow-wrap:anywhere; background:var(--bg-card); border-radius:3px; }
      #ns-modal-overlay .sepulcrum-v1-record > div > div { padding:3px 0; }
      #ns-modal-overlay .sepulcrum-v1-record > div > div:last-child { text-align:center; }
      #ns-modal-overlay .sepulcrum-v1-flame { transform-box:fill-box; transform-origin:50% 100%; animation:sepulcrumV1Flame .9s ease-in-out infinite alternate; }
      #ns-modal-overlay .sepulcrum-v1-rain { animation:sepulcrumV1Rain .9s linear infinite; }
      #ns-modal-overlay .sepulcrum-v1-snow { animation:sepulcrumV1Snow 5s linear infinite; }
      #ns-modal-overlay .sepulcrum-v1-fog { animation:sepulcrumV1Fog 12s ease-in-out infinite alternate; }
      #ns-modal-overlay .sepulcrum-v1-glow {animation:sepulcrumV1Glow 1.8s ease-in-out infinite alternate;}
      @keyframes sepulcrumV1Glow {from{opacity:.55}to{opacity:.95}}
      @keyframes sepulcrumV1Flame {from{transform:scale(.88,.9) skewX(-5deg)}to{transform:scale(1.05,1.15) skewX(5deg)}}
      @keyframes sepulcrumV1Rain {from{transform:translate(15px,-180px)}to{transform:translate(-30px,180px)}}
      @keyframes sepulcrumV1Snow {from{transform:translate(-5px,-180px)}to{transform:translate(13px,180px)}}
      @keyframes sepulcrumV1Fog {from{transform:translateX(-22px);opacity:.2}to{transform:translateX(22px);opacity:.55}}
      @media(prefers-reduced-motion:reduce){#ns-modal-overlay .sepulcrum-v1 *{animation:none!important;}}
      @media(max-width:380px){#ns-modal-overlay .sepulcrum-v1-record{padding:6px 8px;}}
    </style>`;
    const pic = (file,x,y,w,h,extra='') => `<image href="${root}${file}.webp" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet" ${extra}/>`;
    // Calibration in intrinsic sprite pixels / normalized coordinates. Back and front
    // lie on the visual longitudinal centreline, not the image bounding box.
    const baseAnchors = {
        'stone-curb': {size:[320,252], back:[.70,.17], front:[.42,.80], candle:[.90,.82]},
        'earth':      {size:[320,225], back:[.72,.24], front:[.46,.83], candle:[.97,.83]},
        'stone-slab': {size:[315,273], back:[.69,.13], front:[.43,.83], candle:[.93,.84]},
        // The close-up frame has its own frontal sprite. Its centreline needs no shear.
        'wood-frame': {size:[320,324], back:[.50,.10], front:[.50,.90], candle:[.98,.90], asset:'detail/wood-frame-front'},
        'sunken':     {size:[320,279], back:[.60,.39], front:[.43,.84], candle:[.94,.85]},
        'fieldstone': {size:[320,234], back:[.70,.19], front:[.43,.82], candle:[.95,.84]}
    };
    // Contact point measured at the visible foot (alpha > 128), including
    // the pedestal's substantial transparent padding. Heights refer to visible art.
    const markerAnchors = {
        'cross-simple':   {size:[220,320], foot:[.489,.997], visibleHeight:318/320, height:85},
        'cross-twine':    {size:[249,320], foot:[.498,.997], visibleHeight:318/320, height:85},
        'cross-carved':   {size:[239,320], foot:[.502,.997], visibleHeight:319/320, height:85},
        'stone-arch':     {size:[228,305], foot:[.500,.993], visibleHeight:302/305, height:79},
        'stone-gable':    {size:[186,320], foot:[.503,.997], visibleHeight:319/320, height:84},
        'stone-pedestal': {size:[316,320], foot:[.445,.869], visibleHeight:187/320, height:36}
    };
    const round = n => Number(n.toFixed(3));
    const baseLayout = (name, widthLimit=140, heightLimit=81) => {
        const a=baseAnchors[name];
        const scale=Math.min(widthLimit/a.size[0],heightLimit/a.size[1]);
        const w=a.size[0]*scale,h=a.size[1]*scale;
        // Rectify the oblique source perspective: both centreline points land at x=160.
        const shear=(a.back[0]-a.front[0])*w/((a.front[1]-a.back[1])*h);
        const tx=160-a.back[0]*w-shear*a.back[1]*h, ty=173-h;
        const project=([u,v])=>[round(tx+u*w+shear*v*h),round(ty+v*h)];
        return {w:round(w),h:round(h), transform:`matrix(1 0 ${round(shear)} 1 ${round(tx)} ${round(ty)})`,
            back:project(a.back),front:project(a.front),project,rear:project([a.back[0]+(a.back[0]-a.front[0])*a.back[1]/(a.front[1]-a.back[1]),0])};
    };
    const markerLayout = (name, anchor) => {
        const a=markerAnchors[name], h=a.height/a.visibleHeight, w=h*a.size[0]/a.size[1];
        return {x:round(anchor[0]-w*a.foot[0]),y:round(anchor[1]-h*a.foot[1]+1),w:round(w),h:round(h)};
    };
    const baseArt = (name, snow, layout, extra='') => `<g transform="${layout.transform}" ${extra}>${pic((baseAnchors[name].asset || 'graves/bases/'+name)+(snow?'-snow':''),0,0,layout.w,layout.h)}</g>`;
    const rnd = i => { const n=Math.sin(i*127.1+31.7)*43758.5453; return n-Math.floor(n); };
    C.decorateGraveDetail = function(bodyHtml, grave, lang) {
        if (typeof document === 'undefined' || !document.body || !document.body.classList.contains('design-iluminovana')) return bodyHtml;
        try {
            if (!grave || !Number.isSafeInteger(Number(grave.ts))) return bodyHtml;
            const ts=Number(grave.ts), cem=GameState.cemetery;
            if (!cem || !Array.isArray(cem.graves)) return bodyHtml;
            const index=cem.graves.slice().reverse().findIndex(g=>g===grave);
            if(index<0) return bodyHtml;
            const atmo=C._illuminatedAtmo; if(!atmo) return bodyHtml;
            const env=atmo.compute(this._getCemeteryEnv()), cond=cem.condition==null?100:cem.condition;
            const snow=env.isSnow, rain=['drizzle','rain','storm'].includes(env.kind), fog=env.kind==='fog', night=env.isNight, lit=env.lights>.45;
            // Same deterministic variant and condition rules as the existing map skin.
            const baseIdx=Math.abs(ts)%6, markerIdx=Math.abs(Math.floor(ts/7))%6;
            const marker=grave.nahrobek?(markerIdx<2?'stone-arch':markerIdx<4?'stone-gable':'stone-pedestal'):(markerIdx===4?'cross-carved':markerIdx===2?'cross-twine':'cross-simple');
            const neglected=cond<40||index%3===1||(cond<75&&index%2===0);
            const recent=Date.now()-ts<this.CEMETERY_RECENT_DAYS*86400000;
            // Match the map: old tended graves deserve candlelight too.
            const candle=!neglected&&(recent||lit);
            const p=atmo.palette(env), grade=p.base, objectGrade={...p.object,r:p.object.r*(neglected?.88:1),g:p.object.g*(neglected?.88:1),b:p.object.b*(neglected?.88:1)};
            const baseName=bases[baseIdx], layout=baseLayout(baseName);
            const policy=basePolicies[baseName];
            const protectedLid=policy==='rear-only';
            // Seat the foot just behind the far edge. The slab is painted last
            // so its carved cross cannot be covered by any upright marker.
            const anchor=protectedLid?[layout.rear[0],layout.rear[1]+3]:layout.back;
            const mark=markerLayout(marker,anchor);
            const markerArt=`<g class="sepulcrum-marker" data-marker="${marker}" data-anchor-x="${anchor[0]}" data-anchor-y="${anchor[1]}">${pic('graves/markers/'+marker,mark.x,mark.y,mark.w,mark.h)}</g>`;
            const offerings=C._cv1Offerings, points=offerings.points[baseName];
            const front=baseName==='wood-frame';
            const contact=marker==='stone-pedestal'
                ? offerings.pedestalPoint(mark.x,mark.y,mark.w,mark.h)
                : layout.project(front?points.frontCandle:points.candle);
            const tribute=offerings.art(layout.project(front?points.frontFlowers:points.flowers),offerings.variant(index,neglected,env),true,protectedLid);
            const artId='sepulcrum-grave-art-'+ts;
            const growth=neglected&&baseIdx!==4&&!protectedLid?baseArt('sunken',snow,baseLayout('sunken',145,78),'opacity=".30"'):'';
            let effects='';
            if(snow){for(let i=0;i<30;i++){const x=rnd(i+5)*320,y=rnd(i+25)*180;effects+=`<circle class="sepulcrum-v1-snow" cx="${x}" cy="${y}" r="${.6+rnd(i+10)*1.1}" fill="#e6e9e9" opacity=".65" style="animation-delay:-${rnd(i+40)*5}s"/>`;}}
            else if(rain){for(let i=0;i<(env.kind==='storm'?65:env.kind==='drizzle'?20:40);i++){const x=rnd(i+5)*350-15,y=rnd(i+25)*180;effects+=`<line class="sepulcrum-v1-rain" x1="${x}" y1="${y}" x2="${x-4}" y2="${y+13}" stroke="#bdcbd5" opacity=".38" stroke-width=".65" style="animation-delay:-${rnd(i+40)*.9}s"/>`;}}
            else if(fog){effects=`<ellipse class="sepulcrum-v1-fog" cx="95" cy="101" rx="115" ry="26" fill="url(#sep-v1-fog)"/><ellipse class="sepulcrum-v1-fog" cx="240" cy="121" rx="120" ry="28" fill="url(#sep-v1-fog)" style="animation-delay:-6s"/>`;}
            const scene=`<div class="sepulcrum-v1-scene" aria-hidden="true"><svg viewBox="0 0 320 183" xmlns="http://www.w3.org/2000/svg" focusable="false" data-cv1-detail-atmo="${atmo.signature(env,snow?'snow':'plain')}" data-cv1-lang="${lang==='en'?'en':'cs'}">
              <defs>${atmo.colorFilter('sep-v1-base',grade)}${atmo.colorFilter('sep-v1-object',objectGrade)}${atmo.colorFilter('sep-v1-reflection',{sat:1,r:2.35,g:1.5,b:.74})}${offerings.waxGradient('sep-v1')}<linearGradient id="sep-v1-cup"><stop stop-color="#6f4528"/><stop offset=".5" stop-color="#e5b46d"/><stop offset="1" stop-color="#98572e"/></linearGradient><radialGradient id="sep-v1-glow"><stop stop-color="#ffdc9b" stop-opacity=".83"/><stop offset=".3" stop-color="#eeab5c" stop-opacity=".3"/><stop offset="1" stop-color="#d18a37" stop-opacity="0"/></radialGradient><radialGradient id="sep-v1-vig"><stop offset=".40" stop-color="#10100f" stop-opacity="0"/><stop offset="1" stop-color="#10100f" stop-opacity=".56"/></radialGradient><radialGradient id="sep-v1-fog"><stop stop-color="#aeb7bb" stop-opacity=".7"/><stop offset="1" stop-color="#aeb7bb" stop-opacity="0"/></radialGradient></defs>
              <g filter="url(#sep-v1-base)">${pic('detail/closeup'+(snow?'-snow':''),0,0,320,183)}</g><rect width="320" height="183" fill="${p.tint}" opacity="${p.alpha}" pointer-events="none"/>
              <ellipse cx="160" cy="157" rx="87" ry="20" fill="#11100c" opacity=".45"/>
              <g id="${artId}" filter="url(#sep-v1-object)" data-marker-policy="${policy}">${protectedLid?markerArt:''}<g class="sepulcrum-base" data-base="${baseName}" data-anchor-x="${anchor[0]}" data-anchor-y="${anchor[1]}">${baseArt(baseName,snow,layout)}${growth}</g>${protectedLid?'':markerArt}${tribute}</g>
              ${candle?offerings.reflection(artId,'sep-v1',contact,lit,true)+offerings.candle(contact,'sep-v1',lit,true,index,marker==='stone-pedestal'?'pedestal':protectedLid?'slab':'grave'):''}
              <rect width="320" height="183" fill="url(#sep-v1-vig)"/>${effects}
              <g fill="none" stroke="#b79b63" opacity=".78" stroke-width=".8"><path d="M4 23V5H24 M296 5H316V23 M4 160V178H24 M296 178H316V160"/><path d="M7 16Q12 7 20 7 M300 7Q308 7 313 16 M7 167Q12 176 20 176 M300 176Q308 176 313 167"/></g>
              </svg></div>`;
            return `${style}<div class="sepulcrum-v1" data-grave="${ts}">${scene}<div class="sepulcrum-v1-inscription">Memento mori</div><div class="sepulcrum-v1-record">${bodyHtml}</div></div>`;
        } catch (error) {
            console.warn('[Sepulcrum] Original grave detail retained:',error);
            return bodyHtml;
        }
    };
    C.decorateGraveDetail.anchorVersion = '1.2';
})();

// Atmosphere refresh: the original map buttons + modal record stay mounted.
// Reuse the production scene generator only when solar/weather state changes.
(() => {
    'use strict';
    if(typeof CemeterySystem==='undefined'||typeof window==='undefined'||typeof document==='undefined') return;
    const C=CemeterySystem;
    if(C._coemAtmoRefresh) return;
    C._coemAtmoRefresh=true;
    const parsed=(html,selector)=>{
        const t=document.createElement('template');t.innerHTML=html;return t.content.querySelector(selector);
    };
    function tick(){
        if(document.hidden||!document.body?.classList.contains('design-iluminovana')) return;
        const maps=document.querySelectorAll('svg[data-cv1-map-atmo]'),details=document.querySelectorAll('svg[data-cv1-detail-atmo]');
        if(!maps.length&&!details.length) return;
        const atmo=C._illuminatedAtmo;
        if(!atmo||!GameState.cemetery) return;
        const env=atmo.compute(C._getCemeteryEnv()),sig=atmo.signature(env,env.isSnow?'snow':'plain');
        for(const svg of maps) {
            if(svg.getAttribute('data-cv1-map-atmo')===sig) continue;
            const lang=svg.getAttribute('data-cv1-lang'),exp=svg.parentElement.getAttribute('data-expanded')==='true';
            const fresh=parsed(C.renderCemeteryScene(GameState.cemetery,lang,exp),'svg[data-cv1-map-atmo]');
            if(!fresh) continue;
            const previous=Array.from(svg.querySelectorAll('.cv1-grave')), next=Array.from(fresh.querySelectorAll('.cv1-grave'));
            // If gameplay changed the map, the regular UI refresh must handle it;
            // this timer is only responsible for presentation, not entity lifecycle.
            const key=g=>g.getAttribute('onclick');
            if(previous.length!==next.length||previous.some((g,i)=>key(g)!==key(next[i]))) continue;
            for(const role of ['defs','base','tint','sky','window','weather']){
                const old=svg.querySelector('[data-cv1-layer="'+role+'"]'),n=fresh.querySelector('[data-cv1-layer="'+role+'"]');
                if(old&&n) old.replaceWith(n);
            }
            previous.forEach((g,i)=>{g.replaceChildren(...Array.from(next[i].childNodes));});
            svg.setAttribute('data-cv1-map-atmo',sig);
        }
        for(const badge of document.querySelectorAll('[data-cv1-badge]')) {
            badge.textContent=atmo.label(env,badge.getAttribute('data-cv1-badge'));
        }
        for(const svg of details) {
            if(svg.getAttribute('data-cv1-detail-atmo')===sig) continue;
            const record=svg.closest('.sepulcrum-v1'),ts=record?.getAttribute('data-grave');
            const grave=GameState.cemetery.graves.find(g=>String(g.ts)===ts);
            if(!grave) continue;
            const fresh=parsed(C.decorateGraveDetail('',grave,svg.getAttribute('data-cv1-lang')),'svg[data-cv1-detail-atmo]');
            if(fresh)svg.replaceWith(fresh);
        }
    }
    const safeTick=()=>{try{tick();}catch(e){console.warn('[Coemeterium] Atmosphere refresh skipped:',e);}};
    window.setInterval(safeTick,30000);
    document.addEventListener('visibilitychange',safeTick);
})();
