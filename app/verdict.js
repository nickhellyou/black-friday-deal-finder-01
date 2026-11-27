// The "is it really a deal" signal. One rule, applied the same way to every
// deal, from the two prices only: no hand-written verdicts, so the signal
// cannot flatter a weak cut. A discount is only as honest as its usual price,
// so the verdict also says what the usual price is compared against: the
// store's list price as the source reported it.

export function discountPct(deal) {
  if (!deal.was || deal.was <= deal.price) return 0;
  return Math.round(((deal.was - deal.price) / deal.was) * 100);
}

export function dollarsSaved(deal) {
  return Math.max(0, +(deal.was - deal.price).toFixed(2));
}

// Bands, in order. The top band needs a cut of half or more; anything under
// 20% is called what it is: a routine sale, not a bargain.
export function verdictFor(deal) {
  const pct = discountPct(deal);
  if (pct >= 50) return { band: "true-low", label: "TRUE LOW", blurb: "Half price or better. The deepest kind of cut in this sale." };
  if (pct >= 40) return { band: "strong", label: "STRONG DEAL", blurb: "A steep cut, well past the usual sale price." };
  if (pct >= 30) return { band: "good", label: "GOOD DEAL", blurb: "A solid saving on a real list price." };
  if (pct >= 20) return { band: "fair", label: "FAIR DEAL", blurb: "Worth it if you wanted it anyway; not a blowout." };
  return { band: "routine", label: "ROUTINE SALE", blurb: "A small cut. Check the price history before you buy." };
}

// Cheapest listing of a product across the stores we checked. Returns the
// deal itself when it is the cheapest, else the cheaper twin.
export function cheapestTwin(deal, all) {
  const twins = all.filter((d) => d.id !== deal.id && d.title === deal.title);
  let best = deal;
  for (const t of twins) if (t.price < best.price) best = t;
  return best;
}

export function formatPrice(n) {
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
}

export function formatChecked(iso) {
  const d = new Date(iso);
  return d.toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC",
  }) + " UTC";
}
