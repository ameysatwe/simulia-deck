/* Poll: local, in-memory votes */
(function(){
const $=id=>document.getElementById(id);
const O=DECK.pollOptions;


const V=O.map(()=>0);
const pp=()=>{const t=V.reduce((a,b)=>a+b,0)||1;
 $("poll").innerHTML=O.map((o,i)=>`<button class="opt" data-i="${i}"><div class="bar"><div class="fill" style="width:${V[i]/t*100}%"></div><span>${o}</span></div><b>${V[i]}</b></button>`).join("");};
$("poll").addEventListener("click",e=>{const b=e.target.closest(".opt");if(b){V[+b.dataset.i]++;pp();}});
$("pr0").addEventListener("click",()=>{V.fill(0);pp();});
pp();

})();
