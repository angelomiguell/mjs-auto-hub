const $ = id => document.getElementById(id);
const esc = t => String(t ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const money = n => "$" + Number(n || 0).toLocaleString("en-NZ");
const when = d => new Date(d).toLocaleString("en-NZ", {timeZone:"Pacific/Auckland", day:"numeric", month:"short", hour:"numeric", minute:"2-digit"});

let cars = [];
let editing = null;      // car being edited, or null for a new car
let photos = [];         // photo paths in the editor, first = cover
let dirty = false;

async function api(url, opts = {}){
  // location.origin never includes a user:password@ part, which fetch() refuses.
  const res = await fetch(location.origin + url, opts);
  if(res.status === 401) throw new Error("Your sign-in expired. Reload the page and enter the password again");
  const data = await res.json().catch(()=>({}));
  if(!res.ok) throw new Error(data.error || "Something went wrong");
  return data;
}
function toast(msg, isErr){
  const t = $("toast");
  t.textContent = msg; t.className = "toast" + (isErr ? " err" : ""); t.hidden = false;
  clearTimeout(toast.timer); toast.timer = setTimeout(()=>t.hidden = true, isErr ? 6000 : 2600);
}

// ---------- Tabs ----------
const tabs = ["overview","cars","leads","messages"];
function showTab(name){
  tabs.forEach(t=>{
    $("tab-"+t).setAttribute("aria-selected", t===name);
    $("panel-"+t).hidden = t!==name;
  });
  try { sessionStorage.setItem("mj-admin-tab", name); } catch(e){}
  if(name === "overview") setTimeout(loadMetrics);   // after the page script has finished loading
}
tabs.forEach(t=>$("tab-"+t).addEventListener("click", ()=>showTab(t)));
try { const t = sessionStorage.getItem("mj-admin-tab"); if(tabs.includes(t)) showTab(t); } catch(e){}

// ---------- Car list ----------
async function loadCars(){
  try {
    cars = await api("/api/admin/cars");
    renderCars();
  } catch(err){
    $("carList").innerHTML = `<div class="empty-box">Couldn’t load cars. ${esc(err.message)}.</div>`;
  }
}
const isSold = c => c.status === "sold";
let carFilter = "all";
const FILTERS = {
  all: () => true,
  stock: c => !isSold(c) && !c.hidden,
  sold: c => isSold(c),
  hidden: c => c.hidden,
};
function renderCars(){
  const q = $("carSearch").value.trim().toLowerCase();
  const list = cars.filter(FILTERS[carFilter]).filter(c => !q || `${c.id} ${c.year} ${c.make} ${c.model} ${c.trim}`.toLowerCase().includes(q));
  $("nCars").textContent = cars.length;
  $("fAll").textContent = cars.length;
  $("fStock").textContent = cars.filter(FILTERS.stock).length;
  $("fSoldN").textContent = cars.filter(FILTERS.sold).length;
  $("fHidden").textContent = cars.filter(FILTERS.hidden).length;
  if(!cars.length){
    $("carList").innerHTML = `<div class="empty-box">No cars yet. Press <strong>+ Add a car</strong> to list your first one.</div>`;
    return;
  }
  const none = q ? `No cars match “${esc(q)}”.` : {stock:"No cars in stock.", sold:"No cars marked sold yet.", hidden:"No hidden cars."}[carFilter] || "No cars.";
  $("carList").innerHTML = list.length ? list.map(c=>{
    const pic = (c.photos||[])[0];
    const sold = isSold(c);
    return `<div class="car-row${c.hidden?" is-hidden":""}${sold?" is-sold":""}">
      <div class="thumb">${pic ? `<img src="${esc(pic)}" alt="" loading="lazy">` : `<span>No photos<br><i style="display:inline-block;width:28px;height:10px;margin-top:6px;background:${esc(c.color||"#888")}"></i></span>`}</div>
      <div>
        <h3>${esc(`${c.year} ${c.make} ${c.model} ${c.trim||""}`)}</h3>
        <div class="meta"><span>#${esc(c.id)}</span><span>${Number(c.km||0).toLocaleString("en-NZ")} km</span>
          ${sold ? `<span class="pill sold">Sold${c.soldAt ? ` ${esc(new Date(c.soldAt).toLocaleDateString("en-NZ",{timeZone:"Pacific/Auckland",day:"numeric",month:"short"}))}` : ""}</span>` : `<span class="pill on">In stock</span>`}
          ${c.hidden?`<span class="pill off">Hidden</span>`:""}
          ${!sold && !(c.photos||[]).length ? `<span class="pill warn">Needs photos</span>` : (c.photos||[]).length ? `<span>${c.photos.length} photo${c.photos.length>1?"s":""}</span>` : ""}
          ${c.featured?`<span class="pill feat">Home page</span>`:""}
          ${c.tag?`<span class="pill">${esc(c.tag)}</span>`:""}</div>
      </div>
      <span class="price">${money(c.price)}</span>
      <div class="row-actions">
        <button type="button" class="btn ghost" data-status="${esc(c.id)}" data-to="${sold ? "available" : "sold"}">${sold ? "Back in stock" : "Mark sold"}</button>
        ${c.hidden ? "" : `<a class="btn ghost" href="/car/${encodeURIComponent(c.id)}" target="_blank" rel="noopener">View</a>`}
        <button type="button" class="btn ghost" data-edit="${esc(c.id)}">Edit</button>
      </div>
    </div>`;
  }).join("") : `<div class="empty-box">${none}</div>`;
}
$("carFilter").addEventListener("click", e=>{
  const b = e.target.closest("[data-filter]"); if(!b) return;
  carFilter = b.dataset.filter;
  $("carFilter").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed", x === b));
  renderCars();
});
// Mark sold / back in stock, with one tap
async function setStatus(btn){
  const id = btn.dataset.status, to = btn.dataset.to;
  btn.disabled = true; btn.textContent = "Saving…";
  try {
    const saved = await api(`/api/admin/cars/${encodeURIComponent(id)}/status`, {method:"PATCH", headers:{"Content-Type":"application/json"}, body: JSON.stringify({status: to})});
    cars = cars.map(c=>c.id === saved.id ? saved : c);
    renderCars();
    toast(to === "sold" ? `Marked ${saved.make} ${saved.model} as sold` : `${saved.make} ${saved.model} is back in stock`);
    loadMetrics();
  } catch(err){ toast(err.message, true); renderCars(); }
}
$("carSearch").addEventListener("input", renderCars);
$("carList").addEventListener("click", e=>{
  const st = e.target.closest("[data-status]");
  if(st){ setStatus(st); return; }
  const b = e.target.closest("[data-edit]");
  if(b) openEditor(cars.find(c=>c.id===b.dataset.edit));
});
$("addCar").addEventListener("click", ()=>openEditor(null));

// ---------- Editor ----------
const form = $("carForm");
const FIELDS = ["year","make","model","trim","body","origin","price","km","owners","note","tag","engine","trans","drive","econ","colorName","color"];

function openEditor(car){
  editing = car;
  form.reset();
  $("edErrors").innerHTML = "";
  form.querySelectorAll("[aria-invalid]").forEach(el=>el.removeAttribute("aria-invalid"));
  FIELDS.forEach(f=>{ const el = form.elements[f]; if(el) el.value = car?.[f] ?? (f==="color" ? "#b8bcc2" : ""); });
  if(!car){ form.elements.body.value = "Sedan"; form.elements.origin.value = "NZ New"; }
  if(car?.body === "Truck") form.elements.body.value = "Ute";
  $("f-show").checked = car ? !car.hidden : true;
  $("f-status").value = isSold(car || {}) ? "sold" : "available";
  $("f-featured").checked = !!car?.featured;
  photos = [...(car?.photos || [])];
  $("edTitle").textContent = car ? `${car.year} ${car.make} ${car.model}` : "Add a car";
  $("edStock").textContent = car ? `Stock #${car.id}` : "New listing";
  $("delZone").hidden = !car;
  resetDelete();
  $("photoStatus").textContent = "";
  updateNoteCount();
  renderPhotos();
  dirty = false;
  $("editor").showModal();
  (car ? $("f-price") : $("f-year")).focus();
}
function closeEditor(force){
  if(!force && dirty && !confirm("Discard your changes to this car?")) return;
  $("editor").close();
}
form.addEventListener("input", ()=>{ dirty = true; });
form.addEventListener("change", ()=>{ dirty = true; });
document.querySelectorAll("[data-cancel]").forEach(b=>b.addEventListener("click", ()=>closeEditor()));
$("editor").addEventListener("cancel", e=>{ e.preventDefault(); closeEditor(); });   // Esc key
function updateNoteCount(){ $("noteCount").textContent = $("f-note").value.length; }
$("f-note").addEventListener("input", updateNoteCount);

// Price/kms: accept "16,990" or "$16 990", keep digits only
["f-price","f-km","f-year","f-owners"].forEach(id=>$(id).addEventListener("blur", ()=>{
  const v = $(id).value.replace(/[^\d]/g,""); $(id).value = v;
}));

const REQUIRED = { year:"Enter the year, like 2017", make:"Enter the make, like Toyota", model:"Enter the model, like Corolla", price:"Enter the price", km:"Enter the kms" };
form.addEventListener("submit", async e=>{
  e.preventDefault();
  const problems = [];
  Object.entries(REQUIRED).forEach(([f,msg])=>{
    const el = form.elements[f], v = el.value.trim();
    const bad = !v || (["year","price","km"].includes(f) && !/^\d+$/.test(v.replace(/[,$\s]/g,"")));
    el.setAttribute("aria-invalid", bad);
    if(bad) problems.push([f,msg]);
  });
  if(problems.length){
    $("edErrors").innerHTML = `<div class="confirm" role="alert" style="border-color:var(--red-hi);background:rgba(211,48,47,.08)"><strong>Fill these in before saving:</strong><ul style="margin:6px 0 0;padding-left:18px">${problems.map(([f,m])=>`<li><a href="#f-${f}" data-field="f-${f}">${m}</a></li>`).join("")}</ul></div>`;
    $("edErrors").focus(); return;
  }
  $("edErrors").innerHTML = "";
  const body = Object.fromEntries(FIELDS.map(f=>[f, form.elements[f].value.trim()]));
  body.photos = photos;
  body.hidden = !$("f-show").checked;
  body.status = $("f-status").value;
  body.featured = $("f-featured").checked;
  const btn = $("saveCar"); btn.disabled = true; btn.textContent = "Saving…";
  try {
    const saved = await api(editing ? `/api/admin/cars/${encodeURIComponent(editing.id)}` : "/api/admin/cars", {
      method: editing ? "PUT" : "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify(body)
    });
    if(editing) cars = cars.map(c=>c.id===saved.id ? saved : c); else cars.unshift(saved);
    renderCars();
    closeEditor(true);
    toast(editing ? `Saved ${saved.make} ${saved.model}` : `Added ${saved.make} ${saved.model} as #${saved.id}`);
    loadMetrics();
  } catch(err){
    $("edErrors").innerHTML = `<div class="confirm" role="alert" style="border-color:var(--red-hi);background:rgba(211,48,47,.08)"><strong>Not saved.</strong> ${esc(err.message)}.</div>`;
    $("edErrors").focus();
  } finally {
    btn.disabled = false; btn.textContent = "Save car";
  }
});
$("edErrors").addEventListener("click", e=>{
  const a = e.target.closest("a[data-field]"); if(!a) return;
  e.preventDefault(); $(a.dataset.field).focus();
});

// Delete, with a confirmation step inside the editor
function resetDelete(){
  $("delZone").innerHTML = `<button type="button" class="btn danger-ghost" id="delCar">Delete car</button>`;
}
$("delZone").addEventListener("click", async e=>{
  if(e.target.id === "delCar"){
    $("delZone").innerHTML = `<p>Delete this car and its photos for good?</p><button type="button" class="btn danger" id="delYes">Yes, delete</button><button type="button" class="btn ghost" id="delNo">Keep it</button>`;
    $("delNo").focus();
  } else if(e.target.id === "delNo"){
    resetDelete();
  } else if(e.target.id === "delYes"){
    e.target.disabled = true; e.target.textContent = "Deleting…";
    try {
      await api(`/api/admin/cars/${encodeURIComponent(editing.id)}`, {method:"DELETE"});
      cars = cars.filter(c=>c.id!==editing.id);
      renderCars(); closeEditor(true);
      toast(`Deleted ${editing.make} ${editing.model}`);
      loadMetrics();
    } catch(err){ toast(err.message, true); resetDelete(); }
  }
});

// ---------- Photos ----------
function renderPhotos(){
  $("photoGrid").innerHTML = photos.map((p,i)=>`<div class="photo">
    <img src="${esc(p)}" alt="Photo ${i+1}">
    ${i===0?`<span class="cover">Main photo</span>`:""}
    <div class="tools">
      <span style="display:flex;gap:4px">
        <button type="button" data-move="${i}" data-dir="-1" aria-label="Move photo ${i+1} earlier" ${i===0?"disabled":""}><svg viewBox="0 0 24 24" aria-hidden="true" class="ico"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <button type="button" data-move="${i}" data-dir="1" aria-label="Move photo ${i+1} later" ${i===photos.length-1?"disabled":""}><svg viewBox="0 0 24 24" aria-hidden="true" class="ico"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      </span>
      <button type="button" data-remove="${i}" aria-label="Remove photo ${i+1}"><svg viewBox="0 0 24 24" aria-hidden="true" class="ico"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>
    </div>
  </div>`).join("") + (renderPhotos.pending || "");
}
$("photoGrid").addEventListener("click", e=>{
  const mv = e.target.closest("[data-move]"), rm = e.target.closest("[data-remove]");
  if(mv){
    const i = +mv.dataset.move, j = i + +mv.dataset.dir;
    [photos[i], photos[j]] = [photos[j], photos[i]];
  } else if(rm){
    photos.splice(+rm.dataset.remove, 1);
    $("photoStatus").textContent = "Photo removed. Press Save car to keep this change.";
  } else return;
  dirty = true; renderPhotos();
});

// Shrink to max 1600px on the long side and save as JPEG, so uploads are quick on mobile data.
async function shrink(file){
  let img;
  try { img = await createImageBitmap(file, {imageOrientation:"from-image"}); }
  catch(e){
    img = await new Promise((ok, fail)=>{
      const el = new Image(); el.onload = ()=>ok(el); el.onerror = ()=>fail(new Error("unreadable"));
      el.src = URL.createObjectURL(file);
    });
  }
  const w = img.width || img.naturalWidth, h = img.height || img.naturalHeight;
  const scale = Math.min(1, 1600 / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale);
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, fail)=>canvas.toBlob(b=>b ? ok(b) : fail(new Error("unreadable")), "image/jpeg", 0.85));
}
async function addPhotos(files){
  files = [...files].filter(f=>f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name));
  if(!files.length) return;
  let done = 0, failed = [];
  const status = () => { $("photoStatus").textContent = `Uploading ${done + failed.length + 1} of ${files.length}…`; };
  renderPhotos.pending = files.map(()=>`<div class="photo uploading">Uploading…</div>`).join("");
  renderPhotos();
  for(const file of files){
    status();
    try {
      const blob = await shrink(file);
      const {path} = await api("/api/admin/photos", {method:"POST", headers:{"Content-Type":"image/jpeg"}, body: blob});
      photos.push(path); done++; dirty = true;
    } catch(err){ failed.push(file.name); }
    renderPhotos.pending = files.slice(done + failed.length).map(()=>`<div class="photo uploading">Uploading…</div>`).join("");
    renderPhotos();
  }
  renderPhotos.pending = "";
  renderPhotos();
  $("photoStatus").textContent =
    (done ? `${done} photo${done>1?"s":""} added. Press Save car to publish ${done>1?"them":"it"}.` : "") +
    (failed.length ? ` Couldn’t read ${failed.join(", ")}. Save ${failed.length>1?"them":"it"} as JPEG and try again.` : "");
}
$("photoInput").addEventListener("change", e=>{ addPhotos(e.target.files); e.target.value = ""; });
const dz = $("dropZone");
["dragenter","dragover"].forEach(ev=>dz.addEventListener(ev, e=>{ e.preventDefault(); dz.classList.add("over"); }));
["dragleave","drop"].forEach(ev=>dz.addEventListener(ev, e=>{ e.preventDefault(); dz.classList.remove("over"); }));
dz.addEventListener("drop", e=>addPhotos(e.dataTransfer.files));

