// Home page: body-style tiles, highlighted cars, finance teaser.

// Old single-page links (/#inventory, /#car-MJ1041 …) now live on their own pages.
(function redirectOldLinks(){
  const h = location.hash;
  const map = {"#inventory":"/cars", "#finance":"/finance", "#why":"/why", "#visit":"/contact#book"};
  if(map[h]) location.replace(map[h]);
  else if(/^#car-/.test(h)) location.replace("/cars" + h);   // the stock page forwards it to the car's own page
})();

async function init(){
  let all = [], failed = false;
  try { all = await getCars(); } catch(e){ failed = true; }
  const cars = all.filter(c=>!isSold(c));   // only cars still for sale count here

  // Search our vehicles: one tile per body style, with how many are in stock
  $("bodyTiles").innerHTML = BODY_TYPES.filter(b=>b.value!=="Coupe" || cars.some(c=>c.body==="Coupe")).map(b=>{
    const n = cars.filter(c=>c.body===b.value).length;
    return `<a class="body-tile" href="/cars?body=${encodeURIComponent(b.value)}">
      ${carSVG({body:b.value, color:"var(--tile-car)", colorName:"", id:"tile"})}
      <strong>${esc(b.label)}</strong>
      <small>${n ? `${n} in stock` : "Ask us"}</small>
    </a>`;
  }).join("");

  $("featured").removeAttribute("aria-busy");
  if(!failed) $("statCount").textContent = cars.length;
  if(failed || !cars.length){
    $("statFromBox").hidden = true;
    $("featured").innerHTML = `<div class="empty" style="grid-column:1/-1">${failed
      ? `We couldn’t load our cars just now. <a href="/cars">Try the stock page</a> or call 022 529 4271.`
      : `New stock is on its way. Call 022 529 4271 or <a href="/contact?topic=Buying%20a%20car#message">tell us what you’re after</a>.`}</div>`;
    return;
  }
  // Highlighted cars: the ones ticked "Highlight on the home page" in admin, otherwise the newest arrivals
  const picked = cars.filter(c=>c.featured);
  const list = (picked.length ? picked : [...cars].sort((a,b)=>a.added-b.added)).slice(0, 6);
  $("featured").innerHTML = list.map(c=>carCard(c)).join("");

  const cheapest = Math.min(...cars.map(c=>c.price));
  $("statFrom").textContent = fmt(cheapest);
  // Only claim a weekly figure once it's worked out from a real car's price
  $("finTitle").innerHTML = `Drive away from <span>${fmt(weekly(monthly(cheapest)))}</span> a week`;
  $("finNote").hidden = false;   // explains how that weekly figure was worked out
}
init();
