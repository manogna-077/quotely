import { totals, money, STATUSES } from "./quotes.js";

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "");
const fmtTime = (d) => new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function layout(title, body, { app = false } = {}) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · Quotely</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/style.css"></head><body>
${app ? `<header class="top"><a href="/app" class="logo">Quotely</a><nav><a href="/app">Quotes</a><a href="/app/connect">Connect Claude</a><form method="post" action="/logout"><button class="link">Log out</button></form></nav></header>` : ""}
${body}<script src="/fx.js" defer></script></body></html>`;
}

const pill = (s) => `<span class="pill ${s}">${esc(s)}</span>`;

export function landing() {
  return layout("Quotes your clients can accept", `
<div class="hero-wrap">
  <div class="aurora" aria-hidden="true"><i></i><i></i><i></i></div>
  <header class="hero-nav" data-reveal>
    <a href="/" class="logo big">Quotely</a>
    <nav><a href="/">Home</a><a href="#how">How it works</a><a href="/app/connect">Connect Claude</a><a href="/app">Dashboard</a></nav>
    <a class="btn small" href="/app">Open the app <span>→</span></a>
  </header>
  <section class="hero-main">
    <div>
      <span class="eyebrow" data-reveal>Quotes that close</span>
      <h1><span class="w" data-reveal style="--d:120ms">From client call</span><br><span class="w" data-reveal style="--d:220ms">to signed quote</span><br><em class="w swoosh" data-reveal style="--d:320ms">in one chat.</em></h1>
      <p data-reveal style="--d:440ms">Tell your own Claude about the job. Quotely puts the quote online and tells you when the client opens it. The client signs with one click. Quotely has no AI inside it and no AI bill.</p>
      <div class="row" style="gap:22px;--d:540ms" data-reveal>
        <a class="btn shine" href="/app">Start quoting <span>→</span></a>
        <a class="play" href="#how"><i>▶</i> See how it works</a>
      </div>
    </div>
    <div class="story" aria-hidden="true">
      <div class="chat">
        <div class="chat-head"><span class="spark">✦</span> Claude <small>· your plan</small></div>
        <div class="bubble user"><span id="typed"></span><i class="caret"></i></div>
        <div class="bubble claude"><span class="dots"><b></b><b></b><b></b></span><span class="sent">Sent to Quotely ✓</span></div>
      </div>
      <div class="qcard main">
        <div class="row" style="justify-content:space-between"><b>Bloom Cafe</b><span class="pill accepted st">Accepted</span><span class="pill draft st0">Draft</span></div>
        <div class="muted small">Website &amp; brand refresh · Q-1001</div>
        <div class="li"><span>5-page website</span><span>₹55,000</span></div>
        <div class="li"><span>Logo refresh</span><span>₹12,000</span></div>
        <div class="li"><span>20 menu photos</span><span>₹7,000</span></div>
        <div class="li"><span>GST 18%</span><span>₹13,320</span></div>
        <div class="tot"><span>Total</span><b id="qtotal">₹0</b></div>
      </div>
      <div class="ping" id="ping"><span class="live"></span> Riya opened your quote · <b>just now</b></div>
      <div class="stamp" id="stamp">✓ Signed by Riya Sharma</div>
    </div>
  </section>
  <div class="strip">
    <div data-reveal><span class="ic">✦</span>Claude writes the quote</div>
    <div data-reveal><span class="ic">◎</span>Live link for your client</div>
    <div data-reveal><span class="ic">◉</span>Know when it's opened</div>
    <div data-reveal><span class="ic">✓</span>One-click accept &amp; sign</div>
  </div>
</div>
<div class="marquee" aria-hidden="true"><div>
  ${Array(2).fill('<span>No AI bill</span><b>✦</b><span>Live client links</span><b>✦</b><span>Viewed tracking</span><b>✦</b><span>One-click e-sign</span><b>✦</b><span>GST-ready totals</span><b>✦</b><span>Works with your Claude</span><b>✦</b><span>PDF export</span><b>✦</b>').join("")}
