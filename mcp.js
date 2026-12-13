// MCP server: the plug between the customer's Claude and Quotely.
// Claude does the thinking and writing; these tools only save, read and update data.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";
import * as db from "./db.js";
import * as Q from "./quotes.js";

const item = z.object({
  description: z.string().describe("What the client is paying for, e.g. 'Logo design – 3 concepts'"),
  quantity: z.number().describe("Units, hours or days"),
  unit_price: z.number().describe("Price per unit, before tax"),
});

const quoteFields = {
  title: z.string().describe("Short project title, e.g. 'Website redesign for Chai Point'"),
  client_name: z.string().describe("Client's contact name"),
  client_email: z.string().optional(),
  client_company: z.string().optional(),
  items: z.array(item).describe("Line items"),
  currency: z.string().optional().describe("ISO code, default INR"),
  tax_rate: z.number().optional().describe("Tax percent, default 18 (GST)"),
  discount: z.number().optional().describe("Flat discount amount"),
  notes: z.string().optional().describe("Scope, deliverables and timeline shown to the client"),
  terms: z.string().optional().describe("Payment terms, e.g. '50% upfront, 50% on delivery'"),
  valid_until: z.string().optional().describe("YYYY-MM-DD, default 14 days from today"),
  from_name: z.string().optional().describe("The freelancer or agency sending the quote"),
  from_email: z.string().optional(),
  payment_details: z.string().optional().describe("Bank / UPI details shown after the client accepts"),
};

const text = (obj) => ({ content: [{ type: "text", text: JSON.stringify(obj, null, 2) }] });

async function find(idOrNumber) {
  const byId = await db.get(idOrNumber);
  if (byId) return byId;
  const rows = await db.all();
  return rows.find((q) => String(q.number).toLowerCase() === String(idOrNumber).toLowerCase()) || null;
}

function build(base) {
  const server = new McpServer({ name: "quotely", version: "1.0.0" });

  server.registerTool(
    "create_quote",
    {
      title: "Create quote",
      description:
        "Create a client quote in Quotely from the details you have worked out. Returns a client link the user can send and an edit link for the user to review it. Write clear line items and a short scope in notes.",
      inputSchema: quoteFields,
    },
    async (args) => {
      const q = await Q.create(args, "claude");
      return text({ message: "Quote created as a draft. Ask the user to review it at edit_link, then share client_link.", ...Q.summary(q, base) });
    }
  );

  server.registerTool(
    "list_quotes",
    {
      title: "List quotes",
      description: "List the user's quotes with status and totals, plus pipeline numbers. Optionally filter by status.",
      inputSchema: { status: z.enum(Q.STATUSES).optional() },
    },
    async ({ status }) => {
      let rows = await db.all();
      const pipeline = {};
      for (const s of Q.STATUSES) pipeline[s] = rows.filter((q) => q.status === s).length;
      const accepted = rows.filter((q) => ["accepted", "paid"].includes(q.status)).reduce((s, q) => s + Q.totals(q).total, 0);
      if (status) rows = rows.filter((q) => q.status === status);
      return text({ pipeline, won_value: accepted, quotes: rows.map((q) => Q.summary(q, base)) });
    }
  );

  server.registerTool(
    "get_quote",
    {
      title: "Get quote",
      description: "Get the full details of one quote, including line items, client activity (viewed / accepted) and the client's acceptance signature.",
      inputSchema: { id: z.string().describe("Quote id or number, e.g. Q-1001") },
    },
    async ({ id }) => {
      const q = await find(id);
      if (!q) return text({ error: "Quote not found" });
      return text({ ...q, totals: Q.totals(q), client_link: Q.publicUrl(q, base), edit_link: Q.editUrl(q, base) });
    }
  );

  server.registerTool(
    "update_quote",
    {
      title: "Update quote",
      description: "Change an existing quote. Only send the fields to change. Sending items replaces all line items. Can also set status (e.g. 'sent' or 'paid').",
      inputSchema: {
        id: z.string().describe("Quote id or number"),
        ...Object.fromEntries(Object.entries(quoteFields).map(([k, v]) => [k, v.optional()])),
        status: z.enum(Q.STATUSES).optional(),
      },
    },
    async ({ id, ...rest }) => {
      const q = await find(id);
      if (!q) return text({ error: "Quote not found" });
      const u = await Q.update(q.id, rest, "Updated by Claude");
      return text({ message: "Quote updated.", ...Q.summary(u, base) });
    }
  );

  return server;
}

// Stateless Streamable HTTP: a fresh server per request — simple and scales on any host.
export function mcpHandler(getBase) {
  return async (req, res) => {
    if (process.env.MCP_KEY && req.params.key !== process.env.MCP_KEY) {
      return res.status(401).json({ error: "Invalid MCP key" });
    }
    if (req.method !== "POST") {
      return res.status(405).set("Allow", "POST").json({ jsonrpc: "2.0", error: { code: -32000, message: "Method not allowed" }, id: null });
    }
    const server = build(getBase(req));
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on("close", () => { transport.close(); server.close(); });
    try {
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (e) {
      console.error(e);
      if (!res.headersSent) res.status(500).json({ jsonrpc: "2.0", error: { code: -32603, message: "Internal error" }, id: null });
    }
  };
}
