let CARS = [];

const SHAPES = {
  Sedan:{w:[80,244],r:18,body:"M20 92 L22 74 Q24 66 40 64 L92 60 L128 38 Q136 34 150 34 L210 34 Q224 34 234 42 L262 62 L292 68 Q302 70 302 80 L302 92 Z",win:["M100 60 L132 40 L176 40 L176 60 Z","M184 40 L210 40 Q220 40 228 46 L246 60 L184 60 Z"]},
  SUV:{w:[78,246],r:20,body:"M18 94 L18 62 Q18 52 30 50 L60 48 L84 26 Q88 22 98 22 L240 22 Q252 22 258 30 L276 50 L296 56 Q304 58 304 68 L304 94 Z",win:["M92 48 L108 30 L168 30 L168 48 Z","M176 30 L236 30 Q244 30 248 36 L258 48 L176 48 Z"]},
  Truck:{w:[70,250],r:20,body:"M16 94 L16 56 L150 56 L150 30 Q150 22 160 22 L214 22 Q224 22 230 30 L246 52 L292 58 Q304 60 304 72 L304 94 Z",win:["M160 30 L212 30 L232 52 L160 52 Z"]},
  Coupe:{w:[80,246],r:18,body:"M20 92 L22 76 Q24 68 40 66 L100 60 L140 40 Q148 36 160 36 L196 36 Q212 36 226 46 L256 64 L294 70 Q304 72 304 82 L304 92 Z",win:["M112 60 L144 42 L196 42 Q206 42 216 48 L236 60 Z"]},
  Hatchback:{w:[76,238],r:18,body:"M24 92 L24 58 Q26 46 40 44 L60 30 Q66 26 76 26 L170 26 Q182 26 192 34 L226 58 L284 66 Q296 68 296 80 L296 92 Z",win:["M66 44 L78 34 L124 34 L124 50 L62 50 Z","M132 34 L168 34 Q178 34 186 40 L206 50 L132 50 Z"]}
};

function carSVG(c){
  const s = SHAPES[c.body], gid = "g"+c.id;
  const wheels = s.w.map(x=>`<circle cx="${x}" cy="${s.r===20?96:94}" r="${s.r}" fill="#0b0b0b" stroke="#2c2828" stroke-width="3"/><circle cx="${x}" cy="${s.r===20?96:94}" r="${s.r*0.5}" fill="#8c8784"/><circle cx="${x}" cy="${s.r===20?96:94}" r="${s.r*0.18}" fill="#2a2626"/>`).join("");
  return `<svg viewBox="0 0 320 124" role="img" aria-label="${c.colorName} ${c.body.toLowerCase()} illustration">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient></defs>
    <ellipse cx="162" cy="${s.r===20?116:112}" rx="150" ry="7" fill="#000" opacity=".55"/>
    <path d="${s.body}" fill="${c.color}"/>
    <path d="${s.body}" fill="url(#${gid})"/>
    ${s.win.map(w=>`<path d="${w}" fill="#161a1f" opacity=".92"/>`).join("")}
    <rect x="${c.body==="Truck"?288:284}" y="${c.body==="SUV"||c.body==="Truck"?64:74}" width="14" height="5" rx="2" fill="#f4f2ef" opacity=".85"/>
    <rect x="${c.body==="Hatchback"?24:20}" y="${c.body==="SUV"||c.body==="Truck"?64:76}" width="8" height="6" rx="1" fill="#d3302f"/>
    ${wheels}
  </svg>`;
}

const photos = c => Array.isArray(c.photos) ? c.photos.filter(Boolean) : [];
const fmt = n => "$" + Math.round(n).toLocaleString("en-NZ");
const weekly = m => m*12/52;
const kms = n => n.toLocaleString("en-NZ") + " km";
function monthly(price, down=Math.round(price*0.1), apr=12.9, term=60){
  const P = Math.max(price-down,0), r = apr/100/12;
  return r===0 ? P/term : P*r/(1-Math.pow(1+r,-term));
}