</div></div>
<section class="how" id="how">
  <span class="eyebrow light" data-reveal>How it works</span>
  <h2 data-reveal>Claude does the thinking.<br><em>Quotely does the rest.</em></h2>
  <div class="how-grid">
    <div class="how-card" data-reveal><span class="num">01</span><h3>Ask your Claude</h3><p>Describe the job in plain words. Claude prices it, writes the scope and sends it to Quotely using your own plan.</p></div>
    <div class="how-card" data-reveal><span class="num">02</span><h3>Review &amp; tweak</h3><p>Change prices, add lines and set tax or a discount. Totals update as you type, and you copy one link.</p></div>
    <div class="how-card dark" data-reveal><span class="num">03</span><h3>Client signs, you get paid</h3><p>See the moment they open it. They sign in one click, then see your UPI or bank details.</p></div>
  </div>
  <div class="cta" data-reveal>
    <h2>Your next quote is one message away.</h2>
    <a class="btn shine" href="/app/connect">Connect your Claude <span>→</span></a>
  </div>
</section>`);
}

export function login(error) {
  return layout("Log in", `
<main class="auth"><div class="card">
  <div class="logo">Quotely</div><h2 style="margin-top:18px">Welcome back</h2><p class="muted small" style="margin-top:0">Test login: demo / demo1234</p>
  ${error ? `<p class="err">${esc(error)}</p>` : ""}
  <form method="post" action="/login" class="stack">
    <label>Username<input name="username" autocomplete="username" required></label>
    <label>Password<input name="password" type="password" autocomplete="current-password" required></label>
    <button class="btn">Log in →</button>
  </form>
</div></main>`);
}

export function dashboard(rows) {
  const val = (st) => rows.filter((q) => st.includes(q.status)).reduce((s, q) => s + totals(q).total, 0);
  const count = (st) => rows.filter((q) => st.includes(q.status)).length;
  return layout("Quotes", `
<div class="dash-head"><div class="wrap head" style="margin:0 auto">
  <div><span class="eyebrow">Your pipeline</span><h1 style="margin-top:12px">Quotes</h1><div class="muted">Everything Claude drafted and every client move, in one place.</div></div>
  <form method="post" action="/app/new"><button class="btn">+ New quote</button></form></div></div>
<main class="wrap" style="padding-top:0">
  <div class="stats">
    <div data-reveal><span>Out with clients</span><b data-count="${count(["sent", "viewed"])}">0</b><small data-count="${val(["sent", "viewed"])}" data-money="1">₹0</small></div>
    <div data-reveal><span>Opened by client</span><b data-count="${count(["viewed"])}">0</b><small>waiting on decision</small></div>
    <div class="won" data-reveal><span>Won</span><b data-count="${count(["accepted", "paid"])}">0</b><small data-count="${val(["accepted", "paid"])}" data-money="1">₹0</small></div>
    <div data-reveal><span>Paid</span><b data-count="${count(["paid"])}">0</b><small data-count="${val(["paid"])}" data-money="1">₹0</small></div>
  </div>
  ${rows.length ? `<table class="list" data-reveal><thead><tr><th>#</th><th>Quote</th><th>Client</th><th>Status</th><th class="r">Total</th><th>Updated</th></tr></thead><tbody>
  ${rows.map((q) => `<tr data-reveal onclick="location='/app/quotes/${q.id}'">
    <td class="muted">${esc(q.number)}</td>
    <td><b>${esc(q.title || "Untitled quote")}</b>${q.source === "claude" ? ` <span class="tag">via Claude</span>` : ""}</td>
    <td>${esc(q.client_name || "—")}</td><td>${pill(q.status)}</td>
    <td class="r">${money(totals(q).total, q.currency)}</td><td class="muted">${fmtTime(q.updated_at)}</td></tr>`).join("")}
  </tbody></table>` : `<div class="empty card"><h3>No quotes yet</h3><p>Connect Claude and ask it: <i>“Create a quote in Quotely for…”</i>, or start one by hand.</p><a class="btn ghost" href="/app/connect">Connect Claude</a></div>`}
</main>`, { app: true });
}

export function editor(q, base) {
  const link = `${base}/q/${q.public_id}`;
  return layout(q.title || "Quote", `
