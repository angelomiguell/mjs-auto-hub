// Stock page: filters, car cards, saved cars. Each car opens its own page (car.html).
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
  // Counts are cars in stock; sold cars don't count
  const counts = Object.fromEntries(BODY_TYPES.map(b=>[b.value, CARS.filter(c=>c.body===b.value && !isSold(c)).length]));
  $("bodyChips").innerHTML = [{value:"All", label:"All styles"}, ...BODY_TYPES]
    .filter(b => b.value==="All" || counts[b.value] || b.value===body)
    .map(b=>`<button type="button" class="chip" data-body="${esc(b.value)}" aria-pressed="${b.value===body}">${esc(b.label)}${b.value!=="All" ? ` <span class="chip-n">${counts[b.value]}</span>` : ""}</button>`).join("");
}
function setBody(b){ body = b; document.querySelectorAll(".chip[data-body]").forEach(x=>x.setAttribute("aria-pressed", x.dataset.body===body)); }
$("bodyChips").addEventListener("click", e=>{
  const b = e.target.closest("[data-body]"); if(!b) return;
  setBody(b.dataset.body); render(); syncUrl();
});
["q","fMake","fPrice","fMiles","fSort","fSold"].forEach(id=>$(id).addEventListener("input", ()=>{ render(); syncUrl(); }));

// Keep the address bar in step with the filters, so a search can be shared or bookmarked.
function syncUrl(){
  const p = new URLSearchParams();
  if(body !== "All") p.set("body", body);
  if($("q").value.trim()) p.set("q", $("q").value.trim());
  if($("fMake").value) p.set("make", $("fMake").value);
  if($("fPrice").value) p.set("max", $("fPrice").value);
  if($("fMiles").value) p.set("km", $("fMiles").value);
  if(!$("fSold").checked) p.set("sold", "0");
  const qs = p.toString();
  history.replaceState(history.state, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
}

function render(){
  const q = $("q").value.trim().toLowerCase();
  const mk = $("fMake").value, mp = +$("fPrice").value || Infinity, mm = +$("fMiles").value || Infinity;
  const matches = CARS.filter(c =>
    (body==="All" || c.body===body) && (!mk || c.make===mk) && c.price<=mp && c.km<=mm &&
    (!q || `${c.year} ${c.make} ${c.model} ${c.trim} ${c.id} ${c.colorName} ${bodyLabel(c.body)} ${c.engine} ${c.tag||""} ${c.origin}`.toLowerCase().includes(q)));
  const sorters = {new:(a,b)=>a.added-b.added, priceAsc:(a,b)=>a.price-b.price, priceDesc:(a,b)=>b.price-a.price, km:(a,b)=>a.km-b.km, year:(a,b)=>b.year-a.year};
  // Cars in stock first (in the chosen order), then sold cars, most recently sold first
  const inStock = matches.filter(c=>!isSold(c)).sort(sorters[$("fSort").value]);
  const sold = $("fSold").checked ? matches.filter(isSold).sort((a,b)=>String(b.soldAt||"").localeCompare(String(a.soldAt||""))) : [];
  const active = (body!=="All") + !!q + !!mk + (mp!==Infinity) + (mm!==Infinity);
  $("resultLine").textContent = `${inStock.length} in stock` + (sold.length ? `, ${sold.length} sold` : "") + (active ? ` · ${active} filter${active>1 ? "s" : ""} on` : "");
  $("clearFilters").hidden = !active;
  $("grid").removeAttribute("aria-busy");
  const empty = `<div class="empty" style="grid-column:1/-1"><strong style="color:var(--chalk);font-size:17px">Nothing in stock matches that yet.</strong><br>New cars arrive every week. Widen your budget or kms, or tell us what you’re after and we’ll look out for it.<div class="cta"><button type="button" class="btn ghost" data-clear>Clear filters</button><a class="btn" href="/contact?topic=Buying%20a%20car#message">Ask us to find one</a></div></div>`;
  $("grid").innerHTML = (inStock.length ? inStock.map(c=>carCard(c, {heart:true, isSaved:saved.has(c.id)})).join("") : empty)
    + (sold.length ? `<h2 class="grid-divider" style="grid-column:1/-1">Recently sold</h2>` + sold.map(c=>carCard(c, {heart:true, isSaved:saved.has(c.id)})).join("") : "");
}
function clearFilters(){
  $("q").value = ""; $("fMake").value = ""; $("fPrice").value = ""; $("fMiles").value = ""; $("fSold").checked = true;
  setBody("All"); render(); syncUrl();
}
$("clearFilters").addEventListener("click", clearFilters);
$("grid").addEventListener("click", e=>{
  if(e.target.closest("[data-clear]")){ clearFilters(); return; }
  const sv = e.target.closest("[data-save]");
  if(sv) toggleSave(sv.dataset.save);
});

// Old links to the pop-up window (/cars#car-MJ1044) now go to the car's own page.
const carFromHash = () => (location.hash.match(/^#car-(.+)$/) || [])[1];
document.querySelectorAll("dialog").forEach(d=>{
  d.addEventListener("click", e=>{ if(e.target===d || e.target.closest("[data-close]")) d.close(); });
});

// Saved cars list
$("savedBtn").addEventListener("click", ()=>{
  const list = CARS.filter(c=>saved.has(c.id));
  $("savedList").innerHTML = list.length
    ? list.map(c=>`<a class="drawer-item" href="${esc(carUrl(c))}"><span>${esc(`${c.year} ${c.make} ${c.model} ${c.trim || ""}`)}<br><small style="color:var(--muted)">${kms(c.km)} · #${esc(c.id)}</small></span><strong>${isSold(c) ? "Sold" : fmt(c.price)}</strong></a>`).join("")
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
  if(p.get("sold") === "0") $("fSold").checked = false;
  drawChips();
  render();
  const id = carFromHash();
  const car = id && CARS.find(c=>c.id===id);
  if(car) location.replace(carUrl(car));
}

updateSaved();
init();
