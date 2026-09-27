// Car page: /car/MJ1044-2018-toyota-hilux-sr5
const carId = decodeURIComponent((location.pathname.match(/^\/car\/([A-Za-z0-9]+)/) || [])[1] || "");
let car = null;

// Saved cars (shared with the stock page, kept in this browser only)
function getSaved(){ try { return new Set(JSON.parse(localStorage.getItem("mj-saved") || "[]")); } catch(e){ return new Set(); } }
function setSaved(set){ try { localStorage.setItem("mj-saved", JSON.stringify([...set])); } catch(e){} }

// ---------- Gallery ----------
let pics = [], at = 0;
function showPhoto(i){
  if(!pics.length) return;
  at = (i + pics.length) % pics.length;
  const alt = `${car.colorName || ""} ${car.year} ${car.make} ${car.model}, photo ${at + 1} of ${pics.length}`.trim();
  $("gSlide").innerHTML = `<img src="${esc(pics[at])}" alt="${esc(alt)}">`;
  $("gCount").textContent = `${at + 1} / ${pics.length}`;
  $("gThumbs").querySelectorAll("button").forEach((b, j)=>{
    b.setAttribute("aria-current", j === at);
    if(j === at && !$("lightbox").open) scrollThumb($("gThumbs"), b);
  });
  drawLightbox();
  // Warm up the next photo so arrowing through feels instant
  if(pics.length > 1){ const n = new Image(); n.src = pics[(at + 1) % pics.length]; }
}
// Scroll a thumbnail strip (not the page) so the current thumbnail is visible
function scrollThumb(strip, btn){
  const s = strip.getBoundingClientRect(), b = btn.getBoundingClientRect();
  if(b.left < s.left || b.right > s.right) strip.scrollLeft += b.left - s.left - (s.width - b.width) / 2;
  if(b.top < s.top || b.bottom > s.bottom) strip.scrollTop += b.top - s.top - (s.height - b.height) / 2;
}
function drawGallery(){
  pics = photos(car);
  const many = pics.length > 1;
  $("gallery").classList.toggle("single", !many);
  $("gPrev").hidden = $("gNext").hidden = $("gCount").hidden = !many;
  $("gThumbs").hidden = !many;
  $("gFull").hidden = !pics.length;
  $("gStage").classList.toggle("can-zoom", pics.length > 0);
  if(!pics.length){ $("gSlide").innerHTML = `<div class="g-drawing">${carSVG(car)}<p>Photos coming soon</p></div>`; return; }
  $("gThumbs").innerHTML = pics.map((src, i)=>`<button type="button" data-i="${i}" aria-label="Photo ${i + 1}"><img src="${esc(src)}" alt="" loading="lazy"></button>`).join("");
  $("lbThumbs").innerHTML = many ? $("gThumbs").innerHTML : "";
  $("lbThumbs").hidden = $("lbPrev").hidden = $("lbNext").hidden = !many;
  showPhoto(0);
}
$("gPrev").addEventListener("click", ()=>showPhoto(at - 1));
$("gNext").addEventListener("click", ()=>showPhoto(at + 1));
$("gThumbs").addEventListener("click", e=>{ const b = e.target.closest("[data-i]"); if(b) showPhoto(+b.dataset.i); });
$("gStage").addEventListener("keydown", e=>{
  if(e.key === "Enter" && e.target === $("gStage")){ e.preventDefault(); openLightbox(); }
  if(e.key === "ArrowLeft"){ e.preventDefault(); showPhoto(at - 1); }
  if(e.key === "ArrowRight"){ e.preventDefault(); showPhoto(at + 1); }
});
// Swipe on phones
let touchX = null;
$("gStage").addEventListener("touchstart", e=>{ touchX = e.touches[0].clientX; }, {passive:true});
$("gStage").addEventListener("touchend", e=>{
  if(touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX; touchX = null;
  if(Math.abs(dx) > 40) showPhoto(at + (dx < 0 ? 1 : -1));
}, {passive:true});

// ---------- Full-screen viewer ----------
const lb = $("lightbox");
function drawLightbox(){
  if(!lb.open || !pics.length) return;
  setZoom(false);
  $("lbImg").src = pics[at];
  $("lbImg").alt = `${car.year} ${car.make} ${car.model}, photo ${at + 1} of ${pics.length}`;
  $("lbCount").textContent = pics.length > 1 ? `${at + 1} / ${pics.length}` : "";
  $("lbThumbs").querySelectorAll("button").forEach((b, j)=>{
    b.setAttribute("aria-current", j === at);
    if(j === at) scrollThumb($("lbThumbs"), b);
  });
}
function openLightbox(){
  if(!pics.length || lb.open) return;
  $("lbTitle").textContent = `${car.year} ${car.make} ${car.model}`;
  document.documentElement.classList.add("lb-lock");
  lb.showModal();
  drawLightbox();
  // Real full screen where the browser allows it (not on iPhone); the viewer still fills the window otherwise
  if(lb.requestFullscreen && matchMedia("(pointer:fine)").matches) lb.requestFullscreen().catch(()=>{});
}
function closeLightbox(){ if(lb.open) lb.close(); }
lb.addEventListener("close", ()=>{
  document.documentElement.classList.remove("lb-lock");
  if(document.fullscreenElement) document.exitFullscreen().catch(()=>{});
  setZoom(false);
  showPhoto(at);   // main gallery shows the photo you ended on
});
// Leaving browser full screen (Esc) closes the viewer too, so one Esc is enough
document.addEventListener("fullscreenchange", ()=>{ if(!document.fullscreenElement) closeLightbox(); });

$("gFull").addEventListener("click", e=>{ e.stopPropagation(); openLightbox(); });
$("gSlide").addEventListener("click", ()=>openLightbox());
$("lbClose").addEventListener("click", closeLightbox);
$("lbPrev").addEventListener("click", ()=>showPhoto(at - 1));
$("lbNext").addEventListener("click", ()=>showPhoto(at + 1));
$("lbThumbs").addEventListener("click", e=>{ const b = e.target.closest("[data-i]"); if(b) showPhoto(+b.dataset.i); });
lb.addEventListener("keydown", e=>{
  if(e.key === "ArrowLeft"){ e.preventDefault(); showPhoto(at - 1); }
  if(e.key === "ArrowRight"){ e.preventDefault(); showPhoto(at + 1); }
});
// Clicking the dark area around the photo closes the viewer
$("lbStage").addEventListener("click", e=>{ if(e.target === $("lbStage") && !$("lbStage").classList.contains("zoomed")) closeLightbox(); });

// Zoom: click/tap the photo (or the magnifier) to see it at full size, drag or scroll to look around
function setZoom(on, point){
  const stage = $("lbStage"), img = $("lbImg");
  stage.classList.toggle("zoomed", on);
  $("lbZoom").setAttribute("aria-pressed", on);
  $("lbZoom").setAttribute("aria-label", on ? "Zoom out" : "Zoom in");
  if(!on){ stage.scrollLeft = stage.scrollTop = 0; return; }
  requestAnimationFrame(()=>{
    const r = stage.getBoundingClientRect();
    const fx = point ? point.fx : .5, fy = point ? point.fy : .5;
    stage.scrollLeft = img.offsetWidth * fx - r.width / 2;
    stage.scrollTop = img.offsetHeight * fy - r.height / 2;
  });
}
$("lbImg").addEventListener("click", e=>{
  const zoomed = $("lbStage").classList.contains("zoomed");
  if(zoomed){ setZoom(false); return; }
  const r = $("lbImg").getBoundingClientRect();
  setZoom(true, {fx: (e.clientX - r.left) / r.width, fy: (e.clientY - r.top) / r.height});
});
$("lbZoom").addEventListener("click", ()=>setZoom(!$("lbStage").classList.contains("zoomed")));
// Swipe between photos (only when not zoomed, so dragging a zoomed photo pans it)
let lbX = null;
$("lbStage").addEventListener("touchstart", e=>{ lbX = e.touches.length === 1 ? e.touches[0].clientX : null; }, {passive:true});
$("lbStage").addEventListener("touchend", e=>{
  if(lbX === null || $("lbStage").classList.contains("zoomed")) return;
  const dx = e.changedTouches[0].clientX - lbX; lbX = null;
  if(Math.abs(dx) > 40) showPhoto(at + (dx < 0 ? 1 : -1));
}, {passive:true});

// ---------- Toolbar ----------
$("cpShare").addEventListener("click", async ()=>{
  const url = location.origin + carUrl(car);
  const title = `${car.year} ${car.make} ${car.model} · ${fmt(car.price)} at MJ’s Auto Hub`;
  const label = $("cpShare").querySelector("span");
  if(navigator.share){ try { await navigator.share({title, url}); } catch(e){} return; }
  try { await navigator.clipboard.writeText(url); label.textContent = "Link copied"; }
  catch(e){ prompt("Copy this link:", url); }
  setTimeout(()=>label.textContent = "Share", 1800);
});
function drawSave(){
  const on = getSaved().has(car.id);
  $("cpSave").setAttribute("aria-pressed", on);
  $("cpSave").querySelector("span").textContent = on ? "Saved" : "Save";
}
$("cpSave").addEventListener("click", ()=>{
  const s = getSaved(); s.has(car.id) ? s.delete(car.id) : s.add(car.id); setSaved(s); drawSave();
});
$("cpPrint").addEventListener("click", ()=>window.print());

// "Ask about finance for this car" picks the Finance topic in the question form
document.addEventListener("click", e=>{
  const a = e.target.closest("[data-topic]"); if(a) $("aTopic").value = a.dataset.topic;
});

// ---------- Forms ----------
const bad = (id, ok) => { $(id).setAttribute("aria-invalid", !ok); $(id + "Err").hidden = ok; return ok; };
const isPhone = v => v.replace(/\D/g, "").length >= 7;
const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
function result(id, ok, html){
  $(id).innerHTML = `<div class="confirm" role="${ok ? "status" : "alert"}"${ok ? "" : ' style="border-color:var(--red-hi);background:rgba(211,48,47,.08)"'}>${html}</div>`;
}
async function post(url, body){
  const res = await fetch(url, {method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify(body)});
  const data = await res.json().catch(()=>({}));
  if(!res.ok) throw new Error(data.error || "Something went wrong");
}
async function sending(form, fn){
  const btn = form.querySelector("button[type=submit]"), label = btn.textContent;
  btn.disabled = true; btn.textContent = "Sending…";
  try { await fn(); } finally { btn.disabled = false; btn.textContent = label; }
}
try { $("bDate").min = new Date().toISOString().slice(0, 10); } catch(e){}
[["bName", v=>v.trim().length > 0], ["bPhone", isPhone], ["aName", v=>v.trim().length > 0], ["aPhone", v=>isPhone(v) || isEmail(v.trim())], ["aMsg", v=>v.trim().length > 0]]
  .forEach(([id, test])=>{
    $(id).addEventListener("blur", ()=>{ if($(id).value.trim()) bad(id, test($(id).value)); });
    $(id).addEventListener("input", ()=>{ if($(id).getAttribute("aria-invalid") === "true") bad(id, test($(id).value)); });
  });

$("book").addEventListener("submit", e=>{
  e.preventDefault();
  const name = $("bName").value.trim(), phone = $("bPhone").value.trim();
  const ok = [bad("bName", !!name), bad("bPhone", isPhone(phone))];
  if(ok.includes(false)){ $(ok[0] ? "bPhone" : "bName").focus(); return; }
  const day = $("bDate").value ? new Date($("bDate").value + "T12:00").toLocaleDateString("en-NZ", {weekday:"long", month:"short", day:"numeric"}) : "a day that suits you";
  sending(e.target, async ()=>{
    try {
      await post("/api/leads", {name, phone, carId: car.id, date: $("bDate").value, time: $("bTime").value, message: $("bMsg").value.trim()});
      result("bResult", true, `<strong>Thanks, ${esc(name.split(" ")[0])}. Your request has been sent.</strong> ${esc(`${car.year} ${car.make} ${car.model}`)} on ${esc(day)}, ${esc($("bTime").value.toLowerCase())}. We’ll call you on ${esc(phone)} to confirm.`);
      e.target.reset();
    } catch(err){ result("bResult", false, `<strong>Your request didn’t go through.</strong> ${esc(err.message)}. Try again, or call or text 022 529 4271.`); }
  });
});

$("ask").addEventListener("submit", e=>{
  e.preventDefault();
  const name = $("aName").value.trim(), contact = $("aPhone").value.trim(), msg = $("aMsg").value.trim();
  const email = isEmail(contact);
  const ok = [bad("aName", !!name), bad("aPhone", email || isPhone(contact)), bad("aMsg", !!msg)];
  if(ok.includes(false)){ $(["aName","aPhone","aMsg"][ok.indexOf(false)]).focus(); return; }
  sending(e.target, async ()=>{
    try {
      await post("/api/messages", {name, phone: email ? "" : contact, email: email ? contact : "", method: email ? "Email" : "Call", topic: $("aTopic").value, carId: car.id, message: msg});
      result("aResult", true, `<strong>Thanks, ${esc(name.split(" ")[0])}. Your question has been sent.</strong> We’ll reply ${email ? "by email" : "by phone"} to ${esc(contact)}.`);
      e.target.reset();
    } catch(err){ result("aResult", false, `<strong>Your question didn’t send.</strong> ${esc(err.message)}. Try again, or call or text 022 529 4271.`); }
  });
});

// ---------- Sold cars ----------
// The page stays up so shared links still work, but booking, finance and the price come off.
function showSold(){
  document.body.classList.add("car-sold");
  $("cpSoldBanner").hidden = false;
  ["finance", "book"].forEach(id=>$(id).hidden = true);
  document.querySelectorAll(".cp-calc-link, .cp-actions").forEach(el=>el.hidden = true);
  $("aTopic").value = "Buying a car";
  document.querySelector("#ask h2").textContent = "Want one like this?";
  document.querySelector("#ask .fine").textContent = "Tell us what you’re looking for and your budget, and we’ll let you know when something similar comes in.";
  $("aMsg").placeholder = "Something like this, under $20,000, automatic…";
  const bar = document.querySelector(".mobile-bar a.primary");
  if(bar) bar.href = "/contact#book";
}

// ---------- View count ----------
// Adds one to this car's count for the admin dashboard; each browser counts once per car per day.
function countView(){
  const day = new Intl.DateTimeFormat("en-CA", {timeZone:"Pacific/Auckland"}).format(new Date());
  const key = `mj-viewed-${car.id}`;
  try { if(localStorage.getItem(key) === day) return; localStorage.setItem(key, day); } catch(e){}
  fetch(`/api/views/${encodeURIComponent(car.id)}`, {method:"POST", keepalive:true}).catch(()=>{});
}

// ---------- Page ----------
function showMissing(){
  $("carPage").hidden = true;
  $("carMissing").hidden = false;
  document.title = "Car not available · MJ's Auto Hub";
}

async function init(){
  let cars;
  try { cars = await getCars(); }
  catch(e){ $("cpTitle").textContent = "We couldn’t load this car. Refresh the page, or call 022 529 4271."; return; }
  car = cars.find(c=>c.id === carId);
  if(!car) return showMissing();

  // Keep the address tidy if someone arrived with an old or shortened link
  if(location.pathname !== carUrl(car)) history.replaceState(null, "", carUrl(car) + location.search + location.hash);

  const name = `${car.year} ${car.make} ${car.model} ${car.trim || ""}`.trim();
  const sold = isSold(car);
  document.title = sold ? `Sold: ${name} · MJ's Auto Hub` : `${name} · ${fmt(car.price)} · MJ's Auto Hub`;
  $("cpCrumb").textContent = name;
  // The badge ("Just in" etc.) only makes sense while the car is for sale
  $("cpEyebrow").textContent = [car.year, bodyLabel(car.body), car.origin, sold ? "" : car.tag].filter(Boolean).join(" · ");
  $("cpTitle").textContent = name;
  $("cpPrice").textContent = sold ? "Sold" : fmt(car.price);
  $("cpWeekly").textContent = sold ? "No longer available" : `or about ${fmt(weekly(monthly(car.price)))}/wk`;
  $("cpStock").textContent = car.id;
  $("cpNote").textContent = car.note || "Ask us about this car’s history, service records and extras.";

  const rows = [["Engine", car.engine], ["Body", bodyLabel(car.body)], ["Odometer", kms(car.km)], ["Ext colour", car.colorName],
    ["Transmission", car.trans], ["Drivetrain", car.drive], ["Fuel economy", car.econ], ["Origin", car.origin], ["Previous owners", car.owners]]
    .filter(r=>r[1] !== "" && r[1] != null);
  $("cpSpecs").innerHTML = rows.map(([k, v])=>`<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join("");

  drawGallery();
  drawSave();
  if(sold) showSold(); else initCalc(car.price);
  $("carPage").removeAttribute("aria-busy");
  countView();

  // Similar cars still for sale: same body style first, then closest in price
  const others = cars.filter(c=>c.id !== car.id && !isSold(c))
    .sort((a, b)=>(a.body !== car.body) - (b.body !== car.body) || Math.abs(a.price - car.price) - Math.abs(b.price - car.price))
    .slice(0, 3);
  if(others.length){
    $("similar").innerHTML = others.map(c=>carCard(c)).join("");
    $("similarWrap").hidden = false;
  }
}
init();
