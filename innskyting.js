/* Innskyting av rødpunkt på pistol. Brukes av index.html via window.Innskyting(ctx). */
window.Innskyting=function(ctx){
"use strict";
const {state,esc,today,fmtDate,targetsArr,groupStats,openSheet,save}=ctx;
const MOA=2.9089; // cm per MOA på 100 m
const mm=v=>v/10/MOA; // mm på 100 m -> MOA
/* [id, navn, MOA per klikk, merknad, enhet] */
const DOTS={
 "Holosun":[
  ["scs320","SCS 320 (SIG P320)",1.5,"Holosun oppgir 1,5 MOA. Noen butikker skriver 1 MOA."],
  ["scsmos","SCS MOS (Glock)",1],["scspdp","SCS PDP (Walther)",1],["scsvp9","SCS VP9 (H&K)",1],["scscarry","SCS Carry",1.5],
  ["407c","407C X2",1],["507c","507C X2",1],["507comp","507 Comp",1],
  ["407k","407K X2",1],["507k","507K X2",1,"Kildene spriker for denne (0,5 eller 1 MOA). Sjekk manualen."],
  ["508t","508T X2",1],["509t","509T X2",1],["eps","EPS",1.5],["epscarry","EPS Carry",1.5]],
 "Trijicon":[["rmr2","RMR Type 2",1],["rmrhd","RMR HD",1],["sro","SRO",1],["rcr","RCR",1]],
 "Aimpoint":[
  ["acrop1","ACRO P-1",mm(17),"17 mm per klikk på 100 m. Med klokka flytter treffet ned eller til venstre."],
  ["acrop2","ACRO P-2",mm(20),"20 mm per klikk på 100 m. Med klokka flytter treffet ned eller til venstre."],
  ["coa","COA",mm(30),"Ca. 30 mm per klikk på 100 m."]],
 "SIG Sauer":[["romeo1pro","Romeo1Pro",1],
  ["romeoxpro","Romeo-X Pro (åpen)",1.5,"Kildene spriker for denne (1 eller 1,5 MOA). Sjekk manualen."],
  ["romeoxenc","Romeo-X Enclosed Pro",1],["romeo3maxpro","Romeo3 Max Pro",1]],
 "Vortex":[["defccw","Defender-CCW",1],["defst","Defender-ST",1],["defxl","Defender-XL",1],["venom","Venom",1],["viper","Viper",1,"Løsne låseskruene før du justerer, og stram dem etterpå."]],
 "Andre":[["dpp","Leupold DeltaPoint Pro",1],["mps","Steiner MPS",1],["mps2","Steiner MPS 2.0",1],
  ["ff3","Burris FastFire 3",1,"Har ikke klikk, bare streker på skruen. Én strek er 1 MOA.","strek"]]
};
const GRAINS=[115,124,147,148];
const byId={};for(const [b,l] of Object.entries(DOTS))for(const [id,n,c,note,unit] of l)byId[id]={id,name:b==="Andre"?n:b+" "+n,click:Math.round(c*100)/100,note:note||"",unit:unit||"klikk"};
const no=(v,d)=>v.toLocaleString("nb-NO",{maximumFractionDigits:d});
const $=s=>document.querySelector("#sheet "+s);
const units=(n,u)=>n+" "+(u==="strek"&&n!==1?"streker":u);
const cmPerClick=(click,dist)=>click*MOA*dist/100;
/* up/right: hvor samlingen ligger fra siktepunktet i cm (opp og høyre er positivt) */
function calc(up,right,dist,click){
  const c=cmPerClick(click,dist);
  return{c,v:-Math.round(up/c)||0,h:-Math.round(right/c)||0};
}
const turns=(r,u)=>[r.v?units(Math.abs(r.v),u)+(r.v>0?" opp":" ned"):"",r.h?units(Math.abs(r.h),u)+(r.h>0?" til høyre":" til venstre"):""].filter(Boolean);
const where=(up,right)=>[up?no(Math.abs(up),1)+" cm "+(up>0?"høyt":"lavt"):"",right?no(Math.abs(right),1)+" cm til "+(right>0?"høyre":"venstre"):""].filter(Boolean).join(", ")||"midt i";
function offset(t){
  const st=groupStats(t);if(!st.cm||!st.aim||!st.center||st.n<3||st.off==null)return null;
  const k=st.offPx>0?st.off/st.offPx:0;
  return{up:(st.aim.y-st.center.y)*k,right:(st.center.x-st.aim.x)*k,n:st.n};
}
const usable=wid=>targetsArr().filter(t=>t.weaponId===wid&&+t.distance>0&&offset(t));

function card(w){
  const o=w.optic,z=(w.zeros||[]).slice(-3).reverse();
  let h=`<div class="row" style="justify-content:space-between"><strong>Rødpunkt</strong><button type="button" class="btn small" data-act="zero" data-id="${esc(w.id)}">${o?"Skyt inn":"Velg rødpunkt"}</button></div>`;
  if(!o)return h+`<p class="note">Velg siktet, så regner appen ut hvor mange klikk du skal skru.</p>`;
  h+=`<p class="note" style="color:var(--ink)">${esc(o.name)}, ${no(+o.click,2)} MOA per ${esc(o.unit)}</p>`;
  const f=(w.zeros||[]).filter(e=>e.done).pop();
  if(f)h+=`<p class="note" style="color:var(--ok);font-weight:600">Innskutt ${esc([no(+f.distance,1)+" m",f.ammo].filter(Boolean).join(", "))}</p>`;
  if(z.length)h+=`<ul class="mods">${z.map(e=>{const u=e.unit||o.unit,t=turns(e,u);return `<li><span class="at">${no(+e.distance,1)} m</span><span class="txt">Traff ${where(+e.up,+e.right)}. ${t.length?"Skrudde "+t.join(", "):"Ingen justering"}.<br><small>${esc([fmtDate(e.date),e.ammo,e.note].filter(Boolean).join(", "))}</small></span></li>`}).join("")}</ul>`;
  return h;
}

function read(){
  const n=s=>{const v=$(s).value;return v===""?null:+v};
  const v=n("#zV"),h=n("#zH");
  return{dist:n("#zD"),click:n("#zC"),any:v!=null||h!=null,up:(v||0)*+$("#zVd").value,right:(h||0)*+$("#zHd").value,unit:byId[$("#zO").value]?.unit||"klikk"};
}
function update(){
  const d=byId[$("#zO").value],r=read(),out=$("#zRes");
  $("#zNameRow").style.display=$("#zO").value==="egen"?"":"none";
  $("#zGRow").style.display=$("#zG").value==="x"?"":"none";
  $("#zNote").textContent=d?d.note:"";
  if(!(r.click>0)||!(r.dist>0)){out.innerHTML="<p>Velg rødpunkt og avstand for å se justeringen.</p>";return}
  const c=calc(r.up,r.right,r.dist,r.click),t=turns(c,r.unit);
  let h="";
  if(r.any)h=t.length?`<div class="nums" style="grid-template-columns:1fr 1fr">${t.map(x=>`<div><b>${esc(x)}</b></div>`).join("")}</div><p>Skru slik at treffpunktet flytter seg ${t.length>1?"disse veiene":"denne veien"}. Følg pilene på siktet. Skyt en ny samling etterpå.</p>`:"<p>Samlingen ligger nærmere enn et halvt klikk. Ingen justering trengs.</p>";
  else h="<p>Skyt minst tre skudd med støtte. Ta bilde av skiva, eller legg inn målene selv.</p>";
  out.innerHTML=h+`<p class="dim">${r.unit==="strek"?"Én strek":"Ett klikk"} flytter treffet ${no(c.c*10,1)} mm på ${no(r.dist,1)} m.</p>`;
}
function sheet(id){
  const w=state.weapons[id];if(!w)return;
  const o=w.optic||{},last=(w.zeros||[]).slice(-1)[0]||{},ts=usable(id);
  const dir=(i,a,b)=>`<select class="in-f" id="${i}" aria-label="Retning"><option value="1">${a}</option><option value="-1">${b}</option></select>`;
  openSheet("Innskyting",`
  <p class="note" style="margin:0 0 12px">${esc(w.name)}</p>
  <label class="f"><span>Rødpunkt</span><select class="in-f" id="zO"><option value="">Velg …</option>${Object.entries(DOTS).map(([b,l])=>`<optgroup label="${b}">${l.map(x=>`<option value="${x[0]}"${x[0]===o.id?" selected":""}>${esc(byId[x[0]].name)}</option>`).join("")}</optgroup>`).join("")}<option value="egen"${o.id==="egen"?" selected":""}>Annet sikte</option></select></label>
  <label class="f" id="zNameRow"><span>Navn på siktet</span><input class="in-f" id="zN" value="${esc(o.id==="egen"?o.name:"")}"></label>
  <div class="grid2">
    <label class="f"><span>MOA per klikk</span><input class="in-f" id="zC" type="number" inputmode="decimal" min="0.01" step="any" value="${esc(o.click||"")}"></label>
    <label class="f"><span>Avstand (m)</span><input class="in-f" id="zD" type="number" inputmode="decimal" min="1" step="any" value="${esc(last.distance||25)}"></label>
  </div>
  <p class="note" id="zNote" style="margin:-4px 0 12px"></p>
  <button type="button" class="btn primary" id="zPick" style="width:100%;margin-bottom:12px">Ta bilde av skiva</button>
  <input type="file" id="zFile" accept="image/*" hidden>
  <div id="zPhoto" style="margin-bottom:14px"></div>
  ${ts.length?`<label class="f"><span>Hent samling fra skive</span><select class="in-f" id="zT"><option value="">Legg inn selv</option>${ts.slice(0,20).map(t=>`<option value="${esc(t.id)}">${esc([fmtDate(state.sessions[t.sessionId]?.date),no(+t.distance,1)+" m",offset(t).n+" treff"].filter(Boolean).join(", "))}</option>`).join("")}</select></label>`:""}
  <div class="grid2">
    <label class="f"><span>Høyde (cm)</span><input class="in-f" id="zV" type="number" inputmode="decimal" min="0" step="any"></label>
    <label class="f"><span>Samlingen ligger</span>${dir("zVd","For høyt","For lavt")}</label>
    <label class="f"><span>Side (cm)</span><input class="in-f" id="zH" type="number" inputmode="decimal" min="0" step="any"></label>
    <label class="f"><span>Samlingen ligger</span>${dir("zHd","Til høyre","Til venstre")}</label>
  </div>
  <div class="res" id="zRes" aria-live="polite" style="margin:0 0 12px"></div>
  <div class="grid2">
    <label class="f"><span>Ammo, merke</span><input class="in-f" id="zA" value="${esc(last.brand??last.ammo??"")}" placeholder="f.eks. S&amp;B FMJ"></label>
    <label class="f"><span>Kulevekt</span><select class="in-f" id="zG"><option value="">Ikke valgt</option>${GRAINS.map(g=>`<option value="${g}"${g===+last.grain?" selected":""}>${g} grain</option>`).join("")}<option value="x"${last.grain&&!GRAINS.includes(+last.grain)?" selected":""}>Annen vekt</option></select></label>
  </div>
  <label class="f" id="zGRow"><span>Annen kulevekt (grain)</span><input class="in-f" id="zGx" type="number" inputmode="numeric" min="1" step="any" value="${last.grain&&!GRAINS.includes(+last.grain)?esc(last.grain):""}"></label>
  <label class="f"><span>Notat</span><input class="in-f" id="zM"></label>
  <label class="chk"><input type="checkbox" id="zF"> Ferdig innskutt på denne avstanden</label>
  ${last.date?`<button type="button" class="btn small" id="zUndo">Slett siste innskyting</button>`:""}`,async()=>{
    const r=read(),oid=$("#zO").value;
    if(!oid||!(r.click>0)){ctx.toast("Velg rødpunkt og MOA per klikk");return false}
    const name=oid==="egen"?($("#zN").value.trim()||"Eget sikte"):byId[oid].name,done=$("#zF").checked;
    if((r.any||done)&&!(r.dist>0)){ctx.toast("Fyll inn avstand");return false}
    const brand=$("#zA").value.trim(),grain=+($("#zG").value==="x"?$("#zGx").value:$("#zG").value)||0;
    const cur=JSON.parse(JSON.stringify(state.weapons[id]));
    cur.optic={id:oid,name,click:r.click,unit:r.unit};
    if(r.any||done){const c=calc(r.up,r.right,r.dist,r.click);
      cur.zeros=(cur.zeros||[]).concat({date:today(),distance:r.dist,up:Math.round(r.up*10)/10,right:Math.round(r.right*10)/10,v:c.v,h:c.h,click:r.click,unit:r.unit,optic:name,brand,grain,ammo:[brand,grain?no(grain,1)+" gr":""].filter(Boolean).join(" "),note:$("#zM").value.trim(),done}).slice(-50)}
    cur.updated=Date.now();delete cur.id;
    await save(id,cur);
  });
  $("#zO").addEventListener("change",()=>{const d=byId[$("#zO").value];$("#zC").value=d?d.click:""});
  $("#zT")?.addEventListener("change",e=>{
    const t=state.targets[e.target.value],f=t&&offset(t);if(!f)return;
    $("#zD").value=t.distance;fill(f);
  });
  $("#zPick").addEventListener("click",()=>$("#zFile").click());
  $("#zFile").addEventListener("change",e=>{const f=e.target.files[0];e.target.value="";if(f)photo(f)});
  /* To trykk, fordi confirm() er sperret når appen kjører i Claude */
  $("#zUndo")?.addEventListener("click",async e=>{
    const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Trykk igjen for å slette";return}
    const cur=JSON.parse(JSON.stringify(state.weapons[id]));cur.zeros=(cur.zeros||[]).slice(0,-1);cur.updated=Date.now();
    try{await save(id,cur);document.querySelector("#dlg").close();sheet(id);ctx.toast("Slettet")}catch(err){ctx.toast("Ble ikke slettet")}
  });
  const box=document.querySelector("#sheet .sb");box.addEventListener("input",update);box.addEventListener("change",update);update();
}
function fill(f){
  $("#zV").value=Math.abs(f.up).toFixed(1);$("#zVd").value=f.up<0?-1:1;
  $("#zH").value=Math.abs(f.right).toFixed(1);$("#zHd").value=f.right<0?-1:1;
}
/* Bilde av skiva: siktepunkt, målestokk, treff. Bildet brukes bare her og lagres ikke. */
const STEP={aim:"1. Trykk der du siktet.",scale:"2. Trykk på to punkter du vet avstanden mellom, for eksempel venstre og høyre kant av arket. Skriv avstanden under.",hits:"3. Trykk midt i hvert treff. Trykk på et merke for å fjerne det."};
function photo(file){
  const url=URL.createObjectURL(file),img=new Image(),host=$("#zPhoto");
  img.onerror=()=>{URL.revokeObjectURL(url);ctx.toast("Fikk ikke åpnet bildet")};
  img.onload=()=>{
    if(!host.isConnected){URL.revokeObjectURL(url);return}
    const t={w:img.naturalWidth,h:img.naturalHeight,aim:null,scale:{cm:0},hits:[]};let mode="aim";
    $("#zPick").textContent="Ta nytt bilde";$("#zPick").classList.remove("primary");
    host.innerHTML=`<div class="tools"><div class="seg">${[["aim","Siktepunkt"],["scale","Målestokk"],["hits","Treff"]].map(([m,l])=>`<button type="button" data-zm="${m}">${l}</button>`).join("")}</div><button type="button" class="btn small" id="zZoom">Zoom</button></div>
    <p class="hint-mode" id="zStep" style="color:var(--ink)" aria-live="polite"></p>
    <div class="stage" style="margin:8px 0"><div class="canvas"><img alt="Bilde av skiva" src="${url}"><svg id="zSvg" viewBox="0 0 ${t.w} ${t.h}" preserveAspectRatio="none"></svg></div></div>
    <label class="f"><span>Avstand mellom målepunktene (cm)</span><input class="in-f" id="zCm" type="number" inputmode="decimal" min="0" step="any" placeholder="A4-ark: 21 bredt, 29,7 høyt"></label>
    <p class="note" id="zMiss" style="margin-top:0"></p>
    <p class="note">Hold mobilen rett foran skiva, ikke på skrå, ellers blir målene feil.</p>`;
    const set=m=>{mode=m;host.querySelectorAll("[data-zm]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.zm===m)));$("#zStep").textContent=STEP[m]};
    const draw=()=>{
      const R=Math.max(t.w,t.h)*.012,sw=R*.3,X=p=>p.x*t.w,Y=p=>p.y*t.h,dot=(p,c)=>`<circle cx="${X(p)}" cy="${Y(p)}" r="${R}" fill="${c}" stroke="#fff" stroke-width="${sw}"/>`,q=t.scale;let g="";
      if(q.p1&&q.p2)g+=`<line x1="${X(q.p1)}" y1="${Y(q.p1)}" x2="${X(q.p2)}" y2="${Y(q.p2)}" stroke="#00b7ff" stroke-width="${sw*1.4}"/>`;
      if(q.p1)g+=dot(q.p1,"#00b7ff");if(q.p2)g+=dot(q.p2,"#00b7ff");
      if(t.aim){const x=X(t.aim),y=Y(t.aim);g+=`<path d="M${x-R*2.6} ${y}h${R*5.2}M${x} ${y-R*2.6}v${R*5.2}" stroke="#ff2d55" stroke-width="${sw*1.4}"/>`}
      t.hits.forEach(p=>g+=dot(p,"#ff6a13"));
      const c=t.hits.length>1&&groupStats(t).center;if(c)g+=`<path d="M${c.x-R*1.4} ${c.y-R*1.4}l${R*2.8} ${R*2.8}M${c.x-R*1.4} ${c.y+R*1.4}l${R*2.8} ${-R*2.8}" stroke="#ffd400" stroke-width="${sw*1.4}"/>`;
      $("#zSvg").innerHTML=g;
      const f=offset(t);if(f)fill(f);else for(const i of ["#zV","#zH"])$(i).value="";
      const miss=[t.aim?"":"siktepunkt",q.p1&&q.p2?"":"to målepunkter",q.cm>0?"":"avstanden mellom dem i cm",t.hits.length<3?"minst tre treff":""].filter(Boolean);
      $("#zMiss").textContent=miss.length?"Mangler: "+miss.join(", ")+".":"Klart. Se justeringen under.";
      update();
    };
    host.onclick=e=>{
      const m=e.target.closest("[data-zm]");if(m){set(m.dataset.zm);return}
      if(e.target.id==="zZoom"){const on=host.querySelector(".canvas").classList.toggle("zoom");e.target.textContent=on?"Vis hele":"Zoom";return}
      const v=e.target.closest("#zSvg");if(!v)return;
      const b=v.getBoundingClientRect(),p={x:(e.clientX-b.left)/b.width,y:(e.clientY-b.top)/b.height};
      if(mode==="aim"){t.aim=p;set(t.scale.p2?"hits":"scale")}
      else if(mode==="scale"){if(!t.scale.p1||t.scale.p2){t.scale.p1=p;t.scale.p2=null}else{t.scale.p2=p;set("hits");if(!(t.scale.cm>0))$("#zCm").focus()}}
      else{const i=t.hits.findIndex(h=>Math.hypot((h.x-p.x)*b.width,(h.y-p.y)*b.height)<9);if(i>=0)t.hits.splice(i,1);else t.hits.push(p)}
      draw();
    };
    $("#zCm").addEventListener("input",e=>{t.scale.cm=+e.target.value||0;draw()});
    set("aim");draw();
    document.querySelector("#dlg").addEventListener("close",()=>URL.revokeObjectURL(url),{once:true});
  };
  img.src=url;
}
/* Linje i skivevisningen */
function targetNote(t,wid,dist){
  const w=state.weapons[wid],o=w&&w.optic,f=offset(t);if(!o||!f||!(dist>0))return"";
  const x=turns(calc(f.up,f.right,dist,+o.click),o.unit);
  return `<p class="dim">${esc(o.name)} på ${no(dist,1)} m: ${x.length?"skru "+esc(x.join(", "))+" for å flytte samlingen til siktepunktet":"ingen justering trengs"}.</p>`;
}
return{card,sheet,targetNote};
};
