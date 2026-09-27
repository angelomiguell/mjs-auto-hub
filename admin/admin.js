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
const tabs = ["cars","leads","messages"];
function showTab(name){
  tabs.forEach(t=>{
    $("tab-"+t).setAttribute("aria-selected", t===name);
    $("panel-"+t).hidden = t!==name;
  });
  try { sessionStorage.setItem("mj-admin-tab", name); } catch(e){}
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
function renderCars(){
  const q = $("carSearch").value.trim().toLowerCase();
  const list = cars.filter(c => !q || `${c.id} ${c.year} ${c.make} ${c.model} ${c.trim}`.toLowerCase().includes(q));
  const live = cars.filter(c=>!c.hidden).length;
  $("nCars").textContent = cars.length;
  if(!cars.length){
    $("carList").innerHTML = `<div class="empty-box">No cars yet. Press <strong>+ Add a car</strong> to list your first one.</div>`;
    return;
  }
  $("carList").innerHTML = `<p class="muted" style="margin:0 0 4px">${live} on the website${cars.length-live ? ` · ${cars.length-live} hidden` : ""}</p>` + (list.length ? list.map(c=>{
    const pic = (c.photos||[])[0];
    const noPhotos = !pic;
    return `<div class="car-row${c.hidden?" is-hidden":""}">
      <div class="thumb">${pic ? `<img src="${esc(pic)}" alt="" loading="lazy">` : `<span>No photos<br><i style="display:inline-block;width:28px;height:10px;margin-top:6px;background:${esc(c.color||"#888")}"></i></span>`}</div>
      <div>
        <h3>${esc(`${c.year} ${c.make} ${c.model} ${c.trim||""}`)}</h3>
        <div class="meta"><span>#${esc(c.id)}</span><span>${Number(c.km||0).toLocaleString("en-NZ")} km</span>
          <span class="pill ${c.hidden?"off":"on"}">${c.hidden?"Hidden":"On website"}</span>
          ${noPhotos?`<span class="pill warn">Needs photos</span>`:`<span>${c.photos.length} photo${c.photos.length>1?"s":""}</span>`}
          ${c.featured?`<span class="pill feat">★ Home page</span>`:""}
          ${c.tag?`<span class="pill">${esc(c.tag)}</span>`:""}</div>
      </div>
      <span class="price">${money(c.price)}</span>
      <div class="row-actions">
        ${c.hidden ? "" : `<a class="btn ghost" href="/car/${encodeURIComponent(c.id)}" target="_blank" rel="noopener">View</a>`}
        <button type="button" class="btn ghost" data-edit="${esc(c.id)}">Edit</button>
      </div>
    </div>`;
  }).join("") : `<div class="empty-box">No cars match “${esc(q)}”.</div>`);
}
$("carSearch").addEventListener("input", renderCars);
$("carList").addEventListener("click", e=>{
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
        <button type="button" data-move="${i}" data-dir="-1" aria-label="Move photo ${i+1} earlier" ${i===0?"disabled":""}>←</button>
        <button type="button" data-move="${i}" data-dir="1" aria-label="Move photo ${i+1} later" ${i===photos.length-1?"disabled":""}>→</button>
      </span>
      <button type="button" data-remove="${i}" aria-label="Remove photo ${i+1}">✕</button>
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

checkStorage();
loadCars();
loadInbox();
