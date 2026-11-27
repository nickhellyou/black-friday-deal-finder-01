// DealScout: renders the deal board, search, filters, sorting and the detail
// view. Everything runs from the static data in deals.js; no network request
// is made at runtime. State lives in the URL hash so a view can be linked:
// #/ for the board, #/deal/<id> for one deal, with ?q=, ?cat=, ?store=,
// ?min= and ?sort= staging a filtered board (used by the screenshots).
import { deals, STORES, CATEGORIES, CHECKED_AT } from "./deals.js";
import { discountPct, dollarsSaved, verdictFor, cheapestTwin, formatPrice, formatChecked } from "./verdict.js";

const root = document.getElementById("app");

const SORTS = {
  discount: { label: "Biggest discount", fn: (a, b) => discountPct(b) - discountPct(a) || dollarsSaved(b) - dollarsSaved(a) },
  saved: { label: "Most dollars saved", fn: (a, b) => dollarsSaved(b) - dollarsSaved(a) },
  priceAsc: { label: "Price: low to high", fn: (a, b) => a.price - b.price },
  priceDesc: { label: "Price: high to low", fn: (a, b) => b.price - a.price },
  name: { label: "Name A to Z", fn: (a, b) => a.title.localeCompare(b.title) },
};

function readState() {
  const hash = location.hash || "#/";
  const [path, query] = hash.slice(2).split("?");
  const params = new URLSearchParams(query || "");
  return {
    view: path.startsWith("deal/") ? "deal" : "board",
    dealId: path.startsWith("deal/") ? path.slice(5) : null,
    q: params.get("q") || "",
    cat: params.get("cat") || "All",
    store: params.get("store") || "All",
    min: Number(params.get("min") || 0),
    sort: SORTS[params.get("sort")] ? params.get("sort") : "discount",
  };
}

function writeState(s) {
  const params = new URLSearchParams();
  if (s.q) params.set("q", s.q);
  if (s.cat !== "All") params.set("cat", s.cat);
  if (s.store !== "All") params.set("store", s.store);
  if (s.min > 0) params.set("min", String(s.min));
  if (s.sort !== "discount") params.set("sort", s.sort);
  const qs = params.toString();
  location.hash = "#/" + (qs ? "?" + qs : "");
}

function filterDeals(s) {
  const q = s.q.trim().toLowerCase();
  return deals
    .filter((d) => (s.cat === "All" || d.category === s.cat))
    .filter((d) => (s.store === "All" || d.store === s.store))
    .filter((d) => discountPct(d) >= s.min)
    .filter((d) => !q || d.title.toLowerCase().includes(q) || d.store.toLowerCase().includes(q) || d.category.toLowerCase().includes(q))
    .sort(SORTS[s.sort].fn);
}

function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function cardHtml(d) {
  const pct = discountPct(d);
  const v = verdictFor(d);
  const best = cheapestTwin(d, deals);
  const cheapestHere = best.id === d.id;
  return `<article class="card">
    <div class="card-top"><span class="store">${esc(d.store)}</span><span class="cat">${esc(d.category)}</span></div>
    <h3><a href="#/deal/${d.id}">${esc(d.title)}</a></h3>
    <div class="prices"><span class="sale">${formatPrice(d.price)}</span><span class="was">${formatPrice(d.was)}</span><span class="pct">-${pct}%</span></div>
    <div class="verdict ${v.band}">${v.label}${cheapestHere ? "" : " · cheaper at " + esc(best.store)}</div>
    <p class="save">You save ${formatPrice(dollarsSaved(d))} (${pct}% off list)</p>
    <div class="card-foot">
      <a class="buy" href="${esc(d.url)}" target="_blank" rel="noopener">View at ${esc(d.store)} &rarr;</a>
      <span class="checked">Checked ${formatChecked(d.checked)}</span>
    </div>
  </article>`;
}

