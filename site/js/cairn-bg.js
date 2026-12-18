/* ============================================================================
   Cairn — animated pixel-art background engine (production).
   Procedural <canvas> scene: dithered aurora-night sky, bloomed moon + godrays,
   atmospheric parallax ridges, a broad waterfall + reflective rippling lake, and
   a hero cairn (the brand). 12 compositions x 4 color moods, crisp nearest-
   neighbor upscale. Honors prefers-reduced-motion. Pauses when hidden.

   USAGE:
     - Login page: a <div id="cairn-bg" data-progress data-eggs data-randomize>
       with a <canvas id="cairn-canvas"> auto-initializes on load (full scene).
     - Anywhere else (e.g. post-login home): window.CairnBg.mount(el, {progress,
       eggs, randomize}) returns { setProgress(p), reshuffle(), destroy() }.
   `progress` (0..1) gates which scene elements appear (the world unlock ladder).
   Decorative only — wrapped so it can never break the page.
   Full notes + the progression design: CAIRN_BACKGROUND.md.
   ============================================================================ */
(function () {
  // ---------- shared, read-only ----------
  const PRESETS = [
    { horizonf:0.56, moon:{xf:0.30,yf:0.15,rf:0.06}, falls:{on:true,xf:0.83,wfrac:0.15,topf:0.07}, hero:{xf:0.15,scale:1.8}, trail:[{xf:0.30,size:0.62,k:'sm'},{xf:0.42,size:0.34,k:'ti'}] },
    { horizonf:0.58, moon:{xf:0.50,yf:0.14,rf:0.07}, falls:{on:true,xf:0.50,wfrac:0.12,topf:0.09}, hero:{xf:0.15,scale:1.8}, trail:[{xf:0.85,size:0.8,k:'hero'},{xf:0.93,size:0.4,k:'ti'}] },
    { horizonf:0.58, moon:{xf:0.78,yf:0.15,rf:0.06}, falls:{on:true,xf:0.17,wfrac:0.14,topf:0.08}, hero:{xf:0.82,scale:1.8}, trail:[{xf:0.66,size:0.62,k:'sm'},{xf:0.56,size:0.34,k:'ti'}] },
    { horizonf:0.55, moon:{xf:0.20,yf:0.18,rf:0.065}, falls:{on:true,xf:0.86,wfrac:0.11,topf:0.08}, hero:{xf:0.50,scale:1.9}, trail:[] },
    { horizonf:0.56, moon:{xf:0.30,yf:0.16,rf:0.06}, falls:{on:true,xf:0.84,wfrac:0.17,topf:0.06}, hero:{xf:0.18,scale:1.8}, trail:[{xf:0.34,size:0.6,k:'sm'},{xf:0.46,size:0.4,k:'ti'},{xf:0.58,size:0.28,k:'ti'}] },
    { horizonf:0.58, moon:{xf:0.66,yf:0.14,rf:0.06}, falls:{on:true,xf:0.30,wfrac:0.13,topf:0.08}, hero:{xf:0.80,scale:1.8}, trail:[{xf:0.12,size:0.3,k:'ti'},{xf:0.20,size:0.5,k:'sm'}] },
    { horizonf:0.56, moon:{xf:0.50,yf:0.22,rf:0.085}, falls:{on:true,xf:0.84,wfrac:0.12,topf:0.08}, hero:{xf:0.20,scale:1.85}, trail:[] },
    { horizonf:0.57, moon:{xf:0.22,yf:0.15,rf:0.06}, falls:{on:true,xf:0.78,wfrac:0.18,topf:0.06}, hero:{xf:0.16,scale:1.8}, trail:[{xf:0.34,size:0.55,k:'sm'}] },
    { horizonf:0.52, moon:{xf:0.18,yf:0.17,rf:0.06}, falls:{on:true,xf:0.85,wfrac:0.13,topf:0.07}, hero:{xf:0.40,scale:1.8}, trail:[{xf:0.55,size:0.34,k:'ti'}] },
    { horizonf:0.58, moon:{xf:0.50,yf:0.13,rf:0.07}, falls:{on:true,xf:0.50,wfrac:0.11,topf:0.09}, hero:{xf:0.22,scale:1.85}, trail:[{xf:0.78,size:0.9,k:'hero'}] },
    { horizonf:0.61, moon:{xf:0.84,yf:0.16,rf:0.06}, falls:{on:true,xf:0.20,wfrac:0.13,topf:0.08}, hero:{xf:0.78,scale:1.8}, trail:[{xf:0.62,size:0.55,k:'sm'},{xf:0.50,size:0.32,k:'ti'}] },
    { horizonf:0.62, moon:{xf:0.32,yf:0.20,rf:0.06}, falls:{on:true,xf:0.82,wfrac:0.14,topf:0.05}, hero:{xf:0.16,scale:1.85}, trail:[] },
    // 12: "Gateway" — title-screen composition: wide central falls towering from a
    // high horizon (looking UP from the pool), two cairns flanking the path.
    { horizonf:0.66, moon:{xf:0.50,yf:0.13,rf:0.075}, falls:{on:true,xf:0.50,wfrac:0.21,topf:0.04}, hero:{xf:0.17,scale:1.7}, trail:[{xf:0.83,size:0.9,k:'hero'}] },
  ];
  const UNLOCK = { trail1:0.15, fireflies:0.30, trail2:0.45, falls:0.55, rainbow:0.80, sword:0.95 };
  const MOODS = [
    {aurora:[46,230,166],moonHalo:[150,150,235],halo:[80,150,200]},  // teal
    {aurora:[150,120,240],moonHalo:[170,140,235],halo:[120,110,210]}, // violet
    {aurora:[90,200,235],moonHalo:[150,180,240],halo:[90,170,210]},   // ice
    {aurora:[40,210,185],moonHalo:[255,165,85],halo:[255,150,95]},    // teal & orange
  ];
  const SKY=[[0.00,[7,6,15]],[0.16,[11,10,34]],[0.32,[15,28,68]],[0.44,[13,58,86]],[0.52,[17,125,99]],[0.58,[12,74,80]]];
  const BASE_C={ fog:[20,56,74], mtnFar:[18,40,58], mtnMid:[10,28,42], mtnNear:[6,13,22], shore:[4,9,16],
    moon:[238,244,255], moonHalo:[150,150,235], moonWarm:[255,224,180],
    water:[10,30,46], waterDeep:[5,16,28], waterTint:[14,70,82],
    stoneTop:[78,108,150], stoneMid:[40,60,92], stoneBot:[14,22,42], stoneRim:[150,205,228], stoneSide:[96,140,176], stoneAO:[3,6,14], halo:[80,150,200],
    fall:[210,245,252], fallCore:[150,220,235], mist:[200,222,240],
    cap:[150,233,245], capWarm:[167,139,250], capCrown:[240,255,255],
    star:[205,214,244], fly:[120,240,235], flyWarm:[255,200,120], aurora:[46,230,166],
    rainbow:[[255,95,95],[255,170,80],[255,238,120],[120,240,150],[120,200,255],[150,150,255],[210,140,255]] };
  const TPL={
    hero:[[0,4,20,7],[3,14,17,6],[-2,23,15,5.2],[3,31,13,4.6],[-2,38,11,4],[2,44,8.6,3.4],[-1,49,6.6,3]],
    sm:[[0,3,13,5.5],[2,12,11,4.4],[-1,20,9,3.7],[1,26,7,3]],
    ti:[[0,2,9,4],[1,9,7,3.2],[-1,15,5,2.6]],
  };
  const mix=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];
  const rgb=c=>`rgb(${c[0]|0},${c[1]|0},${c[2]|0})`;
  const rgba=(c,a)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;
  const BAYER=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
  const skyAt=fy=>{let i=0;while(i<SKY.length-2&&fy>SKY[i+1][0])i++;const f=clamp((fy-SKY[i][0])/(SKY[i+1][0]-SKY[i][0]+1e-6),0,1);return{a:SKY[i][1],b:SKY[i+1][1],f};};
  const rnd=(a,b)=>a+Math.random()*(b-a);
  const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
  // deterministic PRNG so a given seed always yields the same scene (stable per device)
  const mulberry32=a=>function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};

  // ---------- per-instance scene ----------
  function createScene(host, cv, opts) {
    opts = opts || {};
    const ctx = cv.getContext('2d');
    // Public brand pages may set forceMotion / data-force-motion so the living
    // pixel scene still runs when the OS has Animation effects off (which sets
    // prefers-reduced-motion: reduce and would otherwise freeze the canvas).
    // The in-app Settings reduce-motion toggle still wins when forceMotion is off.
    const forceMotion = opts.forceMotion === true;
    const reduce = forceMotion ? false
      : ((window.CairnSettings && CairnSettings.prefersReducedMotion)
        ? CairnSettings.prefersReducedMotion()
        : window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    let progress = opts.progress != null ? clamp(+opts.progress, 0, 1) : 1;
    let EGGS = opts.eggs != null ? !!opts.eggs : true;
    const RANDOMIZE = opts.randomize !== false;
    // Scene-selection randomness routes through this: a fixed seed -> the same
    // composition + mood + jitter every load (stable, "their" scene). Particle
    // animation keeps real Math.random (sparkle varies; identity doesn't).
    const rngScene = (opts.seed != null) ? mulberry32(opts.seed >>> 0) : Math.random;
    const C = Object.assign({}, BASE_C);   // per-instance (applyMood reassigns a few keys)
    const STEP_PATH = !!opts.steppingPath; // title screen: draw a stepping-stone path into the falls

    let W=0,H=0,horizon=0,moonX=0,moonY=0,moonR=0,fall={x:0,top:0,bot:0,w:0,on:false};
    let bg,bgx,terr,terx,refl,bloom,blx,bs1,bs1x,bs2,bs2x;
    let drops=[],clouds=[],stars=[],flies=[],caps=[],cairnMeta=[],mistP=[];
    let idx=0, M=PRESETS[0];

    function resize(){
      const r=host.getBoundingClientRect();
      const aspect=(r.width||16)/(r.height||9);
      if(aspect>=1){ H=180; W=clamp(Math.round(H*aspect),300,560); }
      else { W=180; H=clamp(Math.round(W/aspect),300,640); }
      cv.width=W; cv.height=H; ctx.imageSmoothingEnabled=false;
      horizon=Math.round(H*M.horizonf);
      moonR=Math.round(H*M.moon.rf); moonX=Math.round(W*M.moon.xf); moonY=Math.round(H*M.moon.yf);
      bg=mk(W,H); bgx=bg.getContext('2d');
      terr=mk(W,H); terx=terr.getContext('2d');
      refl=mk(W,H); refl.getContext('2d');
      bloom=mk(W,H); blx=bloom.getContext('2d');
      bs1=mk(Math.max(2,W>>2),Math.max(2,H>>2)); bs1x=bs1.getContext('2d'); bs1x.imageSmoothingEnabled=true;
      bs2=mk(Math.max(2,W>>3),Math.max(2,H>>3)); bs2x=bs2.getContext('2d'); bs2x.imageSmoothingEnabled=true;
      [bgx,terx,blx].forEach(c=>c.imageSmoothingEnabled=false);
      buildBG(); buildTerrain(); seed();
    }

    function buildBG(){
      fall={x:0,top:0,bot:0,w:0,on:false};
      const img=bgx.createImageData(W,H);
      for(let y=0;y<H;y++){ const s=skyAt(y/H),r0=y&3;
        for(let x=0;x<W;x++){ const th=BAYER[r0][x&3]/16; const c=s.f>th?s.b:s.a;
          const dx=(x-moonX)/(W*0.5),dy=(y-moonY)/(H*0.5); const g=Math.max(0,1-(dx*dx+dy*dy)); const gg=g*g*0.35;
          const o=(y*W+x)*4;
          img.data[o]=clamp(c[0]+(C.moonHalo[0]-c[0])*gg,0,255);
          img.data[o+1]=clamp(c[1]+(C.moonHalo[1]-c[1])*gg,0,255);
          img.data[o+2]=clamp(c[2]+(C.moonHalo[2]-c[2])*gg,0,255);
          img.data[o+3]=255; } }
      bgx.putImageData(img,0,0);
      bgx.save(); bgx.globalCompositeOperation='screen';
      for(let i=0;i<11;i++){ const ang=-Math.PI/2+(i-5)*0.14+0.04, len=H*1.15;
        const x2=moonX+Math.cos(ang)*len,y2=moonY+Math.sin(ang)*len;
        const nx=Math.cos(ang+Math.PI/2)*moonR*1.1,ny=Math.sin(ang+Math.PI/2)*moonR*1.1;
        const g=bgx.createLinearGradient(moonX,moonY,x2,y2); g.addColorStop(0,rgba(C.moonHalo,0.10)); g.addColorStop(1,rgba(C.moonHalo,0));
        bgx.fillStyle=g; bgx.beginPath(); bgx.moveTo(moonX-nx,moonY-ny); bgx.lineTo(moonX+nx,moonY+ny);
        bgx.lineTo(x2+nx*0.2,y2+ny*0.2); bgx.lineTo(x2-nx*0.2,y2-ny*0.2); bgx.closePath(); bgx.fill(); }
      bgx.restore();
      const mg=bgx.createRadialGradient(moonX,moonY,1,moonX,moonY,moonR);
      mg.addColorStop(0,rgb(C.moon)); mg.addColorStop(0.72,rgb(C.moon)); mg.addColorStop(1,rgb(mix(C.moon,C.moonWarm,0.5)));
      bgx.fillStyle=mg; bgx.beginPath(); bgx.arc(moonX,moonY,moonR,0,Math.PI*2); bgx.fill();
      bgx.fillStyle=rgba(C.moonHalo,0.22); bgx.fillRect((moonX-moonR*0.3)|0,(moonY-moonR*0.2)|0,2,1); bgx.fillRect((moonX+moonR*0.15)|0,(moonY+moonR*0.3)|0,2,2);
      ridge(bgx,horizon-H*0.10,H*0.16,0.012,0.7,mix(C.mtnFar,C.fog,0.45));
      ridge(bgx,horizon-H*0.04,H*0.13,0.020,3.1,mix(C.mtnMid,C.fog,0.20));
      ridge(bgx,horizon,H*0.07,0.030,5.6,C.mtnNear);
      if(M.falls.on && progress>=UNLOCK.falls) cliffFalls(bgx);
    }
    function ridge(c,base,amp,freq,phase,col){ c.fillStyle=rgb(col);
      for(let x=0;x<W;x++){ const h=(Math.sin(x*freq+phase)*0.5+0.5)*0.62+(Math.sin(x*freq*2.7+phase*1.6)*0.5+0.5)*0.38;
        const y=Math.max(0,Math.round((base-h*amp)/2)*2); c.fillRect(x,y,1,H-y); } }
    function cliffFalls(c){
      const f=M.falls; const cx=Math.round(W*f.xf); const w=Math.max(4,Math.round(W*f.wfrac));
      const top=Math.round(H*f.topf), bot=horizon-1, h=bot-top;
      const rg=c.createLinearGradient(cx-w,0,cx+w,0);
      rg.addColorStop(0,rgba(C.mtnNear,0)); rg.addColorStop(0.5,rgba(C.mtnNear,0.85)); rg.addColorStop(1,rgba(C.mtnNear,0));
      c.fillStyle=rg; c.fillRect(cx-w,top,w*2,h);
      const wgrad=c.createLinearGradient(0,top,0,bot);
      wgrad.addColorStop(0,rgba(C.fall,0.55)); wgrad.addColorStop(0.15,rgba(C.fallCore,0.38)); wgrad.addColorStop(1,rgba(C.fallCore,0.22));
      c.fillStyle=wgrad; c.fillRect(cx-w,top,w*2,h);
      for(let i=0;i<7;i++){ const sx=(cx-w+(i+0.5)*(2*w/7)+Math.sin(i*1.7)*2)|0; c.fillStyle=rgba(C.fall,0.16); c.fillRect(sx,top,1,h); }
      c.fillStyle=rgba([235,250,255],0.9); c.fillRect(cx-w,top,w*2,2);
      fall={x:cx,top,bot,w,on:true};
    }

    function buildTerrain(){
      terx.fillStyle=rgb(C.shore); terx.fillRect(0,horizon-1,W,3);
      caps=[]; cairnMeta=[];
      placeCairn(Math.round(W*M.hero.xf),'hero',M.hero.scale,true);
      const TU=[UNLOCK.trail1,UNLOCK.trail2,0.65];
      M.trail.forEach((t,i)=>{ if(progress>=(TU[i]||0.7)) placeCairn(Math.round(W*t.xf),t.k,t.size,false); });
    }
    function placeCairn(cx,kind,scale,hero){
      const set=TPL[kind];
      let u=(H/180)*scale;
      const topDesign=set[set.length-1][1]+6;
      const maxU=(horizon-H*0.12)/topDesign;
      if(u>maxU) u=maxU;
      const ls = moonX < cx ? -1 : 1;
      const hw=Math.round((set[0][2]+6)*u); terx.fillStyle=rgb(C.shore);
      for(let dx=-hw;dx<=hw;dx++){ const hgt=Math.round(5*u*(1-(dx/hw)*(dx/hw))); terx.fillRect(cx+dx,horizon-hgt,1,hgt+3); }
      for(const st of set) stone(cx+st[0]*u,horizon-st[1]*u,st[2]*u,st[3]*u,ls);
      const top=set[set.length-1], capX=cx+top[0]*u, capY=horizon-(top[1]+5)*u, capR=Math.max(2,4.6*u*(hero?1.05:0.9));
      terx.fillStyle=rgb(mix(C.cap,C.capWarm,0.4)); terx.beginPath(); terx.ellipse(capX,capY,capR,capR*0.62,0,0,Math.PI*2); terx.fill();
      caps.push({x:capX,y:capY,r:capR,hero});
      const topY=horizon-set[set.length-1][1]*u;
      cairnMeta.push({cx,midY:(topY+horizon)/2,hw:set[0][2]*u,hh:(horizon-topY)/2,hero});
    }
    function stone(cx,cy,rx,ry,ls){ rx=Math.max(2,rx); ry=Math.max(2,ry);
      for(let dy=-ry;dy<=ry;dy++){
        const hw=Math.floor(rx*Math.sqrt(Math.max(0,1-(dy/ry)*(dy/ry)))); const f=(dy+ry)/(2*ry);
        const col = f<0.5 ? mix(C.stoneTop,C.stoneMid,f*2) : mix(C.stoneMid,C.stoneBot,(f-0.5)*2);
        const y=Math.round(cy+dy);
        terx.fillStyle=rgb(col); terx.fillRect(Math.round(cx-hw),y,hw*2+1,1);
        if(hw>2){ const ex=Math.round(cx+ls*hw); terx.fillStyle=rgb(mix(C.stoneSide,C.stoneRim,1-f)); terx.fillRect(ls<0?ex:ex-1,y,2,1); }
      }
      const hwT=Math.floor(rx*Math.sqrt(Math.max(0,1-((-ry+2)/ry)*((-ry+2)/ry))));
      terx.fillStyle=rgb(C.stoneRim); terx.fillRect(Math.round(cx-hwT),Math.round(cy-ry),hwT*2+1,2);
      terx.fillStyle=rgb(C.stoneAO); terx.fillRect(Math.round(cx-rx*0.82),Math.round(cy+ry),Math.round(rx*1.64),1);
    }

    function seed(){
      drops=[]; if(fall.on){ const n=Math.min(150,Math.max(30,fall.w*6));
        for(let i=0;i<n;i++) drops.push({x:fall.x+rnd(-fall.w,fall.w),y:rnd(fall.top,fall.bot),len:1+(Math.random()*3|0),v:0.8+Math.random()*1.3,sh:Math.random(),seed:Math.random()*9}); }
      mistP=[]; if(fall.on){ for(let i=0;i<18;i++) mistP.push({x:fall.x+rnd(-fall.w,fall.w),y:horizon-Math.random()*H*0.12,p:Math.random()*6.28,v:0.10+Math.random()*0.13}); }
      clouds=[]; for(let i=0;i<3;i++) clouds.push({x:Math.random()*W,y:H*(0.10+Math.random()*0.18),w:18+Math.random()*26|0,v:0.03+Math.random()*0.05,a:0.06+Math.random()*0.08});
      stars=[]; for(let i=0;i<48;i++) stars.push({x:Math.random()*W|0,y:Math.random()*(horizon-4)|0,p:Math.random()*6.28,sp:0.5+Math.random()*1.4,b:0.18+Math.random()*0.5});
      flies=[]; const nFly=progress>=UNLOCK.fireflies?Math.round(6+12*progress):0; for(let i=0;i<nFly;i++) flies.push({x:Math.random()*W,y:horizon-Math.random()*H*0.4,p:Math.random()*6.28,sp:0.4+Math.random()*0.8,r:H*(0.03+Math.random()*0.05),vy:0.04+Math.random()*0.07,warm:Math.random()<0.22});
    }

    function render(t){
      ctx.imageSmoothingEnabled=false; ctx.globalCompositeOperation='source-over'; ctx.globalAlpha=1;
      ctx.drawImage(bg,0,0);
      for(const s of stars){ const a=clamp(s.b+Math.sin(t*s.sp+s.p)*0.28,0,0.85); if(a>0.05){ ctx.fillStyle=rgba(C.star,a); ctx.fillRect(s.x,s.y,1,1);} }
      ctx.save(); ctx.globalCompositeOperation='lighter';
      for(let i=0;i<4;i++){ const yy=horizon-H*0.085+i*2+Math.sin(t*0.4+i)*1.2; ctx.fillStyle=rgba(C.aurora,0.02+0.04*progress); ctx.fillRect(0,yy|0,W,2); }
      ctx.restore();
      const dawn=Math.max(0,(progress-0.4)/0.6);
      if(dawn>0){ ctx.save(); ctx.globalCompositeOperation='lighter';
        const dy0=(horizon-H*0.2)|0, dg=ctx.createLinearGradient(0,dy0,0,horizon);
        dg.addColorStop(0,rgba([255,150,70],0)); dg.addColorStop(1,rgba([255,150,70],0.12*dawn));
        ctx.fillStyle=dg; ctx.fillRect(0,dy0,W,horizon-dy0); ctx.restore(); }
      for(const c of clouds){ c.x+=c.v; if(c.x-c.w>W)c.x=-c.w; ctx.fillStyle=rgba([90,120,170],c.a); const x=c.x|0,y=c.y|0,w=c.w; ctx.fillRect(x,y,w,2); ctx.fillRect(x+4,y-2,w-10,2); ctx.fillRect(x+8,y+2,w-16,2); }
      if(fall.on){ for(const d of drops){ d.y+=d.v*(reduce?0:1); d.x+=Math.sin(d.y*0.18+d.seed)*0.16; if(d.y>fall.bot){ d.y=fall.top-Math.random()*4; d.x=fall.x+rnd(-fall.w,fall.w);} ctx.fillStyle=rgba(d.sh<0.5?C.fall:C.fallCore,0.85); ctx.fillRect(Math.round(d.x),Math.round(d.y),1,d.len); } }

      for(const m of cairnMeta){ if(!m.hero)continue; const rr=Math.max(m.hw*2.4,m.hh*1.25); const g=ctx.createRadialGradient(m.cx,m.midY,1,m.cx,m.midY,rr); g.addColorStop(0,rgba(C.halo,0.30)); g.addColorStop(1,rgba(C.halo,0)); ctx.fillStyle=g; ctx.fillRect((m.cx-rr)|0,(m.midY-rr)|0,(rr*2)|0,(rr*2)|0); }
      ctx.drawImage(terr,0,0);
      for(const cp of caps){ const a=(cp.hero?0.6:0.5)+0.4*(0.5+0.5*Math.sin(t*1.0+(cp.hero?0:1.2))); litCap(cp.x,cp.y,cp.r,a); }

      refl.getContext('2d').clearRect(0,0,W,H); refl.getContext('2d').drawImage(cv,0,0);
      const wH=H-horizon;
      for(let row=0;row<wH;row++){ const sy=horizon-1-row; if(sy<0)break; const dy=horizon+row; const amp=0.6+row*0.04;
        const sh=Math.round(Math.sin(row*0.5+t*1.6)*amp+Math.sin(row*0.17-t*0.9)*amp*0.6);
        ctx.drawImage(refl,0,sy,W,1,sh,dy,W,1);
        if(sh>0) ctx.drawImage(refl,0,sy,W,1,sh-W,dy,W,1); else if(sh<0) ctx.drawImage(refl,0,sy,W,1,sh+W,dy,W,1); }
      const wg=ctx.createLinearGradient(0,horizon,0,H); wg.addColorStop(0,rgba(C.waterTint,0.28)); wg.addColorStop(1,rgba(C.waterDeep,0.80));
      ctx.fillStyle=wg; ctx.fillRect(0,horizon,W,wH);
      ctx.fillStyle=rgba([180,235,235],0.5); ctx.fillRect(0,horizon-1,W,1);
      ctx.save(); ctx.globalCompositeOperation='lighter';
      for(let i=0;i<7;i++){ const yy=horizon+2+((0.5+0.5*Math.sin(t*0.7+i))*(wH-3))|0; const len=(4+(Math.sin(t+i*2)*0.5+0.5)*10)|0; const xx=((0.5+0.5*Math.sin(t*0.4+i*1.7))*W)|0; ctx.fillStyle=rgba([170,230,230],0.20); ctx.fillRect(xx,yy,len,1); }
      ctx.restore();

      if(STEP_PATH) drawSteppingPath();
      if(fall.on){ const bx=fall.x, by=horizon;
        ctx.save(); ctx.globalCompositeOperation='lighter';
        ctx.fillStyle=rgba(C.fall,0.22); ctx.beginPath(); ctx.ellipse(bx,by+1,fall.w*1.3,3,0,0,Math.PI*2); ctx.fill();
        for(let i=0;i<4;i++){ const ph=((t*0.32)+i/4)%1; const rx=fall.w*(0.6+ph*3.2); const ry=2+ph*(wH*0.55);
          ctx.strokeStyle=rgba([165,225,228],0.22*(1-ph)); ctx.lineWidth=1;
          ctx.beginPath(); ctx.ellipse(bx,by,rx,Math.max(1,ry),0,0,Math.PI); ctx.stroke(); }
        ctx.restore();
        for(const m of mistP){ m.y-=m.v*(reduce?0:1); m.x+=Math.sin(t*0.6+m.p)*0.2; const prog=(by-m.y)/(H*0.14); m.a=Math.max(0,0.26*(1-prog)); if(m.y<by-H*0.14){ m.y=by-Math.random()*4; m.x=bx+rnd(-fall.w,fall.w);} if(m.a>0.02){ ctx.fillStyle=rgba(C.mist,m.a); ctx.fillRect(m.x|0,m.y|0,2,1);} }
        if(progress>=UNLOCK.rainbow) drawRainbow(bx,by+2,fall.w*1.9);
        if(EGGS && progress>=UNLOCK.sword) drawLadyOfLake(t);
      }

      for(const f of flies){ f.y-=f.vy*(reduce?0:1); const fx=f.x+Math.sin(t*f.sp+f.p)*f.r; if(f.y<horizon-H*0.42){ f.y=horizon-Math.random()*4; f.x=Math.random()*W;} const a=clamp(0.3+Math.sin(t*2.1+f.p)*0.35,0,0.85); ctx.fillStyle=rgba(f.warm?C.flyWarm:C.fly,a); ctx.fillRect(fx|0,f.y|0,1,1); }

      bloomPass(t);
      const gg=ctx.createLinearGradient(0,0,0,H); gg.addColorStop(0,rgba([60,20,90],0.06)); gg.addColorStop(1,rgba([10,40,70],0.05));
      ctx.fillStyle=gg; ctx.fillRect(0,0,W,H);
      ctx.fillStyle='rgba(0,0,0,0.05)'; ctx.fillRect(0,0,W,H); // overall brightness -5%
    }

    // A stepping-stone path receding from the foreground up to the falls' base —
    // flat top-lit stones over the water; the nearest glows (the "first step").
    function drawSteppingPath(){
      const cx=W*0.5, n=6, top=horizon+(H-horizon)*0.12, bot=H*0.93;
      for(let i=0;i<n;i++){
        const f=i/(n-1);                                    // 0 front(big,low) .. 1 back(small,high)
        const y=bot-f*(bot-top);
        const rx=Math.max(3,(W*0.075)*(1-f*0.72));
        const ry=Math.max(2,rx*0.42);
        const x=cx+Math.sin(i*1.7)*(W*0.05*(1-f*0.6));
        ctx.save(); ctx.globalAlpha=0.16; ctx.fillStyle=rgb(C.stoneBot);   // faint water reflection
        ctx.beginPath(); ctx.ellipse(x,y+ry*1.5,rx*0.9,ry*0.7,0,0,Math.PI*2); ctx.fill(); ctx.restore();
        for(let dy=-ry;dy<=ry;dy++){ const hw=Math.floor(rx*Math.sqrt(Math.max(0,1-(dy/ry)*(dy/ry)))); const g=(dy+ry)/(2*ry);
          const col=g<0.5?mix(C.stoneTop,C.stoneMid,g*2):mix(C.stoneMid,C.stoneBot,(g-0.5)*2);
          ctx.fillStyle=rgb(col); ctx.fillRect(Math.round(x-hw),Math.round(y+dy),hw*2+1,1); }
        const hwT=Math.floor(rx*Math.sqrt(Math.max(0,1-((-ry+1)/ry)*((-ry+1)/ry))));
        ctx.fillStyle=rgb(i===0?C.cap:C.stoneRim); ctx.fillRect(Math.round(x-hwT),Math.round(y-ry),hwT*2+1,1);
        ctx.fillStyle=rgb(C.stoneAO); ctx.fillRect(Math.round(x-rx*0.7),Math.round(y+ry),Math.round(rx*1.4),1);
        if(i===0){ ctx.save(); ctx.globalCompositeOperation='lighter'; const gl=ctx.createRadialGradient(x,y,1,x,y,rx*2.4);
          gl.addColorStop(0,rgba(C.cap,0.22)); gl.addColorStop(1,rgba(C.cap,0)); ctx.fillStyle=gl;
          ctx.beginPath(); ctx.arc(x,y,rx*2.4,0,Math.PI*2); ctx.fill(); ctx.restore(); }
      }
    }
    function drawRainbow(cx,cy,r){ ctx.save(); ctx.globalCompositeOperation='lighter';
      for(let i=0;i<C.rainbow.length;i++){ ctx.strokeStyle=rgba(C.rainbow[i],0.09); ctx.lineWidth=1.3; ctx.beginPath(); ctx.arc(cx,cy,Math.max(2,r-i*1.3),Math.PI*1.06,Math.PI*1.94); ctx.stroke(); }
      ctx.restore(); }
    function drawLadyOfLake(t){
      const cyc=(t*0.035)%1; if(cyc>0.5) return;
      const e=Math.sin(cyc*Math.PI*2);
      const bx=Math.round(W*(M.hero.xf<0.5?0.86:0.14));
      const baseY=horizon+(H-horizon)*0.30;
      const blade=e*(H*0.16), by=baseY-blade;
      ctx.save(); ctx.globalCompositeOperation='lighter';
      ctx.fillStyle=rgba([200,235,255],0.45*e); ctx.fillRect(bx,by|0,1,blade|0);
      ctx.fillStyle=rgba([230,245,255],0.5*e);  ctx.fillRect(bx-2,(baseY-blade*0.78)|0,5,1);
      ctx.fillStyle=rgba([255,235,170],0.5*e);  ctx.fillRect(bx,(by-1)|0,1,1);
      ctx.strokeStyle=rgba([170,220,230],0.25*e); ctx.lineWidth=1; ctx.beginPath(); ctx.ellipse(bx,baseY,6+e*6,2+e*2,0,0,Math.PI*2); ctx.stroke();
      ctx.restore();
    }
    function litCap(x,y,r,a){
      for(let dy=-r;dy<=r;dy++){ const hw=Math.floor(r*Math.sqrt(Math.max(0,1-(dy/r)*(dy/r)))); const f=(dy+r)/(2*r); ctx.fillStyle=rgba(mix(C.cap,C.capWarm,f),Math.min(1,0.65+a*0.35)); ctx.fillRect(Math.round(x-hw),Math.round(y+dy*0.62),hw*2+1,1); }
      ctx.fillStyle=rgba(C.capCrown,a); ctx.fillRect(Math.round(x-r*0.4),Math.round(y-r*0.55),Math.max(1,Math.round(r*0.8)),1);
    }
    function bloomPass(t){
      blx.clearRect(0,0,W,H);
      radial(moonX,moonY,moonR*4.2,rgba(C.moonHalo,0.5)); radial(moonX,moonY,moonR*1.8,rgba(C.moon,0.7));
      for(const cp of caps){ const a=cp.hero?0.95:0.7; radial(cp.x,cp.y,cp.r*3.6,rgba(C.cap,0.55*a)); const ry=horizon+(horizon-cp.y); radial(cp.x,ry,cp.r*2.6,rgba(C.cap,0.30*a)); }
      if(fall.on){ radial(fall.x,(fall.top+fall.bot)/2,fall.w*2.0,rgba(C.fallCore,0.28)); radial(fall.x,horizon,fall.w*2.2,rgba(C.fall,0.24)); }
      for(const f of flies){ const fx=f.x+Math.sin(t*f.sp+f.p)*f.r; radial(fx,f.y,3,rgba(f.warm?C.flyWarm:C.fly,0.5)); }
      bs1x.clearRect(0,0,bs1.width,bs1.height); bs1x.drawImage(bloom,0,0,bs1.width,bs1.height);
      bs2x.clearRect(0,0,bs2.width,bs2.height); bs2x.drawImage(bloom,0,0,bs2.width,bs2.height);
      ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.imageSmoothingEnabled=true;
      ctx.globalAlpha=0.85; ctx.drawImage(bs1,0,0,W,H); ctx.globalAlpha=0.55; ctx.drawImage(bs2,0,0,W,H);
      ctx.restore(); ctx.imageSmoothingEnabled=false; ctx.globalAlpha=1;
    }
    function radial(x,y,r,col){ const rr=Math.max(2,r); const g=blx.createRadialGradient(x,y,1,x,y,rr); g.addColorStop(0,col); g.addColorStop(1,col.replace(/[\d.]+\)$/,'0)')); blx.fillStyle=g; blx.beginPath(); blx.arc(x,y,rr,0,Math.PI*2); blx.fill(); }

    function buildM(b){ const m=JSON.parse(JSON.stringify(PRESETS[b])); const j=(v,d)=>v+(rngScene()*2-1)*d;
      if(RANDOMIZE){
        m.horizonf=clamp(j(m.horizonf,0.03),0.48,0.66);
        m.moon.xf=clamp(j(m.moon.xf,0.06),0.10,0.90); m.moon.yf=clamp(j(m.moon.yf,0.04),0.10,0.30); m.moon.rf=clamp(j(m.moon.rf,0.012),0.045,0.085);
        m.hero.xf=clamp(j(m.hero.xf,0.04),0.12,0.88); m.hero.scale=clamp(j(m.hero.scale,0.18),1.4,2.0);
        m.falls.xf=clamp(j(m.falls.xf,0.04),0.12,0.90); m.falls.wfrac=clamp(j(m.falls.wfrac,0.02),0.10,0.18);
        if(m.trail) m.trail.forEach(t=>{ t.size=clamp(j(t.size,0.08),0.25,0.95); t.xf=clamp(j(t.xf,0.03),0.05,0.95); });
      }
      return m; }
    function applyMood(){ const mo=MOODS[(rngScene()*MOODS.length)|0]; C.aurora=mo.aurora; C.moonHalo=mo.moonHalo; C.halo=mo.halo; }

    // Pause only when the tab is backgrounded. Do NOT use offsetParent —
    // position:fixed hosts report null in Chromium and froze the public scene.
    function hostVisible(){ return document.visibilityState !== 'hidden'; }

    // init
    idx = (opts.preset != null) ? ((opts.preset | 0) % PRESETS.length)
                                 : (RANDOMIZE ? (rngScene()*PRESETS.length)|0 : 0);
    M = buildM(idx); applyMood(); resize(); render(reduce ? 2.0 : 0);

    let rafId = 0, last = 0, bloomTimer = 0;
    function frame(now){ try { if (hostVisible() && now-last>=33){ render(now*0.001); last=now; } } catch(e){} rafId = requestAnimationFrame(frame); }
    if (!reduce) rafId = requestAnimationFrame(frame);

    let rz;
    function onResize(){ clearTimeout(rz); rz=setTimeout(()=>{ try{ resize(); if(reduce) render(2.0); }catch(e){} },150); }
    window.addEventListener('resize', onResize);

    return {
      setProgress(p){ const np=clamp(+p,0,1); if(np===progress) return; progress=np; try{ resize(); if(reduce) render(2.0); }catch(e){} },
      // grow the world forward from bare -> target (a "your world assembles" reward).
      // Always forward, so it never reads as losing ground. Reduced-motion: jump.
      bloom(target, ms){
        const tgt=clamp(+target,0,1); if(bloomTimer){ clearInterval(bloomTimer); bloomTimer=0; }
        if(reduce){ progress=tgt; try{ resize(); render(2.0); }catch(e){} return; }
        const steps=10, dt=Math.max(60,(ms||1500)/steps); let i=0;
        progress=0; try{ resize(); }catch(e){}
        bloomTimer=setInterval(()=>{ i++; const e=1-Math.pow(1-i/steps,3); progress=tgt*e;
          try{ resize(); }catch(err){}
          if(i>=steps){ progress=tgt; try{ resize(); }catch(err){} clearInterval(bloomTimer); bloomTimer=0; } }, dt);
      },
      relayout(){ try{ resize(); if(reduce) render(2.0); }catch(e){} },
      reshuffle(){ idx = RANDOMIZE ? (rngScene()*PRESETS.length)|0 : 0; M=buildM(idx); applyMood(); try{ resize(); if(reduce) render(2.0); }catch(e){} },
      destroy(){ try{ if(rafId) cancelAnimationFrame(rafId); if(bloomTimer) clearInterval(bloomTimer); }catch(e){} window.removeEventListener('resize', onResize); },
    };
  }

  const CairnBg = {
    // A stable, NON-sensitive per-device seed (drives LOOK only — composition/mood).
    // Reveals nothing about the user or their progress, so it's safe pre-auth.
    deviceSeed() {
      try {
        let s = localStorage.getItem('cairn.seed');
        if (s == null) { s = String((Math.random() * 4294967296) >>> 0); localStorage.setItem('cairn.seed', s); }
        return (parseInt(s, 10) >>> 0) || 1;
      } catch (e) { return 1; }
    },
    mount(host, opts) {
      try {
        if (typeof host === 'string') host = document.getElementById(host) || document.querySelector(host);
        if (!host) return null;
        let cv = host.querySelector('canvas');
        if (!cv) { cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); host.appendChild(cv); }
        return createScene(host, cv, opts || {});
      } catch (e) { if (window.console) console.warn('cairn-bg mount failed:', e); return null; }
    }
  };
  window.CairnBg = CairnBg;

  // Auto-init the login background (preserves existing behavior).
  try {
    const lhost = document.getElementById('cairn-bg');
    const lcv = document.getElementById('cairn-canvas');
    if (lhost && lcv) {
      const ds = lhost.dataset || {};
      CairnBg._login = createScene(lhost, lcv, {
        progress: ds.progress != null ? parseFloat(ds.progress) : 1,
        eggs: ds.eggs != null ? ds.eggs !== 'false' : true,
        randomize: ds.randomize != null ? ds.randomize !== 'false' : true,
        forceMotion: ds.forceMotion != null ? ds.forceMotion !== 'false' : false,
        seed: CairnBg.deviceSeed(),   // consistent look on this device
      });
    }
  } catch (e) { if (window.console) console.warn('cairn-bg login init failed:', e); }
})();
