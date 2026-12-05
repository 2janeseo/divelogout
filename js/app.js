(function(){
  const { useState, useEffect, useRef, useCallback } = React;
  const html = htm.bind(React.createElement);
  if (window.gsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const lerp = (a,b,t)=>a+(b-a)*t;

  /* ---------- small icons ---------- */
  const Icon = ({k, size=16}) => {
    const p = { width:size, height:size, viewBox:'0 0 24 24', fill:'none', stroke:'currentColor', strokeWidth:2, strokeLinecap:'round', strokeLinejoin:'round', 'aria-hidden':'true' };
    if (k==='msg') return html`<svg ...${p}><path d="M21 12a8 8 0 0 1-11.5 7.2L4 21l1.8-5A8 8 0 1 1 21 12z"/></svg>`;
    if (k==='mail') return html`<svg ...${p}><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>`;
    if (k==='heart') return html`<svg ...${p}><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>`;
    if (k==='cal') return html`<svg ...${p}><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>`;
    if (k==='pin') return html`<svg ...${p}><path d="M12 21s-6-5.4-6-11a6 6 0 1 1 12 0c0 5.6-6 11-6 11z"/><circle cx="12" cy="10" r="2"/></svg>`;
    if (k==='depth') return html`<svg ...${p}><path d="M12 3v15M6 12l6 6 6-6"/></svg>`;
    if (k==='clock') return html`<svg ...${p}><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`;
    if (k==='tag') return html`<svg ...${p}><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.2"/></svg>`;
    if (k==='tank') return html`<svg ...${p}><rect x="8" y="6" width="8" height="15" rx="3"/><path d="M10 6V3h4v3"/></svg>`;
    if (k==='play') return html`<svg ...${p}><path d="M7 4v16l13-8z" fill="currentColor" stroke="none"/></svg>`;
    return null;
  };

  /* ---------- silhouettes in the banner's style ---------- */
  function rng(seed){ let s=seed; return ()=>{ s=(s*16807)%2147483647; return (s-1)/2147483646; }; }
  function coralPath(x, y, len, ang, depth, r, out){
    if (depth===0 || len<4) return;
    const x2 = x + Math.cos(ang)*len, y2 = y + Math.sin(ang)*len;
    out.push(`M${x.toFixed(1)} ${y.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}`);
    const n = 2 + (r()>.6?1:0);
    for (let i=0;i<n;i++) coralPath(x2,y2,len*(.62+r()*.18), ang + (r()-.5)*1.1, depth-1, r, out);
  }
  const Coral = ({w=160,h=140,seed=3,color='#03123A',stroke=5,style}) => {
    const r = rng(seed); const out=[];
    coralPath(w/2,h,h*.34,-Math.PI/2,6,r,out);
    return html`<svg width=${w} height=${h} viewBox=${`0 0 ${w} ${h}`} style=${style} aria-hidden="true"><path d=${out.join(' ')} stroke=${color} stroke-width=${stroke} stroke-linecap="round" fill="none"/></svg>`;
  };
  const FishShape = ({w=34, color='#03123A', flip=false}) => html`
    <svg width=${w} height=${w*.55} viewBox="0 0 40 22" aria-hidden="true" style=${{transform: flip?'scaleX(-1)':'none'}}>
      <path d="M2 11 Q 14 0 30 11 Q 14 22 2 11 Z M29 11 L39 3 L37 11 L39 19 Z" fill=${color}/></svg>`;
  const Manta = ({w=220, color='#03123A'}) => html`
    <svg width=${w} height=${w*.45} viewBox="0 0 200 90" aria-hidden="true"><path d="M0 34 Q 50 2 96 30 Q 104 22 112 30 Q 150 2 200 34 Q 150 40 116 46 L 106 88 L 100 46 Q 50 40 0 34 Z" fill=${color}/></svg>`;
  const Kelp = ({h=200, color='#03123A', seed=1}) => {
    const r=rng(seed); let d=''; for(let k=0;k<4;k++){ let x=10+k*14, y=h; d+=`M${x} ${y} `; for(let s=0;s<6;s++){ y-=h/6; x+= (r()-.5)*18; d+=`Q ${x+(r()-.5)*20} ${y+h/12} ${x} ${y} `; } }
    return html`<svg width="70" height=${h} viewBox=${`0 0 70 ${h}`} aria-hidden="true"><path d=${d} stroke=${color} stroke-width="5" fill="none" stroke-linecap="round"/></svg>`;
  };
  const School = ({n=9, color='#0A2E78', seed=5}) => {
    const r=rng(seed);
    return html`<div class="school" style=${{position:'relative',width:'180px',height:'90px'}}>${Array.from({length:n}).map((_,i)=>html`<span key=${i} style=${{position:'absolute',left:(r()*150)+'px',top:(r()*70)+'px'}}><${FishShape} w=${18+r()*10} color=${color}/></span>`)}</div>`;
  };

  /* ---------- puffin with pose crossfade ---------- */
  const Puffin = ({pose}) => html`
    <div class="pose">
      ${Object.entries(ASSETS.puffin).map(([k,src])=>html`<img key=${k} src=${src} alt=${k===pose?'퍼핀':''} class=${k===pose?'on':''} draggable="false"/>`)}
    </div>`;

  /* ---------- S1: a manta made of light ---------- */
  const mantaState = { exit:0 };
  function HeroManta(){
    const ref = useRef(null);
    useEffect(()=>{
      const cv = ref.current, ctx = cv.getContext('2d');
      let W=1, H=1, dpr=1, raf=0, born = REDUCE ? 1 : 0, phase = 0, lastT = performance.now();
      const t0 = performance.now(), small = innerWidth < 760;
      const resize = () => { dpr = Math.min(2, devicePixelRatio||1); const r = cv.getBoundingClientRect(); W = cv.width = Math.max(1, r.width*dpr); H = cv.height = Math.max(1, r.height*dpr); };
      /* one soft dot, drawn many times */
      const sp = document.createElement('canvas'); sp.width = sp.height = 32;
      const sx = sp.getContext('2d'), gr = sx.createRadialGradient(16,16,0,16,16,16);
      gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(.16,'rgba(242,245,255,.95)'); gr.addColorStop(.42,'rgba(170,186,255,.22)'); gr.addColorStop(1,'rgba(170,186,255,0)');
      sx.fillStyle = gr; sx.fillRect(0,0,32,32);
      /* manta silhouette, seen from above, head up */
      const N = 400, oc = document.createElement('canvas'); oc.width = oc.height = N;
      const o = oc.getContext('2d'), P = (x,y)=>[N/2 + x*N*.48, N*.42 + y*N*.48];
      o.fillStyle = '#fff'; o.strokeStyle = '#fff'; o.lineCap = 'round';
      [-1,1].forEach(sg=>{
        const f = (x,y)=>P(x*sg,y);
        o.beginPath(); o.moveTo(...f(0,-.40));
        o.quadraticCurveTo(...f(.10,-.43), ...f(.16,-.36));
        o.quadraticCurveTo(...f(.56,-.44), ...f(1,.02));
        o.quadraticCurveTo(...f(.58,.10), ...f(.20,.30));
        o.quadraticCurveTo(...f(.08,.38), ...f(0,.40));
        o.closePath(); o.fill();
        o.lineWidth = N*.036; o.beginPath(); o.moveTo(...f(.12,-.38)); o.quadraticCurveTo(...f(.23,-.5), ...f(.15,-.61)); o.stroke();
      });
      o.lineWidth = N*.012; o.beginPath(); o.moveTo(...P(0,.38)); o.quadraticCurveTo(...P(.02,.7), ...P(-.03,1)); o.stroke();
      const d = o.getImageData(0,0,N,N).data, step = small ? 7 : 5;
      const inside = (x,y) => x>=0 && y>=0 && x<N && y<N && d[(y*N+x)*4+3] > 128;
      const pts = [];
      for (let y=0; y<N; y+=step) for (let x=0; x<N; x+=step){
        const jx = x + (Math.random()-.5)*step*.9, jy = y + (Math.random()-.5)*step*.9, ix = jx|0, iy = jy|0;
        if (!inside(ix,iy)) continue;
        const edge = !inside(ix+step,iy) || !inside(ix-step,iy) || !inside(ix,iy+step) || !inside(ix,iy-step);
        pts.push({ nx:(jx-N/2)/(N*.48), ny:(jy-N*.42)/(N*.48), b: edge ? 1 : .3+Math.random()*.6, s: edge ? 1.05 : .55+Math.random()*.6,
          ph:Math.random()*6.283, sx:(Math.random()-.5)*2, sy:(Math.random()-.5)*2 });
      }
      resize();
      function draw(){
        const now = performance.now(), t = (now-t0)/1000, dt = Math.min(.05, (now-lastT)/1000); lastT = now;
        phase += dt*1.2;
        if (born < 1) born = Math.min(1, born + .007);
        const e = 1 - Math.pow(1-born, 3);
        ctx.clearRect(0,0,W,H); ctx.globalCompositeOperation = 'lighter';
        /* stays in place: only the wings beat, with a slight rise and fall */
        const span = Math.min(W*.46, (small?210:410)*dpr);
        const cx = W*.5, cy = H*.42 + Math.sin(t*.5)*H*.012;
        const rot = .8 + Math.sin(t*.3)*.03, cr = Math.cos(rot), sr = Math.sin(rot);
        for (const p of pts){
          const ax = Math.abs(p.nx);
          const flap = Math.sin(phase - ax*1.5) * .17 * Math.pow(ax, 1.5);
          let x = p.nx*(1 - Math.abs(flap)*.3), y = p.ny + flap;
          if (p.ny > .4) x += Math.sin(phase*1.3 - p.ny*3) * .12 * (p.ny-.4);
          let X = cx + (x*cr - y*sr)*span, Y = cy + (x*sr + y*cr)*span;
          X = X*e + (W*.5 + p.sx*W*.4)*(1-e);
          Y = Y*e + (H*.42 + p.sy*H*.4)*(1-e);
          const tw = .62 + .38*Math.sin(t*2.1 + p.ph*5);
          const r = p.s*dpr*(small ? 5.5 : 7.5);
          ctx.globalAlpha = Math.min(1, p.b * tw * .95 * (.3 + .7*e));
          ctx.drawImage(sp, X-r, Y-r, r*2, r*2);
        }
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        if (running && !REDUCE) raf = requestAnimationFrame(draw);
      }
      let running = true;
      const io = new IntersectionObserver(([en])=>{ running = en.isIntersecting; cancelAnimationFrame(raf); if (running) draw(); });
      io.observe(cv); addEventListener('resize', resize);
      return ()=>{ io.disconnect(); cancelAnimationFrame(raf); removeEventListener('resize', resize); };
    },[]);
    return html`<canvas class="manta-cv" ref=${ref} aria-hidden="true"></canvas>`;
  }

  function Hero({ dived, onStart, stageRef }){
    return html`
      <section class="s1 gutter" id="logout" aria-labelledby="s1h">
        ${[[8,22,90,0],[46,10,60,-4],[86,70,120,-7],[30,82,70,-10],[64,30,40,-2]].map(([x,y,w,d],i)=>html`<span key=${i} class="bokeh" aria-hidden="true" style=${{left:x+'%',top:y+'%',width:w+'px',height:w+'px',animationDelay:d+'s'}}></span>`)}
        <div class="s1-grid">
          <div>
            <p class="eyebrow">Slow diving channel</p>
            <img class="hero-logo" src=${ASSETS.logo} alt="Dive Logout 로고"/>
            <h1 id="s1h" class="slogan"><span>LOG OUT.</span><span class="in">DIVE IN.</span></h1>
            <p class="lede">빠른 일상에서 로그아웃하고, 바다의 느린 흐름 속으로 다이빙하는 슬로우 다이빙 채널입니다.</p>
            <button class="cta" onClick=${onStart} id="start-diving">
              <span>${dived ? 'Dive again' : 'Start diving'}</span>
              <svg width="40" height="14" viewBox="0 0 40 14" aria-hidden="true"><path d="M0 7h38M32 1l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>
            </button>
            <p class="scroll-cue">Scroll to descend</p>
          </div>
          <div class="stage" ref=${stageRef}>
            <${HeroManta}/>
          </div>
        </div>
      </section>`;
  }

  /* ---------- S2 ---------- */
  const DEPTHS = [
    { d:0,  h:'No signal', p:'화면 위의 소음은 물 위에 두고 왔어요. 이제 들리는 건 물소리뿐이에요.',
      meet:[['chromis','수면 가까이에서 무리 지어 반짝여요'],['blue','얕은 바위 틈을 바쁘게 오가요'],['star','얕은 바닥에서 푸르게 빛나요']] },
    { d:5,  h:'Slow down', p:'물속에서는 서두를수록 공기가 빨리 줄어요. 천천히 움직이는 것이 이곳의 기술이에요.',
      meet:[['box','느릿느릿, 작은 지느러미만 파닥여요'],['barred','줄무늬를 뽐내며 바위 곁을 지나가요'],['urchin','바위에 붙어 가시를 천천히 움직여요']] },
    { d:12, h:'Just breathe', p:'레귤레이터 너머로 들리는 건 나의 들숨과 날숨. 바다는 그 리듬에 맞춰 흘러가요.',
      meet:[['turtle','미끄러지듯 천천히 곁을 지나가요'],['moon','갓을 오므렸다 펴며 둥실 떠올라요'],['lion','지느러미를 펼친 채 가만히 떠 있어요']] },
    { d:18, h:'Drift', p:'중성부력을 잡으면 몸이 뜨지도 가라앉지도 않아요. 그때부터 진짜 휴식이 시작돼요.',
      meet:[['knob','바위 지대를 지키는 커다란 물고기'],['squid','투명한 몸에 빛을 머금고 떠다녀요'],['nudi','연산호 사이를 천천히 기어가요']] },
  ];
  function Descend(){
    return html`
      <section class="s2 gutter" id="descend" aria-labelledby="s2h">
        <h2 id="s2h" class="sr-only">DESCEND</h2>
        <div class="surface"></div>
        <div class="layer" data-speed="-0.35">
          <div style=${{position:'absolute',left:'60%',top:'18%'}}><${School} n=${11} color="rgba(3,18,58,.55)" seed=${9}/></div>
        </div>
        <div class="layer" data-speed="-0.5">
          <div class="bigjelly" style=${{left:'58%',top:'8%'}}><${RealJelly} w=${230} kind="moon"/></div>
          <div class="bigjelly" style=${{left:'30%',top:'58%',animationDelay:'-6s',opacity:.3}}><${RealJelly} w=${130} kind="ghost"/></div>
        </div>
        <div class="layer" data-speed="-0.15">
          <div style=${{position:'absolute',left:'8%',top:'36%'}}><${School} n=${7} color="rgba(3,18,58,.4)" seed=${21}/></div>
          <div style=${{position:'absolute',left:'48%',top:'72%'}}><${School} n=${8} color="rgba(3,18,58,.45)" seed=${4}/></div>
        </div>
        <div class="layer" data-speed="0.2" style=${{top:'auto',bottom:0,height:'40%'}}>
          <div style=${{position:'absolute',left:'2%',bottom:0}}><${Coral} w=${220} h=${200} seed=${7} color="rgba(3,18,58,.75)" stroke=${6}/></div>
          <div style=${{position:'absolute',right:'14%',bottom:0}}><${Coral} w=${260} h=${240} seed=${17} color="rgba(3,18,58,.75)" stroke=${6}/></div>
          <div style=${{position:'absolute',left:'40%',bottom:0}}><${Kelp} h=${220} color="rgba(3,18,58,.7)" seed=${3}/></div>
        </div>
        ${DEPTHS.map(b=>html`
          <div key=${b.d} class="depth-block" data-reveal style=${{top:`calc(${(b.d/22)*84 + 6}% )`}}>
            <div style=${{minWidth:0}}>
              <div class="depth-num">−${String(b.d).padStart(2,'0')} m</div>
              <h2>${b.h}</h2><p>${b.p}</p>
            </div>
            <div class="meet">
              <span class="meet-lbl">이 수심에서 만나요</span>
              ${b.meet.map(([id,line],k)=>{ const c = CREATURES.find(x=>x.id===id); return html`
                <div key=${id} class="meet-item" data-swim="1">
                  <span class="meet-art">${ART[c.art](Math.round(40 + c.w*.5))}</span>
                  <span><b>${c.name}</b><i>${c.en}</i><span>${line}</span></span>
                </div>`; })}
            </div>
          </div>`)}
      </section>`;
  }

  /* ---------- S3 ---------- */
  function Meta({k, label, value}){
    return html`<div><dt><${Icon} k=${k} size=${12}/>${label}</dt><dd>${value ?? '—'}</dd></div>`;
  }
  function DiveLog({ onOpen }){
    return html`
      <section class="s3 gutter" id="divelog" aria-labelledby="s3h">
        <div class="wrap">
          <div class="sec-head">
            <div><p class="eyebrow">−34 m · Logbook</p><h2 id="s3h">DIVE LOG</h2></div>
            <p>카드를 누르면 영상으로 이어져요.</p>
          </div>
          <div class="logs">
            ${LOGS.map((l,i)=>html`
              <button key=${l.no} class="log feature" onClick=${()=>onOpen(i)} data-reveal aria-label=${`${l.ep} ${l.title} 열기`}>
                <div class="img">
                  <img src=${l.image} alt=${`${l.title} 썸네일`}/>
                </div>
                <div class="body">
                  <span class="no">LOG No. ${l.no} · ${l.ep}</span>
                  <h3>${l.title}</h3>
                  <span class="sub">${l.sub}</span>
                  <dl class="meta">
                    <${Meta} k="pin" label="Location" value=${l.location}/>
                    <${Meta} k="tag" label="Category" value=${l.category}/>
                    <${Meta} k="depth" label="Max depth" value=${l.depth+' m'}/>
                    <${Meta} k="clock" label="Bottom time" value=${l.time}/>
                    <${Meta} k="tank" label="End pressure" value=${l.pressure}/>
                  </dl>
                  <span class="watch"><${Icon} k="play" size=${12}/>WATCH ON YOUTUBE</span>
                </div>
              </button>`)}
          </div>
        </div>
      </section>`;
  }
  function LogModal({ i, onClose }){
    const l = LOGS[i];
    const closeRef = useRef(null);
    useEffect(()=>{ closeRef.current && closeRef.current.focus(); const k=e=>{ if(e.key==='Escape') onClose(); }; addEventListener('keydown',k); return ()=>removeEventListener('keydown',k); },[]);
    return html`
      <div class="modal" role="dialog" aria-modal="true" aria-label=${l.title} onClick=${e=>{ if(e.target===e.currentTarget) onClose(); }}>
        <div class="sheet">
          <div class="img">
            <img src=${l.image} alt=""/>
            <button class="x" ref=${closeRef} onClick=${onClose} aria-label="닫기">×</button>
          </div>
          <div class="in">
            <span class="no eyebrow">LOG No. ${l.no} · ${l.ep}</span>
            <h3 style=${{fontSize:'32px',margin:0}}>${l.title}</h3>
            <p style=${{margin:0,color:'var(--mist)'}}>${l.desc}</p>
            <dl class="meta">
              <${Meta} k="pin" label="Location" value=${l.location}/>
              <${Meta} k="tag" label="Category" value=${l.category}/>
              <${Meta} k="depth" label="Max depth" value=${l.depth+' m'}/>
              <${Meta} k="clock" label="Bottom time" value=${l.time}/>
              <${Meta} k="tank" label="End pressure" value=${l.pressure}/>
            </dl>
            <a class="btn" href=${l.url} target="_blank" rel="noopener" style=${{justifySelf:'start',textDecoration:'none'}}><${Icon} k="play" size=${14}/>유튜브에서 보기</a>
          </div>
        </div>
      </div>`;
  }

  /* ---------- S4 ---------- */
  /* regulator breathing sound: inhale = demand-valve hiss, exhale = low rush + bubble burst */
  const Regulator = (()=>{
    let ctx=null, master=null, noise=null, fileAudio=null;
    function ensure(){
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      if (!ctx){ ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
        const len = ctx.sampleRate*3; noise = ctx.createBuffer(1,len,ctx.sampleRate); const d=noise.getChannelData(0); for(let i=0;i<len;i++) d[i]=Math.random()*2-1; }
      ctx.resume(); return true;
    }
    function noiseVoice(t, dur, type, f0, f1, q, peak, attack){
      const s = ctx.createBufferSource(); s.buffer = noise;
      const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0,t); f.frequency.linearRampToValueAtTime(f1,t+dur);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(peak,t+attack); g.gain.setValueAtTime(peak,t+dur*.7); g.gain.linearRampToValueAtTime(0.0001,t+dur);
      s.connect(f).connect(g).connect(master); s.start(t, Math.random()*1.5); s.stop(t+dur+.05);
    }
    function inhale(dur){
      if (fileAudio || !ensure()) return; const t = ctx.currentTime + .02;
      const c = ctx.createOscillator(), cg = ctx.createGain(); c.type='square'; c.frequency.value=90; cg.gain.setValueAtTime(0.05,t); cg.gain.exponentialRampToValueAtTime(0.0001,t+.05); c.connect(cg).connect(master); c.start(t); c.stop(t+.06);
      noiseVoice(t, dur*.85, 'bandpass', 2600, 3400, 1.4, 0.32, .5);
      noiseVoice(t, dur*.85, 'highpass', 5200, 6000, .7, 0.08, .6);
    }
    function exhale(dur){
      if (fileAudio || !ensure()) return; const t = ctx.currentTime + .02;
      noiseVoice(t, dur*.6, 'lowpass', 700, 380, .8, 0.45, .25);
      for (let k=0;k<34;k++){
        const bt = t + .15 + Math.pow(Math.random(),1.6)*dur*.75;
        const o = ctx.createOscillator(), og = ctx.createGain(); o.type='sine';
        const base = 180 + Math.random()*260; o.frequency.setValueAtTime(base, bt); o.frequency.exponentialRampToValueAtTime(base*(2.4+Math.random()*1.6), bt+.06+Math.random()*.05);
        og.gain.setValueAtTime(0.0001,bt); og.gain.linearRampToValueAtTime(0.09*(1-k/40),bt+.008); og.gain.exponentialRampToValueAtTime(0.0001,bt+.14);
        o.connect(og).connect(master); o.start(bt); o.stop(bt+.16);
      }
    }
    function on(){ if (BREATH_AUDIO_URL){ fileAudio = fileAudio || new Audio(BREATH_AUDIO_URL); fileAudio.loop=true; fileAudio.play().catch(()=>{}); } else ensure(); }
    function off(){ if (fileAudio) fileAudio.pause(); if (master && ctx){ const t=ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setTargetAtTime(0,t,.15); setTimeout(()=>{ if(master) master.gain.value=.9; ctx.suspend(); }, 700); } }
    return { inhale, exhale, on, off };
  })();

  const INHALE = 4, EXHALE = 6;
  /* breathing puffin: sparse glowing dots that gather on scroll, then swell gently with each breath */
  const PUFF_EYES = [[380,245,465,292],[540,240,620,284]];
  function BreathPuffin({ breath }){
    const ref = useRef(null);
    useEffect(()=>{
      const cv = ref.current, ctx = cv.getContext('2d');
      let W=0, H=0, dpr=1, pts=[], assemble = REDUCE ? 1 : 0, running = true, raf = 0; const t0 = performance.now();
      const resize = () => { dpr = Math.min(2, devicePixelRatio||1); const r = cv.getBoundingClientRect(); W = cv.width = Math.max(1, r.width*dpr); H = cv.height = Math.max(1, r.height*dpr); };
      const img = new Image();
      img.onload = () => {
        const S = 170, Sh = Math.round(S*img.height/img.width), f = img.width/S;
        const oc = document.createElement('canvas'); oc.width = S; oc.height = Sh; const o = oc.getContext('2d'); o.drawImage(img,0,0,S,Sh);
        let d; try { d = o.getImageData(0,0,S,Sh).data; } catch(e){ return; }
        const px = (x,y) => { const i = (y*S+x)*4; return [d[i],d[i+1],d[i+2],d[i+3]]; };
        const isMouth = (x,y) => { if (x<0||y<0||x>=S||y>=Sh) return false; const [r,g,b,a] = px(x,y); return a>120 && r>70 && r>g*1.8 && (.3*r+.59*g+.11*b)<95; };
        const inEye = (x,y) => PUFF_EYES.some(([a,b,c,e]) => x*f>=a && x*f<=c && y*f>=b && y*f<=e);
        const r1 = rng(7);
        for (let y=0; y<Sh; y++) for (let x=0; x<S; x++){
          const [r,g,b,a] = px(x,y); if (a < 140) continue;
          const lum = .3*r + .59*g + .11*b, eye = false;
          const ring = false;
          if (!eye && !ring && (x%2 || y%2)) continue;
          let col;
          if (eye) col = '255,252,244,';
          else if (ring) col = '255,232,210,';
          else if (b > r + 25) col = lum < 70 ? '90,140,255,' : '120,180,255,';
          else if (b > 200 && r > 200 && b >= r) col = '190,220,255,';
          else if (r > 200 && g < 160) col = '255,168,108,';
          else col = '255,206,168,';
          const cxo = x - S/2, cyo = y - Sh/2, dd = Math.hypot(cxo,cyo)||1;
          pts.push({ tx:cxo, ty:cyo, ux:cxo/dd, uy:cyo/dd, sx:(()=>{ const an = r1()*6.283, rr = Math.sqrt(r1()); return Math.cos(an)*rr*.9; })(), sy:0, ph:r1()*6.283, z:(eye||ring) ? 1.1 : .6 + r1()*.9, sp:.4 + r1(), col:'rgba(' + col, feat: eye||ring });
        }
        pts.forEach(p=>{ p.sy = (r1()-.5)*1.1*Math.sqrt(Math.max(0, 1 - p.sx*p.sx/.81)); }); cv._S = S; resize(); draw();
      };
      img.src = ASSETS.breath.calm;
      function draw(){
        if (!pts.length) return;
        const t = (performance.now() - t0)/1000, v = breath.current.v, S = cv._S;
        ctx.clearRect(0,0,W,H);
        const e = assemble<.5 ? 4*assemble**3 : 1 - (-2*assemble+2)**3/2;
        const scale = (W*.43/S) * (1 + .05*v), cx = W*.5, cy = H*.5 + Math.sin(t*.6)*4*dpr;
        const hr = W*.24*(1+.08*v), hg = ctx.createRadialGradient(cx,cy,0,cx,cy,hr); hg.addColorStop(0,`rgba(255,180,130,${(.07+.05*v)*e})`); hg.addColorStop(1,'rgba(255,180,130,0)');
        ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(cx,cy,hr,0,6.283); ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
        for (const p of pts){
          const jx = p.feat ? 0 : Math.sin(t*1.1 + p.ph)*1.4*dpr, jy = p.feat ? 0 : Math.cos(t*.9 + p.ph)*1.4*dpr;
          const spread = p.feat ? 0 : v*p.sp*7*dpr;
          const x = lerp(W*.5 + p.sx*W*.45, cx + p.tx*scale + p.ux*spread, e) + jx;
          const y = lerp(H*.5 + p.sy*W*.45, cy + p.ty*scale + p.uy*spread, e) + jy;
          const tw = p.feat ? .9 : .35 + .35*Math.sin(t*2 + p.ph*3);
          const a = (p.feat ? 1 : (.34 + tw*.56)*(1 - v*.15)) * (.35 + .65*e);
          const sz = p.z*dpr*(p.feat ? 1.9 : 1.6);
          ctx.fillStyle = p.col + a.toFixed(3) + ')'; ctx.fillRect(x - sz/2, y - sz/2, sz, sz);
          if (!p.feat && p.z > 1.25){ ctx.fillStyle = p.col + (a*.22).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(x, y, sz*2.6, 0, 6.283); ctx.fill(); }
        }
        ctx.globalCompositeOperation = 'source-over';
        if (running && !REDUCE) raf = requestAnimationFrame(draw);
      }
      const io = new IntersectionObserver(([en])=>{ running = en.isIntersecting; cancelAnimationFrame(raf); if (running) draw(); }, { rootMargin:'200px' });
      io.observe(cv); addEventListener('resize', resize);
      let st = null;
      if (window.ScrollTrigger && !REDUCE) st = ScrollTrigger.create({ trigger:cv.parentElement, start:'top bottom', end:'center 50%', scrub:true, onUpdate:s=>{ assemble = s.progress; } });
      return ()=>{ io.disconnect(); cancelAnimationFrame(raf); removeEventListener('resize', resize); st && st.kill(); };
    },[]);
    return html`<canvas class="bpuff" ref=${ref} aria-hidden="true"></canvas>`;
  }

  function Silence(){
    const [on, setOn] = useState(false);
    const [phase, setPhase] = useState('in');
    const ring = useRef(null), ring2 = useRef(null), breath = useRef({ v:0 }), barIn = useRef(null), barOut = useRef(null);
    const soundOn = useRef(false);
    useEffect(()=>{
      if (REDUCE || !window.gsap) return;
      const tl = gsap.timeline({ repeat:-1 });
      tl.call(()=>{ setPhase('in'); if (soundOn.current) Regulator.inhale(INHALE); })
        .set(barOut.current, { scaleX:0 })
        .fromTo(barIn.current, { scaleX:0 }, { scaleX:1, duration:INHALE, ease:'none' }, '<')
        /* inhale: the dots drift apart and the body swells a little */
        .to(breath.current, { v:1, duration:INHALE, ease:'sine.inOut' }, '<')
        .to([ring.current, ring2.current], { scale:1, duration:INHALE, ease:'sine.inOut', stagger:.12 }, '<')
        .call(()=>{ setPhase('out'); if (soundOn.current) Regulator.exhale(EXHALE); }, null, INHALE)
        .fromTo(barOut.current, { scaleX:0 }, { scaleX:1, duration:EXHALE, ease:'none' }, INHALE)
        /* exhale: the dots slowly gather back */
        .to(breath.current, { v:0, duration:EXHALE, ease:'sine.inOut' }, INHALE)
        .to([ring.current, ring2.current], { scale:.72, duration:EXHALE, ease:'sine.inOut', stagger:.12 }, INHALE);
      return ()=>tl.kill();
    },[]);
    useEffect(()=>()=>Regulator.off(),[]);
    const toggle = () => { const next = !on; setOn(next); soundOn.current = next; next ? Regulator.on() : Regulator.off(); };
    return html`
      <section class="s4 gutter" id="silence" aria-labelledby="s4h">
        <div style=${{maxWidth:'720px',margin:'0 auto'}}>
          <p class="eyebrow" data-reveal>−30 m · Deep into silence</p>
          <div class="breath" style=${{marginTop:'28px'}}>
            <div class="ring" ref=${ring}></div>
            <div class="ring r2" ref=${ring2}></div>
            <span class="sr-only">숨을 쉬며 살짝 부풀었다 줄어드는, 빛나는 점으로 그린 퍼핀</span>
            <${BreathPuffin} breath=${breath}/>
          </div>
          <h2 id="s4h" class="take" data-reveal>TAKE A BREATH</h2>
          <p class="breath-copy" data-reveal>바닷속에서 호흡기로 숨 쉬는 템포를 체험해 보세요. 스쿠버다이빙에서는 호흡기를 물고 천천히, 깊게, 끊김 없이 숨을 쉬어요. 숨을 참지 않는 것이 가장 중요한 규칙이에요. 퍼핀을 따라 4초 동안 들이쉬고, 6초 동안 길게 내쉬어 보세요.</p>
          <div class="tempo" aria-hidden=${REDUCE}>
            <div class=${'ph' + (phase==='in'?' now':'')}><span>들이쉬기 · 4초</span><i><b ref=${barIn}></b></i></div>
            <div class=${'ph' + (phase==='out'?' now':'')}><span>내쉬기 · 6초</span><i><b ref=${barOut}></b></i></div>
          </div>
          <p class="sr-only" aria-live="polite">${phase==='in' ? '들이쉬기' : '내쉬기'}</p>
          <button class="sound" aria-pressed=${on} onClick=${toggle} id="sound-toggle">
            <span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>
            호흡기 소리 ${on ? 'ON' : 'OFF'}
          </button>
        </div>
      </section>`;
  }

  /* ---------- sea creature illustrations: translucent, bioluminescent ---------- */
  const GRADS = {
    lav:['#E9E6FF','#9AA2FF'], teal:['#CFFBF4','#3FA9A6'], blue:['#CFE6FF','#2E6BFF'], gold:['#FFF4C2','#E5A91A'],
    coral:['#FFE1D6','#D9573E'], pink:['#FFE0EA','#D45C86'], silver:['#F1F4FF','#7D8BB0'], violet:['#F2DDFF','#8A4FD6'],
    indigo:['#B9C6FF','#24306E'], shell:['#E8F7E2','#5E9A73'], jelly:['#F6F2FF','#8F9BFF'], ghost:['#FFE9F1','#C77BA8']
  };
  const Defs = () => html`
    <svg width="0" height="0" style=${{position:'absolute'}} aria-hidden="true" focusable="false">
      <defs>
        <filter id="glow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="2.6" result="b"/>
          <feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.2"/></filter>
        ${Object.entries(GRADS).map(([k,[a,b]])=>html`<radialGradient key=${k} id=${'g-'+k} cx="45%" cy="38%" r="70%">
          <stop offset="0" stop-color=${a} stop-opacity=".95"/><stop offset=".55" stop-color=${b} stop-opacity=".55"/><stop offset="1" stop-color=${b} stop-opacity=".12"/></radialGradient>`)}
        <linearGradient id="tent" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCD8FF" stop-opacity=".9"/><stop offset="1" stop-color="#8FE3E6" stop-opacity="0"/></linearGradient>
        <linearGradient id="tent2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD3E4" stop-opacity=".85"/><stop offset="1" stop-color="#B98CFF" stop-opacity="0"/></linearGradient>
      </defs>
    </svg>`;

  let uid = 0;
  const FishBody = ({w, g, rim, fin, stripe, hump, lips}) => {
    const id = 'f' + (++uid);
    return html`<svg width=${w} height=${w*.6} viewBox="-6 -6 112 72" aria-hidden="true" style=${{overflow:'visible'}}>
      <defs><clipPath id=${id}><path d="M14 32 C 28 8 64 6 86 30 C 66 56 30 56 14 32 Z"/></clipPath></defs>
      <g filter="url(#glow)">
        <path d="M16 32 L1 15 L6 32 L1 49 Z" fill=${fin} fill-opacity=".35" stroke=${rim} stroke-opacity=".7" stroke-width=".8"/>
        <path d="M38 12 Q 54 -2 68 13 Z" fill=${fin} fill-opacity=".3" stroke=${rim} stroke-opacity=".6" stroke-width=".8"/>
        <path d="M40 52 Q 52 62 62 52 Z" fill=${fin} fill-opacity=".3" stroke=${rim} stroke-opacity=".6" stroke-width=".8"/>
        ${hump && html`<ellipse cx="70" cy="18" rx="15" ry="12" fill=${g} stroke=${rim} stroke-opacity=".6" stroke-width=".8"/>`}
        <path d="M14 32 C 28 8 64 6 86 30 C 66 56 30 56 14 32 Z" fill=${g} stroke=${rim} stroke-opacity=".85" stroke-width="1"/>
        ${stripe && html`<g clip-path=${`url(#${id})`} fill=${stripe} opacity=".45">${[24,38,52,66].map(x=>html`<rect key=${x} x=${x} y="0" width="5" height="60"/>`)}</g>`}
        <path d="M24 26 C 40 16 60 16 76 26" stroke="#fff" stroke-opacity=".35" stroke-width="1.2" fill="none" stroke-linecap="round"/>
        <path d="M52 30 Q 60 38 54 44" stroke=${rim} stroke-opacity=".6" stroke-width="1" fill="none" stroke-linecap="round"/>
        ${lips && html`<ellipse cx="87" cy="32" rx="3.6" ry="2.8" fill=${lips} fill-opacity=".8"/>`}
        <circle cx="74" cy="25" r="3.6" fill="#fff" fill-opacity=".9"/><circle cx="75" cy="25" r="1.8" fill="#0B0E2A"/>
      </g>
    </svg>`;
  };
  const Jelly = ({w, kind}) => {
    const moon = kind === 'moon';
    const tents = moon ? [18,30,42,54,66,78,90,102] : [22,32,42,52,62,72,82,92,100];
    return html`<svg width=${w} height=${w*1.55} viewBox="-10 -10 140 196" aria-hidden="true" style=${{overflow:'visible'}} class="jelly">
      <g class="tents" filter="url(#glow)">
        ${tents.map((x,i)=>html`<path key=${i} d=${`M${x} 58 C ${x-6} ${moon?80:90} ${x+8} ${moon?100:120} ${x-2} ${moon?126:170}`} stroke=${moon?'url(#tent)':'url(#tent2)'} stroke-width=${moon?1:.9} fill="none" style=${{animationDelay:(-i*.4)+'s'}}/>`)}
        ${!moon && [44,60,76].map((x,i)=>html`<path key=${'o'+i} d=${`M${x} 56 C ${x-10} 80 ${x+10} 100 ${x-4} 130 C ${x+6} 110 ${x+12} 90 ${x+6} 56`} fill="url(#g-ghost)" fill-opacity=".5" stroke="#FFD3E4" stroke-opacity=".5" stroke-width=".6" style=${{animationDelay:(-i*.7)+'s'}}/>`)}
      </g>
      <g class="bell" filter="url(#glow)">
        <path d="M8 58 C 8 14 112 14 112 58 C 104 62 96 56 86 61 C 76 56 66 62 60 58 C 52 62 44 56 34 61 C 24 56 16 62 8 58 Z"
          fill=${moon?'url(#g-jelly)':'url(#g-ghost)'} stroke=${moon?'#E9E6FF':'#FFD3E4'} stroke-opacity=".8" stroke-width="1"/>
        <path d="M22 40 C 32 24 70 18 92 30" stroke="#fff" stroke-opacity=".45" stroke-width="1.4" fill="none" stroke-linecap="round"/>
        ${moon
          ? [[46,40],[74,40],[46,52],[74,52]].map(([x,y],i)=>html`<ellipse key=${i} cx=${x} cy=${y-4} rx="9" ry="6" fill="none" stroke="#C9B8FF" stroke-opacity=".85" stroke-width="1.6"/>`)
          : html`<ellipse cx="60" cy="40" rx="26" ry="10" fill="#FFB6D0" fill-opacity=".25"/>`}
      </g>
    </svg>`;
  };
  /* ---------- luminous renders in each animal's natural colours ---------- */
  const Canv = ({ w, h, draw, k }) => {
    const ref = useRef(null);
    useEffect(()=>{
      const S = Math.min(2, devicePixelRatio||1), pad = 18, cv = ref.current;
      cv.width = (w + pad*2)*S; cv.height = (h + pad*2)*S; cv.style.width = (w + pad*2)+'px'; cv.style.height = (h + pad*2)+'px';
      const c = cv.getContext('2d'); c.setTransform(S,0,0,S,pad*S,pad*S); c.lineJoin = 'round'; c.lineCap = 'round'; draw(c, w, h);
    },[w, h, k]);
    return html`<canvas ref=${ref} aria-hidden="true" style=${{display:'block',margin:'-18px'}}></canvas>`;
  };
  const rgba = (c,a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const glow = (c, col, blur) => { c.shadowColor = col; c.shadowBlur = blur; };
  const noGlow = c => { c.shadowBlur = 0; c.shadowColor = 'transparent'; };
  const poly = (c, pts, X, Y) => { c.beginPath(); pts.forEach(([x,y],i)=> i ? c.lineTo(X(x),Y(y)) : c.moveTo(X(x),Y(y))); c.closePath(); };
  /* smooth curve through points (quadratic through midpoints) */
  function smoothPath(c, P, closed){
    const n = P.length, mid = (a,b) => [(a[0]+b[0])/2, (a[1]+b[1])/2];
    if (closed){ const s = mid(P[n-1], P[0]); c.moveTo(s[0], s[1]); for (let i=0;i<n;i++){ const p = P[i], e = mid(p, P[(i+1)%n]); c.quadraticCurveTo(p[0], p[1], e[0], e[1]); } c.closePath(); return; }
    c.moveTo(P[0][0], P[0][1]); for (let i=1;i<n-1;i++){ const e = mid(P[i], P[i+1]); c.quadraticCurveTo(P[i][0], P[i][1], e[0], e[1]); } c.lineTo(P[n-1][0], P[n-1][1]);
  }
  /* a soft fin: curved outer edge, gently bowed rays */
  function finFan(c, X, Y, base, edge, fill, light, rays=true){
    const E = edge.map(([x,y])=>[X(x),Y(y)]), B = base.map(([x,y])=>[X(x),Y(y)]);
    const outline = () => { c.beginPath(); c.moveTo(B[0][0],B[0][1]); c.lineTo(E[0][0],E[0][1]);
      for (let i=1;i<E.length-1;i++){ const e = [(E[i][0]+E[i+1][0])/2,(E[i][1]+E[i+1][1])/2]; c.quadraticCurveTo(E[i][0],E[i][1],e[0],e[1]); }
      c.lineTo(E[E.length-1][0],E[E.length-1][1]); B.slice().reverse().forEach(p=>c.lineTo(p[0],p[1])); c.closePath(); };
    const g = c.createRadialGradient(B[0][0],B[0][1],1,B[0][0],B[0][1],Math.hypot(E[0][0]-B[0][0],E[0][1]-B[0][1])*1.4);
    g.addColorStop(0, fill); g.addColorStop(1, fill.replace(/[\d.]+\)$/, m => (parseFloat(m)*.35).toFixed(3)+')'));
    c.fillStyle = g; outline(); c.fill();
    if (rays){ c.strokeStyle = rgba(light,.42); c.lineWidth = .5;
      E.forEach(([ex,ey],i)=>{ const f = E.length>1 ? i/(E.length-1) : 0, bx = B[0][0] + (B[B.length-1][0]-B[0][0])*f, by = B[0][1] + (B[B.length-1][1]-B[0][1])*f;
        const mx = (bx+ex)/2, my = (by+ey)/2, dx = ex-bx, dy = ey-by, d = Math.hypot(dx,dy)||1;
        c.beginPath(); c.moveTo(bx,by); c.quadraticCurveTo(mx - dy/d*d*.08, my + dx/d*d*.08, ex, ey); c.stroke(); }); }
    glow(c, rgba(light,.8), 6); c.strokeStyle = rgba(light,.72); c.lineWidth = .8; c.beginPath(); smoothPath(c, E, false); c.stroke(); noGlow(c);
  }
  /* body half-height along its length, used so markings follow the body's curve */
  const HH = x => .44*Math.pow(Math.max(0, Math.sin(Math.PI*(x-.17)/.81)), .72);
  function drawFish(c, w, h, o){
    const X = x => x*w, Y = y => y*h, L = o.light;
    const body = () => { c.beginPath(); c.moveTo(X(.955),Y(.5));
      if (o.hump){ c.bezierCurveTo(X(.955),Y(.34),X(.93),Y(.2),X(.9),Y(.14)); c.bezierCurveTo(X(.86),Y(-.06),X(.66),Y(-.08),X(.6),Y(.09)); }
      else c.bezierCurveTo(X(.955),Y(.28),X(.84),Y(.1),X(.64),Y(.09)); c.bezierCurveTo(X(.44),Y(.08),X(.3),Y(.28),X(.215),Y(.41)); c.quadraticCurveTo(X(.19),Y(.5),X(.215),Y(.59)); c.bezierCurveTo(X(.3),Y(.74),X(.44),Y(.93),X(.64),Y(.92)); c.bezierCurveTo(X(.84),Y(.91),X(.955),Y(.73),X(.955),Y(.5)); c.closePath();
      };
    const fc = o.fin || o.base, tail = o.tail || fc;
    const caudal = [[.07,.1],[.03,.22],[.03,.38],[.07,.5],[.03,.62],[.03,.78],[.07,.9]].map(([x,y])=>[x - (o.long?.06:0), .5 + (y-.5)*(o.long?1.25:1)]);
    finFan(c, X, Y, [[.23,.43],[.23,.57]], caudal, rgba(tail,.42), L);
    finFan(c, X, Y, [[.34,.18],[.74,.15]], o.long ? [[.3,.16],[.36,-.2],[.48,-.32],[.6,-.24],[.72,-.06],[.78,.15]] : [[.33,.2],[.37,.04],[.47,-.04],[.58,-.04],[.67,.02],[.74,.12]], rgba(fc,.38), L);
    finFan(c, X, Y, [[.38,.83],[.62,.85]], o.long ? [[.36,.85],[.4,1.25],[.52,1.32],[.62,1.12],[.64,.88]] : [[.37,.82],[.4,.97],[.48,1.04],[.57,1.0],[.62,.88]], rgba(tail,.38), L);
    c.save(); glow(c, rgba(L,.9), 18);
    const g = c.createLinearGradient(0, Y(.05), 0, Y(.95)); g.addColorStop(0, rgba(o.base,.95)); g.addColorStop(.55, rgba(o.base,.88)); g.addColorStop(1, rgba(o.belly,.92));
    c.fillStyle = g; body(); c.fill(); c.restore();
    c.save(); body(); c.clip();
    /* soft rounded shading so the body reads as a volume */
    const vol = c.createRadialGradient(X(.62),Y(.38),2,X(.55),Y(.5),X(.45)); vol.addColorStop(0,'rgba(255,255,255,.22)'); vol.addColorStop(.6,'rgba(255,255,255,0)'); vol.addColorStop(1,'rgba(0,0,30,.22)');
    c.fillStyle = vol; c.fillRect(0,0,w,h);
    if (o.bars) o.bars.forEach(([x,wd])=>{ const t = HH(x+wd/2) + .06; c.fillStyle = rgba(o.barCol,.8); c.beginPath();
      c.moveTo(X(x),Y(.5-t)); c.quadraticCurveTo(X(x-wd*.9),Y(.5),X(x),Y(.5+t)); c.lineTo(X(x+wd),Y(.5+t)); c.quadraticCurveTo(X(x+wd*.1),Y(.5),X(x+wd),Y(.5-t)); c.closePath(); c.fill(); });
    /* lateral line and contour lines that follow the body */
    c.strokeStyle = rgba(L,.2); c.lineWidth = .6;
    [-.66,-.33,.33,.66].forEach(f=>{ c.beginPath(); for (let x=.22; x<=.92; x+=.02){ const y = .5 + f*HH(x); x===.22 ? c.moveTo(X(x),Y(y)) : c.lineTo(X(x),Y(y)); } c.stroke(); });
    c.strokeStyle = rgba(L,.45); c.lineWidth = .8; c.beginPath(); for (let x=.24; x<=.76; x+=.02){ const y = .46 - .08*HH(x); x===.24 ? c.moveTo(X(x),Y(y)) : c.lineTo(X(x),Y(y)); } c.stroke();
    /* overlapping scales laid along the curve, shrinking toward head and tail */
    c.strokeStyle = rgba(L,.2); c.lineWidth = .5;
    for (let row=-4; row<=4; row++){ const f = row/4.6; for (let x=.26 + (row&1)*.021; x<.74; x+=.042){ const hh = HH(x), y = .5 + f*hh, r = w*.022*(.55 + hh*1.1);
      c.beginPath(); c.arc(X(x),Y(y), r, Math.PI*.62, Math.PI*1.38); c.stroke(); } }
    const sh = c.createLinearGradient(0, Y(.08), 0, Y(.45)); sh.addColorStop(0,'rgba(255,255,255,.32)'); sh.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle = sh; c.beginPath(); c.ellipse(X(.58),Y(.26),X(.28),Y(.1),-.05,0,6.283); c.fill();
    if (o.dots){ const r = rng(o.dots); c.fillStyle = 'rgba(255,255,255,.85)'; for (let i=0;i<22;i++){ c.beginPath(); c.arc(X(.68 + r()*.24), Y(.3 + r()*.4), .8 + r()*.9, 0, 6.283); c.fill(); } }
    if (o.chin){ c.fillStyle = 'rgba(255,245,240,.75)'; c.beginPath(); c.ellipse(X(.87),Y(.66),X(.07),Y(.05),.4,0,6.283); c.fill(); }
    c.restore();
    glow(c, rgba(L,.9), 8); c.strokeStyle = rgba(L,.85); c.lineWidth = 1; body(); c.stroke();
    c.strokeStyle = rgba(L,.5); c.lineWidth = .8; c.beginPath(); c.moveTo(X(.71),Y(.24)); c.bezierCurveTo(X(.66),Y(.4),X(.66),Y(.6),X(.72),Y(.76)); c.stroke(); noGlow(c);
    finFan(c, X, Y, [[.66,.54],[.68,.58]], [[.6,.63],[.55,.72],[.58,.8],[.66,.76]], rgba(fc,.42), L);
    if (o.spot){ c.fillStyle = 'rgba(255,255,255,.9)'; glow(c,'rgba(255,255,255,.9)',6); c.beginPath(); c.arc(X(.6),Y(.2),2.2,0,6.283); c.fill(); noGlow(c); }
    const ir = w*.05, ex = X(.83), ey = Y(.4), ig = c.createRadialGradient(ex,ey,ir*.3,ex,ey,ir); ig.addColorStop(0, rgba(o.iris||[230,190,90],.95)); ig.addColorStop(1, rgba(o.iris||[230,190,90],.55));
    c.fillStyle = ig; c.beginPath(); c.arc(ex,ey,ir,0,6.283); c.fill(); c.strokeStyle = rgba(L,.7); c.lineWidth = .7; c.stroke();
    c.fillStyle = '#05060f'; c.beginPath(); c.arc(ex + ir*.08,ey,ir*.6,0,6.283); c.fill();
    c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.arc(ex + ir*.25,ey - ir*.3,ir*.2,0,6.283); c.fill();
    c.fillStyle = rgba(o.belly,.9); c.strokeStyle = rgba(L,.6); c.lineWidth = .8; c.beginPath(); c.ellipse(X(.94),Y(.55),X(.022),Y(.035),.3,0,6.283); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(20,20,40,.55)'; c.beginPath(); c.moveTo(X(.92),Y(.555)); c.quadraticCurveTo(X(.945),Y(.57),X(.962),Y(.55)); c.stroke();
  }
  const FISH = {
    blue:   { base:[28,104,255], belly:[255,206,48], fin:[40,120,255], tail:[255,200,40], light:[150,200,255], dots:3 },
    chromis:{ base:[80,96,122],  belly:[176,190,205], light:[200,215,235], spot:true },
    barred: { base:[206,212,220], belly:[240,242,245], light:[235,240,255], bars:[[.3,.05],[.43,.05],[.56,.05],[.69,.05],[.82,.04]], barCol:[30,33,40], fin:[120,126,136] },
    knob:   { base:[214,100,116], belly:[246,186,192], light:[255,200,210], hump:true, chin:true },
  };
  const fishArt = kind => w => html`<${Canv} w=${w} h=${Math.round(w*.62)} k=${kind} draw=${(c,W,H)=>drawFish(c,W,H,FISH[kind])}/>`;

  /* 돌돔: deep, flat oval body, seven broad dark bars, spiny dorsal, dark soft fins */
  function drawKnife(c, w, h){
    const X = x => x*w, Y = y => y*h, L = [235,240,255], dark = 'rgba(52,56,70,.92)';
    const body = () => { c.beginPath(); c.moveTo(X(.94),Y(.5)); c.bezierCurveTo(X(.93),Y(.3),X(.8),Y(.14),X(.6),Y(.13));
      c.bezierCurveTo(X(.42),Y(.12),X(.3),Y(.28),X(.22),Y(.43)); c.quadraticCurveTo(X(.2),Y(.5),X(.22),Y(.57));
      c.bezierCurveTo(X(.3),Y(.74),X(.42),Y(.88),X(.6),Y(.87)); c.bezierCurveTo(X(.8),Y(.86),X(.93),Y(.7),X(.94),Y(.5)); c.closePath(); };
    const blob = (pts, col) => { c.fillStyle = col; c.beginPath(); smoothPath(c, pts.map(([x,y])=>[X(x),Y(y)]), true); c.fill();
      c.strokeStyle = rgba(L,.35); c.lineWidth = .7; c.stroke(); };
    /* tail, soft dorsal, anal and pelvic fins: dark, rounded */
    blob([[.24,.44],[.1,.3],[.04,.26],[.07,.5],[.04,.74],[.1,.7],[.24,.56]], dark);
    blob([[.5,.16],[.4,.1],[.3,.12],[.24,.3],[.3,.32],[.42,.24]], dark);
    blob([[.5,.84],[.4,.9],[.3,.88],[.25,.7],[.32,.68],[.44,.76]], dark);
    blob([[.68,.82],[.66,.98],[.6,1.04],[.58,.9],[.62,.82]], dark);
    /* spiny dorsal: short sharp spines joined by a scalloped membrane */
    c.fillStyle = 'rgba(200,206,216,.55)'; c.beginPath(); c.moveTo(X(.8),Y(.18));
    for (let i=0;i<10;i++){ const bx = .8 - i*.032, tx = bx - .018, ty = .03 - Math.sin(i/9*Math.PI)*.04; c.lineTo(X(tx),Y(ty)); c.quadraticCurveTo(X(bx-.026),Y(ty+.07),X(bx-.032),Y(.15)); }
    c.lineTo(X(.48),Y(.16)); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(30,32,42,.85)'; c.lineWidth = 1;
    for (let i=0;i<10;i++){ const bx = .8 - i*.032, tx = bx - .018, ty = .03 - Math.sin(i/9*Math.PI)*.04; c.beginPath(); c.moveTo(X(bx),Y(.16)); c.quadraticCurveTo(X(bx-.004),Y((ty+.16)/2),X(tx),Y(ty)); c.stroke(); }
    c.save(); glow(c, rgba(L,.7), 14);
    const g = c.createLinearGradient(0,Y(.12),0,Y(.88)); g.addColorStop(0,'rgba(214,220,228,.96)'); g.addColorStop(1,'rgba(242,244,248,.96)');
    c.fillStyle = g; body(); c.fill(); c.restore();
    c.save(); body(); c.clip();
    /* seven broad bars that bend with the body */
    [[.86,.05],[.72,.065],[.575,.07],[.43,.065],[.3,.055]].forEach(([x,wd],i)=>{
      c.fillStyle = i===0 ? 'rgba(30,32,42,.85)' : 'rgba(34,36,46,.9)'; c.beginPath();
      c.moveTo(X(x+.01),Y(.05)); c.bezierCurveTo(X(x-.03),Y(.35),X(x-.03),Y(.65),X(x+.01),Y(.95));
      c.lineTo(X(x+wd+.01),Y(.95)); c.bezierCurveTo(X(x+wd-.03),Y(.65),X(x+wd-.03),Y(.35),X(x+wd+.01),Y(.05)); c.closePath(); c.fill(); });
    const vol = c.createRadialGradient(X(.6),Y(.35),2,X(.58),Y(.5),X(.42)); vol.addColorStop(0,'rgba(255,255,255,.22)'); vol.addColorStop(.6,'rgba(255,255,255,0)'); vol.addColorStop(1,'rgba(0,0,30,.25)');
    c.fillStyle = vol; c.fillRect(0,0,w,h);
    c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = .5;
    for (let row=-3; row<=3; row++) for (let x=.3+(row&1)*.02; x<.84; x+=.04){ const y = .5 + row*.09*Math.sin(Math.PI*(x-.18)/.8); c.beginPath(); c.arc(X(x),Y(y),w*.016,Math.PI*.62,Math.PI*1.38); c.stroke(); }
    c.restore();
    glow(c, rgba(L,.8), 6); c.strokeStyle = rgba(L,.7); c.lineWidth = .9; body(); c.stroke(); noGlow(c);
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = .8; c.beginPath(); c.moveTo(X(.76),Y(.24)); c.bezierCurveTo(X(.71),Y(.4),X(.71),Y(.6),X(.77),Y(.74)); c.stroke();
    blob([[.7,.5],[.6,.48],[.52,.56],[.6,.62],[.7,.56]], 'rgba(90,94,108,.55)');
    /* beak-like mouth and eye */
    c.fillStyle = 'rgba(40,42,52,.95)'; c.beginPath(); c.moveTo(X(.93),Y(.44)); c.quadraticCurveTo(X(.985),Y(.5),X(.93),Y(.57)); c.quadraticCurveTo(X(.95),Y(.5),X(.93),Y(.44)); c.fill();
    c.fillStyle = 'rgba(210,190,150,.9)'; c.beginPath(); c.arc(X(.85),Y(.36),w*.038,0,6.283); c.fill();
    c.fillStyle = '#05060f'; c.beginPath(); c.arc(X(.852),Y(.36),w*.024,0,6.283); c.fill();
    c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(X(.858),Y(.35),w*.008,0,6.283); c.fill();
  }

  /* 쏠배감펭: feathery fans of separate banded rays, tall dorsal spines, striped tapering body */
  function drawLion(c, w, h){
    const X = x => x*w, Y = y => y*h, red = 'rgba(190,56,40,.95)', cream = 'rgba(255,236,226,.95)';
    const ray = (x0,y0,x1,y1,bend,width,bands,web) => {
      const mx = (x0+x1)/2 - (y1-y0)*bend, my = (y0+y1)/2 + (x1-x0)*bend, P = f => [(1-f)*(1-f)*x0 + 2*(1-f)*f*mx + f*f*x1, (1-f)*(1-f)*y0 + 2*(1-f)*f*my + f*f*y1];
      if (web){ c.strokeStyle = 'rgba(255,200,186,.1)'; c.lineWidth = width*2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(X(x0),Y(y0)); c.quadraticCurveTo(X(mx),Y(my),X(x1),Y(y1)); c.stroke(); }
      for (let s=0;s<bands;s++){ const a = P(s/bands), b = P((s+1)/bands); c.strokeStyle = s%2 ? cream : red; c.lineWidth = width*(1 - s/bands*.55); c.lineCap = 'round';
        c.beginPath(); c.moveTo(X(a[0]),Y(a[1])); c.lineTo(X(b[0]),Y(b[1])); c.stroke(); }
      c.lineCap = 'butt';
    };
    /* tail, soft dorsal and anal fins: translucent with fine dots */
    const dotted = (pts, seed) => { c.fillStyle = 'rgba(255,190,170,.18)'; c.beginPath(); smoothPath(c, pts.map(([x,y])=>[X(x),Y(y)]), true); c.fill();
      c.save(); c.clip(); const r = rng(seed); c.fillStyle = 'rgba(200,60,44,.75)'; for (let i=0;i<70;i++){ c.beginPath(); c.arc(X(r()), Y(r()), .8 + r()*.6, 0, 6.283); c.fill(); } c.restore();
      c.strokeStyle = 'rgba(255,210,196,.4)'; c.lineWidth = .6; c.beginPath(); smoothPath(c, pts.map(([x,y])=>[X(x),Y(y)]), true); c.stroke(); };
    dotted([[.2,.5],[.08,.34],[.0,.4],[-.02,.52],[.0,.64],[.08,.68],[.2,.56]], 4);
    dotted([[.42,.34],[.32,.22],[.22,.26],[.18,.44],[.3,.44]], 6);
    dotted([[.42,.64],[.32,.8],[.22,.76],[.2,.6],[.32,.58]], 8);
    /* tall dorsal spines */
    for (let i=0;i<11;i++){ const bx = .74 - i*.036, len = .3 + Math.sin((i+1)/11*Math.PI)*.14; ray(bx,.35, bx + .06 - i*.028, .35 - len, .1, 1.8, 7, true); }
    /* body */
    const body = () => { c.beginPath(); c.moveTo(X(.92),Y(.48)); c.bezierCurveTo(X(.9),Y(.34),X(.78),Y(.3),X(.62),Y(.33));
      c.bezierCurveTo(X(.44),Y(.36),X(.3),Y(.42),X(.2),Y(.47)); c.quadraticCurveTo(X(.18),Y(.5),X(.2),Y(.54));
      c.bezierCurveTo(X(.3),Y(.6),X(.44),Y(.68),X(.62),Y(.68)); c.bezierCurveTo(X(.8),Y(.68),X(.92),Y(.62),X(.92),Y(.48)); c.closePath(); };
    c.save(); glow(c,'rgba(255,170,150,.7)',14); c.fillStyle = cream; body(); c.fill(); c.restore();
    c.save(); body(); c.clip();
    for (let i=0;i<9;i++){ const x = .25 + i*.075, wd = .03 + (i%2)*.008; c.fillStyle = red; c.beginPath();
      c.moveTo(X(x),Y(.28)); c.bezierCurveTo(X(x-.03),Y(.42),X(x-.03),Y(.58),X(x+.005),Y(.72)); c.lineTo(X(x+wd+.005),Y(.72)); c.bezierCurveTo(X(x+wd-.03),Y(.58),X(x+wd-.03),Y(.42),X(x+wd),Y(.28)); c.closePath(); c.fill(); }
    const sh = c.createLinearGradient(0,Y(.3),0,Y(.5)); sh.addColorStop(0,'rgba(255,255,255,.3)'); sh.addColorStop(1,'rgba(255,255,255,0)'); c.fillStyle = sh; c.fillRect(0,0,w,h);
    c.restore();
    glow(c,'rgba(255,190,170,.8)',5); c.strokeStyle = 'rgba(255,220,206,.75)'; c.lineWidth = .9; body(); c.stroke(); noGlow(c);
    /* eye with a small tentacle above */
    ray(.81,.39,.8,.25,.2,1.6,4,false);
    c.fillStyle = 'rgba(200,60,44,.9)'; c.beginPath(); c.arc(X(.82),Y(.43),w*.032,0,6.283); c.fill();
    c.fillStyle = '#05060f'; c.beginPath(); c.arc(X(.822),Y(.43),w*.018,0,6.283); c.fill();
    c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(X(.828),Y(.422),w*.006,0,6.283); c.fill();
    /* huge pectoral fans: far side, then near side */
    for (let side=0; side<2; side++){
      const ox = .64, oy = .56, n = side ? 14 : 11, a0 = side ? 1.6 : 2.1, a1 = side ? 3.5 : 3.7, R = side ? .66 : .52;
      for (let i=0;i<n;i++){ const a = a0 + (a1-a0)*i/(n-1), len = R*(.75 + .25*Math.sin(i/(n-1)*Math.PI));
        ray(ox, oy, ox + Math.cos(a)*len*.75, oy + Math.sin(a)*len, side ? .1 : -.08, side ? 2 : 1.6, 8, true); }
    }
  }

  /* 성게: dark round test with long glowing violet spines */
  function drawUrchin(c, w, h){
    const cx = w*.5, cy = h*.64, R = w*.26, r = rng(12);
    for (let i=0;i<90;i++){ const a = Math.PI + (i/69)*Math.PI*1.0 + (r()-.5)*.06 - .0, len = R*(.55 + r()*.45);
      const ang = -Math.PI - .15 + i/89*(Math.PI + .3) + (r()-.5)*.08;
      const x1 = cx + Math.cos(ang)*(R + len), y1 = cy + Math.sin(ang)*(R + len)*.95;
      glow(c,'rgba(170,120,255,.8)',4); c.strokeStyle = `rgba(${190+r()*50|0},${150+r()*50|0},255,${.55 + r()*.35})`; c.lineWidth = 1.1;
      c.beginPath(); c.moveTo(cx + Math.cos(ang)*R*.9, cy + Math.sin(ang)*R*.85); c.quadraticCurveTo(cx + Math.cos(ang+.05)*(R+len*.5), cy + Math.sin(ang+.05)*(R+len*.5), x1, y1); c.stroke(); }
    noGlow(c);
    c.save(); glow(c,'rgba(140,90,255,.8)',16);
    const g = c.createRadialGradient(cx - R*.3, cy - R*.4, 1, cx, cy, R*1.1); g.addColorStop(0,'rgba(120,80,200,.95)'); g.addColorStop(1,'rgba(30,14,60,.95)');
    c.fillStyle = g; c.beginPath(); c.ellipse(cx, cy, R*1.05, R*.82, 0, Math.PI, 0); c.quadraticCurveTo(cx + R, cy + R*.2, cx, cy + R*.22); c.quadraticCurveTo(cx - R, cy + R*.2, cx - R*1.05, cy); c.fill(); c.restore();
    c.fillStyle = 'rgba(220,200,255,.7)'; for (let i=0;i<26;i++){ const a = Math.PI + r()*Math.PI, d = r()*R*.9; c.beginPath(); c.arc(cx + Math.cos(a)*d, cy + Math.sin(a)*d*.8, .7, 0, 6.283); c.fill(); }
  }

  /* 불가사리: soft five-armed star glowing blue, bumpy texture along the arms */
  function drawStar(c, w, h){
    const cx = w*.5, cy = h*.5, R = w*.46, ri = w*.15, P = [];
    for (let i=0;i<10;i++){ const a = -Math.PI/2 + i*Math.PI/5 + .12, rr = i%2 ? ri : R; P.push([cx + Math.cos(a)*rr, cy + Math.sin(a)*rr*.92]); }
    const shape = () => { c.beginPath(); const n = P.length, mid = (a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
      for (let i=0;i<n;i+=2){ const tip = P[i], vin = P[(i+1)%n], vprev = P[(i+n-1)%n];
        const a = mid(vprev, tip), b = mid(tip, vin);
        if (!i) c.moveTo(vprev[0], vprev[1]);
        c.bezierCurveTo(a[0] + (tip[0]-a[0])*.6, a[1] + (tip[1]-a[1])*.6, tip[0] + (vprev[0]-tip[0])*.06, tip[1] + (vprev[1]-tip[1])*.06, tip[0], tip[1]);
        c.bezierCurveTo(tip[0] + (vin[0]-tip[0])*.06, tip[1] + (vin[1]-tip[1])*.06, b[0] + (tip[0]-b[0])*.6, b[1] + (tip[1]-b[1])*.6, vin[0], vin[1]); }
      c.closePath(); };
    c.save(); glow(c,'rgba(60,140,255,.95)',20);
    const g = c.createRadialGradient(cx, cy, 1, cx, cy, R); g.addColorStop(0,'rgba(120,190,255,.95)'); g.addColorStop(1,'rgba(40,100,240,.85)');
    c.fillStyle = g; shape(); c.fill(); c.restore();
    c.save(); shape(); c.clip(); const r = rng(5);
    for (let i=0;i<5;i++){ const a = -Math.PI/2 + i*2*Math.PI/5 + .12;
      for (let k=1;k<12;k++){ const d = k/12*R*.9, x = cx + Math.cos(a)*d, y = cy + Math.sin(a)*d*.92, s = 2.4*(1 - k/14);
        [-1,0,1].forEach(o=>{ const ox = -Math.sin(a)*o*s*2.2, oy = Math.cos(a)*o*s*2.2; c.fillStyle = o ? 'rgba(190,225,255,.55)' : 'rgba(235,246,255,.85)'; c.beginPath(); c.arc(x+ox, y+oy, s*(o?.6:.8), 0, 6.283); c.fill(); }); } }
    for (let i=0;i<60;i++){ c.fillStyle = 'rgba(210,235,255,.35)'; c.beginPath(); c.arc(cx + (r()-.5)*R*2, cy + (r()-.5)*R*2, .6, 0, 6.283); c.fill(); }
    c.restore();
    glow(c,'rgba(120,190,255,.9)',6); c.strokeStyle = 'rgba(190,225,255,.7)'; c.lineWidth = .9; shape(); c.stroke(); noGlow(c);
  }

  function drawBox(c, w, h){
    const X = x => x*w, Y = y => y*h, L = [255,240,170];
    finFan(c, X, Y, [[.18,.42],[.18,.58]], [[.03,.3],[.0,.5],[.03,.7]], 'rgba(240,180,30,.45)', L);
    c.save(); glow(c,'rgba(255,220,90,.9)',20);
    const g = c.createLinearGradient(0,Y(.1),0,Y(.95)); g.addColorStop(0,'rgba(255,214,40,.97)'); g.addColorStop(1,'rgba(248,176,20,.95)');
    c.fillStyle = g; c.beginPath(); c.roundRect(X(.16),Y(.12),X(.68),Y(.78),X(.2)); c.fill(); c.restore();
    c.save(); c.beginPath(); c.roundRect(X(.16),Y(.12),X(.68),Y(.78),X(.2)); c.clip();
    c.strokeStyle = 'rgba(255,250,210,.35)'; c.lineWidth = .6; for (let x=.2;x<.86;x+=.07) for (let y=.16;y<.9;y+=.09){ c.beginPath(); c.moveTo(X(x),Y(y)); c.lineTo(X(x+.035),Y(y-.045)); c.lineTo(X(x+.07),Y(y)); c.lineTo(X(x+.035),Y(y+.045)); c.closePath(); c.stroke(); }
    const r = rng(17); c.fillStyle = 'rgba(20,16,10,.85)'; for (let i=0;i<22;i++){ c.beginPath(); c.arc(X(.22 + r()*.58), Y(.2 + r()*.62), 1.8 + r()*1.2, 0, 6.283); c.fill(); }
    const sh = c.createLinearGradient(0,Y(.12),0,Y(.45)); sh.addColorStop(0,'rgba(255,255,255,.45)'); sh.addColorStop(1,'rgba(255,255,255,0)'); c.fillStyle = sh; c.fillRect(X(.16),Y(.12),X(.68),Y(.33));
    c.restore();
    glow(c,'rgba(255,230,140,.9)',8); c.strokeStyle = 'rgba(255,245,190,.9)'; c.lineWidth = 1; c.beginPath(); c.roundRect(X(.16),Y(.12),X(.68),Y(.78),X(.2)); c.stroke(); noGlow(c);
    finFan(c, X, Y, [[.56,.56]], [[.5,.64],[.48,.72],[.54,.74],[.6,.68]], 'rgba(255,200,60,.5)', L);
    c.fillStyle = '#05060f'; c.beginPath(); c.arc(X(.72),Y(.36),w*.07,0,6.283); c.fill(); c.strokeStyle = 'rgba(255,250,220,.9)'; c.lineWidth = 1; c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(X(.74),Y(.32),w*.02,0,6.283); c.fill();
    c.fillStyle = 'rgba(255,150,80,.95)'; c.beginPath(); c.ellipse(X(.87),Y(.56),X(.035),Y(.045),0,0,6.283); c.fill();
  }

  function drawTurtle(c, w, h){
    const X = x => x*w, Y = y => y*h, line = 'rgba(214,240,210,', skin = [118,150,104], shell = [112,86,46];
    const cells = (path, n, seed) => { c.save(); path(); c.clip(); const r = rng(seed); c.strokeStyle = line+'.5)'; c.lineWidth = .6;
      for (let i=0;i<n;i++){ c.beginPath(); c.arc(X(r()), Y(r()), 2 + r()*3.2, 0, 6.283); c.stroke(); } c.restore(); };
    const flip = (pts) => () => { c.beginPath(); c.moveTo(X(pts[0][0]),Y(pts[0][1])); c.quadraticCurveTo(X(pts[1][0]),Y(pts[1][1]),X(pts[2][0]),Y(pts[2][1])); c.quadraticCurveTo(X(pts[3][0]),Y(pts[3][1]),X(pts[0][0]),Y(pts[0][1])); c.closePath(); };
    const F = [flip([[.56,.3],[.7,.0],[.95,.02],[.72,.2]]), flip([[.56,.7],[.7,1],[.92,1.0],[.72,.8]]), flip([[.3,.36],[.18,.2],[.08,.24],[.2,.36]]), flip([[.3,.64],[.18,.8],[.08,.76],[.2,.64]])];
    F.forEach((p,i)=>{ c.save(); glow(c,'rgba(150,230,190,.7)',12); c.fillStyle = rgba(skin,.55); p(); c.fill(); c.restore(); cells(p, 160, 5+i);
      glow(c,'rgba(170,240,200,.8)',6); c.strokeStyle = line+'.85)'; c.lineWidth = .9; p(); c.stroke(); noGlow(c); });
    const head = () => { c.beginPath(); c.ellipse(X(.86),Y(.5),X(.085),Y(.1),0,0,6.283); };
    c.save(); glow(c,'rgba(150,230,190,.7)',12); c.fillStyle = rgba(skin,.6); head(); c.fill(); c.restore(); cells(head, 60, 21);
    glow(c,'rgba(170,240,200,.8)',6); c.strokeStyle = line+'.85)'; head(); c.stroke(); noGlow(c);
    c.fillStyle = '#05060f'; c.beginPath(); c.arc(X(.9),Y(.45),2.2,0,6.283); c.fill();
    /* carapace */
    const cx = .48, cy = .5, rx = .31, ry = .36;
    const shellP = () => { c.beginPath(); c.ellipse(X(cx),Y(cy),X(rx),Y(ry),0,0,6.283); };
    c.save(); glow(c,'rgba(190,220,150,.8)',22);
    const g = c.createRadialGradient(X(cx-.06),Y(cy-.08),2,X(cx),Y(cy),X(rx)); g.addColorStop(0,rgba([150,120,70],.95)); g.addColorStop(1,rgba(shell,.92));
    c.fillStyle = g; shellP(); c.fill(); c.restore();
    c.save(); shellP(); c.clip(); const r = rng(9);
    for (let i=0;i<70;i++){ c.fillStyle = `rgba(255,240,200,${.15+r()*.4})`; c.beginPath(); c.arc(X(cx-rx+r()*rx*2), Y(cy-ry+r()*ry*2), .6+r()*.9, 0, 6.283); c.fill(); }
    c.strokeStyle = 'rgba(255,240,210,.14)'; c.lineWidth = .5; for (let i=0;i<40;i++){ const a = r()*6.283, rr = r()*.8; c.beginPath(); c.moveTo(X(cx+Math.cos(a)*rx*rr),Y(cy+Math.sin(a)*ry*rr)); c.lineTo(X(cx+Math.cos(a+.15)*rx*(rr+.15)),Y(cy+Math.sin(a+.15)*ry*(rr+.15))); c.stroke(); }
    c.restore();
    glow(c,'rgba(220,245,200,.9)',7); c.strokeStyle = 'rgba(232,248,220,.88)'; c.lineWidth = 1.1;
    shellP(); c.stroke(); c.beginPath(); c.ellipse(X(cx),Y(cy),X(rx*.86),Y(ry*.86),0,0,6.283); c.stroke();
    for (let i=0;i<24;i++){ const a = i/24*6.283; c.beginPath(); c.moveTo(X(cx+Math.cos(a)*rx*.86),Y(cy+Math.sin(a)*ry*.86)); c.lineTo(X(cx+Math.cos(a)*rx),Y(cy+Math.sin(a)*ry)); c.stroke(); }
    const V = [[-.2,0],[-.1,0],[0,0],[.1,0],[.2,0]], hx = .055, hy = .12;
    V.forEach(([dx])=>{ const x = cx+dx; c.beginPath(); c.moveTo(X(x-hx),Y(cy)); c.lineTo(X(x-hx*.5),Y(cy-hy)); c.lineTo(X(x+hx*.5),Y(cy-hy)); c.lineTo(X(x+hx),Y(cy)); c.lineTo(X(x+hx*.5),Y(cy+hy)); c.lineTo(X(x-hx*.5),Y(cy+hy)); c.closePath(); c.stroke(); });
    [-.15,-.05,.05,.15].forEach(dx=>{ [-1,1].forEach(sg=>{ const x = cx+dx; c.beginPath(); c.moveTo(X(x),Y(cy+sg*hy)); c.lineTo(X(x+.02),Y(cy+sg*ry*.84)); c.stroke(); }); });
    noGlow(c);
  }

  function drawHorse(c, w, h){
    const X = x => x*w, Y = y => y*h, base = [238,168,58], L = [255,224,140];
    /* centreline from the crown down to the curled tail, with a body width at each point */
    const spine = [[.46,.17,.13],[.38,.24,.14],[.35,.33,.16],[.4,.43,.22],[.47,.52,.23],[.5,.6,.19],[.47,.68,.14],[.42,.75,.1],[.44,.82,.075],[.53,.86,.06],[.6,.83,.048],[.6,.77,.038],[.55,.76,.03],[.53,.8,.022]];
    const pts = []; for (let i=0;i<spine.length-1;i++) for (let t=0;t<1;t+=.25){ const a = spine[i], b = spine[i+1]; pts.push([a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t]); }
    pts.push(spine[spine.length-1]);
    const L1 = [], R1 = [];
    pts.forEach((p,i)=>{ const q = pts[Math.min(pts.length-1,i+1)], o = pts[Math.max(0,i-1)]; let dx = q[0]-o[0], dy = q[1]-o[1]; const d = Math.hypot(dx*w,dy*h)||1; const nx = -dy*h/d, ny = dx*w/d;
      L1.push([X(p[0]) + nx*p[2]*w*.5, Y(p[1]) + ny*p[2]*w*.5]); R1.push([X(p[0]) - nx*p[2]*w*.5, Y(p[1]) - ny*p[2]*w*.5]); });
    const bodyP = () => { c.beginPath(); L1.forEach(([x,y],i)=> i ? c.lineTo(x,y) : c.moveTo(x,y)); R1.slice().reverse().forEach(([x,y])=>c.lineTo(x,y)); c.closePath(); };
    /* dorsal fin on the back */
    finFan(c, X, Y, [[.28,.4],[.3,.52]], [[.18,.36],[.12,.43],[.13,.51],[.2,.56]], 'rgba(255,200,110,.32)', L);
    /* head and snout */
    const headP = () => { c.beginPath(); c.ellipse(X(.52),Y(.15),X(.17),Y(.075),.25,0,6.283); c.moveTo(X(.6),Y(.13)); c.lineTo(X(.92),Y(.2)); c.lineTo(X(.93),Y(.25)); c.lineTo(X(.6),Y(.21)); c.closePath(); };
    c.save(); glow(c, rgba(L,.85), 18);
    const g = c.createLinearGradient(X(.3),0,X(.6),0); g.addColorStop(0, rgba(base,.95)); g.addColorStop(1, rgba([252,206,110],.95));
    c.fillStyle = g; bodyP(); c.fill(); headP(); c.fill(); c.restore();
    /* bony rings and glowing dots */
    glow(c, rgba(L,.9), 6); c.strokeStyle = rgba(L,.75); c.lineWidth = .8;
    for (let i=1;i<L1.length-1;i+=1){ c.beginPath(); c.moveTo(...L1[i]); c.lineTo(...R1[i]); c.stroke(); }
    c.strokeStyle = rgba(L,.9); c.lineWidth = 1; bodyP(); c.stroke(); headP(); c.stroke();
    /* coronet */
    [[.42,.09],[.47,.07],[.52,.075]].forEach(([x,y])=>{ c.beginPath(); c.moveTo(X(x-.025),Y(y+.03)); c.lineTo(X(x),Y(y-.025)); c.lineTo(X(x+.025),Y(y+.03)); c.stroke(); });
    noGlow(c);
    const r = rng(4); c.fillStyle = 'rgba(255,255,235,.9)';
    for (let i=0;i<34;i++){ const k = (r()*(L1.length-6))|0; const t = r(); const x = L1[k][0] + (R1[k][0]-L1[k][0])*t, y = L1[k][1] + (R1[k][1]-L1[k][1])*t; c.beginPath(); c.arc(x, y, .7 + r()*.8, 0, 6.283); c.fill(); }
    c.fillStyle = '#05060f'; c.beginPath(); c.arc(X(.56),Y(.14),w*.045,0,6.283); c.fill(); c.strokeStyle = rgba(L,.9); c.lineWidth = .9; c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(X(.57),Y(.13),w*.014,0,6.283); c.fill();
  }

  function drawNudi(c, w, h){
    const X = x => x*w, Y = y => y*h;
    /* wavy mantle */
    const mantle = () => { c.beginPath(); c.moveTo(X(.04),Y(.84));
      for (let i=0;i<=36;i++){ const t = i/36, x = .04 + .8*t, y = .62 - Math.sin(Math.pow(t,.8)*Math.PI)*.34 - (t>.75 ? (t-.75)*.5 : 0) + Math.sin(i*1.25)*.045; c.lineTo(X(x),Y(y)); }
      c.quadraticCurveTo(X(.99),Y(.36),X(.94),Y(.7)); c.quadraticCurveTo(X(.9),Y(.84),X(.7),Y(.86)); c.quadraticCurveTo(X(.35),Y(.95),X(.04),Y(.84)); c.closePath(); };
    c.save(); glow(c,'rgba(190,215,255,.95)',22);
    const g = c.createLinearGradient(0,Y(.25),0,Y(.95)); g.addColorStop(0,'rgba(248,250,255,.97)'); g.addColorStop(1,'rgba(196,214,250,.95)');
    c.fillStyle = g; mantle(); c.fill(); c.restore();
    c.save(); mantle(); c.clip(); const r = rng(12);
    for (let i=0;i<60;i++){ c.fillStyle = `rgba(120,160,240,${.15+r()*.25})`; c.beginPath(); c.arc(X(.08+r()*.84), Y(.35+r()*.55), .5+r()*.9, 0, 6.283); c.fill(); }
    c.strokeStyle = 'rgba(20,30,70,.9)'; c.lineWidth = 2; c.beginPath(); c.moveTo(X(.1),Y(.78)); c.quadraticCurveTo(X(.5),Y(.9),X(.86),Y(.72)); c.stroke();
    [[.8,.5],[.86,.58],[.74,.56],[.7,.46]].forEach(([x,y],i)=>{ c.fillStyle = 'rgba(16,26,70,.85)'; c.beginPath(); c.ellipse(X(x),Y(y),X(.025),Y(.04),i,0,6.283); c.fill(); });
    c.restore();
    glow(c,'rgba(210,228,255,.9)',8); c.strokeStyle = 'rgba(240,246,255,.95)'; c.lineWidth = 1; mantle(); c.stroke();
    /* rhinophores and gill plume */
    [[.78,.22],[.9,.26]].forEach(([x,y])=>{ c.fillStyle = 'rgba(225,235,255,.92)'; c.beginPath(); c.moveTo(X(x-.025),Y(y+.06)); c.lineTo(X(x+.012),Y(y-.36)); c.lineTo(X(x+.045),Y(y+.06)); c.fill();
      c.fillStyle = 'rgba(60,80,140,.8)'; for (let k=0;k<9;k++){ c.beginPath(); c.arc(X(x+.01 + (Math.random()-.5)*.03), Y(y - k*.035), .7, 0, 6.283); c.fill(); } });
    c.strokeStyle = 'rgba(235,242,255,.9)'; c.lineWidth = 1.3;
    for (let k=0;k<7;k++){ const a = -2.4 + k*.28; c.beginPath(); c.moveTo(X(.26),Y(.32)); c.quadraticCurveTo(X(.26+Math.cos(a)*.08),Y(.32+Math.sin(a)*.2),X(.26+Math.cos(a)*.12),Y(.32+Math.sin(a)*.34)); c.stroke(); }
    noGlow(c);
  }

  function drawRay(c, w, h){
    const X = x => x*w, Y = y => y*h;
    const body = () => { c.beginPath(); c.moveTo(X(.5),Y(.14));
      c.bezierCurveTo(X(.62),Y(.12),X(.86),Y(.16),X(1),Y(.4)); c.bezierCurveTo(X(.84),Y(.46),X(.68),Y(.5),X(.56),Y(.66));
      c.lineTo(X(.5),Y(.74)); c.lineTo(X(.44),Y(.66));
      c.bezierCurveTo(X(.32),Y(.5),X(.16),Y(.46),X(0),Y(.4)); c.bezierCurveTo(X(.14),Y(.16),X(.38),Y(.12),X(.5),Y(.14)); c.closePath(); };
    c.strokeStyle = 'rgba(200,215,255,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(X(.5),Y(.72)); c.quadraticCurveTo(X(.52),Y(.9),X(.47),Y(1.05)); c.stroke();
    c.save(); glow(c,'rgba(120,150,255,.8)',22);
    const g = c.createRadialGradient(X(.5),Y(.3),2,X(.5),Y(.4),X(.55)); g.addColorStop(0,'rgba(44,56,104,.97)'); g.addColorStop(1,'rgba(18,24,52,.95)');
    c.fillStyle = g; body(); c.fill(); c.restore();
    c.save(); body(); c.clip(); const r = rng(23);
    for (let i=0;i<120;i++){ const x = r(), y = .14 + r()*.6; c.fillStyle = `rgba(235,242,255,${.45+r()*.5})`; c.beginPath(); c.arc(X(x),Y(y),.8+r()*1.3,0,6.283); c.fill(); }
    c.fillStyle = 'rgba(240,245,255,.5)'; c.beginPath(); c.ellipse(X(.42),Y(.26),X(.05),Y(.07),.5,0,6.283); c.ellipse(X(.58),Y(.26),X(.05),Y(.07),-.5,0,6.283); c.fill();
    c.restore();
    glow(c,'rgba(170,190,255,.9)',8); c.strokeStyle = 'rgba(205,218,255,.85)'; c.lineWidth = 1; body(); c.stroke();
    c.beginPath(); c.moveTo(X(.45),Y(.15)); c.quadraticCurveTo(X(.41),Y(.06),X(.46),Y(.03)); c.moveTo(X(.55),Y(.15)); c.quadraticCurveTo(X(.59),Y(.06),X(.54),Y(.03)); c.stroke(); noGlow(c);
  }

  /* ---------- reference-faithful renders: turtle, seahorse, sea slug, eagle ray ---------- */
  const BLUE_LINE = 'rgba(160,220,255,', BLUE_GLOW = 'rgba(70,150,255,.95)';
  function cellNet(c, path, x0, y0, x1, y1, size, col, seed){
    c.save(); path(); c.clip(); const r = rng(seed); c.strokeStyle = col; c.lineWidth = .6;
    for (let y=y0; y<y1; y+=size*.86) for (let x=x0 + ((Math.round((y-y0)/(size*.86))%2)*size*.5); x<x1; x+=size){
      const cx = x + (r()-.5)*size*.25, cy = y + (r()-.5)*size*.25, rr = size*.46*(.85 + r()*.25);
      const P = []; for (let k=0;k<6;k++){ const a = k/6*6.283 + r()*.25; P.push([cx + Math.cos(a)*rr, cy + Math.sin(a)*rr]); } c.beginPath(); smoothPath(c, P, true); c.stroke(); }
    c.restore();
  }

  function drawTurtleR(c, w, h){
    const U = w*.42;
    c.save(); c.translate(w*.54, h*.52); c.rotate(Math.PI + .42);              /* head toward the upper left, as in the reference */
    const pad = (sx,sy,tx,ty,wd,flip) => () => { const ax=sx*U, ay=sy*U, bx=tx*U, by=ty*U, nx=-(by-ay), ny=bx-ax, d=Math.hypot(nx,ny), ux=nx/d*wd*U*(flip?-1:1), uy=ny/d*wd*U*(flip?-1:1);
      c.beginPath(); c.moveTo(ax+ux*.7, ay+uy*.7); c.bezierCurveTo(ax+ux*1.6+(bx-ax)*.3, ay+uy*1.6+(by-ay)*.3, bx+ux*.6, by+uy*.6, bx, by); c.bezierCurveTo(bx-ux*.25, by-uy*.25, ax-ux*.3+(bx-ax)*.4, ay-uy*.3+(by-ay)*.4, ax-ux*.7, ay-uy*.7); c.closePath(); };
    const limbs = [pad(.25,-.34,-.32,-1.18,.2,false), pad(.25,.34,-.32,1.18,.2,true), pad(-.46,-.26,-.78,-.5,.12,false), pad(-.46,.26,-.78,.5,.12,true)];
    const head = () => { c.beginPath(); c.ellipse(.72*U, 0, .2*U, .15*U, 0, 0, 6.283); c.moveTo(.4*U, -.11*U); c.lineTo(.6*U, -.12*U); c.lineTo(.6*U, .12*U); c.lineTo(.4*U, .11*U); c.closePath(); };
    const skin = (p) => { c.save(); glow(c, BLUE_GLOW, 18); c.fillStyle = 'rgba(28,70,170,.5)'; p(); c.fill(); c.restore();
      cellNet(c, p, -1.3*U, -1.3*U, 1.3*U, 1.3*U, U*.085, BLUE_LINE+'.62)', 3);
      glow(c, BLUE_GLOW, 9); c.strokeStyle = BLUE_LINE+'.95)'; c.lineWidth = 1.1; p(); c.stroke(); noGlow(c); };
    limbs.forEach(skin); skin(head);
    c.strokeStyle = BLUE_LINE+'.35)'; c.lineWidth = .5; for (let i=0;i<7;i++){ c.beginPath(); c.moveTo(.42*U, (-.09 + i*.03)*U); c.lineTo(.56*U, (-.1 + i*.033)*U); c.stroke(); }
    /* carapace: deep blue with a starry sheen and a glowing scute network */
    const rx = .56*U, ry = .47*U, shell = () => { c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 6.283); };
    c.save(); glow(c, BLUE_GLOW, 26);
    const g = c.createRadialGradient(-rx*.2, -ry*.25, 2, 0, 0, rx); g.addColorStop(0, 'rgba(60,120,240,.75)'); g.addColorStop(.6, 'rgba(22,52,150,.88)'); g.addColorStop(1, 'rgba(14,32,104,.92)');
    c.fillStyle = g; shell(); c.fill(); c.restore();
    c.save(); shell(); c.clip(); const r = rng(8);
    for (let i=0;i<260;i++){ c.fillStyle = `rgba(150,210,255,${.1 + r()*.55})`; c.beginPath(); c.arc((r()-.5)*2*rx, (r()-.5)*2*ry, .4 + r()*.9, 0, 6.283); c.fill(); }
    c.strokeStyle = 'rgba(170,220,255,.16)'; c.lineWidth = .6; for (let i=0;i<46;i++){ const y = (r()-.5)*1.6*ry, x = (r()-.5)*1.6*rx; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + rx*.15, y - ry*.05, x + rx*.3, y + (r()-.5)*ry*.1); c.stroke(); }
    c.restore();
    glow(c, BLUE_GLOW, 10); c.strokeStyle = BLUE_LINE+'.95)'; c.lineWidth = 1.3;
    shell(); c.stroke(); c.beginPath(); c.ellipse(0, 0, rx*.86, ry*.84, 0, 0, 6.283); c.stroke();
    for (let i=0;i<26;i++){ const a = i/26*6.283; c.beginPath(); c.moveTo(Math.cos(a)*rx*.86, Math.sin(a)*ry*.84); c.lineTo(Math.cos(a)*rx, Math.sin(a)*ry); c.stroke(); }
    const vx = [-.58,-.3,0,.3,.58], vw = .13, vh = .2;
    vx.forEach(fx=>{ const x = fx*rx; c.beginPath(); smoothPath(c, [[x - vw*U, 0],[x - vw*U*.6, -vh*U],[x + vw*U*.6, -vh*U],[x + vw*U, 0],[x + vw*U*.6, vh*U],[x - vw*U*.6, vh*U]], true); c.stroke(); });
    [-.44,-.15,.15,.44].forEach(fx=>{ [-1,1].forEach(sg=>{ const x = fx*rx; c.beginPath(); c.moveTo(x, sg*vh*U); c.quadraticCurveTo(x + rx*.04, sg*ry*.5, x + rx*.02*sg, sg*ry*.83); c.stroke(); }); });
    noGlow(c);
    c.fillStyle = '#020616'; c.beginPath(); c.ellipse(.8*U, -.07*U, .035*U, .025*U, .3, 0, 6.283); c.fill();
    c.restore();
  }

  function drawHorseR(c, w, h){
    const X = x => x*w, Y = y => y*h;
    const spine = [[.5,.17,.15],[.4,.22,.16],[.34,.3,.17],[.36,.4,.22],[.44,.49,.25],[.5,.57,.23],[.5,.64,.18],[.44,.7,.14],[.37,.76,.11],[.36,.84,.085],[.44,.9,.07],[.56,.9,.058],[.62,.85,.048],[.6,.8,.04],[.55,.79,.034],[.53,.82,.028],[.56,.84,.022]];
    const pts = []; for (let i=0;i<spine.length-1;i++) for (let t=0;t<1;t+=.34){ const a = spine[i], b = spine[i+1]; pts.push([a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t]); }
    pts.push(spine[spine.length-1]);
    const A = [], B = [];
    pts.forEach((p,i)=>{ const q = pts[Math.min(pts.length-1,i+1)], o = pts[Math.max(0,i-1)]; const dx = (q[0]-o[0])*w, dy = (q[1]-o[1])*h, d = Math.hypot(dx,dy)||1, nx = -dy/d, ny = dx/d;
      A.push([X(p[0]) + nx*p[2]*w*.5, Y(p[1]) + ny*p[2]*w*.5]); B.push([X(p[0]) - nx*p[2]*w*.5, Y(p[1]) - ny*p[2]*w*.5]); });
    const body = () => { c.beginPath(); smoothPath(c, [...A, ...B.slice().reverse()], true); };
    const head = () => { c.beginPath(); c.ellipse(X(.52),Y(.14),X(.2),Y(.075),.35,0,6.283); c.moveTo(X(.62),Y(.12)); c.lineTo(X(.97),Y(.21)); c.quadraticCurveTo(X(1.0),Y(.235),X(.96),Y(.25)); c.lineTo(X(.62),Y(.2)); c.closePath(); };
    /* translucent dorsal fin with fine rays */
    finFan(c, X, Y, [[.24,.4],[.27,.52]], [[.1,.33],[.03,.4],[.03,.48],[.08,.55],[.18,.58]], 'rgba(60,130,255,.22)', [150,210,255]);
    c.save(); glow(c, BLUE_GLOW, 24);
    const g = c.createLinearGradient(X(.25),0,X(.7),0); g.addColorStop(0,'rgba(24,80,230,.62)'); g.addColorStop(1,'rgba(60,140,255,.72)');
    c.fillStyle = g; body(); c.fill(); head(); c.fill(); c.restore();
    /* bony plates: rings across, two lines along */
    glow(c, BLUE_GLOW, 7); c.strokeStyle = BLUE_LINE+'.85)'; c.lineWidth = .9;
    for (let i=1;i<A.length-1;i++){ const tx = A[i+1][0]-A[i-1][0], ty = A[i+1][1]-A[i-1][1], d = Math.hypot(tx,ty)||1, mx = (A[i][0]+B[i][0])/2 - tx/d*2.5, my = (A[i][1]+B[i][1])/2 - ty/d*2.5;
      c.beginPath(); c.moveTo(...A[i]); c.quadraticCurveTo(mx, my, ...B[i]); c.stroke(); }
    [.35,.68].forEach(f=>{ c.beginPath(); smoothPath(c, A.map((a,i)=>[a[0]+(B[i][0]-a[0])*f, a[1]+(B[i][1]-a[1])*f]), false); c.stroke(); });
    c.lineWidth = 1.2; body(); c.stroke(); head(); c.stroke();
    /* spines along the back and the coronet */
    for (let i=2;i<A.length-6;i+=1){ const [x,y] = A[i], [x2,y2] = B[i], dx = x-x2, dy = y-y2, d = Math.hypot(dx,dy)||1; c.beginPath(); c.moveTo(x - dy/d*2.2, y + dx/d*2.2); c.quadraticCurveTo(x + dx/d*5.5, y + dy/d*5.5, x + dy/d*2.2, y - dx/d*2.2); c.stroke(); }
    [[.38,.1],[.43,.07],[.48,.06],[.53,.07]].forEach(([x,y])=>{ c.beginPath(); c.moveTo(X(x-.025),Y(y+.025)); c.lineTo(X(x),Y(y-.022)); c.lineTo(X(x+.025),Y(y+.025)); c.stroke(); });
    noGlow(c);
    /* glowing points where plates meet */
    const r = rng(6);
    A.forEach((a,i)=>{ if (i%1) return; [.35,.68].forEach(f=>{ const x = a[0]+(B[i][0]-a[0])*f, y = a[1]+(B[i][1]-a[1])*f; glow(c,'rgba(120,230,255,.95)',6); c.fillStyle = 'rgba(200,245,255,.95)'; c.beginPath(); c.arc(x, y, 1.1, 0, 6.283); c.fill(); }); });
    noGlow(c); c.fillStyle = 'rgba(210,240,255,.7)';
    for (let i=0;i<40;i++){ const k = (r()*(A.length-4))|0, t = r(); c.beginPath(); c.arc(A[k][0]+(B[k][0]-A[k][0])*t, A[k][1]+(B[k][1]-A[k][1])*t, .5 + r()*.6, 0, 6.283); c.fill(); }
    c.strokeStyle = BLUE_LINE+'.95)'; c.lineWidth = 1; c.fillStyle = 'rgba(10,30,90,.9)';
    c.beginPath(); c.arc(X(.58),Y(.13),w*.04,0,6.283); c.fill(); c.stroke();
    c.fillStyle = 'rgba(220,245,255,.95)'; c.beginPath(); c.arc(X(.585),Y(.125),w*.015,0,6.283); c.fill();
  }

  function drawNudiR(c, w, h){
    const X = x => x*w, Y = y => y*h, navy = 'rgba(14,20,58,.92)';
    /* one continuous ruffled body: raised tail flap, rolling mantle folds, head and oral veil */
    const topPts = [[.16,.46,.0,.6,.06,.42],[.34,.58,.24,.5,.26,.62],[.56,.52,.42,.42,.52,.44],[.68,.5,.6,.6,.64,.56],[.97,.48,.74,.38,.92,.36]];
    const body = (dy=0) => { c.beginPath(); c.moveTo(X(.02),Y(.78+dy));
      topPts.forEach(([x,y,c1x,c1y,c2x,c2y])=>c.bezierCurveTo(X(c1x),Y(c1y+dy),X(c2x),Y(c2y+dy),X(x),Y(y+dy)));
      c.bezierCurveTo(X(1),Y(.56),X(.96),Y(.64),X(.9),Y(.64)); c.bezierCurveTo(X(.92),Y(.72),X(.86),Y(.76),X(.8),Y(.72));
      c.bezierCurveTo(X(.6),Y(.86),X(.3),Y(.9),X(.02),Y(.78)); c.closePath(); };
    /* gill plume sits behind the mantle */
    const gx = X(.31), gy = Y(.56), r = rng(51);
    for (let k=0;k<7;k++){ const a = -Math.PI/2 + (k-3)*.2, len = h*(.32 + r()*.06), ex = gx + Math.cos(a)*len*.6, ey = gy + Math.sin(a)*len;
      glow(c,'rgba(220,230,255,.6)',4); c.strokeStyle = 'rgba(222,230,245,.95)'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(gx,gy); c.quadraticCurveTo(gx + Math.cos(a)*len*.15, gy + Math.sin(a)*len*.55, ex, ey); c.stroke();
      c.lineWidth = 1; for (let j=2;j<5;j++){ const f = j/5, bx = gx + (ex-gx)*f, by = gy + (ey-gy)*f; c.beginPath(); c.moveTo(bx,by); c.lineTo(bx + (k<3?-1:1)*w*.018, by - h*.035); c.stroke(); } noGlow(c);
      c.fillStyle = 'rgba(70,80,110,.75)'; for (let j=0;j<9;j++){ const f = .3 + j*.075; c.beginPath(); c.arc(gx + (ex-gx)*f + (r()-.5)*2.4, gy + (ey-gy)*f, .65, 0, 6.283); c.fill(); } }
    c.save(); glow(c,'rgba(205,220,255,.95)',22);
    const g = c.createLinearGradient(0,Y(.36),0,Y(.9)); g.addColorStop(0,'rgba(255,255,255,.99)'); g.addColorStop(.55,'rgba(236,241,255,.98)'); g.addColorStop(1,'rgba(182,198,242,.97)');
    c.fillStyle = g; body(); c.fill(); c.restore();
    /* soft fold shadows and a satin highlight */
    c.save(); body(); c.clip();
    c.filter = 'blur(3px)'; c.strokeStyle = 'rgba(140,158,220,.45)'; c.lineWidth = 5;
    [[.17,.5,.14,.66,.2,.8],[.35,.6,.33,.72,.4,.86],[.57,.54,.55,.68,.6,.84],[.7,.52,.72,.62,.76,.74]].forEach(([a,b,cx2,cy2,d,e])=>{ c.beginPath(); c.moveTo(X(a),Y(b)); c.quadraticCurveTo(X(cx2),Y(cy2),X(d),Y(e)); c.stroke(); });
    c.filter = 'none';
    const r3 = rng(70); for (let i=0;i<110;i++){ c.fillStyle = `rgba(150,172,232,${.15 + r3()*.3})`; c.beginPath(); c.arc(X(.04 + r3()*.9), Y(.42 + r3()*.42), .45 + r3()*.5, 0, 6.283); c.fill(); }
    /* the dark line that traces the mantle edge */
    c.strokeStyle = navy; c.lineWidth = Math.max(1.6, w*.011); c.beginPath(); c.moveTo(X(.05),Y(.68));
    topPts.slice(0,4).forEach(([x,y,c1x,c1y,c2x,c2y])=>c.bezierCurveTo(X(c1x),Y(c1y+.07),X(c2x),Y(c2y+.07),X(x),Y(y+.07)));
    c.bezierCurveTo(X(.74),Y(.47),X(.88),Y(.45),X(.95),Y(.54)); c.stroke();
    c.lineWidth = Math.max(1.1, w*.008); c.beginPath(); c.moveTo(X(.06),Y(.8)); c.bezierCurveTo(X(.3),Y(.86),X(.6),Y(.82),X(.78),Y(.7)); c.stroke();
    c.restore();
    glow(c,'rgba(220,230,255,.9)',8); c.strokeStyle = 'rgba(250,252,255,.95)'; c.lineWidth = 1; body(); c.stroke(); noGlow(c);
    /* rhinophores: dark, densely speckled */
    [[.82,.42,.79,.04],[.91,.41,.94,.06]].forEach(([bx,by,tx,ty],i)=>{
      c.save(); glow(c,'rgba(210,220,255,.7)',6); c.fillStyle = 'rgba(66,76,104,.96)'; c.beginPath(); c.moveTo(X(bx-.026),Y(by)); c.quadraticCurveTo(X((bx+tx)/2-.022),Y((by+ty)/2),X(tx),Y(ty)); c.quadraticCurveTo(X((bx+tx)/2+.022),Y((by+ty)/2),X(bx+.026),Y(by)); c.fill(); c.restore();
      c.fillStyle = 'rgba(250,252,255,.98)'; const rr = rng(30+i); for (let k=0;k<70;k++){ const f = rr(), x = bx + (tx-bx)*f + (rr()-.5)*.04*(1-f*.85), y = by + (ty-by)*f; c.beginPath(); c.arc(X(x),Y(y),.45 + rr()*.45,0,6.283); c.fill(); } });
  }

  function drawEagleRay(c, w, h){
    const U = w*.46;
    c.save(); c.translate(w*.52, h*.42); c.rotate(-.62);                       /* head to the upper left, tail trailing down-right */
    const body = () => { c.beginPath(); c.moveTo(0,-.66*U);
      c.bezierCurveTo(.1*U,-.68*U,.16*U,-.6*U,.15*U,-.48*U);
      c.bezierCurveTo(.5*U,-.48*U,.9*U,-.3*U,1.08*U,-.02*U);
      c.bezierCurveTo(.78*U,.02*U,.42*U,.12*U,.2*U,.32*U);
      c.quadraticCurveTo(.14*U,.44*U,0,.48*U);
      c.quadraticCurveTo(-.14*U,.44*U,-.2*U,.32*U);
      c.bezierCurveTo(-.42*U,.12*U,-.78*U,.02*U,-1.08*U,-.02*U);
      c.bezierCurveTo(-.9*U,-.3*U,-.5*U,-.48*U,-.15*U,-.48*U);
      c.bezierCurveTo(-.16*U,-.6*U,-.1*U,-.68*U,0,-.66*U); c.closePath(); };
    c.strokeStyle = 'rgba(120,150,220,.7)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0,.46*U); c.bezierCurveTo(.03*U,.9*U,-.02*U,1.3*U,.04*U,1.75*U); c.stroke();
    c.save(); glow(c,'rgba(70,110,230,.75)',20);
    const g = c.createRadialGradient(0,-.2*U,2,0,0,U); g.addColorStop(0,'rgba(30,48,104,.98)'); g.addColorStop(1,'rgba(10,18,52,.97)');
    c.fillStyle = g; body(); c.fill(); c.restore();
    c.save(); body(); c.clip(); const r = rng(77);
    for (let i=0;i<380;i++){ const x = (r()-.5)*2.2*U, y = -.7*U + r()*1.2*U, s = r();
      if (s < .62){ c.fillStyle = `rgba(240,246,255,${.65 + r()*.35})`; c.beginPath(); c.arc(x, y, .9 + r()*1.1, 0, 6.283); c.fill(); }
      else { c.strokeStyle = `rgba(240,246,255,${.6 + r()*.35})`; c.lineWidth = .9; c.beginPath(); c.arc(x, y, 1.6 + r()*1.2, 0, 6.283); c.stroke(); } }
    const sh = c.createLinearGradient(0,-.6*U,0,.3*U); sh.addColorStop(0,'rgba(120,160,255,.14)'); sh.addColorStop(1,'rgba(120,160,255,0)'); c.fillStyle = sh; c.fillRect(-1.2*U,-.7*U,2.4*U,1.2*U);
    c.restore();
    glow(c,'rgba(90,140,255,.8)',7); c.strokeStyle = 'rgba(150,180,255,.6)'; c.lineWidth = .9; body(); c.stroke();
    c.beginPath(); c.moveTo(0,-.5*U); c.quadraticCurveTo(.05*U,-.1*U,0,.38*U); c.stroke(); noGlow(c);
    c.restore();
  }

  /* 한치 (swordtip squid): translucent blue mantle, dense glowing speckles, large eyes, trailing arms */
  function drawSquid(c, w, h){
    const U = w*.5;
    c.save(); c.translate(w*.5, h*.46); c.rotate(.32);
    const mantle = () => { c.beginPath(); c.moveTo(0,-1.18*U);
      c.bezierCurveTo(.24*U,-1.02*U,.34*U,-.6*U,.3*U,-.05*U); c.quadraticCurveTo(.3*U,.18*U,.2*U,.24*U);
      c.lineTo(-.2*U,.24*U); c.quadraticCurveTo(-.3*U,.18*U,-.3*U,-.05*U); c.bezierCurveTo(-.34*U,-.6*U,-.24*U,-1.02*U,0,-1.18*U); c.closePath(); };
    const fins = () => { c.beginPath(); c.moveTo(0,-1.2*U); c.bezierCurveTo(.34*U,-1.02*U,.44*U,-.78*U,.24*U,-.6*U); c.lineTo(0,-.72*U);
      c.lineTo(-.24*U,-.6*U); c.bezierCurveTo(-.44*U,-.78*U,-.34*U,-1.02*U,0,-1.2*U); c.closePath(); };
    const head = () => { c.beginPath(); c.ellipse(0,.38*U,.27*U,.2*U,0,0,6.283); };
    const speckle = (path, n, seed, edgeBias) => { c.save(); path(); c.clip(); const r = rng(seed);
      for (let i=0;i<n;i++){ const x = (r()-.5)*1.1*U, y = -1.25*U + r()*1.9*U; const edge = Math.min(1, Math.abs(x)/(.32*U));
        if (r() > .35 + edge*edgeBias) continue; c.fillStyle = `rgba(225,240,255,${.45 + r()*.55})`; c.beginPath(); c.arc(x, y, .45 + r()*.75, 0, 6.283); c.fill(); } c.restore(); };
    /* arms: eight short, two longer tentacles, all tapering and curling */
    const arm = (sx, len, bend, width, seed) => { const pts = []; for (let k=0;k<=24;k++){ const t = k/24; pts.push([sx*U + Math.sin(t*2.6 + seed)*bend*U*t + sx*U*t*1.4, (.5 + t*len)*U]); }
      for (let k=0;k<pts.length-1;k++){ const t = k/24; c.strokeStyle = `rgba(110,170,255,${.55*(1-t*.7)})`; c.lineWidth = Math.max(.6, width*(1-t)); c.beginPath(); c.moveTo(pts[k][0],pts[k][1]); c.lineTo(pts[k+1][0],pts[k+1][1]); c.stroke(); }
      c.fillStyle = 'rgba(230,242,255,.75)'; for (let k=1;k<pts.length-2;k+=2){ c.beginPath(); c.arc(pts[k][0],pts[k][1],.5,0,6.283); c.fill(); } };
    glow(c,'rgba(70,140,255,.9)',10);
    [[-.16,.95,.12,5,1],[-.08,1.15,.08,5,2],[0,1.1,.1,5,3],[.08,1.1,.09,5,4],[.16,.95,.12,5,5],[-.11,1.7,.18,3,6],[.11,1.6,.2,3,7],[-.03,1.3,.1,4,8]].forEach(([sx,len,b,wd,s])=>arm(sx,len,b,wd,s));
    noGlow(c);
    c.save(); glow(c,'rgba(60,130,255,.95)',26);
    let g = c.createLinearGradient(0,-1.2*U,0,.3*U); g.addColorStop(0,'rgba(80,150,255,.72)'); g.addColorStop(.6,'rgba(40,100,240,.55)'); g.addColorStop(1,'rgba(60,130,255,.62)');
    c.fillStyle = 'rgba(60,130,255,.42)'; fins(); c.fill(); c.fillStyle = g; mantle(); c.fill();
    c.fillStyle = 'rgba(70,140,255,.6)'; head(); c.fill(); c.restore();
    c.save(); mantle(); c.clip(); const vg = c.createLinearGradient(-.3*U,0,.3*U,0); vg.addColorStop(0,'rgba(0,10,40,.25)'); vg.addColorStop(.45,'rgba(255,255,255,.12)'); vg.addColorStop(1,'rgba(0,10,40,.28)'); c.fillStyle = vg; c.fillRect(-U,-1.3*U,2*U,1.6*U); c.restore();
    speckle(fins, 220, 3, .9); speckle(mantle, 900, 5, .6); speckle(head, 160, 9, .5);
    glow(c,'rgba(110,180,255,.9)',8); c.strokeStyle = 'rgba(170,215,255,.75)'; c.lineWidth = .9; fins(); c.stroke(); mantle(); c.stroke(); noGlow(c);
    /* big reflective eyes */
    [-.21,.21].forEach(ex=>{ const gx = ex*U, gy = .36*U;
      c.save(); glow(c,'rgba(230,245,255,.95)',14); c.fillStyle = 'rgba(235,246,255,.95)'; c.beginPath(); c.ellipse(gx,gy,.11*U,.1*U,0,0,6.283); c.fill(); c.restore();
      c.fillStyle = '#04081c'; c.beginPath(); c.ellipse(gx + (ex<0?-.01:.01)*U, gy, .055*U, .068*U, 0, 0, 6.283); c.fill();
      c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(gx + .02*U, gy - .03*U, .015*U, 0, 6.283); c.fill(); });
    c.restore();
  }

  const ART = {
    manta:  (w) => html`<${Canv} w=${w} h=${Math.round(w*1.25)} k="eagle" draw=${drawEagleRay}/>`,
    turtle: (w) => html`<${Canv} w=${w} h=${Math.round(w*1.2)} k="turtleR" draw=${drawTurtleR}/>`,
    school: (w) => { const r = rng(31); return html`<div style=${{position:'relative',width:w+'px',height:(w*.5)+'px'}}>${Array.from({length:9}).map((_,i)=>html`<span key=${i} style=${{position:'absolute',left:(r()*w*.78)+'px',top:(r()*w*.34)+'px'}}>${fishArt('chromis')(Math.round(22+r()*12))}</span>`)}</div>`; },
    lion:   (w) => html`<${Canv} w=${w} h=${Math.round(w*.9)} k="lion2" draw=${drawLion}/>`,
    urchin: (w) => html`<${Canv} w=${w} h=${Math.round(w*.75)} k="urchin" draw=${drawUrchin}/>`,
    star:   (w) => html`<${Canv} w=${w} h=${w} k="star" draw=${drawStar}/>`,
    box:    (w) => html`<${Canv} w=${w} h=${Math.round(w*.72)} k="box" draw=${drawBox}/>`,
    blue:   fishArt('blue'),
    knob:   fishArt('knob'),
    barred: (w) => html`<${Canv} w=${w} h=${Math.round(w*.75)} k="knife" draw=${drawKnife}/>`,
    nudi:   (w) => html`<${Canv} w=${w} h=${Math.round(w*.72)} k="nudiR" draw=${drawNudiR}/>`,
    squid:  (w) => html`<${Canv} w=${w} h=${Math.round(w*1.6)} k="squid" draw=${drawSquid}/>`,
    horse:  (w) => html`<${Canv} w=${w} h=${Math.round(w*2)} k="horseR" draw=${drawHorseR}/>`,
    moon: (w) => html`<${RealJelly} w=${w} kind="moon"/>`,
    ghost: (w) => html`<${RealJelly} w=${w} kind="ghost"/>`,
  };

  /* ---------- realistic glowing renders (canvas): jellyfish, coral, shell ---------- */
  const rgbaC = (c,a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  function RealJelly({ w, kind='moon' }){
    const ref = useRef(null);
    useEffect(()=>{
      const cv = ref.current, ctx = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio||1);
      cv.width = w*dpr; cv.height = w*1.75*dpr; cv.style.width = w+'px'; cv.style.height = (w*1.75)+'px';
      const W = cv.width, H = cv.height, moon = kind === 'moon';
      const C = moon ? { core:[214,232,255], mid:[48,112,255], rim:[150,195,255], arm:[95,155,255] }
                     : { core:[255,226,240], mid:[205,80,150], rim:[255,175,212], arm:[255,140,195] };
      const seeds = Array.from({length:24}, ()=>Math.random()*6.283);
      const t0 = performance.now() - Math.random()*6000;
      let raf = 0, run = true;
      function frame(){
        const t = (performance.now()-t0)/1000, s = Math.sin(t*1.3);
        ctx.clearRect(0,0,W,H); ctx.globalCompositeOperation = 'lighter';
        const cx = W/2, top = H*.05, R = W*.38*(1 + .05*s), bh = W*.32*(1 - .08*s), rimY = top + bh;
        /* long, fine tentacles */
        const nt = moon ? 16 : 26, L = H*(moon ? .62 : .86);
        ctx.lineWidth = .7*dpr;
        for (let i=0; i<nt; i++){
          const x0 = cx - R*.94 + (2*R*.94)*i/(nt-1);
          const g = ctx.createLinearGradient(0, rimY, 0, rimY+L); g.addColorStop(0, rgbaC(C.rim,.38)); g.addColorStop(1, rgbaC(C.rim,0));
          ctx.strokeStyle = g; ctx.beginPath(); ctx.moveTo(x0, rimY);
          for (let y=0; y<=L; y+=5*dpr){ const k = y/L; ctx.lineTo(x0 + Math.sin(t*1.05 + seeds[i] + y*.013/dpr)*13*dpr*k + (x0-cx)*.22*k, rimY + y); }
          ctx.stroke();
        }
        /* ruffled oral arms */
        const AL = H*(moon ? .4 : .64);
        for (let a=0; a<4; a++){
          const ax0 = cx + (a-1.5)*R*.2;
          for (let j=0; j<54; j++){
            const k = j/53, y = rimY - bh*.12 + k*AL;
            const x = ax0 + Math.sin(t*1.15 + a*1.7 + k*4)*15*dpr*k + (ax0-cx)*k*.9;
            const wd = (moon ? 9 : 13)*dpr*(1 - k*.5), fr = Math.sin(j*1.9 + t*2 + a)*wd*.55, rot = Math.sin(j*.9 + a)*.7;
            ctx.fillStyle = rgbaC(C.arm, .05*(1 - k*.6));
            ctx.beginPath(); ctx.ellipse(x + fr*.3, y, wd + Math.abs(fr), wd*.42, rot, 0, 6.283); ctx.fill();
            ctx.strokeStyle = rgbaC(C.core, .08*(1 - k)); ctx.lineWidth = .7*dpr;
            ctx.beginPath(); ctx.ellipse(x + fr*.3, y, wd + Math.abs(fr), wd*.42, rot, .3, 2.8); ctx.stroke();
          }
        }
        /* bell: translucent dome with a scalloped rim */
        const bell = () => { ctx.beginPath(); ctx.moveTo(cx-R, rimY); ctx.bezierCurveTo(cx-R, top-bh*.2, cx+R, top-bh*.2, cx+R, rimY);
          for (let i=12; i>0; i--){ const x = cx - R + 2*R*i/12; ctx.quadraticCurveTo(x - R/12, rimY + 5*dpr*(1+.5*s), x - 2*R/12, rimY); } ctx.closePath(); };
        ctx.save(); ctx.shadowColor = rgbaC(C.mid,.5); ctx.shadowBlur = 12*dpr;
        const g = ctx.createRadialGradient(cx - R*.18, top + bh*.32, R*.04, cx, top + bh*.6, R*1.1);
        g.addColorStop(0, rgbaC(C.core,.34)); g.addColorStop(.45, rgbaC(C.mid,.2)); g.addColorStop(1, rgbaC(C.mid,.04));
        ctx.fillStyle = g; bell(); ctx.fill(); ctx.restore();
        ctx.strokeStyle = rgbaC(C.rim,.42); ctx.lineWidth = 1*dpr; bell(); ctx.stroke();
        ctx.fillStyle = rgbaC(C.core,.1); ctx.beginPath(); ctx.ellipse(cx, rimY - bh*.3, R*.64, bh*.55, 0, Math.PI, 0); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 1.5*dpr; ctx.beginPath(); ctx.ellipse(cx - R*.1, top + bh*.55, R*.62, bh*.5, -.12, Math.PI*1.12, Math.PI*1.55); ctx.stroke();
        for (let i=0; i<9; i++){ const x = cx - R*.8 + R*1.6*i/8; ctx.strokeStyle = rgbaC(C.rim,.12); ctx.lineWidth = .8*dpr; ctx.beginPath(); ctx.moveTo(cx + (x-cx)*.2, top + bh*.2); ctx.quadraticCurveTo(x, top + bh*.5, x*1 + (x-cx)*.1, rimY); ctx.stroke(); }
        if (moon){ /* four soft, horseshoe-shaped gonads seen through the bell */
          [[-.17,-.02,.5],[.17,-.02,-.5],[-.1,.12,1.1],[.1,.12,-1.1]].forEach(([dx,dy,rt])=>{
            const gx = cx + dx*R, gy = rimY - bh*.46 + dy*R, gg = ctx.createRadialGradient(gx, gy, 0, gx, gy, R*.14);
            gg.addColorStop(0,'rgba(215,200,255,0)'); gg.addColorStop(.6,'rgba(215,200,255,.22)'); gg.addColorStop(1,'rgba(215,200,255,0)');
            ctx.fillStyle = gg; ctx.beginPath(); ctx.ellipse(gx, gy, R*.14, R*.1, rt, 0, 6.283); ctx.fill(); }); }
        ctx.globalCompositeOperation = 'source-over';
        if (run && !REDUCE) raf = requestAnimationFrame(frame);
      }
      const io = new IntersectionObserver(([e])=>{ run = e.isIntersecting; cancelAnimationFrame(raf); if (run) frame(); }, { rootMargin:'120px' });
      io.observe(cv); frame();
      return ()=>{ io.disconnect(); cancelAnimationFrame(raf); };
    },[w, kind]);
    return html`<canvas ref=${ref} aria-hidden="true" style=${{display:'block'}}></canvas>`;
  }

  const CORAL = { blue:{ base:[44,80,196], light:[150,182,255], dot:[205,220,255] }, violet:{ base:[108,62,196], light:[200,172,255], dot:[232,218,255] }, pink:{ base:[176,66,128], light:[255,168,210], dot:[255,222,236] } };
  function RealCoral({ w=220, h=220, seed=3, pal='blue' }){
    const ref = useRef(null);
    useEffect(()=>{
      const P = CORAL[pal], S = Math.min(2, devicePixelRatio||1), pad = 28;
      const cv = ref.current, ctx = cv.getContext('2d');
      cv.width = (w + pad*2)*S; cv.height = (h + pad)*S; cv.style.width = (w + pad*2)+'px'; cv.style.height = (h + pad)+'px';
      const r = rng(seed), segs = [];
      const grow = (x,y,len,ang,th,d) => { if (!d || len < 5) return;
        const x2 = x + Math.cos(ang)*len, y2 = y + Math.sin(ang)*len; segs.push([x,y,x2,y2,th]);
        const n = r() < .55 ? 2 : 3; for (let i=0; i<n; i++) grow(x2, y2, len*(.6 + r()*.22), ang + (i-(n-1)/2)*(.42 + r()*.35) + (r()-.5)*.3, th*.8, d-1); };
      const ox = (pad + w/2)*S, oy = (h + pad*.4)*S;
      for (let k=0; k<3; k++) grow(ox + (k-1)*w*.1*S, oy, h*.27*S, -Math.PI/2 + (k-1)*.38, w*.08*S, 5);
      const draw = (col, sc, dx=0, dy=0) => { ctx.strokeStyle = col; ctx.lineCap = 'round';
        for (const [x1,y1,x2,y2,t] of segs){ ctx.lineWidth = t*sc; ctx.beginPath(); ctx.moveTo(x1+dx, y1+dy); ctx.lineTo(x2+dx, y2+dy); ctx.stroke(); } };
      ctx.save(); ctx.shadowColor = rgbaC(P.light,.75); ctx.shadowBlur = 26*S; draw(rgbaC(P.base,.96), 1); ctx.restore();
      draw(rgbaC(P.light,.32), .64, -1.6*S, -1.6*S);
      draw(rgbaC(P.light,.22), .3, -2.2*S, -2.6*S);
      /* polyp texture, only on the coral itself */
      const id = ctx.getImageData(0,0,cv.width,cv.height).data;
      for (let i=0; i<(w*h)/4.5; i++){
        const x = Math.random()*cv.width, y = Math.random()*cv.height;
        if (id[((y|0)*cv.width + (x|0))*4 + 3] < 210) continue;
        ctx.fillStyle = rgbaC(P.dot, .3 + Math.random()*.4); ctx.beginPath(); ctx.arc(x, y, (.6 + Math.random()*.9)*S, 0, 6.283); ctx.fill();
        ctx.fillStyle = rgbaC(P.base, .55); ctx.beginPath(); ctx.arc(x, y, .35*S, 0, 6.283); ctx.fill();
      }
    },[w, h, seed, pal]);
    return html`<canvas ref=${ref} aria-hidden="true" style=${{display:'block'}}></canvas>`;
  }

  function RealShell({ w=110 }){
    const ref = useRef(null);
    useEffect(()=>{
      const S = Math.min(2, devicePixelRatio||1), cv = ref.current, ctx = cv.getContext('2d');
      cv.width = cv.height = w*S; cv.style.width = cv.style.height = w+'px';
      const cx = w*S*.52, cy = w*S*.54, b = .17, TH = Math.PI*4.3, a = (w*S*.36)/Math.exp(b*TH), R = t => a*Math.exp(b*t);
      for (let t=TH; t>.15; t-=.045){
        const r1 = R(t), r0 = R(Math.max(0, t - 2*Math.PI)), k = t/TH;
        const g = ctx.createRadialGradient(cx, cy, r0, cx, cy, r1);
        g.addColorStop(0, `rgba(236,232,255,${.92})`); g.addColorStop(.55, `rgba(${(130+60*k)|0},${(160+50*k)|0},235,.9)`); g.addColorStop(1, 'rgba(240,246,255,.95)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r1, -t-.05, -t+.002); ctx.arc(cx, cy, r0, -t+.002, -t-.05, true); ctx.closePath(); ctx.fill();
        if (Math.abs((t*2.6) % 1) < .12){ ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = .9*S; ctx.beginPath(); ctx.moveTo(cx + Math.cos(-t)*r0, cy + Math.sin(-t)*r0); ctx.lineTo(cx + Math.cos(-t)*r1, cy + Math.sin(-t)*r1); ctx.stroke();
          if (t > TH - 2*Math.PI){ const sp = r1*.13; ctx.fillStyle = 'rgba(238,244,255,.92)'; ctx.beginPath();
            ctx.moveTo(cx + Math.cos(-t-.08)*r1, cy + Math.sin(-t-.08)*r1); ctx.lineTo(cx + Math.cos(-t)*(r1+sp), cy + Math.sin(-t)*(r1+sp)); ctx.lineTo(cx + Math.cos(-t+.08)*r1, cy + Math.sin(-t+.08)*r1); ctx.fill(); } }
      }
      /* growth rings and the opening */
      for (let t=TH-2*Math.PI; t>1; t-=2*Math.PI){ ctx.strokeStyle = 'rgba(150,140,200,.35)'; ctx.lineWidth = 1*S; ctx.beginPath(); for (let u=t; u<t+2*Math.PI; u+=.05){ const rr = R(u); u===t ? ctx.moveTo(cx+Math.cos(-u)*rr, cy+Math.sin(-u)*rr) : ctx.lineTo(cx+Math.cos(-u)*rr, cy+Math.sin(-u)*rr); } ctx.stroke(); }
      const ax = cx + Math.cos(-TH)*R(TH)*.8, ay = cy + Math.sin(-TH)*R(TH)*.8, ar = R(TH)*.3;
      const ag = ctx.createRadialGradient(ax, ay, 0, ax, ay, ar); ag.addColorStop(0, 'rgba(255,214,190,.95)'); ag.addColorStop(.7, 'rgba(230,200,230,.9)'); ag.addColorStop(1, 'rgba(250,250,255,.95)');
      ctx.fillStyle = ag; ctx.beginPath(); ctx.ellipse(ax, ay, ar, ar*.78, -TH, 0, 6.283); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.4*S; ctx.stroke();
    },[w]);
    return html`<canvas ref=${ref} aria-hidden="true" style=${{display:'block'}} class="shell-cv"></canvas>`;
  }

  /* ---------- S5 ---------- */
  function Explore({ onOpenLog }){
    const [tip, setTip] = useState(null);
    const [spot, setSpot] = useState(null);
    const scale = typeof window!=='undefined' && innerWidth < 760 ? .62 : innerWidth > 1200 ? 1.25 : 1;
    return html`
      <section class="s5" id="explore" aria-labelledby="s5h">
        <div class="wrap gutter">
          <div class="sec-head">
            <div><p class="eyebrow">−22 m · Explore</p><h2 id="s5h">EXPLORE</h2></div>
            <p>제주 바다에서 만날 수 있는 친구들이에요. 클릭하면 이름과 설명이 떠요.</p>
          </div>
        </div>
        <div class="reef" onClick=${e=>{ if(e.target===e.currentTarget) setSpot(null); }}>
          <img class="crosser" src=${ASSETS.puffin.snorkel} alt=""/>
          <div style=${{position:'absolute',left:0,right:0,bottom:0,height:'46%',pointerEvents:'none'}}>
            ${[[2,9,200,'blue'],[44,31,170,'pink'],[92,6,150,'violet']].map(([l,sd,h])=>html`<div key=${sd} style=${{position:'absolute',left:l+'%',bottom:0,opacity:.35}}><${Coral} w=${h*scale} h=${h*scale} seed=${sd} color="#020C2A" stroke=${7}/></div>`)}
            ${[[-1,7,205,'blue'],[20,13,145,'violet'],[56,21,170,'pink'],[80,9,212,'blue']].map(([l,sd,h,pal])=>html`<div key=${'rc'+sd} class="rcoral" style=${{position:'absolute',left:l+'%',bottom:'-8px'}}><${RealCoral} w=${Math.round(h*scale)} h=${Math.round(h*scale*.9)} seed=${sd} pal=${pal}/></div>`)}
          </div>
          ${CREATURES.map((c,i)=>html`
            <button key=${c.id} class=${'hot sw-'+c.swim} style=${{left:c.x+'%', top:c.y+'%', animationDelay:(-i*2.3)+'s'}} aria-describedby=${tip===c.id ? 'tip-'+c.id : undefined}
              onMouseEnter=${()=>setTip(c.id)} onMouseLeave=${()=>setTip(null)} onFocus=${()=>setTip(c.id)} onBlur=${()=>setTip(null)} onClick=${()=>setTip(t=>t===c.id?null:c.id)} aria-label=${c.name}>
              ${ART[c.art](Math.round(c.w*scale))}
            </button>`)}
          ${CREATURES.filter(c=>c.id===tip).map(c=>html`
            <div key=${'t'+c.id} id=${'tip-'+c.id} role="tooltip" class="tip"
              style=${{left:`clamp(12px, calc(${c.x}% + ${c.x>60?-140:20}px), calc(100% - 252px))`, top: c.y>55 ? `calc(${c.y}% - 140px)` : `calc(${c.y}% + ${Math.round(c.w*scale*((c.art==='moon'||c.art==='ghost')?1.6:c.art==='horse'?2.05:c.art==='squid'?1.6:c.art==='turtle'?1.25:c.art==='manta'?1.3:c.art==='nudi'?.76:c.art==='lion'?.9:c.art==='barred'?.75:c.art==='urchin'?.75:c.art==='star'?1:.6))+16}px)`}}>
              <i>${c.en}</i><b>${c.name}</b>${c.text}
            </div>`)}
          ${SPOTS.map(s=>html`
            <button key=${s.id} class="hot" style=${{left:s.x+'%', top:s.y+'%'}} onClick=${()=>setSpot(s.id)} aria-label=${s.name + ' 정보 보기'}>
              <svg width="56" height="56" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="26" fill="rgba(92,200,255,.12)" stroke="rgba(92,200,255,.7)" stroke-width="1.5"/><circle cx="30" cy="30" r="6" fill="#5CC8FF"/></svg>
              <span class="pulse"></span>
            </button>`)}
          ${SPOTS.filter(s=>s.id===spot).map(s=>html`
            <div key=${'p'+s.id} class="panel" role="region" aria-label=${s.name}>
              <span class="eyebrow">${s.eyebrow}</span>
              <h3>${s.name}</h3>
              <p>${s.text}</p>
              <div style=${{display:'flex',gap:'18px',flexWrap:'wrap'}}>
                ${s.log!==null && html`<button class="link-btn" onClick=${()=>onOpenLog(s.log)}>EP.01 다이빙 로그 보기</button>`}
                <button class="link-btn" onClick=${()=>setSpot(null)}>닫기</button>
              </div>
            </div>`)}
        </div>
      </section>`;
  }

  /* ---------- S6 ---------- */
  /* constellation puffin: the snorkel puffin re-drawn as points of light */
  function ParticlePuffin(){
    const ref = useRef(null);
    useEffect(()=>{
      const cv = ref.current, ctx = cv.getContext('2d');
      let W=0, H=0, dpr=1, pts=[], S=0, Sh=0, assemble = REDUCE ? 1 : 0, swim = 0, running = false, raf = 0, t0 = performance.now();
      const resize = () => { dpr = Math.min(2, devicePixelRatio||1); const r = cv.getBoundingClientRect(); W = cv.width = Math.max(1, r.width*dpr); H = cv.height = Math.max(1, r.height*dpr); };
      const img = new Image();
      img.onload = () => {
        S = innerWidth < 760 ? 150 : 230; Sh = Math.round(S*img.height/img.width);
        const oc = document.createElement('canvas'); oc.width = S; oc.height = Sh;
        const o = oc.getContext('2d'); o.drawImage(img, 0, 0, S, Sh);
        let d; try { d = o.getImageData(0,0,S,Sh).data; } catch(e){ return; }
        const step = innerWidth < 760 ? 3 : 2;
        for (let y=0; y<Sh; y+=step) for (let x=0; x<S; x+=step){
          const i = (y*S + x)*4; if (d[i+3] < 140) continue;
          const r = d[i], g = d[i+1], b = d[i+2];
          const warm = r > 200 && g < 175 && b < 130;
          pts.push({ tx:x - S/2, ty:y - Sh/2, sx:(Math.random()-.5)*2.2, sy:(Math.random()-.5)*2.2, ph:Math.random()*6.283, z:.6+Math.random()*.9,
            col: warm ? 'rgba(255,196,150,' : 'rgba(' + ((r*.25+205*.75)|0) + ',' + ((g*.25+214*.75)|0) + ',' + ((b*.25+255*.75)|0) + ',' });
        }
        resize(); draw();
      };
      img.src = ASSETS.puffin.snorkel;
      function draw(){
        if (!pts.length) return;
        const t = (performance.now() - t0)/1000;
        ctx.clearRect(0,0,W,H);
        { const hr = S*Math.min(W*.5, (innerWidth<760?260:440)*dpr)/S*.6, hx = W*.5 + swim*W*.8, hy = Math.min(H*.2, (innerWidth<760?170:260)*dpr);
          const hg = ctx.createRadialGradient(hx,hy,0,hx,hy,hr); hg.addColorStop(0,'rgba(150,160,255,.16)'); hg.addColorStop(1,'rgba(150,160,255,0)'); ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(hx,hy,hr,0,6.283); ctx.fill(); }
        ctx.globalCompositeOperation = 'lighter';
        const scale = Math.min(W*.5, (innerWidth<760?260:440)*dpr) / S;
        const cx = W*.5 + swim*W*.8, cy = Math.min(H*.2, (innerWidth<760?170:260)*dpr) + Math.sin(t*.6)*10*dpr;
        const e = assemble<.5 ? 4*assemble**3 : 1 - (-2*assemble+2)**3/2;
        for (const p of pts){
          const jx = Math.sin(t*1.1 + p.ph)*1.6*dpr, jy = Math.cos(t*.9 + p.ph)*1.6*dpr;
          const x = lerp(W*.5 + p.sx*W*.5, cx + p.tx*scale, e) + jx;
          const y = lerp(H*.25 + p.sy*H*.45, cy + p.ty*scale, e) + jy;
          const tw = .35 + .35*Math.sin(t*2 + p.ph*3);
          const a = (.34 + tw*.56) * (.4 + .6*e);
          const sz = p.z*dpr*1.55;
          ctx.fillStyle = p.col + a.toFixed(3) + ')'; ctx.fillRect(x, y, sz, sz);
          if (p.z > 1.25){ ctx.fillStyle = p.col + (a*.22).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(x, y, sz*2.6, 0, 6.283); ctx.fill(); }
        }
        ctx.globalCompositeOperation = 'source-over';
        if (running && !REDUCE) raf = requestAnimationFrame(draw);
      }
      const io = new IntersectionObserver(([en])=>{ running = en.isIntersecting; cancelAnimationFrame(raf); if (running) draw(); }, { rootMargin:'200px' });
      io.observe(cv);
      addEventListener('resize', resize);
      let st = [];
      if (window.ScrollTrigger && !REDUCE){
        const sec = cv.parentElement;
        st.push(ScrollTrigger.create({ trigger:sec, start:'top bottom', end:'top 10%', scrub:true, onUpdate:s=>{ assemble = s.progress; } }));
        st.push(ScrollTrigger.create({ trigger:sec, start:'center 40%', end:'bottom bottom', scrub:true, onUpdate:s=>{ swim = s.progress; } }));
      }
      return ()=>{ io.disconnect(); cancelAnimationFrame(raf); removeEventListener('resize', resize); st.forEach(x=>x.kill()); };
    },[]);
    return html`<canvas class="pcanvas" ref=${ref} aria-hidden="true"></canvas>`;
  }

  function DiveIn({ exitRef, bubRef }){
    return html`
      <section class="s6 gutter" id="divein" aria-labelledby="s6h">
        <div ref=${bubRef} aria-hidden="true" style=${{position:'absolute',inset:0,pointerEvents:'none'}}></div>
        <div style=${{position:'relative'}}>
          <p class="eyebrow" data-reveal>−40 m · Dive in</p>
          <img class="logo" src=${ASSETS.logo} alt="Dive Logout 로고" data-reveal/>
          <h2 id="s6h" class="slogan" data-reveal><span>LOG OUT.</span><span class="in">DIVE IN.</span></h2>
          <a class="btn" href=${YOUTUBE_CHANNEL} target="_blank" rel="noopener" style=${{textDecoration:'none'}} data-reveal>Continue diving on YouTube
            <svg width="22" height="12" viewBox="0 0 22 12" aria-hidden="true"><path d="M0 6h20M15 1l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.2"/></svg></a>
          <footer><span>DIVE LOGOUT</span><span>N 33°13′ · E 126°34′</span><span>@divelogout</span></footer>
        </div>
      </section>`;
  }

  /* ---------- gauge ---------- */
  function Gauge({ refs }){
    const ticks = Array.from({length:21}, (_,i)=>i*2);
    return html`
      <aside class="gauge" aria-label="수심계 (사이트 탐색용 표시)">
        <div class="track"></div>
        ${ticks.map(d=>html`<div key=${d} class=${'tick' + (d%10===0?' major':'')} style=${{top:(d/40*100)+'%'}}>${d%10===0 && html`<span>${d===0?'0 m':d}</span>`}</div>`)}
        <span class="mark" ref=${refs.mark} style=${{top:'0%'}}></span>
        <div class="read" ref=${refs.read} style=${{top:'0%'}}>
          <div class="val"><span ref=${refs.depth}>0.0</span></div>
          <div class="lbl">METRES</div>
          <div class="zone" ref=${refs.zone}>SURFACE</div>
          <div class="meta2">
            <div>DIVE TIME<b ref=${refs.time}>00:00</b></div>
            <div class="t2">TEMP<b><span ref=${refs.temp}>24</span>°C</b></div>
          </div>
        </div>
      </aside>`;
  }

  function TopBar({ go }){
    const items = [['descend','Descend'],['explore','Species'],['silence','Breath'],['divelog','Dive log']];
    return html`
      <header class="topbar">
        <span class="coord">N 33°13′ · E 126°34′<b>Munseom, Jeju</b></span>
        <nav aria-label="섹션 이동">${items.map(([id,l])=>html`<button key=${id} data-nav=${id} onClick=${()=>go(id)}>${l}</button>`)}</nav>
      </header>
      <div class="rail" aria-hidden="true"><span>DIVE LOGOUT</span></div>`;
  }

  /* ---------- ocean colour by depth ---------- */
  const STOPS = [[0,[16,62,140]],[.15,[10,46,112]],[.35,[4,33,84]],[.6,[2,22,58]],[.82,[1,14,38]],[1,[0,10,30]]];
  function colAt(p){ p=clamp(p); for(let i=1;i<STOPS.length;i++){ if(p<=STOPS[i][0]){ const [a,ca]=STOPS[i-1],[b,cb]=STOPS[i]; const t=(p-a)/(b-a); return `rgb(${ca.map((v,k)=>Math.round(lerp(v,cb[k],t))).join(',')})`; } } return 'rgb(0,10,30)'; }

  /* ---------- bubbles canvas ---------- */
  function startBubbles(getDepth){
    const cv = document.getElementById('bubbles'); const ctx = cv.getContext('2d'); let W,H,dpr;
    const resize=()=>{ dpr=Math.min(2,devicePixelRatio||1); W=cv.width=innerWidth*dpr; H=cv.height=innerHeight*dpr; cv.style.width=innerWidth+'px'; cv.style.height=innerHeight+'px'; };
    resize(); addEventListener('resize', resize);
    const N = innerWidth<760 ? 26 : 48;
    const mk = (y)=>({ x:Math.random()*W, y: y ?? H+Math.random()*H, r:(1+Math.random()*3.2)*dpr, v:(.25+Math.random()*.55)*dpr, w:Math.random()*Math.PI*2, ws:.01+Math.random()*.02, snow: Math.random()<.35 });
    const ps = Array.from({length:N},()=>mk(Math.random()*H));
    const bk = Array.from({length:7},()=>({ x:Math.random()*W, y:Math.random()*H, r:(40+Math.random()*90)*dpr, v:(.05+Math.random()*.12)*dpr, w:Math.random()*6 }));
    function frame(){
      const dp = getDepth();
      ctx.clearRect(0,0,W,H);
      for (const k of bk){ k.y -= k.v; k.x += Math.sin((k.w+=.003))*.2*dpr; if (k.y < -k.r) { k.y = H + k.r; k.x = Math.random()*W; }
        const gr = ctx.createRadialGradient(k.x,k.y,0,k.x,k.y,k.r); gr.addColorStop(0,'rgba(156,203,255,.10)'); gr.addColorStop(1,'rgba(156,203,255,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(k.x,k.y,k.r,0,7); ctx.fill(); }
      for (const b of ps){
        b.w += b.ws; b.y -= b.snow ? b.v*.25 : b.v*(1-dp*.45); b.x += Math.sin(b.w)*.35*dpr;
        if (b.y < -10) Object.assign(b, mk());
        if (b.snow){ ctx.fillStyle = `rgba(210,216,255,${.22+.3*dp})`; ctx.beginPath(); ctx.arc(b.x,b.y,b.r*.4,0,7); ctx.fill(); }
        else { ctx.strokeStyle='rgba(225,228,255,.32)'; ctx.lineWidth=.8*dpr; ctx.beginPath(); ctx.arc(b.x,b.y,b.r,0,7); ctx.stroke(); }
      }
      if (!REDUCE) requestAnimationFrame(frame);
    }
    frame();
  }

  /* ---------- App ---------- */
  function App(){
    const [dived, setDived] = useState(false);
    const [modal, setModal] = useState(null);
    const puffinRef = useRef(null), stageRef = useRef(null), guideRef = useRef(null), exitRef = useRef(null), bubRef = useRef(null);
    const g = { depth:useRef(null), mark:useRef(null), read:useRef(null), time:useRef(null), temp:useRef(null), zone:useRef(null) };
    const lenisRef = useRef(null); const diveStart = useRef(null); const depthP = useRef(0); const busy = useRef(false);

    /* smooth scroll + scroll-driven state */
    useEffect(()=>{
      let lenis = null;
      if (window.Lenis && !REDUCE){
        lenis = new Lenis({ lerp:.085, smoothWheel:true });
        lenisRef.current = lenis;
        if (window.ScrollTrigger) lenis.on('scroll', ScrollTrigger.update);
        if (window.gsap){ gsap.ticker.add(t=>lenis.raf(t*1000)); gsap.ticker.lagSmoothing(0); }
        else { const raf=t=>{ lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
      }
      const ocean = document.getElementById('ocean'); const rays = document.getElementById('rays');
      const ids = ['descend','explore','silence','divelog','divein'];
      const anchors = [0,22,30,34,40];
      const zones = ['DESCEND','EXPLORE','SILENCE','DIVE LOG','DIVE IN'];
      const update = () => {
        const y = scrollY, vh = innerHeight;
        const tops = ids.map(id=>{ const el=document.getElementById(id); return el ? el.getBoundingClientRect().top + y : 0; });
        const docEnd = document.documentElement.scrollHeight - vh;
        const pos = y + vh*.5;
        let depth = 0, zone = 'SURFACE';
        if (pos >= tops[0]){
          for (let i=0;i<ids.length;i++){
            const a = tops[i], b = i<ids.length-1 ? tops[i+1] : docEnd + vh*.5;
            if (pos >= a){ zone = zones[i]; const t = clamp((pos-a)/(b-a)); depth = i<ids.length-1 ? lerp(anchors[i], anchors[i+1], t) : lerp(anchors[i], anchors[i]+2, t); }
          }
        }
        const p = clamp(depth/40); depthP.current = p;
        if (g.depth.current) g.depth.current.textContent = depth.toFixed(1);
        if (g.mark.current) g.mark.current.style.top = (p*100)+'%';
        if (g.read.current) g.read.current.style.top = (p*100)+'%';
        const navOn = pos < tops[0] ? '' : ids[tops.reduce((k,tp,i)=> pos>=tp ? i : k, 0)];
        document.querySelectorAll('[data-nav]').forEach(el=>el.classList.toggle('on', el.dataset.nav===navOn));
        if (g.temp.current) g.temp.current.textContent = Math.round(lerp(24,16,p));
        if (g.zone.current) g.zone.current.textContent = y < tops[0]-vh*.5 ? 'LOG OUT' : zone;
        ocean.style.background = `linear-gradient(180deg, ${colAt(p)} 0%, ${colAt(p+.2)} 100%)`;
        rays.style.opacity = String(clamp(1-p*1.8));
        if (y > tops[0] - vh*.6 && !diveStart.current){ diveStart.current = Date.now(); }
        /* guide puffin: visible through descend + dive log */
        const gd = guideRef.current;
        if (gd){
          const vis = pos > tops[0] + vh*.15 && pos < tops[1] - vh*.1;
          gd.style.opacity = vis ? '1' : '0';
          const k = (y - tops[0]) / vh;
          const x = Math.sin(k*1.4)*Math.min(innerWidth*.02, 18);
          const yy = vh*.42 + Math.sin(k*2.1)*vh*.06;
          gd.style.transform = `translate(${x}px, ${yy}px) rotate(${Math.cos(k*1.4)*8}deg)`;
        }
      };
      update();
      addEventListener('scroll', update, { passive:true }); addEventListener('resize', update);
      const tick = setInterval(()=>{ if (!g.time.current) return; if (!diveStart.current){ g.time.current.textContent='00:00'; return; } const s=Math.floor((Date.now()-diveStart.current)/1000); g.time.current.textContent = String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0'); }, 1000);
      startBubbles(()=>depthP.current);

      /* GSAP: parallax + reveals + exit */
      let ctx;
      if (window.gsap && window.ScrollTrigger && !REDUCE){
        ctx = gsap.context(()=>{
          document.querySelectorAll('.s2 .layer').forEach(el=>{
            const sp = parseFloat(el.dataset.speed||0);
            gsap.to(el, { y: ()=> sp * innerHeight * 1.2, ease:'none', scrollTrigger:{ trigger:'#descend', start:'top bottom', end:'bottom top', scrub:true } });
          });
          gsap.utils.toArray('.meet-item').forEach(el=>{
            const dir = parseFloat(el.dataset.swim || 1);
            gsap.fromTo(el, { x: dir * Math.min(innerWidth*.35, 360), opacity:0 }, { x:0, opacity:1, ease:'none', scrollTrigger:{ trigger:el, start:'top 98%', end:'top 62%', scrub:1.2 } });
          });
          gsap.utils.toArray('[data-reveal]').forEach(el=>{
            gsap.from(el, { y:40, autoAlpha:0, duration:1.4, ease:'power2.out', scrollTrigger:{ trigger:el, start:'top 88%', toggleActions:'play none none reverse' } });
          });
          ScrollTrigger.create({ trigger:'#divein', start:'top 60%', onEnter: burst, onEnterBack: burst });
        });
        addEventListener('load', ()=>ScrollTrigger.refresh());
        setTimeout(()=>ScrollTrigger.refresh(), 600);
      }
      function burst(){
        const host = bubRef.current; if (!host || !window.gsap) return;
        for (let i=0;i<18;i++){
          const b = document.createElement('span'); b.className='bub'; const s = 6+Math.random()*18;
          Object.assign(b.style, { width:s+'px', height:s+'px', left:(10+Math.random()*80)+'%' });
          host.appendChild(b);
          gsap.to(b, { y: -(innerHeight*(.6+Math.random()*.6)), x:(Math.random()-.5)*60, opacity:0, duration:4+Math.random()*4, delay:Math.random()*1.5, ease:'sine.out', onComplete:()=>b.remove() });
        }
      }
      return ()=>{ removeEventListener('scroll', update); clearInterval(tick); ctx && ctx.revert(); lenis && lenis.destroy(); };
    },[]);

    const scrollToId = (id, immediate) => {
      const el = document.getElementById(id); if (!el) return;
      if (lenisRef.current) lenisRef.current.scrollTo(el, { immediate: !!immediate, duration: 2.2 });
      else el.scrollIntoView({ behavior: immediate||REDUCE ? 'auto' : 'smooth' });
    };

    const onStart = () => {
      if (busy.current) return;
      if (dived){ scrollToId('descend'); return; }
      if (REDUCE || !window.gsap){ setDived(true); diveStart.current = Date.now(); scrollToId('descend', true); return; }
      busy.current = true;
      const flood = document.getElementById('flood');
      /* scroll down slowly: the manta beats its wings and swims ahead into the next section */
      setDived(true); diveStart.current = Date.now();
      const el = document.getElementById('descend');
      if (lenisRef.current) lenisRef.current.scrollTo(el, { duration: 3.2, easing: t => t<.5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2, onComplete:()=>{ busy.current=false; } });
      else { el.scrollIntoView({ behavior:'smooth' }); busy.current = false; }
    };

    return html`
      <${React.Fragment}>
        <main>
          <${Hero} dived=${dived} onStart=${onStart} stageRef=${stageRef}/>
          <${Descend}/>
          <${Explore} onOpenLog=${setModal}/>
          <${Silence}/>
          <${DiveLog} onOpen=${setModal}/>
          <${DiveIn} exitRef=${exitRef} bubRef=${bubRef}/>
        </main>
        <${Defs}/>
        <img class="guide" ref=${guideRef} src=${ASSETS.puffin.normal} alt=""/>
        <${TopBar} go=${(id)=>scrollToId(id)}/>
        <${Gauge} refs=${g}/>
        ${modal!==null && html`<${LogModal} i=${modal} onClose=${()=>setModal(null)}/>`}
      </${React.Fragment}>`;
  }

  const style = document.createElement('style');
  style.textContent = '@keyframes pop{from{opacity:0;transform:translateY(16px) scale(.9)}}';
  document.head.appendChild(style);
  ReactDOM.createRoot(document.getElementById('root')).render(html`<${App}/>`);
})();
