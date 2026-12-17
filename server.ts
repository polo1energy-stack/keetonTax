import express from "express";
import fs from "fs";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { handleApiRequest } from "./src/edge/apiHandler";
import { createInMemoryStorage } from "./src/edge/storage";
import { EdgeEnv, EdgeVaultData } from "./src/edge/types";

dotenv.config();

const app = express();
const PORT = 3000;

// Persist local Node.js development vault safely outside src/ and public/
const DATA_DIR = path.resolve(process.cwd(), ".taxflow-data");
const DATA_FILE = path.join(DATA_DIR, "vault.json");

function loadNodeVault(): EdgeVaultData {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
      return {
        users: parsed.users || {},
        usersByEmail: parsed.usersByEmail || {},
        orders: parsed.orders || {},
        returns: parsed.returns || {},
        sections: parsed.sections || {},
        auditLogs: parsed.auditLogs || {},
        filingArtifacts: parsed.filingArtifacts || {},
      };
    }
  } catch (err) {
    console.warn("Unable to load local .taxflow-data/vault.json; starting fresh:", err);
  }
  return {
    users: {},
    usersByEmail: {},
    orders: {},
    returns: {},
    sections: {},
    auditLogs: {},
    filingArtifacts: {},
  };
}

const nodeVaultData = loadNodeVault();
const nodeStorage = createInMemoryStorage(
  nodeVaultData,
  (snapshot) => {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DATA_FILE, JSON.stringify(snapshot, null, 2), "utf-8");
    } catch (err) {
      console.error("Failed to write local .taxflow-data/vault.json:", err);
    }
  },
  "node-file"
);

app.use(express.raw({ type: "*/*", limit: "10mb" }));

// Delegate all /api/* requests to the Cloudflare-compatible Web-Standard API handler
app.all("/api/*", async (req, res) => {
  try {
    const protocol = req.headers["x-forwarded-proto"] || req.protocol || "http";
    const host = req.headers.host || `127.0.0.1:${PORT}`;
    const fullUrl = `${protocol}://${host}${req.originalUrl}`;

    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) {
      if (typeof v === "string") {
        headers.set(k, v);
      } else if (Array.isArray(v)) {
        headers.set(k, v.join(", "));
      }
    }

    const method = req.method.toUpperCase();
    const hasBody = method !== "GET" && method !== "HEAD" && Buffer.isBuffer(req.body) && req.body.length > 0;
    const webRequest = new Request(fullUrl, {
      method,
      headers,
      body: hasBody ? new Uint8Array(req.body) : undefined,
    });

    const env: EdgeEnv = {
      SESSION_SECRET: process.env.SESSION_SECRET,
      STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
      APP_URL: process.env.APP_URL,
    };

    const webResponse = await handleApiRequest(webRequest, env, nodeStorage);
    res.status(webResponse.status);
    webResponse.headers.forEach((value, key) => {
      res.setHeader(key, value);
    });
    const text = await webResponse.text();
    res.send(text);
  } catch (err) {
    console.error("API adapter error:", err);
    res.status(500).json({ error: "Internal API error." });
  }
});

// Vite middleware for development vs static build in production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`THE KEETON TAXFLOW server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