// Saved cars (per-viewer convenience)
let saved = new Set();
try { saved = new Set(JSON.parse(localStorage.getItem("mj-saved")||"[]")); } catch(e){}
function persist(){ try{ localStorage.setItem("mj-saved", JSON.stringify([...saved])); }catch(e){} }
function toggleSave(id){ saved.has(id)?saved.delete(id):saved.add(id); persist(); render(); updateSaved(); }
function updateSaved(){ document.getElementById("savedCount").textContent = saved.size; }

// Filters
const $ = id => document.getElementById(id);
const bodies = ["All","Sedan","SUV","Truck","Coupe","Hatchback"];
let body = "All";
$("bodyChips").innerHTML = bodies.map(b=>`<button type="button" class="chip" data-body="${b}" aria-pressed="${b==="All"}">${b==="All"?"All styles":b}</button>`).join("");
$("bodyChips").addEventListener("click", e=>{
  const b = e.target.closest("[data-body]"); if(!b) return;
  body = b.dataset.body;
  document.querySelectorAll(".chip").forEach(x=>x.setAttribute("aria-pressed", x.dataset.body===body));
  render();
});
["q","fMake","fPrice","fMiles","fSort"].forEach(id=>$(id).addEventListener("input", render));

function render(){
  const q = $("q").value.trim().toLowerCase();
  const mk = $("fMake").value, mp = +$("fPrice").value || Infinity, mm = +$("fMiles").value || Infinity;
  let list = CARS.filter(c =>
    (body==="All"||c.body===body) && (!mk||c.make===mk) && c.price<=mp && c.km<=mm &&
    (!q || `${c.year} ${c.make} ${c.model} ${c.trim} ${c.id} ${c.colorName} ${c.body} ${c.engine} ${c.tag||""} ${c.origin}`.toLowerCase().includes(q)));
  const s = $("fSort").value;
  const sorters = {new:(a,b)=>a.added-b.added, priceAsc:(a,b)=>a.price-b.price, priceDesc:(a,b)=>b.price-a.price, km:(a,b)=>a.km-b.km, year:(a,b)=>b.year-a.year};
  list.sort(sorters[s]);
  const active = (body!=="All") + !!q + !!mk + (mp!==Infinity) + (mm!==Infinity);
  $("resultLine").textContent = `Showing ${list.length} of ${CARS.length} vehicles` + (active?` · ${active} filter${active>1?"s":""} on`:"");
  $("clearFilters").hidden = !active;
  $("grid").removeAttribute("aria-busy");
  $("grid").innerHTML = list.length ? list.map(c=>`
    <article class="card" data-id="${c.id}">
      <div class="stage">
        <span class="stock">#${c.id}</span>
        ${c.tag?`<span class="badge${c.tag==="Just in"?"":" alt"}">${c.tag}</span>`:""}
        <button class="heart" type="button" data-save="${c.id}" aria-pressed="${saved.has(c.id)}" aria-label="Save ${c.make} ${c.model}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.4C.9 8.2 3.3 4.5 7 4.5c2.1 0 3.6 1.2 5 3 1.4-1.8 2.9-3 5-3 3.7 0 6.1 3.7 4.6 7.1C19.5 16.4 12 21 12 21z"/></svg>
        </button>
        ${photos(c).length ? `<img src="${photos(c)[0]}" alt="${c.colorName} ${c.year} ${c.make} ${c.model}" loading="lazy" decoding="async">${photos(c).length>1?`<span class="photo-count">${photos(c).length} photos</span>`:""}` : carSVG(c)}
      </div>
      <div class="card-body">
        <h3><small>${c.year} · ${c.body}</small><a class="card-link" href="#car-${c.id}">${c.make} ${c.model} ${c.trim}</a></h3>
        <div class="specs"><span>${kms(c.km)}</span><span>${c.drive}</span><span>${c.trans}</span></div>
        <div class="price-row"><span class="price">${fmt(c.price)}</span><span class="monthly">≈ ${fmt(weekly(monthly(c.price)))}/wk</span></div>
      </div>
    </article>`).join("") : `<div class="empty" style="grid-column:1/-1"><strong style="color:var(--chalk);font-size:17px">Nothing in stock matches that yet.</strong><br>New cars arrive every week. Widen your budget or kms, or tell us what you’re after and we’ll look out for it.<div class="cta"><button type="button" class="btn ghost" data-clear>Clear filters</button><a class="btn" href="https://www.facebook.com/profile.php?id=61590608265366" target="_blank" rel="noopener">Ask us to find one</a></div></div>`;
}

