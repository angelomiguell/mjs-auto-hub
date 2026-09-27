const $ = id => document.getElementById(id);
const fmt = n => "$" + Math.round(n).toLocaleString("en-NZ");
const esc = t => String(t).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));

// Current day and minutes-past-midnight in Auckland, whatever the visitor's own time zone.
function aucklandNow(){
  const parts = new Intl.DateTimeFormat("en-NZ", {timeZone:"Pacific/Auckland", weekday:"long", hour:"numeric", minute:"numeric", hour12:false}).formatToParts(new Date());
  const get = t => parts.find(p=>p.type===t)?.value;
  return { day: get("weekday"), mins: (+get("hour") % 24) * 60 + +get("minute") };
}
// "9.00am – 5.00pm" -> [540, 1020]; anything else (e.g. "Closed") -> null
function parseHours(text){
  const m = [...String(text).matchAll(/(\d{1,2})(?:[.:](\d{2}))?\s*(am|pm)/gi)];
  if(m.length < 2) return null;
  const toMins = ([, h, min, ap]) => ((+h % 12) + (ap.toLowerCase()==="pm" ? 12 : 0)) * 60 + (+min || 0);
  return [toMins(m[0]), toMins(m[1])];
}

function showHours(hours){
  const now = aucklandNow();
  $("hoursBody").innerHTML = hours.map(([d,h])=>`<tr class="${d===now.day?"today":""}"><td>${esc(d)}</td><td>${esc(h)}</td></tr>`).join("");
  const today = hours.find(([d])=>d===now.day);
  if(!today) return;
  const span = parseHours(today[1]);
  const status = $("openStatus");
  if(span && now.mins >= span[0] && now.mins < span[1]){
    status.textContent = `Open now · until ${today[1].split(/[–-]/).pop().trim()} today`;
    status.classList.add("is-open");
  } else {
    status.textContent = span && now.mins < span[0] ? `Closed now · opens at ${today[1].split(/[–-]/)[0].trim()} today` : "Closed now · send a message and we’ll reply when we open";
  }
  $("todayHours").textContent = `Today: ${today[1]}.`;
}

async function init(){
  try {
    const [site, cars] = await Promise.all([
      fetch("/api/site").then(r=>r.json()),
      fetch("/api/cars").then(r=>r.json())
    ]);
    if(Array.isArray(site.hours)) showHours(site.hours);
    $("cCar").innerHTML += cars.map(c=>`<option value="${esc(c.id)}">${esc(`${c.year} ${c.make} ${c.model}`)} · ${fmt(c.price)}</option>`).join("");
    // /contact?car=MJ1041 preselects a car
    const pre = new URLSearchParams(location.search).get("car");
    if(pre && cars.some(c=>c.id===pre)) $("cCar").value = pre;
  } catch(e){ /* page still works without hours or the car list */ }
}

// Copy phone number
$("copyPhone").addEventListener("click", ()=>{
  const done = ()=>{ $("copyPhone").textContent = "Copied"; setTimeout(()=>$("copyPhone").textContent="Copy number", 1500); };
  const select = ()=>{ const r=document.createRange(); r.selectNodeContents($("phoneTxt")); const s=getSelection(); s.removeAllRanges(); s.addRange(r); };
  try { navigator.clipboard.writeText("022 529 4271").then(done, select); } catch(e){ select(); }
});

// Contact form
const method = () => document.querySelector("input[name=method]:checked").value;
const rules = {
  cName:  () => $("cName").value.trim().length > 0,
  cPhone: () => method()==="Email" && !$("cPhone").value.trim() ? true : $("cPhone").value.replace(/\D/g,"").length >= 7,
  cEmail: () => { const v=$("cEmail").value.trim(); return method()==="Email" ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) : (!v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)); },
  cMsg:   () => $("cMsg").value.trim().length > 0,
};
const labels = { cName:"Enter your name", cPhone:"Enter a phone number", cEmail:"Enter a valid email address", cMsg:"Write a short message" };
function check(id){
  const ok = rules[id]();
  $(id).setAttribute("aria-invalid", !ok);
  $(id+"Err").hidden = ok;
  return ok;
}
function syncMethod(){
  const m = method();
  document.querySelector('label[for="cEmail"] .opt').textContent = m==="Email" ? "" : "optional";
  $("cPhone").required = m !== "Email";
  $("cEmail").required = m === "Email";
  ["cPhone","cEmail"].forEach(id=>{ if($(id).getAttribute("aria-invalid")==="true") check(id); });
}
document.querySelectorAll("input[name=method]").forEach(r=>r.addEventListener("change", syncMethod));
Object.keys(rules).forEach(id=>{
  $(id).addEventListener("blur", ()=>{ if($(id).value.trim()) check(id); });
  $(id).addEventListener("input", ()=>{ if($(id).getAttribute("aria-invalid")==="true") check(id); });
});
$("formErrors").addEventListener("click", e=>{
  const a = e.target.closest("a[data-field]"); if(!a) return;
  e.preventDefault(); $(a.dataset.field).focus();
});

$("contactForm").addEventListener("submit", async e=>{
  e.preventDefault();
  const bad = Object.keys(rules).filter(id=>!check(id));
  if(bad.length){
    $("formErrors").innerHTML = `<div class="confirm" role="alert" style="border-color:var(--red-hi);background:rgba(211,48,47,.08)"><strong>Check these before sending:</strong><ul style="margin:6px 0 0;padding-left:18px">${bad.map(id=>`<li><a href="#${id}" data-field="${id}">${labels[id]}</a></li>`).join("")}</ul></div>`;
    $("formErrors").focus();
    return;
  }
  $("formErrors").innerHTML = "";
  const btn = $("cSend");
  btn.disabled = true; btn.textContent = "Sending…";
  const name = $("cName").value.trim();
  try {
    const res = await fetch("/api/messages", {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({ name, phone:$("cPhone").value.trim(), email:$("cEmail").value.trim(), method:method(), topic:$("cTopic").value, carId:$("cCar").value, message:$("cMsg").value.trim() })
    });
    const data = await res.json().catch(()=>({}));
    if(!res.ok) throw new Error(data.error || "Something went wrong");
    const how = method()==="Email" ? `by email at ${$("cEmail").value.trim()}` : `by ${method().toLowerCase()} on ${$("cPhone").value.trim()}`;
    $("contactMsg").innerHTML = `<div class="confirm" role="status"><strong>Thanks, ${esc(name.split(" ")[0])}. Your message has been sent.</strong> We’ll get back to you ${esc(how)}.</div>`;
    e.target.reset(); syncMethod();
  } catch(err){
    $("contactMsg").innerHTML = `<div class="confirm" role="alert" style="border-color:var(--red-hi);background:rgba(211,48,47,.08)"><strong>Your message didn’t send.</strong> ${esc(err.message)}. Try again, or call or text 022 529 4271.</div>`;
  } finally {
    btn.disabled = false; btn.textContent = "Send message";
  }
});

init();
