// Finance page: payment calculator. /finance?price=16990 starts it at that car's price.
function calc(){
  const p = +$("cPrice").value, d = Math.min(+$("cDown").value, p), apr = Math.max(+$("cApr").value || 0, 0), t = +$("cTerm").value;
  const m = monthly(p, d, apr, t);
  $("cPriceV").textContent = fmt(p);
  $("cDownV").textContent = fmt(d);
  $("cOut").textContent = fmt(weekly(m));
  $("cMonth").textContent = `${fmt(m)} per month`;
  $("cFine").textContent = `Financing ${fmt(p - d)} over ${t} months. Total interest ≈ ${fmt(m * t - (p - d))}.`;
}
$("calc").addEventListener("input", calc);
$("calc").addEventListener("submit", e=>e.preventDefault());

const start = +new URLSearchParams(location.search).get("price");
if(start > 0){
  const r = $("cPrice");
  if(start > +r.max) r.max = Math.ceil(start / 1000) * 1000;
  r.step = 10;   // so $38,990 stays $38,990 rather than rounding to $39,000
  r.value = start;
}
calc();
