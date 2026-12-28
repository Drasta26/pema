import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

// PeMA has no API of its own: personalised sessions go through the PeMA relay (relay/worker.ts).
// This server only serves the app, so any static host works in production.
async function startServer() {
  const app = express();
  const PORT = 3000;

  if (process.env.NODE_ENV !== "production") {
    // Sit together, for trying out on this computer: the same code as on Cloudflare, kept in memory only
    const { DatabaseSync } = await import("node:sqlite");
    const { handleCircle } = await import("./relay/circle");
    const mem = new DatabaseSync(":memory:");
    const db = {
      all: async (q: string, ...a: (string | number)[]) => mem.prepare(q).all(...a) as any[],
      run: async (q: string, ...a: (string | number)[]) => { mem.prepare(q).run(...a); },
    };
    app.post("/circle/:what", express.json({ limit: "1kb" }), async (req, res) => {
      const a = await handleCircle(db, req.params.what, req.body, Date.now(), true);
      res.status(a.status).json(a.body);
    });
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite development middleware mounted successfully.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Production static files mounted securely.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server launched and ready on http://0.0.0.0:${PORT}`);
  });
}

startServer();
