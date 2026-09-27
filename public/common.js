// Shared by every page: helpers, car drawings, car cards, opening hours, copy-phone.
const $ = id => document.getElementById(id);
const esc = t => String(t ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const fmt = n => "$" + Math.round(n).toLocaleString("en-NZ");
const kms = n => Number(n || 0).toLocaleString("en-NZ") + " km";
const weekly = m => m * 12 / 52;
function monthly(price, down = Math.round(price * 0.1), apr = 12.9, term = 60){
  const P = Math.max(price - down, 0), r = apr / 100 / 12;
  return r === 0 ? P / term : P * r / (1 - Math.pow(1 + r, -term));
}
const photos = c => Array.isArray(c.photos) ? c.photos.filter(Boolean) : [];
const isSold = c => c && c.status === "sold";
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Body styles, in the order shown on the site. "value" is what's stored on each car.
const BODY_TYPES = [
  {value:"Hatchback",     label:"Hatchback"},
  {value:"Sedan",         label:"Sedan"},
  {value:"Station Wagon", label:"Station Wagon"},
  {value:"SUV",           label:"SUV"},
  {value:"Ute",           label:"Ute"},
  {value:"People Mover",  label:"People Mover/Van"},
  {value:"Coupe",         label:"Coupe"},
];

// Side-on car drawings, facing right. hy/ty = headlight/taillight height, tx = taillight x.
const SHAPES = {
  Sedan:{w:[80,244],r:18,hy:74,ty:76,tx:20,body:"M20 92 L22 74 Q24 66 40 64 L92 60 L128 38 Q136 34 150 34 L210 34 Q224 34 234 42 L262 62 L292 68 Q302 70 302 80 L302 92 Z",win:["M100 60 L132 40 L176 40 L176 60 Z","M184 40 L210 40 Q220 40 228 46 L246 60 L184 60 Z"]},
  SUV:{w:[78,246],r:20,hy:64,ty:64,tx:20,body:"M18 94 L18 62 Q18 52 30 50 L60 48 L84 26 Q88 22 98 22 L240 22 Q252 22 258 30 L276 50 L296 56 Q304 58 304 68 L304 94 Z",win:["M92 48 L108 30 L168 30 L168 48 Z","M176 30 L236 30 Q244 30 248 36 L258 48 L176 48 Z"]},
  Ute:{w:[70,250],r:20,hy:64,ty:64,tx:18,body:"M16 94 L16 56 L150 56 L150 30 Q150 22 160 22 L214 22 Q224 22 230 30 L246 52 L292 58 Q304 60 304 72 L304 94 Z",win:["M160 30 L212 30 L232 52 L160 52 Z"]},
  Coupe:{w:[80,246],r:18,hy:76,ty:78,tx:20,body:"M20 92 L22 76 Q24 68 40 66 L100 60 L140 40 Q148 36 160 36 L196 36 Q212 36 226 46 L256 64 L294 70 Q304 72 304 82 L304 92 Z",win:["M112 60 L144 42 L196 42 Q206 42 216 48 L236 60 Z"]},
  Hatchback:{w:[76,238],r:18,hy:72,ty:62,tx:24,body:"M24 92 L24 58 Q26 46 40 44 L60 30 Q66 26 76 26 L170 26 Q182 26 192 34 L226 58 L284 66 Q296 68 296 80 L296 92 Z",win:["M66 44 L78 34 L124 34 L124 50 L62 50 Z","M132 34 L168 34 Q178 34 186 40 L206 50 L132 50 Z"]},
  "Station Wagon":{w:[78,246],r:18,hy:70,ty:62,tx:18,body:"M18 92 L18 56 Q18 44 30 42 L58 40 L90 28 Q96 26 104 26 L204 26 Q216 26 226 34 L256 58 L292 64 Q302 66 302 78 L302 92 Z",win:["M36 52 L38 44 L62 42 L94 32 L128 32 L128 52 Z","M136 32 L200 32 Q210 32 218 38 L236 52 L136 52 Z"]},
  "People Mover":{w:[70,250],r:20,hy:66,ty:58,tx:16,body:"M16 94 L16 40 Q16 22 34 20 L218 20 Q232 20 242 30 L276 56 L296 62 Q304 64 304 76 L304 94 Z",win:["M28 54 L30 30 L96 30 L96 54 Z","M104 30 L170 30 L170 54 L104 54 Z","M178 30 L220 30 Q228 30 234 36 L252 54 L178 54 Z"]},
};
SHAPES.Truck = SHAPES.Ute;   // older listings

let svgCount = 0;
function carSVG(c){
  const s = SHAPES[c.body] || SHAPES.Sedan, gid = "g" + (++svgCount);
  const cy = s.r === 20 ? 96 : 94;
  const wheels = s.w.map(x=>`<circle cx="${x}" cy="${cy}" r="${s.r}" fill="#0b0b0b" stroke="#2c2828" stroke-width="3"/><circle cx="${x}" cy="${cy}" r="${s.r*0.5}" fill="#8c8784"/><circle cx="${x}" cy="${cy}" r="${s.r*0.18}" fill="#2a2626"/>`).join("");
  return `<svg viewBox="0 0 320 124" role="img" aria-label="${esc(c.colorName || "")} ${esc(String(c.body || "").toLowerCase())} illustration">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient></defs>
    <ellipse cx="162" cy="${cy + 18}" rx="150" ry="7" fill="#000" opacity=".55"/>
    <path d="${s.body}" style="fill:${esc(c.color || "#b8bcc2")}"/>
    <path d="${s.body}" fill="url(#${gid})"/>
    ${s.win.map(w=>`<path d="${w}" fill="#161a1f" opacity=".92"/>`).join("")}
    <rect x="286" y="${s.hy}" width="14" height="5" rx="2" fill="#f4f2ef" opacity=".85"/>
    <rect x="${s.tx}" y="${s.ty}" width="8" height="6" rx="1" fill="#d3302f"/>
    ${wheels}
  </svg>`;
}

// Each car has its own page: /car/MJ1044-2018-toyota-hilux-sr5
const carSlug = c => `${c.year} ${c.make} ${c.model} ${c.trim || ""}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const carUrl = c => `/car/${encodeURIComponent(c.id)}-${carSlug(c)}`;

const HEART = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.4C.9 8.2 3.3 4.5 7 4.5c2.1 0 3.6 1.2 5 3 1.4-1.8 2.9-3 5-3 3.7 0 6.1 3.7 4.6 7.1C19.5 16.4 12 21 12 21z"/></svg>`;
const bodyLabel = v => (BODY_TYPES.find(b=>b.value===v) || {label:v}).label;

// One car card. href = where the card goes; heart = show the save button (stock page).
function carCard(c, {href, heart = false, isSaved = false} = {}){
  const pics = photos(c), sold = isSold(c);
  return `<article class="card${sold ? " is-sold" : ""}" data-id="${esc(c.id)}">
    <div class="stage">
      <span class="stock">#${esc(c.id)}</span>
      ${sold ? `<span class="badge sold">Sold</span>` : c.tag ? `<span class="badge${c.tag==="Just in" ? "" : " alt"}">${esc(c.tag)}</span>` : ""}
      ${heart ? `<button class="heart" type="button" data-save="${esc(c.id)}" aria-pressed="${isSaved}" aria-label="Save ${esc(c.make)} ${esc(c.model)}">${HEART}</button>` : ""}
      ${pics.length ? `<img src="${esc(pics[0])}" alt="${esc(`${c.colorName} ${c.year} ${c.make} ${c.model}`)}" loading="lazy" decoding="async">${pics.length > 1 ? `<span class="photo-count">${pics.length} photos</span>` : ""}` : carSVG(c)}
    </div>
    <div class="card-body">
      <h3><small>${esc(c.year)} · ${esc(bodyLabel(c.body))}</small><a class="card-link" href="${esc(href || carUrl(c))}">${esc(`${c.make} ${c.model} ${c.trim || ""}`)}</a></h3>
      <div class="specs"><span>${kms(c.km)}</span>${c.drive ? `<span>${esc(c.drive)}</span>` : ""}${c.trans ? `<span>${esc(c.trans)}</span>` : ""}</div>
      <div class="price-row">${sold
        ? `<span class="price sold-text">Sold</span><span class="monthly">No longer available</span>`
        : `<span class="price">${fmt(c.price)}</span><span class="monthly">about ${fmt(weekly(monthly(c.price)))}/wk</span>`}</div>
    </div>
  </article>`;
}

// Data from the server (fetched once per page)
let _cars, _site;
const getCars = () => _cars ||= fetch("/api/cars").then(r=>{ if(!r.ok) throw new Error("cars"); return r.json(); });
const getSite = () => _site ||= fetch("/api/site").then(r=>r.json());

// Opening hours in the footer, with today highlighted (Auckland time)
function aucklandDay(){
  try { return new Date().toLocaleDateString("en-NZ", {weekday:"long", timeZone:"Pacific/Auckland"}); } catch(e){ return ""; }
}
getSite().then(site=>{
  const body = $("hoursBody");
  if(body && Array.isArray(site.hours)){
    const today = aucklandDay();
    body.innerHTML = site.hours.map(([d,h])=>`<tr class="${d===today ? "today" : ""}"><td>${esc(d)}</td><td>${esc(h)}</td></tr>`).join("");
  }
}).catch(()=>{});

// Any "Copy number" button (id="copyPhone") next to an element with id="phoneTxt"
document.addEventListener("click", e=>{
  const btn = e.target.closest("#copyPhone"); if(!btn) return;
  const label = btn.textContent;
  const done = ()=>{ btn.textContent = "Copied"; setTimeout(()=>btn.textContent = label, 1500); };
  const select = ()=>{ const el = $("phoneTxt"); if(!el) return; const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); };
  try { navigator.clipboard.writeText("022 529 4271").then(done, select); } catch(err){ select(); }
});