// ---------- Inbox ----------
async function loadInbox(){
  try {
    const {leads, messages} = await api("/api/admin/inbox");
    $("nLeads").textContent = leads.length;
    $("nMessages").textContent = messages.length;
    const tel = p => `<a href="tel:${esc(String(p).replace(/[^\d+]/g,""))}">${esc(p)}</a>`;
    $("leadList").innerHTML = leads.length ? `<div class="table-wrap"><table class="a-table"><thead><tr><th>Received</th><th>Name</th><th>Phone</th><th>Car</th><th>Preferred time</th><th>Message</th></tr></thead><tbody>${
      leads.map(l=>`<tr><td>${when(l.receivedAt)}</td><td>${esc(l.name)}</td><td>${tel(l.phone)}</td><td>${esc(l.car || "Not sure yet")}</td><td>${esc(l.date || "Any day")} · ${esc(l.time)}</td><td>${esc(l.message)}</td></tr>`).join("")
    }</tbody></table></div>` : `<div class="empty-box">No test-drive requests yet.</div>`;
    $("messageList").innerHTML = messages.length ? `<div class="table-wrap"><table class="a-table"><thead><tr><th>Received</th><th>Name</th><th>Contact</th><th>About</th><th>Reply by</th><th>Message</th></tr></thead><tbody>${
      messages.map(m=>`<tr><td>${when(m.receivedAt)}</td><td>${esc(m.name)}</td><td>${m.phone?tel(m.phone):""}${m.phone&&m.email?"<br>":""}${m.email?`<a href="mailto:${esc(m.email)}">${esc(m.email)}</a>`:""}</td><td>${esc(m.topic)}${m.car?"<br><span class=muted>"+esc(m.car)+"</span>":""}</td><td>${esc(m.method)}</td><td>${esc(m.message)}</td></tr>`).join("")
    }</tbody></table></div>` : `<div class="empty-box">No messages yet.</div>`;
  } catch(err){
    $("leadList").innerHTML = $("messageList").innerHTML = `<div class="empty-box">Couldn’t load. ${esc(err.message)}.</div>`;
  }
}

