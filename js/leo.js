/* Leo v2: Euler-Bernoulli beam solver: SFD, BMD, deflected beam */
(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const MAT=DECK.materials;
  const N=100;
  const GF='Schibsted Grotesk,system-ui,sans-serif';
  const BLUE='#2558C9',GREEN='#059669';

  const FMT=(v,d=2)=>Number(v.toFixed(d)).toLocaleString(undefined,{minimumFractionDigits:0,maximumFractionDigits:d});
  const fmtForce=f=>f>=1000?`${FMT(f/1000,2)} kN`:`${FMT(f,0)} N`;
  const fmtDist=m=>m>=0.001?`${FMT(m*1000,2)} mm`:`${FMT(m*1e6,1)} μm`;

  /* ── presets ─────────────────────────────────────────────────────── */
  const PRESETS=[
    {l:'Steel cantilever · 500 N tip',  v:'steel cantilever, 1 m, 50×100 mm, 500 N tip load'},
    {l:'Alum. SS beam · 3 kN midspan',  v:'aluminum simply supported, 2 m, 40×80 mm, 3 kN midspan'},
    {l:'Steel SS beam · 2 kN/m UDL',    v:'steel simply supported, 3 m, 80×120 mm, 2 kN/m distributed'},
    {l:'Steel cantilever · 1 kN/m UDL', v:'steel cantilever, 1.5 m, 50×75 mm, 1 kN/m distributed'},
  ];
  $('pre').innerHTML=PRESETS.map((p,i)=>`<button data-i="${i}">${p.l}</button>`).join('');

  /* ── parser ──────────────────────────────────────────────────────── */
  function parse(text){
    const t=text.toLowerCase();
    const warn=[];

    let bw=0.05,ht=0.1;
    const sec=t.match(/(\d+(?:\.\d+)?)\s*[x×X]\s*(\d+(?:\.\d+)?)\s*mm/);
    if(sec){bw=+sec[1]/1e3;ht=+sec[2]/1e3;}
    else warn.push('section not found, assumed 50×100 mm');

    let L=1;
    const tNoSec=sec?t.replace(sec[0],' '):t;
    const lm=tNoSec.match(/(\d+(?:\.\d+)?)\s*(mm|cm|m)\b/);
    if(lm)L=+lm[1]*({mm:.001,cm:.01,m:1}[lm[2]]);
    else warn.push('length not found, assumed 1 m');

    let mat=Object.keys(MAT).find(k=>t.includes(k)||(k==='aluminum'&&t.includes('aluminium')));
    if(!mat){mat='steel';warn.push('material not found, assumed steel');}

    const sup=/simply|pinned|supported/.test(t)?'simply_supported':'cantilever';

    if(/distribut|udl|\bper\s*m\b|\/m\b|per meter|uniform/.test(t)){
      let w=1e3;
      const wm=t.match(/(\d+(?:\.\d+)?)\s*(kn|n)\/m/);
      if(wm)w=+wm[1]*(wm[2]==='kn'?1e3:1);
      else warn.push('UDL not found, assumed 1 kN/m');
      return{L,bw,ht,mat,sup,type:'udl',w,warn};
    }

    let P=500;
    const pm=t.match(/(\d+(?:\.\d+)?)\s*(kn|n)\b/);
    if(pm)P=+pm[1]*(pm[2]==='kn'?1e3:1);
    else warn.push('load not found, assumed 500 N');

    let a=sup==='cantilever'?L:L/2;
    const am=t.match(/at\s+(\d+(?:\.\d+)?)\s*(mm|cm|m)\b/);
    if(am)a=+am[1]*({mm:.001,cm:.01,m:1}[am[2]]);
    else if(/mid.?span|center|centre/.test(t))a=L/2;
    else if(sup==='cantilever'&&/tip|free\s*end/.test(t))a=L;

    return{L,bw,ht,mat,sup,type:'point',P,a,warn};
  }

  /* ── solver ──────────────────────────────────────────────────────── */
  function solve(p){
    const{L,bw,ht,mat,sup}=p;
    const E=MAT[mat].E,Y=MAT[mat].Y;
    const I=bw*ht**3/12,c=ht/2;
    const xs=Array.from({length:N},(_,i)=>i*L/(N-1));
    let V,M,d,RA,RB;

    if(p.type==='udl'){
      const w=p.w;
      if(sup==='cantilever'){
        RA=w*L;RB=0;
        V=xs.map(x=>w*(L-x));
        M=xs.map(x=>-w*(L-x)**2/2);
        d=xs.map(x=>w*x**2*(6*L**2-4*L*x+x**2)/(24*E*I));
      }else{
        RA=RB=w*L/2;
        V=xs.map(x=>w*(L/2-x));
        M=xs.map(x=>w*x*(L-x)/2);
        d=xs.map(x=>w*x*(L**3-2*L*x**2+x**3)/(24*E*I));
      }
    }else{
      const{P,a}=p,b=L-a,eps=L*1e-6;
      if(sup==='cantilever'){
        RA=P;RB=0;
        V=xs.map(x=>x<a-eps?P:0);
        M=xs.map(x=>x<=a+eps?-P*(a-x):0);
        d=xs.map(x=>x<=a?P*x**2*(3*a-x)/(6*E*I):P*a**2*(3*x-a)/(6*E*I));
      }else{
        RA=P*b/L;RB=P*a/L;
        V=xs.map(x=>x<a-eps?RA:RA-P);
        M=xs.map(x=>x<=a+eps?RA*x:RA*x-P*(x-a));
        d=xs.map(x=>x<=a
          ?P*b*x*(L**2-b**2-x**2)/(6*E*I*L)
          :P*a*(L-x)*(2*L*x-x**2-a**2)/(6*E*I*L));
      }
    }

    const Mmax=Math.max(...M.map(Math.abs));
    const dmax=Math.max(...d)||1e-9;
    const sig=Mmax*c/I;
    return{xs,V,M,d,RA,RB:RB||0,Mmax,dmax,sig,sf:Y/sig,ratio:dmax/L};
  }

  /* ── diagram line draw-in animation ─────────────────────────────── */
  function animateDiag(el,delay){
    const pl=el.querySelector('polyline');
    if(!pl)return;
    const len=pl.getTotalLength();
    pl.style.strokeDasharray=len+'px';
    pl.style.strokeDashoffset=len+'px';
    pl.style.transition='none';
    void pl.getBoundingClientRect();
    setTimeout(()=>{
      pl.style.transition=`stroke-dashoffset 520ms cubic-bezier(0.4,0,0.2,1)`;
      pl.style.strokeDashoffset='0';
    },delay);
  }

  /* ── beam diagram ────────────────────────────────────────────────── */
  function drawBeam(el,p,sol,ease=1){
    const W=el.clientWidth||960,H=el.clientHeight||170;
    const ml=54,mr=22,mt=38,mb=30;
    const x0=ml,x1=W-mr;
    const areaH=H-mt-mb;
    const bh=Math.min(20,areaH*0.22);
    const ymid=mt+areaH*0.44;
    const amp=Math.min(areaH*0.38,Math.max(18,8+sol.ratio*80000));
    const toX=x=>x0+(x/p.L)*(x1-x0);

    const dpts=sol.xs.map((x,i)=>[toX(x),ymid+sol.d[i]/sol.dmax*amp*ease]);
    const topPts=dpts.map(([px,py])=>`${px.toFixed(1)},${(py-bh/2).toFixed(1)}`).join(' ');
    const botPts=[...dpts].reverse().map(([px,py])=>`${px.toFixed(1)},${(py+bh/2).toFixed(1)}`).join(' ');

    let s=`<defs><pattern id="hb" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="var(--mute)" stroke-width="3"/></pattern></defs>`;

    if(p.sup==='cantilever'){
      const wy=ymid-bh/2-15,wh=bh+30;
      s+=`<rect x="${x0-16}" y="${wy}" width="16" height="${wh}" fill="url(#hb)"/>`;
      s+=`<rect x="${x0-16}" y="${wy}" width="16" height="${wh}" fill="none" stroke="var(--mute)" stroke-width="1.5"/>`;
      s+=`<line x1="${x0}" y1="${wy}" x2="${x0}" y2="${wy+wh}" stroke="currentColor" stroke-width="2.5"/>`;
    }else{
      const py=ymid+bh/2;
      s+=`<polygon points="${x0},${py} ${x0-10},${py+17} ${x0+10},${py+17}" fill="currentColor"/>`;
      s+=`<line x1="${x0-13}" y1="${py+18}" x2="${x0+13}" y2="${py+18}" stroke="currentColor" stroke-width="2"/>`;
      s+=`<polygon points="${x1},${py} ${x1-10},${py+14} ${x1+10},${py+14}" fill="none" stroke="currentColor" stroke-width="2"/>`;
      s+=`<circle cx="${x1}" cy="${py+21}" r="5" fill="none" stroke="currentColor" stroke-width="2"/>`;
      s+=`<line x1="${x1-13}" y1="${py+28}" x2="${x1+13}" y2="${py+28}" stroke="currentColor" stroke-width="2"/>`;
    }

    s+=`<line x1="${x0}" y1="${ymid}" x2="${x1}" y2="${ymid}" stroke="var(--mute)" stroke-dasharray="6 5" stroke-width="1.5"/>`;
    s+=`<polygon points="${topPts} ${botPts}" fill="#D3E4F8" stroke="${BLUE}" stroke-width="2"/>`;

    const arrBot=ymid-bh/2-2,arrTop=ymid-bh/2-30;
    if(p.type==='udl'){
      const lbl=p.w>=1000?`${FMT(p.w/1000,1)} kN/m`:`${FMT(p.w,0)} N/m`;
      s+=`<line x1="${x0}" y1="${arrTop+6}" x2="${x1}" y2="${arrTop+6}" stroke="${BLUE}" stroke-width="2"/>`;
      for(let i=0;i<=12;i++){
        const ax=x0+i*(x1-x0)/12;
        s+=`<line x1="${ax}" y1="${arrTop+6}" x2="${ax}" y2="${arrBot}" stroke="${BLUE}" stroke-width="1.5"/>`;
        s+=`<polygon points="${ax-4},${arrBot-7} ${ax+4},${arrBot-7} ${ax},${arrBot}" fill="${BLUE}"/>`;
      }
      s+=`<text x="${(x0+x1)/2}" y="${arrTop}" text-anchor="middle" font-size="13" fill="${BLUE}" font-weight="700" font-family="${GF}">${lbl}</text>`;
    }else{
      const ax=toX(p.a),lbl=fmtForce(p.P);
      s+=`<line x1="${ax}" y1="${arrTop}" x2="${ax}" y2="${arrBot}" stroke="${BLUE}" stroke-width="3"/>`;
      s+=`<polygon points="${ax-6},${arrBot-9} ${ax+6},${arrBot-9} ${ax},${arrBot}" fill="${BLUE}"/>`;
      s+=`<text x="${ax}" y="${arrTop-4}" text-anchor="middle" font-size="13" fill="${BLUE}" font-weight="700" font-family="${GF}">${lbl}</text>`;
    }

    const dly=H-mb+6;
    s+=`<line x1="${x0}" y1="${dly-5}" x2="${x0}" y2="${dly+5}" stroke="var(--mute)" stroke-width="1.5"/>`;
    s+=`<line x1="${x1}" y1="${dly-5}" x2="${x1}" y2="${dly+5}" stroke="var(--mute)" stroke-width="1.5"/>`;
    s+=`<line x1="${x0}" y1="${dly}" x2="${x1}" y2="${dly}" stroke="var(--mute)" stroke-width="1"/>`;
    const Llbl=p.L>=1?`L = ${FMT(p.L,2)} m`:`L = ${FMT(p.L*1000,0)} mm`;
    s+=`<text x="${(x0+x1)/2}" y="${dly+13}" text-anchor="middle" font-size="11" fill="var(--mute)" font-family="${GF}">${Llbl}</text>`;

    if(ease>=1){
      const imax=sol.d.reduce((best,v,i)=>v>sol.d[best]?i:best,0);
      const[dax,day]=dpts[imax];
      const daly=Math.min(day+bh/2+14,H-5);
      s+=`<text x="${dax.toFixed(1)}" y="${daly}" text-anchor="middle" font-size="11" fill="var(--em2)" font-family="${GF}">↓ ${fmtDist(sol.dmax)}</text>`;
      s+=`<text x="${x1-2}" y="${H-3}" text-anchor="end" font-size="9" fill="var(--mute)" font-style="italic" font-family="${GF}">(deflection exaggerated)</text>`;
    }

    el.setAttribute('viewBox',`0 0 ${W} ${H}`);
    el.innerHTML=s;
  }

  /* ── SFD / BMD ───────────────────────────────────────────────────── */
  function drawDiag(el,xs,vals,L,title,color,unitDiv,unitStr){
    const W=el.clientWidth||460,H=el.clientHeight||155;
    const ml=46,mr=8,mt=20,mb=26;
    const x0=ml,x1=W-mr,ybase=H-mb,ytop=mt;
    const yrng=ybase-ytop;

    const vmax=Math.max(...vals.map(Math.abs));
    if(vmax<1e-10){
      el.setAttribute('viewBox',`0 0 ${W} ${H}`);
      el.innerHTML=`<text x="${W/2}" y="${H/2+5}" text-anchor="middle" font-size="12" fill="var(--mute)" font-family="${GF}">0, no ${title}</text>`;
      return;
    }

    const hasNeg=vals.some(v=>v<-1e-9),hasPos=vals.some(v=>v>1e-9);
    const zy=hasNeg&&hasPos?(ybase+ytop)/2:hasPos?ybase-4:ytop+4;
    const scale=(hasNeg&&hasPos?yrng*0.44:yrng*0.82)/vmax;
    const toX=x=>x0+(x/L)*(x1-x0);
    const toY=v=>zy-v*scale;

    const pts=xs.map((x,i)=>`${toX(x).toFixed(1)},${toY(vals[i]).toFixed(1)}`);
    const posArr=xs.map((x,i)=>`${toX(x).toFixed(1)},${toY(Math.max(0,vals[i])).toFixed(1)}`);
    const negArr=xs.map((x,i)=>`${toX(x).toFixed(1)},${toY(Math.min(0,vals[i])).toFixed(1)}`);

    let s='';
    s+=`<polygon points="${x0},${zy} ${posArr.join(' ')} ${x1},${zy}" fill="${color}" opacity=".15"/>`;
    s+=`<polygon points="${x0},${zy} ${negArr.join(' ')} ${x1},${zy}" fill="#EF4444" opacity=".15"/>`;
    s+=`<line x1="${x0}" y1="${zy}" x2="${x1}" y2="${zy}" stroke="var(--mute)" stroke-width="1.5"/>`;
    s+=`<polyline points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="2.5"/>`;

    const posMax=Math.max(...vals),negMin=Math.min(...vals);
    if(hasPos){
      const iP=vals.reduce((b,v,i)=>v>vals[b]?i:b,0);
      const lx=Math.max(x0+20,Math.min(x1-20,toX(xs[iP])));
      const ly=Math.max(ytop+10,toY(posMax)-5);
      s+=`<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" font-size="11" fill="${color}" font-weight="700" font-family="${GF}">${FMT(posMax/unitDiv,Math.abs(posMax/unitDiv)>=10?1:2)}</text>`;
    }
    if(hasNeg){
      const iN=vals.reduce((b,v,i)=>v<vals[b]?i:b,0);
      const lx=Math.max(x0+20,Math.min(x1-20,toX(xs[iN])));
      const ly=Math.min(ybase-3,toY(negMin)+13);
      s+=`<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" font-size="11" fill="#EF4444" font-weight="700" font-family="${GF}">${FMT(negMin/unitDiv,Math.abs(negMin/unitDiv)>=10?1:2)}</text>`;
    }
    s+=`<text x="${x0-4}" y="${zy+4}" text-anchor="end" font-size="10" fill="var(--mute)" font-family="${GF}">0</text>`;
    s+=`<text x="${(x0+x1)/2}" y="${mt-5}" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor" font-family="${GF}">${title} (${unitStr})</text>`;
    s+=`<text x="${x0}" y="${ybase+15}" text-anchor="middle" font-size="10" fill="var(--mute)" font-family="${GF}">0</text>`;
    s+=`<text x="${x1}" y="${ybase+15}" text-anchor="end" font-size="10" fill="var(--mute)" font-family="${GF}">L</text>`;

    el.setAttribute('viewBox',`0 0 ${W} ${H}`);
    el.innerHTML=s;
  }

  /* ── results ─────────────────────────────────────────────────────── */
  function renderRes(p,sol){
    const rows=[];
    rows.push([fmtDist(sol.dmax),'max deflection']);
    rows.push([`${FMT(sol.sig/1e6,1)} MPa`,'max bending stress']);
    rows.push([(sol.sf>=100?'>100':FMT(sol.sf,1))+'×','yield safety factor']);
    if(p.sup==='cantilever'){
      rows.push([fmtForce(sol.RA),'fixed end reaction']);
      const Mfix=p.type==='udl'?p.w*p.L**2/2:p.P*p.a;
      rows.push([`${FMT(Mfix/1e3,2)} kN·m`,'fixed end moment']);
    }else{
      rows.push([fmtForce(sol.RA),'reaction at A']);
      rows.push([fmtForce(sol.RB),'reaction at B']);
    }
    return rows.map(([v,l])=>`<div><b>${v}</b><span>${l}</span></div>`).join('');
  }

  /* ── setup JSON ──────────────────────────────────────────────────── */
  function buildSetup(p){
    return{
      analysis:'static_linear',
      geometry:{type:'beam',span_m:+p.L.toFixed(4),section_mm:[+(p.bw*1e3).toFixed(1),+(p.ht*1e3).toFixed(1)]},
      material:{name:MAT[p.mat].n,E_GPa:MAT[p.mat].E/1e9,yield_MPa:MAT[p.mat].Y/1e6},
      support:p.sup==='cantilever'?{type:'cantilever',fixed:'x=0'}:{type:'simply_supported',pin:'x=0',roller:'x=L'},
      load:p.type==='udl'?{type:'uniform_distributed',w_kN_per_m:p.w/1e3}:{type:'point',P_kN:p.P/1e3,at_m:+p.a.toFixed(4)},
      ...(p.warn.length?{notes:p.warn}:{})
    };
  }

  /* ── run ─────────────────────────────────────────────────────────── */
  const beamEl=$('beam'),sfdEl=$('sfd'),bmdEl=$('bmd');

  function run(anim=false){
    const p=parse($('pr').value);
    const sol=solve(p);

    drawDiag(sfdEl,sol.xs,sol.V,p.L,'Shear Force',BLUE,1000,'kN');
    drawDiag(bmdEl,sol.xs,sol.M,p.L,'Bending Moment',GREEN,1000,'kN·m');
    $('res').innerHTML=renderRes(p,sol);
    $('setup').textContent=JSON.stringify(buildSetup(p),null,2);

    if(anim){
      animateDiag(sfdEl,180);
      animateDiag(bmdEl,320);
      const dur=580,t0=performance.now();
      requestAnimationFrame(function frame(now){
        const ease=1-Math.pow(1-Math.min(1,(now-t0)/dur),3);
        drawBeam(beamEl,p,sol,ease);
        if(ease<1)requestAnimationFrame(frame);
      });
    }else{
      drawBeam(beamEl,p,sol);
    }
  }

  window.runLeo=()=>run(false);
  $('run').addEventListener('click',()=>run(true));
  $('pr').addEventListener('keydown',e=>{if(e.key==='Enter')run(true);});
  $('pre').addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(b){$('pr').value=PRESETS[+b.dataset.i].v;run(true);}
  });
  $('tog').addEventListener('click',()=>{
    const s=$('setup'),show=s.style.display==='none';
    s.style.display=show?'block':'none';
    $('tog').textContent=show?'Hide JSON':'Show JSON';
  });
  new ResizeObserver(()=>run(false)).observe(beamEl);
})();
