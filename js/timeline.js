/* Career map: clickable role bars with a detail panel */
(function(){
const $=id=>document.getElementById(id);
const roles=DECK.roles;


const y0=2020.75,y1=2027.1,pct=y=>(y-y0)/(y1-y0)*100;
const tl=$("tl");
tl.insertAdjacentHTML("beforeend",[2021,2022,2023,2024,2025,2026,2027].filter(y=>y>=y0).map(y=>`<span class="yr" style="left:${pct(y)}%">${y}</span>`).join("")+
 roles.map((r,i)=>{const l=Math.max(0,pct(r.s)),w=pct(r.e)-Math.max(pct(r.s),0);return`<button class="pick" data-i="${i}" aria-pressed="false" style="left:${l}%;width:calc(${w}% - 4px);top:${r.row?0:58}px;background:${r.c}">${r.n}</button>`}).join(""));
const show=i=>{const r=roles[i];
 tl.querySelectorAll(".pick").forEach(b=>b.setAttribute("aria-pressed",b.dataset.i==i));
 $("det").innerHTML=`<div><h3>${r.t}</h3><div class="meta">${r.n} · ${r.l}<br>${r.d}</div><div class="stack">${r.k.map(x=>`<span>${x}</span>`).join("")}</div></div><ul>${r.b.map(x=>`<li>${x}</li>`).join("")}</ul>`;};
tl.addEventListener("click",e=>{const b=e.target.closest(".pick");if(b)show(+b.dataset.i)});
show(1);

})();
