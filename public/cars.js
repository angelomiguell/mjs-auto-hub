// Stock page: filters, car cards, car details window, saved cars.
let CARS = [];

// Saved cars (kept in this browser only)
let saved = new Set();
try { saved = new Set(JSON.parse(localStorage.getItem("mj-saved") || "[]")); } catch(e){}
function persist(){ try { localStorage.setItem("mj-saved", JSON.stringify([...saved])); } catch(e){} }
function toggleSave(id){ saved.has(id) ? saved.delete(id) : saved.add(id); persist(); render(); updateSaved(); }
function updateSaved(){ $("savedCount").textContent = saved.size; }

// Filters
let body = "All";
function drawChips(){
  const counts = Object.fromEntries(BODY_TYPES.map(b=>[b.value, CARS.filter(c=>c.body===b.value).length]));
  $("bodyChips").innerHTML = [{value:"All", label:"All styles"}, ...BODY_TYPES]
    .filter(b => b.value==="All" || counts[b.value] || b.value===body)
    .map(b=>`<button type="button" class="chip" data-body="${esc(b.value)}" aria-pressed="${b.value===body}">${esc(b.label)}${b.value!=="All" ? ` <span class="chip-n">${counts[b.value]}</span>` : ""}</button>`).join("");
}
function setBody(b){ body = b; document.querySelectorAll(".chip[data-body]").forEach(x=>x.setAttribute("aria-pressed", x.dataset.body===body)); }
$("bodyChips").addEventListener("click", e=>{
  const b = e.target.closest("[data-body]"); if(!b) return;
  setBody(b.dataset.body); render(); syncUrl();
});
["q","fMake","fPrice","fMiles","fSort"].forEach(id=>$(id).addEventListener("input", ()=>{ render(); syncUrl(); }));

