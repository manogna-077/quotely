// Quote editor: line items, live totals, save. Plain arithmetic, no AI.
(function () {
  const Q = window.QUOTE;
  const tbody = document.getElementById("items");
  const field = (n) => document.querySelector(`#form [name="${n}"]`);
  let dirty = false;

  const fmt = (n) => {
    const cur = (field("currency").value || "INR").toUpperCase();
    try { return new Intl.NumberFormat("en-IN", { style: "currency", currency: cur }).format(n); }
    catch { return cur + " " + n.toFixed(2); }
  };

  function row(it = { description: "", quantity: 1, unit_price: 0 }) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td><input class="d" placeholder="Description"></td>
      <td><input class="q" type="number" step="any"></td>
      <td><input class="p" type="number" step="any"></td>
      <td class="r amt"></td><td><button class="x" title="Remove">×</button></td>`;
    tr.querySelector(".d").value = it.description;
    tr.querySelector(".q").value = it.quantity;
    tr.querySelector(".p").value = it.unit_price;
    tr.querySelector(".x").onclick = () => { tr.remove(); changed(); };
    tbody.appendChild(tr);
  }

  function items() {
    return [...tbody.querySelectorAll("tr")].map((tr) => ({
      description: tr.querySelector(".d").value,
      quantity: parseFloat(tr.querySelector(".q").value) || 0,
      unit_price: parseFloat(tr.querySelector(".p").value) || 0,
    }));
  }

  function recalc() {
    let sub = 0;
    tbody.querySelectorAll("tr").forEach((tr) => {
      const a = (parseFloat(tr.querySelector(".q").value) || 0) * (parseFloat(tr.querySelector(".p").value) || 0);
      tr.querySelector(".amt").textContent = fmt(a);
      sub += a;
    });
    const disc = Math.min(parseFloat(field("discount").value) || 0, sub);
    const rate = parseFloat(field("tax_rate").value) || 0;
    const tax = (sub - disc) * rate / 100;
    document.getElementById("totals").innerHTML =
      `<div><span>Subtotal</span><span>${fmt(sub)}</span></div>` +
      (disc ? `<div><span>Discount</span><span>− ${fmt(disc)}</span></div>` : "") +
      `<div><span>Tax (${rate}%)</span><span>${fmt(tax)}</span></div>` +
      `<div class="grand"><span>Total</span><span>${fmt(sub - disc + tax)}</span></div>`;
  }

  function changed() { dirty = true; recalc(); }

  function toast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg; t.className = "show";
    setTimeout(() => (t.className = ""), 1800);
  }

  async function save() {
    const body = { items: items(), status: document.getElementById("status").value };
    document.querySelectorAll("#form [name]").forEach((el) => {
      body[el.name] = el.type === "number" ? parseFloat(el.value) || 0 : el.value;
    });
    const r = await fetch(`/api/quotes/${Q.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (r.ok) { dirty = false; toast("Saved"); setTimeout(() => location.reload(), 600); }
    else toast("Save failed");
  }

  (Q.items.length ? Q.items : [undefined]).forEach(row);
  recalc();
  document.getElementById("form").addEventListener("input", changed);
  document.getElementById("status").addEventListener("change", () => (dirty = true));
  document.getElementById("add").onclick = (e) => { e.preventDefault(); row(); changed(); tbody.lastChild.querySelector(".d").focus(); };
  document.getElementById("save").onclick = save;
  document.getElementById("copy").onclick = async (e) => {
    await navigator.clipboard.writeText(e.target.dataset.link);
    toast("Client link copied");
  };
  document.addEventListener("keydown", (e) => { if ((e.metaKey || e.ctrlKey) && e.key === "s") { e.preventDefault(); save(); } });
  window.addEventListener("beforeunload", (e) => { if (dirty) e.preventDefault(); });
})();
