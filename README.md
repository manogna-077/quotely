# Quotely

**Client quotes your clients can accept in one click. Claude writes them; Quotely keeps them live.**

Freelancers and small agencies describe a job to their own Claude. Claude writes the quote and sends it into Quotely over MCP. Quotely:

- hosts a client link
- tracks when the client opens it
- collects a typed-name signature
- shows payment details after acceptance
- keeps the pipeline (sent → viewed → accepted → paid)

**No AI inside the app.** There are no OpenAI or Anthropic keys and no AI SDKs. The app does storage, arithmetic and web pages only.

## How it works

```
"Quote Riya for a 5-page site…"  →  Claude (customer's plan)  →  MCP: create_quote
   →  Quotely draft  →  owner edits  →  client link  →  viewed  →  accepted & signed  →  paid
```

| File | What it does |
|---|---|
| `server.js` | Web app: login, dashboard, editor, client page, `/mcp` endpoint |
| `mcp.js` | MCP tools: `create_quote`, `list_quotes`, `get_quote`, `update_quote` |
| `quotes.js` | Business logic and totals (subtotal, discount, GST) |
| `db.js` | Postgres when `DATABASE_URL` is set, a JSON file locally |
| `views.js`, `public/` | HTML, CSS and the editor script |

## Run locally

```bash
npm install
npm start            # http://localhost:3000  — login: demo / demo1234
```

## Deploy to Render (free, ~10 minutes)

1. **Put the code on GitHub.** Go to github.com → **New repository** → name it `quotely` → **Create**. Then either:
   - click **uploading an existing file** and drag in everything in this folder *except* `node_modules`, or
   - run `git init && git add . && git commit -m "Quotely" && git branch -M main && git remote add origin <your repo URL> && git push -u origin main`.
2. **Create the app on Render.** Go to render.com → sign in with GitHub → **New** → **Blueprint** → pick the `quotely` repo → **Apply**. `render.yaml` creates the web service and a free Postgres database.
3. **Wait for "Live"** (about 3–5 minutes). Your URL will look like `https://quotely-xxxx.onrender.com`.
4. **Find your MCP link.** Open the app and log in with `demo` / `demo1234`. Go to **Connect Claude** and copy the link, which looks like `https://quotely-xxxx.onrender.com/mcp/<secret>`.
5. Optional: in Render → your service → **Environment**, change `APP_PASSWORD`.

> The free Render tier sleeps after 15 minutes idle. The first request then takes about 50 seconds. **Open the app once just before you record and before you submit.** The free database lasts 30 days, which is enough for review.

## Connect it to Claude

1. claude.ai → **Settings** → **Connectors** → **Add custom connector**.
2. Name: `Quotely`. URL: your MCP link from step 4. Click **Add**.
3. In a new chat, open **+** → **Connectors** and make sure **Quotely** is on.
4. Ask: *"Create a Quotely quote for Riya Sharma at Bloom Cafe: 5-page website, logo refresh and 20 menu photos edited. 3 weeks, 50% upfront. I'm Arjun Mehta Studio, UPI arjunstudio@okhdfc."*
5. Claude replies with an **edit link** (for you) and a **client link** (for the client).

Other things to try: *"Which of my quotes has the client opened but not accepted?"* · *"Add a hosting line for ₹3,000 to Q-1001 and mark it sent."* · *"Riya paid — mark Q-1001 as paid."*

## What to submit

- **Live app:** `https://quotely-xxxx.onrender.com`. Test login: `demo` / `demo1234`.
- **MCP link:** `https://quotely-xxxx.onrender.com/mcp/<secret>`, with the steps in "Connect it to Claude" above.
- **Video:** your link.
