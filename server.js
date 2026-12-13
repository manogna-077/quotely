import express from "express";
import crypto from "node:crypto";
import * as db from "./db.js";
import * as Q from "./quotes.js";
import * as V from "./views.js";
import { mcpHandler } from "./mcp.js";

const app = express();
app.set("trust proxy", true);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false }));
app.use(express.static("public"));

const USER = process.env.APP_USER || "demo";
const PASS = process.env.APP_PASSWORD || "demo1234";
const SECRET = process.env.SESSION_SECRET || "dev-secret-change-me";
const base = (req) => process.env.PUBLIC_URL?.replace(/\/$/, "") || `${req.protocol}://${req.get("host")}`;

// --- tiny signed-cookie login -------------------------------------------------
const sign = (v) => v + "." + crypto.createHmac("sha256", SECRET).update(v).digest("base64url");
function loggedIn(req) {
  const c = (req.headers.cookie || "").split(/;\s*/).find((x) => x.startsWith("qs="));
  if (!c) return false;
  const v = decodeURIComponent(c.slice(3));
  const [user] = v.split(".");
  const a = Buffer.from(v), b = Buffer.from(sign(user));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const auth = (req, res, next) => (loggedIn(req) ? next() : res.redirect("/login"));

app.get("/", (req, res) => res.send(V.landing()));
app.get("/login", (req, res) => res.send(V.login()));
app.post("/login", (req, res) => {
  if (req.body.username === USER && req.body.password === PASS) {
    res.setHeader("Set-Cookie", `qs=${encodeURIComponent(sign(USER))}; HttpOnly; Path=/; Max-Age=2592000; SameSite=Lax`);
    return res.redirect("/app");
  }
  res.status(401).send(V.login("Wrong username or password"));
});
app.post("/logout", (req, res) => {
  res.setHeader("Set-Cookie", "qs=; Path=/; Max-Age=0");
  res.redirect("/");
});

// --- owner app ------------------------------------------------------------------
app.get("/app", auth, async (req, res) => res.send(V.dashboard(await db.all())));
app.get("/app/connect", auth, (req, res) => res.send(V.connect(base(req), process.env.MCP_KEY)));
app.post("/app/new", auth, async (req, res) => {
  const q = await Q.create({ title: "", items: [{ description: "", quantity: 1, unit_price: 0 }] });
  res.redirect(`/app/quotes/${q.id}`);
});
app.get("/app/quotes/:id", auth, async (req, res) => {
  const q = await db.get(req.params.id);
  if (!q) return res.status(404).send("Not found");
  res.send(V.editor(q, base(req)));
});
app.post("/app/quotes/:id/delete", auth, async (req, res) => {
  await db.remove(req.params.id);
  res.redirect("/app");
});
app.put("/api/quotes/:id", auth, async (req, res) => {
  const q = await Q.update(req.params.id, req.body, "Edited in Quotely");
  if (!q) return res.status(404).json({ error: "Not found" });
  res.json({ ok: true, totals: Q.totals(q), status: q.status });
});

// --- client-facing quote ----------------------------------------------------------
app.get("/q/:pid", async (req, res) => {
  const q = await db.getByPublic(req.params.pid);
  if (!q) return res.status(404).send("Quote not found");
  if (!loggedIn(req) && ["draft", "sent"].includes(q.status)) {
    q.status = "viewed";
    q.activity.push({ at: new Date().toISOString(), event: "Client opened the quote" });
    await db.save(q);
  }
  res.send(V.clientPage(q, req.query.m));
});
app.post("/q/:pid/accept", async (req, res) => {
  const q = await db.getByPublic(req.params.pid);
  if (!q) return res.status(404).send("Quote not found");
  if (!["accepted", "paid", "declined"].includes(q.status) && req.body.name?.trim()) {
    q.status = "accepted";
    q.acceptance = { name: req.body.name.trim().slice(0, 120), at: new Date().toISOString(), ip: req.ip, total: Q.totals(q).total };
    q.activity.push({ at: q.acceptance.at, event: `Accepted & signed by ${q.acceptance.name}` });
    await db.save(q);
  }
  res.redirect(`/q/${q.public_id}?m=${encodeURIComponent("Thank you, the quote is accepted.")}`);
});
app.post("/q/:pid/decline", async (req, res) => {
  const q = await db.getByPublic(req.params.pid);
  if (!q) return res.status(404).send("Quote not found");
  if (!["accepted", "paid", "declined"].includes(q.status)) {
    q.status = "declined";
    q.decline = { reason: String(req.body.reason || "").slice(0, 1000), at: new Date().toISOString() };
    q.activity.push({ at: q.decline.at, event: "Client declined" });
    await db.save(q);
  }
  res.redirect(`/q/${q.public_id}`);
});

// --- MCP endpoint for Claude ----------------------------------------------------------
const mcp = mcpHandler(base);
app.all("/mcp", (req, res, next) => (process.env.MCP_KEY ? res.status(401).json({ error: "MCP key required" }) : mcp(req, res, next)));
app.all("/mcp/:key", mcp);

app.get("/health", (req, res) => res.json({ ok: true }));

const port = process.env.PORT || 3000;
db.init().then(() => app.listen(port, () => console.log(`Quotely on http://localhost:${port}`)));