// Keep the address bar in step with the filters, so a search can be shared or bookmarked.
function syncUrl(){
  const p = new URLSearchParams();
  if(body !== "All") p.set("body", body);
  if($("q").value.trim()) p.set("q", $("q").value.trim());
  if($("fMake").value) p.set("make", $("fMake").value);
  if($("fPrice").value) p.set("max", $("fPrice").value);
  if($("fMiles").value) p.set("km", $("fMiles").value);
  const qs = p.toString();
  history.replaceState(history.state, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
}

function render(){
  const q = $("q").value.trim().toLowerCase();
  const mk = $("fMake").value, mp = +$("fPrice").value || Infinity, mm = +$("fMiles").value || Infinity;
  let list = CARS.filter(c =>
    (body==="All" || c.body===body) && (!mk || c.make===mk) && c.price<=mp && c.km<=mm &&
    (!q || `${c.year} ${c.make} ${c.model} ${c.trim} ${c.id} ${c.colorName} ${bodyLabel(c.body)} ${c.engine} ${c.tag||""} ${c.origin}`.toLowerCase().includes(q)));
  const sorters = {new:(a,b)=>a.added-b.added, priceAsc:(a,b)=>a.price-b.price, priceDesc:(a,b)=>b.price-a.price, km:(a,b)=>a.km-b.km, year:(a,b)=>b.year-a.year};
  list.sort(sorters[$("fSort").value]);
  const active = (body!=="All") + !!q + !!mk + (mp!==Infinity) + (mm!==Infinity);
  $("resultLine").textContent = `Showing ${list.length} of ${CARS.length} vehicles` + (active ? ` · ${active} filter${active>1 ? "s" : ""} on` : "");
  $("clearFilters").hidden = !active;
  $("grid").removeAttribute("aria-busy");
  $("grid").innerHTML = list.length
    ? list.map(c=>carCard(c, {href:"#car-" + c.id, heart:true, isSaved:saved.has(c.id)})).join("")
    : `<div class="empty" style="grid-column:1/-1"><strong style="color:var(--chalk);font-size:17px">Nothing in stock matches that yet.</strong><br>New cars arrive every week. Widen your budget or kms, or tell us what you’re after and we’ll look out for it.<div class="cta"><button type="button" class="btn ghost" data-clear>Clear filters</button><a class="btn" href="/contact?topic=Buying%20a%20car#message">Ask us to find one</a></div></div>`;
}
function clearFilters(){
  $("q").value = ""; $("fMake").value = ""; $("fPrice").value = ""; $("fMiles").value = "";
  setBody("All"); render(); syncUrl();
}
$("clearFilters").addEventListener("click", clearFilters);
$("grid").addEventListener("click", e=>{
  if(e.target.closest("[data-clear]")){ clearFilters(); return; }
  const sv = e.target.closest("[data-save]");
  if(sv) toggleSave(sv.dataset.save);
});

// Car details window
let current = null;
function openCar(id){
  const c = CARS.find(x=>x.id===id); if(!c) return;
  current = c;
  const pics = photos(c);
  const show = i => {
    $("mStage").innerHTML = `<img src="${esc(pics[i])}" alt="${esc(`${c.colorName} ${c.year} ${c.make} ${c.model}, photo ${i+1} of ${pics.length}`)}">`;
    $("mThumbs").querySelectorAll("button").forEach((b,j)=>b.setAttribute("aria-current", j===i));
  };
  $("mThumbs").hidden = pics.length < 2;
  $("mThumbs").innerHTML = pics.length > 1 ? pics.map((src,i)=>`<button type="button" data-photo="${i}" aria-label="Photo ${i+1}"><img src="${esc(src)}" alt="" loading="lazy"></button>`).join("") : "";
  $("mThumbs").onclick = e=>{ const b = e.target.closest("[data-photo]"); if(b) show(+b.dataset.photo); };
  if(pics.length) show(0); else $("mStage").innerHTML = carSVG(c);
  $("mEyebrow").textContent = `Stock #${c.id}`;
  $("mTitle").textContent = `${c.year} ${c.make} ${c.model} ${c.trim || ""}`;
  $("mPrice").textContent = fmt(c.price);
  $("mMonthly").textContent = `≈ ${fmt(weekly(monthly(c.price)))}/wk · 10% deposit, 60 months, 12.9%`;
  const rows = [["Kms",kms(c.km)],["Body style",bodyLabel(c.body)],["Exterior",c.colorName],["Engine",c.engine],["Transmission",c.trans],["Drivetrain",c.drive],["Fuel economy",c.econ],["Origin",c.origin],["Previous owners",c.owners]].filter(r=>r[1]!=="" && r[1]!=null);
  $("mSpecs").innerHTML = rows.map(r=>`<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join("");
  $("mNote").textContent = c.note || "";
  $("mStock").textContent = c.id;
  $("mBook").href = "/contact?car=" + encodeURIComponent(c.id) + "#book";
  $("mAsk").href = "/contact?car=" + encodeURIComponent(c.id) + "#message";
  $("mFinance").href = "/finance?price=" + encodeURIComponent(c.price) + "#calculator";
  $("mSave").textContent = saved.has(c.id) ? "Saved ✓" : "Save";
  if(!$("carModal").open) $("carModal").showModal();
}

// Each car has its own link (#car-MJ1041). Opening one adds a history entry, so Back closes it.
history.scrollRestoration = "manual";
const carFromHash = () => (location.hash.match(/^#car-(.+)$/) || [])[1];
let pushedCar = false;
window.addEventListener("hashchange", ()=>{
  const id = carFromHash();
  if(id && CARS.some(c=>c.id===id)){ pushedCar = true; openCar(id); }
  else if(!id && $("carModal").open) $("carModal").close();
});
$("carModal").addEventListener("close", ()=>{
  if(!carFromHash()) return;
  if(pushedCar){ pushedCar = false; history.back(); }
  else history.replaceState(null, "", location.pathname + location.search);
});
$("mShare").addEventListener("click", async ()=>{
  const url = location.origin + "/cars#car-" + current.id;
  const title = `${current.year} ${current.make} ${current.model} · ${fmt(current.price)} at MJ’s Auto Hub`;
  const done = t => { $("mShare").textContent = t; setTimeout(()=>$("mShare").textContent = "Share", 1800); };
  if(navigator.share){ try { await navigator.share({title, url}); } catch(e){} return; }
  try { await navigator.clipboard.writeText(url); done("Link copied"); } catch(e){ prompt("Copy this link:", url); }
});
$("mSave").addEventListener("click", ()=>{ toggleSave(current.id); $("mSave").textContent = saved.has(current.id) ? "Saved ✓" : "Save"; });
document.querySelectorAll("dialog").forEach(d=>{
  d.addEventListener("click", e=>{ if(e.target===d || e.target.closest("[data-close]")) d.close(); });
});

// Saved cars list
$("savedBtn").addEventListener("click", ()=>{
  const list = CARS.filter(c=>saved.has(c.id));
  $("savedList").innerHTML = list.length
    ? list.map(c=>`<a class="drawer-item" href="#car-${esc(c.id)}"><span>${esc(`${c.year} ${c.make} ${c.model} ${c.trim || ""}`)}<br><small style="color:var(--muted)">${kms(c.km)} · #${esc(c.id)}</small></span><strong>${fmt(c.price)}</strong></a>`).join("")
    : `<p style="color:var(--muted);margin:0">Tap the heart on any car to keep it here for later.</p>`;
  $("savedModal").showModal();
});
$("savedList").addEventListener("click", e=>{ if(e.target.closest("a")) $("savedModal").close(); });

async function init(){
  try { CARS = await getCars(); }
  catch(e){
    $("grid").innerHTML = `<div class="empty" style="grid-column:1/-1">We couldn’t load our cars just now. Refresh the page, or call 022 529 4271.</div>`;
    return;
  }
  const makes = [...new Set(CARS.map(c=>c.make))].sort();
  $("fMake").innerHTML += makes.map(m=>`<option>${esc(m)}</option>`).join("");
  // Filters passed in the address, e.g. from the home page: /cars?body=SUV&max=20000
  const p = new URLSearchParams(location.search);
  if(p.get("q")) $("q").value = p.get("q");
  if(makes.includes(p.get("make"))) $("fMake").value = p.get("make");
  if([...$("fPrice").options].some(o=>o.value===p.get("max"))) $("fPrice").value = p.get("max");
  if([...$("fMiles").options].some(o=>o.value===p.get("km"))) $("fMiles").value = p.get("km");
  const b = p.get("body") === "Truck" ? "Ute" : p.get("body");
  if(BODY_TYPES.some(t=>t.value===b)) body = b;
  drawChips();
  render();
  const id = carFromHash();
  if(id && CARS.some(c=>c.id===id)) openCar(id);
}

updateSaved();
init();