// Links like /contact#book: make sure we land on that section once the page has settled.
window.addEventListener("load", ()=>{
  const id = location.hash.slice(1);
  if(!id || id.startsWith("car-")) return;
  const el = document.getElementById(id);
  if(el && Math.abs(el.getBoundingClientRect().top) > 120) el.scrollIntoView();
});

// Phone menu: the top links are hidden on small screens, so add a Menu button that shows them.
(function phoneMenu(){
  const nav = document.querySelector(".nav"), list = nav?.querySelector("ul");
  if(!list) return;
  list.id = "navLinks";
  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "menu-btn";
  btn.setAttribute("aria-controls", "navLinks"); btn.setAttribute("aria-expanded", "false");
  btn.innerHTML = `<span aria-hidden="true"></span><b class="menu-label">Menu</b>`;
  btn.setAttribute("aria-label", "Menu");
  nav.querySelector(".wrap").appendChild(btn);
  const set = open => { nav.classList.toggle("menu-open", open); btn.setAttribute("aria-expanded", open); };
  btn.addEventListener("click", ()=>set(!nav.classList.contains("menu-open")));
  list.addEventListener("click", e=>{ if(e.target.closest("a")) set(false); });
  document.addEventListener("keydown", e=>{ if(e.key==="Escape") set(false); });
})();

