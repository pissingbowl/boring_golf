import "dotenv/config";
import cors from "cors";
import dotenv from "dotenv";
import express, { type Request, Response, NextFunction } from "express";
import { createServer } from "http";
import fs from "fs";
import path from "path";
import { BUILD_SHA } from "./version";

dotenv.config({ path: "server/.env" });

const app = express();

const allowedOrigins = [
  "http://localhost:5176",
  "http://localhost:5173",
  process.env.CLIENT_URL,
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  }),
);
const httpServer = createServer(app);

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.use(express.urlencoded({ extended: false }));

// NO-CACHE for everything
app.use((req, res, next) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  next();
});

app.get("/health", (_req, res) => {
  const port = Number(process.env.PORT) || 5050;
  res.json({ ok: true, port, pid: process.pid, build: BUILD_SHA });
});

app.get("/__debug", (_req, res) => {
  const distPath = path.resolve(process.cwd(), "dist", "public");
  const assetsPath = path.resolve(distPath, "assets");
  try {
    res.json({
      build: BUILD_SHA,
      cwd: process.cwd(),
      distPath,
      distExists: fs.existsSync(distPath),
      indexHtmlExists: fs.existsSync(path.resolve(distPath, "index.html")),
      distContents: fs.existsSync(distPath) ? fs.readdirSync(distPath) : [],
      assetsExists: fs.existsSync(assetsPath),
      assetsContents: fs.existsSync(assetsPath) ? fs.readdirSync(assetsPath) : [],
    });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// HARD ROOT ROUTE - bypasses React/static entirely
app.get("/", (_req, res) => {
  res.status(200).send(`
    <!doctype html>
    <html><head><meta charset="utf-8"/><title>BG SERVER TEST</title></head>
    <body style="font:16px system-ui;padding:24px">
      <h1>SERVER HTML RENDERED</h1>
      <p>If you see this, routing + Railway + static is NOT the issue.</p>
      <p>Build: ${BUILD_SHA}</p>
      <p>Time: ${new Date().toISOString()}</p>
      <p><a href="/__debug">/__debug</a></p>
    </body></html>
  `);
});

// Dump the real built index.html
app.get("/__index", (_req, res) => {
  const p = path.resolve(__dirname, "public", "index.html");
  res.type("text/plain").send(fs.existsSync(p) ? fs.readFileSync(p, "utf8") : `MISSING: ${p}`);
});

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  const { registerRoutes } = await import("./routes");
  await registerRoutes(httpServer, app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (process.env.NODE_ENV === "production") {
    const { serveStatic } = await import("./static");
    serveStatic(app);
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = Number(process.env.PORT) || 5050;
  const host = process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1";
  httpServer.listen(port, host, () => {
    log(`serving on http://${host}:${port}`);
  });
})();