function clearFilters(){
  $("q").value=""; $("fMake").value=""; $("fPrice").value=""; $("fMiles").value="";
  setBody("All"); render();
}
function setBody(b){ body=b; document.querySelectorAll(".chip[data-body]").forEach(x=>x.setAttribute("aria-pressed", x.dataset.body===body)); }
$("clearFilters").addEventListener("click", clearFilters);
$("heroSearch").addEventListener("submit", e=>{
  e.preventDefault();
  $("q").value = $("hsQ").value.trim(); $("fPrice").value = $("hsPrice").value; $("fMake").value=""; $("fMiles").value="";
  setBody($("hsBody").value); render();
  $("inventory").scrollIntoView({behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"});
});
$("grid").addEventListener("click", e=>{
  if(e.target.closest("[data-clear]")){ clearFilters(); return; }
  const sv = e.target.closest("[data-save]");
  if(sv){ toggleSave(sv.dataset.save); return; }
});

// Detail modal
let current = null;
function openCar(id){
  const c = CARS.find(x=>x.id===id); current = c;
  const pics = photos(c);
  const show = i => {
    $("mStage").innerHTML = `<img src="${pics[i]}" alt="${c.colorName} ${c.year} ${c.make} ${c.model}, photo ${i+1} of ${pics.length}">`;
    $("mThumbs").querySelectorAll("button").forEach((b,j)=>b.setAttribute("aria-current", j===i));
  };
  $("mThumbs").hidden = pics.length < 2;
  $("mThumbs").innerHTML = pics.length > 1 ? pics.map((src,i)=>`<button type="button" data-photo="${i}" aria-label="Photo ${i+1}"><img src="${src}" alt="" loading="lazy"></button>`).join("") : "";
  $("mThumbs").onclick = e=>{ const b = e.target.closest("[data-photo]"); if(b) show(+b.dataset.photo); };
  if(pics.length) show(0); else $("mStage").innerHTML = carSVG(c);
  $("mEyebrow").textContent = `Stock #${c.id}`;
  $("mTitle").textContent = `${c.year} ${c.make} ${c.model} ${c.trim}`;
  $("mPrice").textContent = fmt(c.price);
  $("mMonthly").textContent = `≈ ${fmt(weekly(monthly(c.price)))}/wk · 10% deposit, 60 months, 12.9%`;
  const rows = [["Mileage",kms(c.km)],["Exterior",c.colorName],["Engine",c.engine],["Transmission",c.trans],["Drivetrain",c.drive],["Fuel economy",c.econ],["Origin",c.origin],["Previous owners",c.owners]];
  $("mSpecs").innerHTML = rows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join("");
  $("mNote").textContent = c.note;
  $("mStock").textContent = c.id;
  $("mAsk").href = "/contact?car=" + encodeURIComponent(c.id) + "#message";
  $("mSave").textContent = saved.has(c.id) ? "Saved ✓" : "Save";
  if(!$("carModal").open) $("carModal").showModal();
}

// Each car has its own link (#car-MJ1041) so it can be shared or bookmarked.
// Opening a car adds a history entry, so the phone's back button closes it.
history.scrollRestoration = "manual";
const carFromHash = () => (location.hash.match(/^#car-(.+)$/)||[])[1];
let pushedCar = false;
function syncHash(){
  const id = carFromHash();
  if(id && CARS.some(c=>c.id===id)){ pushedCar = true; openCar(id); }
  else if(!id && $("carModal").open) $("carModal").close();
}
window.addEventListener("hashchange", syncHash);
$("carModal").addEventListener("close", ()=>{
  if(!carFromHash()) return;
  if(pushedCar){ pushedCar = false; history.back(); }
  else history.replaceState(null, "", location.pathname + location.search);
});
$("mShare").addEventListener("click", async ()=>{
  const url = location.origin + location.pathname + "#car-" + current.id;
  const title = `${current.year} ${current.make} ${current.model} · ${fmt(current.price)} at MJ’s Auto Hub`;
  const done = t => { $("mShare").textContent = t; setTimeout(()=>$("mShare").textContent="Share", 1800); };
  if(navigator.share){ try { await navigator.share({title, url}); } catch(e){} return; }
  try { await navigator.clipboard.writeText(url); done("Link copied"); } catch(e){ prompt("Copy this link:", url); }
});
$("mSave").addEventListener("click", ()=>{ toggleSave(current.id); $("mSave").textContent = saved.has(current.id) ? "Saved ✓" : "Save"; });
$("mBook").addEventListener("click", ()=>{
  $("lCar").value = current.id; $("carModal").close();
  setTimeout(()=>{
    $("visit").scrollIntoView({behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"});
    setTimeout(()=>$("lName").focus({preventScroll:true}), 500);
  }, 50);
});
document.querySelectorAll("dialog").forEach(d=>{
  d.addEventListener("click", e=>{ if(e.target===d || e.target.closest("[data-close]")) d.close(); });
});

// Saved drawer
$("savedBtn").addEventListener("click", ()=>{
  const list = CARS.filter(c=>saved.has(c.id));
  $("savedList").innerHTML = list.length ? list.map(c=>`<a class="drawer-item" data-open="${c.id}" href="#car-${c.id}"><span>${c.year} ${c.make} ${c.model} ${c.trim}<br><small style="color:var(--muted)">${kms(c.km)} · #${c.id}</small></span><strong>${fmt(c.price)}</strong></a>`).join("")
    : `<p style="color:var(--muted);margin:0">Tap the heart on any car to keep it here for later.</p>`;
  $("savedModal").showModal();
});
$("savedList").addEventListener("click", e=>{
  const it = e.target.closest("[data-open]"); if(!it) return;
  $("savedModal").close();
});

// Calculator
function calc(){
  const p = +$("cPrice").value, d = Math.min(+$("cDown").value, p), apr = Math.max(+$("cApr").value||0,0), t = +$("cTerm").value;
  const m = monthly(p,d,apr,t);
  $("cPriceV").textContent = fmt(p); $("cDownV").textContent = fmt(d);
  $("cOut").textContent = fmt(weekly(m));
  $("cMonth").textContent = `${fmt(m)} per month`;
  $("cFine").textContent = `Financing ${fmt(p-d)} over ${t} months. Total interest ≈ ${fmt(m*t-(p-d))}.`;
}
$("calc").addEventListener("input", calc);
$("calc").addEventListener("submit", e=>e.preventDefault());

// Lead form
try { $("lDate").min = new Date().toISOString().slice(0,10); } catch(e){}
function checkField(id){
  const el=$(id), v=el.value.trim();
  const ok = id==="lPhone" ? v.replace(/\D/g,"").length>=7 : v.length>0;
  el.setAttribute("aria-invalid", !ok); $(id+"Err").hidden = ok; return ok;
}
["lName","lPhone"].forEach(id=>{
  $(id).addEventListener("blur", ()=>{ if($(id).value.trim()) checkField(id); });
  $(id).addEventListener("input", ()=>{ if($(id).getAttribute("aria-invalid")==="true") checkField(id); });
});
$("formMsg").addEventListener("click", e=>{ const a=e.target.closest("a[href^='#l']"); if(a){ e.preventDefault(); $(a.getAttribute("href").slice(1)).focus(); } });
$("leadForm").addEventListener("submit", async e=>{
  e.preventDefault();
  const okName = checkField("lName"), okPhone = checkField("lPhone");
  const name = $("lName").value.trim();
  if(!okName || !okPhone){
    $("formMsg").innerHTML = `<div class="confirm" role="alert" tabindex="-1" id="errSummary" style="border-color:var(--red-hi);background:rgba(211,48,47,.08)"><strong>Check these before sending:</strong><ul style="margin:6px 0 0;padding-left:18px">${!okName?'<li><a href="#lName">Enter your name</a></li>':""}${!okPhone?'<li><a href="#lPhone">Enter a phone number</a></li>':""}</ul></div>`;
    $("errSummary").focus(); return;
  }
  const car = CARS.find(c=>c.id===$("lCar").value);
  const when = $("lDate").value ? new Date($("lDate").value+"T12:00").toLocaleDateString("en-NZ",{weekday:"long",month:"short",day:"numeric"}) : "a day that suits you";
  const btn = e.target.querySelector("button[type=submit]");
  btn.disabled = true; btn.textContent = "Sending…";
  try {
    const res = await fetch("/api/leads", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({ name, phone: $("lPhone").value.trim(), carId: $("lCar").value, date: $("lDate").value, time: $("lTime").value, message: $("lMsg").value.trim() })
    });
    const data = await res.json().catch(()=>({}));
    if(!res.ok) throw new Error(data.error || "Something went wrong");
    $("formMsg").innerHTML = `<div class="confirm" role="status"><strong>Thanks, ${esc(name.split(" ")[0])}. Your request has been sent.</strong> ${car?`${car.year} ${car.make} ${car.model}`:"A test drive"} on ${when}, ${$("lTime").value.toLowerCase()}. We’ll call you on ${esc($("lPhone").value.trim())} to confirm.</div>`;
    e.target.reset();
  } catch(err){
    $("formMsg").innerHTML = `<div class="confirm" role="alert" style="border-color:var(--red-hi);background:rgba(211,48,47,.08)"><strong>Your request didn’t go through.</strong> ${esc(err.message)}. Try again, or call or text 022 529 4271.</div>`;
  } finally {
    btn.disabled = false; btn.textContent = "Request test drive";
  }
});
function esc(t){ return String(t).replace(/[&<>"']/g, ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch])); }

// Copy phone
$("copyPhone").addEventListener("click", ()=>{
  const t = "022 529 4271";
  const done = ()=>{ $("copyPhone").textContent = "Copied"; setTimeout(()=>$("copyPhone").textContent="Copy",1500); };
  try { navigator.clipboard.writeText(t).then(done, ()=>selectPhone()); } catch(e){ selectPhone(); }
});
function selectPhone(){ const r=document.createRange(); r.selectNodeContents($("phoneTxt")); const sel=getSelection(); sel.removeAllRanges(); sel.addRange(r); }

// Load cars and business info from the server
async function init(){
  try {
    const [cars, site] = await Promise.all([
      fetch("/api/cars").then(r=>{ if(!r.ok) throw new Error(); return r.json(); }),
      fetch("/api/site").then(r=>r.json())
    ]);
    CARS = cars;
    let todayName = "";
    try { todayName = new Date().toLocaleDateString("en-NZ",{weekday:"long",timeZone:"Pacific/Auckland"}); } catch(e){}
    $("hoursBody").innerHTML = site.hours.map(([d,h])=>`<tr class="${d===todayName?"today":""}"><td>${d}</td><td>${h}</td></tr>`).join("");
  } catch(e){
    $("grid").innerHTML = `<div class="empty" style="grid-column:1/-1">We couldn’t load our cars just now. Refresh the page, or call 022 529 4271.</div>`;
    return;
  }
  const makes = [...new Set(CARS.map(c=>c.make))].sort();
  $("fMake").innerHTML += makes.map(m=>`<option>${m}</option>`).join("");
  $("lCar").innerHTML += CARS.map(c=>`<option value="${c.id}">${c.year} ${c.make} ${c.model} · ${fmt(c.price)}</option>`).join("");
  $("statCount").textContent = CARS.length;
  $("statFrom").textContent = fmt(Math.min(...CARS.map(c=>c.price)));
  render();
  const id = carFromHash();
  if(id && CARS.some(c=>c.id===id)) openCar(id);
}

updateSaved(); calc(); init();