// Payment calculator (Finance page and each car page). Needs the #calc form markup.
function initCalc(startPrice){
  if(!$("calc")) return;
  const calc = () => {
    const p = +$("cPrice").value, d = Math.min(+$("cDown").value, p), apr = Math.max(+$("cApr").value || 0, 0), t = +$("cTerm").value;
    const m = monthly(p, d, apr, t);
    $("cPriceV").textContent = fmt(p);
    $("cDownV").textContent = fmt(d);
    $("cOut").textContent = fmt(weekly(m));
    $("cMonth").textContent = `${fmt(m)} per month`;
    $("cFine").textContent = `Financing ${fmt(p - d)} over ${t} months. Total interest ≈ ${fmt(m * t - (p - d))}.`;
  };
  if(startPrice > 0){
    const r = $("cPrice");
    if(startPrice > +r.max) r.max = Math.ceil(startPrice / 1000) * 1000;
    r.step = 10;   // keep $38,990 as $38,990 rather than rounding to $39,000
    r.value = startPrice;
  }
  $("calc").addEventListener("input", calc);
  $("calc").addEventListener("submit", e=>e.preventDefault());
  calc();
}

// Light/dark toggle. Dark is the default; the choice is remembered in this browser only.
(function themeToggle(){
  const root = document.documentElement;
  const actions = document.querySelector(".nav .nav-actions");
  if(!actions) return;
  const meta = document.querySelector('meta[name="theme-color"]');
  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "theme-btn";
  btn.innerHTML = `<svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="currentColor"/></svg>` +
    `<svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
  // On phones and tablets the switch lives inside the Menu instead (no room in the top bar)
  const list = document.getElementById("navLinks");
  const item = document.createElement("li");
  item.className = "menu-theme";
  item.innerHTML = `<button type="button">${btn.innerHTML}<span></span></button>`;
  const sync = () => {
    const light = root.dataset.theme === "light";
    const label = light ? "Switch to dark mode" : "Switch to light mode";
    btn.setAttribute("aria-label", label);
    btn.title = label;
    item.querySelector("span").textContent = light ? "Dark mode" : "Light mode";
    if(meta) meta.content = light ? "#f5f3f0" : "#0c0c0c";
  };
  const toggle = () => {
    const light = root.dataset.theme !== "light";
    if(light) root.dataset.theme = "light"; else delete root.dataset.theme;
    try { localStorage.setItem("mj-theme", light ? "light" : "dark"); } catch(e){}
    sync();
  };
  btn.addEventListener("click", toggle);
  item.querySelector("button").addEventListener("click", e=>{ e.stopPropagation(); toggle(); });
  actions.prepend(btn);
  if(list) list.appendChild(item);
  sync();
})();