function boardHtml(s, list) {
  const total = deals.length;
  const bestPct = Math.max(...deals.map(discountPct));
  const bestSave = Math.max(...deals.map(dollarsSaved));
  const options = (items, current) => items.map((x) => `<option ${x === current ? "selected" : ""}>${esc(x)}</option>`).join("");
  const minOptions = [0, 20, 30, 40, 50].map((m) => `<option value="${m}" ${s.min === m ? "selected" : ""}>${m === 0 ? "Any discount" : m + "% off or more"}</option>`).join("");
  const sortOptions = Object.entries(SORTS).map(([k, v]) => `<option value="${k}" ${s.sort === k ? "selected" : ""}>${v.label}</option>`).join("");
  return `
  <section class="hero">
    <p class="kicker">BLACK FRIDAY &middot; CYBER MONDAY &middot; 27&ndash;30 NOV 2026</p>
    <h1>Real deals. Checked today.<br>No inflated “was” prices.</h1>
    <p class="lede">Every deal below was found and price-checked by hand on ${formatChecked(CHECKED_AT)}.
    Each card shows the sale price, the usual price, the discount, the store link and the check time —
    plus an honest verdict on whether it is really a deal.</p>
    <div class="stats">
      <div><strong>${total}</strong><span>verified deals</span></div>
      <div><strong>${STORES.length}</strong><span>stores</span></div>
      <div><strong>${CATEGORIES.length}</strong><span>categories</span></div>
      <div><strong>up to ${bestPct}%</strong><span>biggest cut</span></div>
      <div><strong>${formatPrice(bestSave)}</strong><span>biggest saving</span></div>
    </div>
  </section>
  <section class="controls" aria-label="Search and filter deals">
    <input id="q" type="search" placeholder="Search deals, stores, categories…" value="${esc(s.q)}" aria-label="Search deals">
    <select id="cat" aria-label="Filter by category"><option>All</option>${options(CATEGORIES, s.cat)}</select>
    <select id="store" aria-label="Filter by store"><option>All</option>${options(STORES, s.store)}</select>
    <select id="min" aria-label="Minimum discount">${minOptions}</select>
    <select id="sort" aria-label="Sort deals">${sortOptions}</select>
  </section>
  <p class="count"><strong>${list.length}</strong> of ${total} deals${s.q || s.cat !== "All" || s.store !== "All" || s.min > 0 ? " match your filters" : " shown"} &middot; sorted by ${esc(SORTS[s.sort].label.toLowerCase())}</p>
  <section class="grid">${list.map(cardHtml).join("") || `<p class="empty">No deals match. Loosen the filters and try again.</p>`}</section>
  <section class="method">
    <h2>How the verdict works</h2>
    <p>One rule, applied to every deal the same way: <strong>50%+ off is a TRUE LOW</strong>,
    40–49% is a <strong>STRONG DEAL</strong>, 30–39% a <strong>GOOD DEAL</strong>, 20–29% a
    <strong>FAIR DEAL</strong>, and under 20% a <strong>ROUTINE SALE</strong>. The discount is
    always sale price vs the usual price the source reported. Where the same product is cheaper
    at another store we checked, the card says so — and the detail page compares them side by side.</p>
    <p class="fine">Prices were read on 27 Nov 2026 from the deal sources named on each deal.
    Stores change prices fast: always confirm the price at checkout. Links open the store's own
    search for the exact product. This site is not affiliated with any store.</p>
  </section>`;
}

function detailHtml(d) {
  const pct = discountPct(d);
  const v = verdictFor(d);
  const twins = deals.filter((x) => x.title === d.title);
  const rows = twins
    .slice()
    .sort((a, b) => a.price - b.price)
    .map((t) => `<tr${t.id === d.id ? ' class="here"' : ""}><td>${esc(t.store)}</td><td>${formatPrice(t.price)}</td><td>${formatPrice(t.was)}</td><td>-${discountPct(t)}%</td><td><a href="${esc(t.url)}" target="_blank" rel="noopener">View &rarr;</a></td></tr>`)
    .join("");
  return `
  <p class="back"><a href="#/">&larr; All deals</a></p>
  <article class="detail">
    <div class="card-top"><span class="store">${esc(d.store)}</span><span class="cat">${esc(d.category)}</span></div>
    <h1>${esc(d.title)}</h1>
    <div class="prices big"><span class="sale">${formatPrice(d.price)}</span><span class="was">${formatPrice(d.was)}</span><span class="pct">-${pct}%</span></div>
    <p class="save">You save <strong>${formatPrice(dollarsSaved(d))}</strong> — ${pct}% off the usual price of ${formatPrice(d.was)}.</p>
    <div class="verdict ${v.band} big">${v.label}</div>
    <p class="blurb">${esc(v.blurb)}</p>
    <h2>Why we call it that</h2>
    <p>${esc(d.note)}</p>
    <h2>Compare the same product</h2>
    <table class="compare"><thead><tr><th>Store</th><th>Sale</th><th>Usual</th><th>Off</th><th></th></tr></thead><tbody>${rows}</tbody></table>
    <h2>Checked</h2>
    <p>Price read ${formatChecked(d.checked)}.<br>Source: ${esc(d.source)}.<br>
    Link opens the store's own search for this exact product.</p>
    <p><a class="buy big" href="${esc(d.url)}" target="_blank" rel="noopener">View at ${esc(d.store)} &rarr;</a></p>
  </article>`;
}

function render() {
  const s = readState();
  if (s.view === "deal") {
    const d = deals.find((x) => x.id === s.dealId);
    root.innerHTML = d ? detailHtml(d) : `<p class="empty">That deal is not on the board. <a href="#/">Back to all deals</a>.</p>`;
    document.title = d ? `${d.title} — DealScout` : "DealScout";
    window.scrollTo(0, 0);
    window.__shotReady = true;
    return;
  }
  const list = filterDeals(s);
  root.innerHTML = boardHtml(s, list);
  document.title = "DealScout — Real Black Friday deals, checked 27 Nov 2026";
  const q = document.getElementById("q");
  const cat = document.getElementById("cat");
  const store = document.getElementById("store");
  const min = document.getElementById("min");
  const sort = document.getElementById("sort");
  const commit = () => writeState({ ...readState(), q: q.value, cat: cat.value, store: store.value, min: Number(min.value), sort: sort.value });
  q.addEventListener("input", commit);
  cat.addEventListener("change", commit);
  store.addEventListener("change", commit);
  min.addEventListener("change", commit);
  sort.addEventListener("change", commit);
  window.__shotReady = true;
}

window.addEventListener("hashchange", render);
render();
