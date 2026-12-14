/* Pipeline replay: retrieve, prompt, generate, validate */
(function(){
const $=id=>document.getElementById(id);
const R=DECK.requirements,S=DECK.pipelineSteps;



let ri=0,step=0;
$("steps").innerHTML=S.map(s=>`<div class="st">${s}</div>`).join("");
$("reqs").innerHTML=R.map((r,i)=>`<button class="req" data-i="${i}" aria-pressed="${i==0}"><b>${r.q}</b><br>${r.req}</button>`).join("");
const esc=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;");
const paint=()=>{const r=R[ri],o=$("out");
 $("steps").querySelectorAll(".st").forEach((d,i)=>d.classList.toggle("on",i<step));
 const parts=[];
 if(step==0)parts.push("Pick a requirement, then press Next step.");
 if(step>=1)parts.push(`<span class="k">// Azure AI Search: top matches for the requirement</span>\n${r.ctx.map(c=>"  • "+esc(c)).join("\n")}`);
 if(step>=2)parts.push(`<span class="k">// Prompt</span>\n  System: Write Gherkin scenarios. Use only facts from CONTEXT.\n          Cover the main path and one boundary or failure case.\n  CONTEXT: ${r.ctx.length} retrieved passages\n  INPUT: ${esc(r.req)}`);
 if(step>=3)parts.push(`<span class="k">// Azure OpenAI output</span>\n${r.g}`);
 if(step>=4)parts.push(`<span class="k">// Validate</span>\n  ✓ parses as Gherkin   ✓ every value traces to CONTEXT\n  → sent to engineer review, then into the CI pipeline`);
 o.innerHTML=parts.join("\n\n");o.scrollTop=o.scrollHeight;
 $("nx").textContent=step>=4?"Done":"Next step";};
$("reqs").addEventListener("click",e=>{const b=e.target.closest(".req");if(!b)return;ri=+b.dataset.i;step=0;
 $("reqs").querySelectorAll(".req").forEach(x=>x.setAttribute("aria-pressed",x===b));paint();});
$("nx").addEventListener("click",()=>{if(step<4)step++;paint();});
$("rs").addEventListener("click",()=>{step=0;paint();});
paint();

})();