<main class="wrap">
  <div class="head">
    <div><a href="/app" class="muted">← All quotes</a><h1>${esc(q.number)} ${pill(q.status)}</h1></div>
    <div class="row">
      <button class="btn ghost" id="copy" data-link="${esc(link)}">Copy client link</button>
      <a class="btn ghost" href="${esc(link)}" target="_blank">Preview</a>
      <button class="btn" id="save">Save</button>
    </div>
  </div>
  ${q.source === "claude" ? `<p class="banner">Claude drafted this quote. Check it, edit anything, then send the client link.</p>` : ""}
  <div class="grid">
    <section class="card stack" id="form" data-reveal>
      <label>Title<input name="title" value="${esc(q.title)}"></label>
      <div class="two">
        <label>Client name<input name="client_name" value="${esc(q.client_name)}"></label>
        <label>Client company<input name="client_company" value="${esc(q.client_company)}"></label>
      </div>
      <div class="two">
        <label>Client email<input name="client_email" value="${esc(q.client_email)}"></label>
        <label>Valid until<input name="valid_until" type="date" value="${esc(q.valid_until)}"></label>
      </div>
      <h3>Line items</h3>
      <table class="items"><thead><tr><th>Description</th><th>Qty</th><th>Unit price</th><th class="r">Amount</th><th></th></tr></thead><tbody id="items"></tbody></table>
      <button class="btn ghost small" id="add">+ Add line</button>
      <div class="three">
        <label>Currency<input name="currency" value="${esc(q.currency)}" maxlength="3"></label>
        <label>Tax %<input name="tax_rate" type="number" step="0.01" value="${esc(q.tax_rate)}"></label>
        <label>Discount<input name="discount" type="number" step="0.01" value="${esc(q.discount)}"></label>
      </div>
      <div class="totals" id="totals"></div>
      <label>Scope & notes (client sees this)<textarea name="notes" rows="5">${esc(q.notes)}</textarea></label>
      <label>Payment terms<textarea name="terms" rows="2">${esc(q.terms)}</textarea></label>
      <div class="two">
        <label>From (your name / agency)<input name="from_name" value="${esc(q.from_name)}"></label>
        <label>Your email<input name="from_email" value="${esc(q.from_email)}"></label>
      </div>
      <label>Payment details (shown after acceptance)<textarea name="payment_details" rows="2">${esc(q.payment_details)}</textarea></label>
    </section>
    <aside class="stack">
      <div class="card stack">
        <h3>Status</h3>
        <select name="status" form="none" id="status">${STATUSES.map((s) => `<option ${s === q.status ? "selected" : ""}>${s}</option>`).join("")}</select>
        <small class="muted">Quotely sets "viewed" and "accepted" automatically when the client acts.</small>
      </div>
      ${q.acceptance ? `<div class="card ok"><h3>Accepted ✓</h3><p>Signed by <b>${esc(q.acceptance.name)}</b><br>${fmtTime(q.acceptance.at)}</p></div>` : ""}
      ${q.decline ? `<div class="card no"><h3>Declined</h3><p>${esc(q.decline.reason || "No reason given")}</p></div>` : ""}
      <div class="card"><h3>Activity</h3><ul class="activity">${[...(q.activity || [])].reverse().slice(0, 15).map((a) => `<li><span>${esc(a.event)}</span><small>${fmtTime(a.at)}</small></li>`).join("")}</ul></div>
      <form method="post" action="/app/quotes/${q.id}/delete" onsubmit="return confirm('Delete this quote?')"><button class="link danger">Delete quote</button></form>
    </aside>
  </div>
  <div id="toast"></div>
</main>
<script>window.QUOTE=${JSON.stringify({ id: q.id, items: q.items || [] }).replace(/</g, "\\u003c")};</script>
<script src="/editor.js"></script>`, { app: true });
}

export function clientPage(q, msg) {
  const t = totals(q);
  const m = (n) => money(n, q.currency);
  const expired = q.valid_until && new Date(q.valid_until + "T23:59:59") < new Date() && !["accepted", "paid"].includes(q.status);
  const canAct = !["accepted", "declined", "paid"].includes(q.status) && !expired;
  return layout(q.title || "Quote", `
