// Business logic shared by the web app and the MCP server. Plain arithmetic — no AI.
import * as db from "./db.js";

export const STATUSES = ["draft", "sent", "viewed", "accepted", "declined", "paid"];

export function totals(q) {
  const subtotal = (q.items || []).reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unit_price) || 0), 0);
  const discount = Math.min(Number(q.discount) || 0, subtotal);
  const taxable = subtotal - discount;
  const tax = taxable * ((Number(q.tax_rate) || 0) / 100);
  return { subtotal: round(subtotal), discount: round(discount), tax: round(tax), total: round(taxable + tax) };
}
const round = (n) => Math.round(n * 100) / 100;

export function money(n, currency = "INR") {
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(n);
  } catch {
    return `${currency} ${Number(n).toFixed(2)}`;
  }
}

function cleanItems(items = []) {
  return items
    .map((i) => ({
      description: String(i.description || "").trim(),
      quantity: Number(i.quantity) || 0,
      unit_price: Number(i.unit_price) || 0,
    }))
    .filter((i) => i.description);
}

const FIELDS = ["title", "client_name", "client_email", "client_company", "currency", "tax_rate",
  "discount", "notes", "terms", "valid_until", "from_name", "from_email", "payment_details"];

export async function create(input, source = "web") {
  const now = new Date().toISOString();
  const valid = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
  const q = {
    id: db.newId(),
    public_id: db.newPublicId(),
    number: await db.nextNumber(),
    status: "draft",
    currency: "INR",
    tax_rate: 18,
    discount: 0,
    valid_until: valid,
    created_at: now,
    source,
    activity: [{ at: now, event: source === "claude" ? "Created by Claude" : "Created" }],
  };
  for (const f of FIELDS) if (input[f] !== undefined && input[f] !== null) q[f] = input[f];
  q.items = cleanItems(input.items);
  q.currency = String(q.currency || "INR").toUpperCase();
  return db.save(q);
}

export async function update(id, input, who = "Edited") {
  const q = await db.get(id);
  if (!q) return null;
  for (const f of FIELDS) if (input[f] !== undefined) q[f] = input[f];
  if (input.items) q.items = cleanItems(input.items);
  if (input.status && STATUSES.includes(input.status) && input.status !== q.status) {
    q.status = input.status;
    q.activity.push({ at: new Date().toISOString(), event: `Marked as ${input.status}` });
  }
  q.currency = String(q.currency || "INR").toUpperCase();
  q.activity.push({ at: new Date().toISOString(), event: who });
  return db.save(q);
}

export function publicUrl(q, base) { return `${base}/q/${q.public_id}`; }
export function editUrl(q, base) { return `${base}/app/quotes/${q.id}`; }

// Shape returned to Claude: compact, with links and totals.
export function summary(q, base) {
  const t = totals(q);
  return {
    id: q.id,
    number: q.number,
    title: q.title,
    client: q.client_name,
    status: q.status,
    total: money(t.total, q.currency),
    valid_until: q.valid_until,
    client_link: publicUrl(q, base),
    edit_link: editUrl(q, base),
  };
}