// On Vercel, warn if the database or photo storage hasn't been connected yet
async function checkStorage(){
  try {
    const st = await api("/api/admin/status");
    if(!st.onVercel) return;
    const missing = [!st.database && "<strong>Upstash Redis</strong> from the Vercel Marketplace (saves cars, test drives and messages)", !st.photos && "a <strong>public Blob store</strong> (saves photos)"].filter(Boolean);
    if(!missing.length) return;
    $("storageWarn").innerHTML = `<strong>Storage not connected.</strong> Changes can’t be saved until you add ${missing.join(" and ")} to this project in Vercel, then redeploy. The README has step-by-step instructions.`;
    $("storageWarn").hidden = false;
  } catch(e){}
}

// ---------- Overview: live figures from the real data ----------
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
function tile(label, value, sub, attention){
  const words = typeof value === "string" && !/^[$\d]/.test(value);   // e.g. "Not enough data yet"
  return `<div class="tile${attention ? " attention" : ""}"><span class="t-label">${label}</span><strong class="t-value${words ? " t-words" : ""}">${value}</strong>${sub ? `<span class="t-sub">${sub}</span>` : ""}</div>`;
}
function carList(title, rows, unit, empty){
  return `<div class="ov-list"><h2>${title}</h2>${rows.length
    ? `<ol>${rows.map(r=>`<li><a href="/car/${encodeURIComponent(r.id)}" target="_blank" rel="noopener">${esc(r.name)}</a>${r.sold ? ` <span class="pill sold">Sold</span>` : ""}<span class="ov-n">${plural(r.count, unit)}</span></li>`).join("")}</ol>`
    : `<p class="muted">${empty}</p>`}</div>`;
}
let metricsBusy = false;
async function loadMetrics(){
  if(metricsBusy) return;
  metricsBusy = true;
  try {
    const m = await api("/api/admin/metrics");
    const avgListed = m.stock.avgDaysListed === null ? "Not enough data yet" : plural(m.stock.avgDaysListed, "day");
    const avgSell = m.sales.avgDaysToSell === null ? "Not enough data yet" : plural(m.sales.avgDaysToSell, "day");
    $("ovBody").innerHTML = `
      <h2 class="ov-h">Stock and sales</h2>
      <div class="tiles">
        ${tile("In stock", m.stock.inStock, `${money(m.stock.value)} total asking price`)}
        ${tile("Sold this month", m.sales.thisMonth, m.sales.thisMonth ? `${money(m.sales.thisMonthValue)} in asking prices` : "None yet this month")}
        ${tile("Sold in the last 30 days", m.sales.last30, `${m.sales.total} sold in total`)}
        ${tile("Need photos", m.stock.needsPhotos, m.stock.needsPhotos ? "Cars in stock with no photos" : "Every car in stock has photos", m.stock.needsPhotos > 0)}
      </div>
      <h2 class="ov-h">Customers</h2>
      <div class="tiles">
        ${tile("Test-drive requests", m.leads.today, `today · ${m.leads.last7} in 7 days · ${m.leads.total} total`)}
        ${tile("Messages", m.messages.today, `today · ${m.messages.last7} in 7 days · ${m.messages.total} total`)}
        ${tile("Car page views", m.views.today, `today · ${m.views.last7} in 7 days`)}
      </div>
      <h2 class="ov-h">Time on the lot</h2>
      <div class="tiles">
        ${tile("Average time listed", avgListed, m.stock.avgDaysListed === null ? "Counted for cars added from now on" : `Across ${plural(m.stock.withListDate, "car")} in stock with a listing date`)}
        ${tile("Average time to sell", avgSell, m.sales.avgDaysToSell === null ? "Shows once a car added from now on is sold" : `Across ${plural(m.sales.withDates, "sold car")}`)}
      </div>
      <div class="ov-lists">
        ${carList("Most viewed, last 7 days", m.views.topCars, "view", "No car pages viewed yet this week.")}
        ${carList("Most enquiries", m.topEnquired, "enquiry", "No bookings or messages about a specific car yet.")}
      </div>
      <p class="fine">Views count each browser once per car per day and don’t record who visited. Asking-price totals are the listed prices, not the final sale prices.</p>`;
    const t = new Date(m.generatedAt).toLocaleTimeString("en-NZ", {timeZone:"Pacific/Auckland", hour:"numeric", minute:"2-digit", second:"2-digit"});
    $("ovUpdated").textContent = `Updated ${t}. Refreshes every minute.`;
  } catch(err){
    $("ovUpdated").textContent = `Couldn’t update: ${err.message}.`;
  } finally { metricsBusy = false; }
}
$("ovRefresh").addEventListener("click", ()=>{ loadMetrics(); loadInbox(); });
// Keep figures and inbox counts current while the admin page is open and visible
setInterval(()=>{ if(document.visibilityState === "visible"){ loadMetrics(); loadInbox(); } }, 60000);
document.addEventListener("visibilitychange", ()=>{ if(document.visibilityState === "visible"){ loadMetrics(); loadInbox(); } });

checkStorage();
loadCars();
loadMetrics();
loadInbox();