<div class="doc-top noprint"></div>
<main class="doc">
  <div class="paper" data-reveal>
    <div class="dochead">
      <div><div class="muted small">${esc(q.from_name || "Quote")}</div><h1>${esc(q.title || "Quote")}</h1></div>
      <div class="r"><div class="muted small">Quote</div><b>${esc(q.number)}</b><div class="muted small">Valid until ${fmtDate(q.valid_until)}</div></div>
    </div>
    <div class="parties">
      <div><span class="muted small">For</span><b>${esc(q.client_name)}</b><div>${esc(q.client_company)}</div></div>
      <div><span class="muted small">From</span><b>${esc(q.from_name)}</b><div>${esc(q.from_email)}</div></div>
    </div>
    ${q.notes ? `<div class="notes">${esc(q.notes).replace(/\n/g, "<br>")}</div>` : ""}
    <table class="items doc-items"><thead><tr><th>Item</th><th class="r">Qty</th><th class="r">Price</th><th class="r">Amount</th></tr></thead><tbody>
    ${(q.items || []).map((i) => `<tr><td>${esc(i.description)}</td><td class="r">${i.quantity}</td><td class="r">${m(i.unit_price)}</td><td class="r">${m(i.quantity * i.unit_price)}</td></tr>`).join("")}
    </tbody></table>
    <div class="totals">
      <div><span>Subtotal</span><span>${m(t.subtotal)}</span></div>
      ${t.discount ? `<div><span>Discount</span><span>− ${m(t.discount)}</span></div>` : ""}
      <div><span>Tax (${q.tax_rate}%)</span><span>${m(t.tax)}</span></div>
      <div class="grand"><span>Total</span><span>${m(t.total)}</span></div>
    </div>
    ${q.terms ? `<p class="muted"><b>Terms:</b> ${esc(q.terms)}</p>` : ""}
  </div>

  <div class="paper action noprint" data-reveal style="--d:150ms">
    ${msg ? `<p class="banner">${esc(msg)}</p>` : ""}
    ${q.status === "accepted" || q.status === "paid" ? `
      <div class="${msg ? "just-accepted " : ""}done"><svg viewBox="0 0 52 52" class="tick"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg><h2>Accepted by ${esc(q.acceptance?.name)}</h2></div><p class="muted">${q.acceptance ? fmtTime(q.acceptance.at) : ""}</p>
      ${q.status === "paid" ? `<p><b>Payment received. Thank you!</b></p>` : q.payment_details ? `<h3>How to pay</h3><p>${esc(q.payment_details).replace(/\n/g, "<br>")}</p>` : ""}`
    : q.status === "declined" ? `<h2>This quote was declined</h2>`
    : expired ? `<h2>This quote has expired</h2><p class="muted">Contact ${esc(q.from_name || "the sender")} for an updated quote.</p>`
    : `<h2>Accept this quote</h2>
      <form method="post" action="/q/${q.public_id}/accept" class="stack">
        <label>Type your full name to sign<input name="name" required placeholder="Your full name"></label>
        <label class="check"><input type="checkbox" required> I accept the scope, total of <b>${m(t.total)}</b> and terms above.</label>
        <button class="btn">Accept &amp; sign →</button>
      </form>
      <details><summary>Decline</summary>
        <form method="post" action="/q/${q.public_id}/decline" class="stack"><textarea name="reason" placeholder="Optional: what would change your mind?"></textarea><button class="btn ghost">Decline quote</button></form>
      </details>`}
    <p class="row"><button class="btn ghost small" onclick="print()">Download PDF</button></p>
  </div>
  <p class="foot muted small">Sent with Quotely</p>
</main>`);
}

export function connect(base, key) {
  const url = `${base}/mcp${key ? "/" + key : ""}`;
  return layout("Connect Claude", `
<main class="wrap narrow2">
  <h1>Connect your Claude</h1>
  <p>Quotely has no AI inside it. You connect the Claude you already pay for, and it writes your quotes here.</p>
  <div class="card stack">
    <label>Your MCP link<input readonly value="${esc(url)}" onclick="this.select()"></label>
    <ol>
      <li>Open <b>claude.ai</b> → <b>Settings</b> → <b>Connectors</b>.</li>
      <li>Click <b>Add custom connector</b>. For name, enter <b>Quotely</b>. For the URL, paste the link above. Click <b>Add</b>.</li>
      <li>In a new chat, open the <b>+</b> menu → <b>Connectors</b> and make sure Quotely is turned on.</li>
      <li>Try: <i>“Create a Quotely quote for Riya Sharma at Bloom Cafe: 5-page website, logo refresh, 3 weeks. Budget about ₹75,000.”</i></li>
    </ol>
  </div>
  <h3>What Claude can do</h3>
  <ul><li><b>create_quote</b>: draft a quote with line items, scope and terms</li><li><b>list_quotes</b>: see your pipeline (sent, viewed, accepted, paid)</li><li><b>get_quote</b>: read one quote, including whether the client viewed or signed it</li><li><b>update_quote</b>: change prices, items or status</li></ul>
</main>`, { app: true });
}
