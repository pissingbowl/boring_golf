import express, { type Express } from "express";
import fs from "fs";
import path from "path";

export function serveStatic(app: Express) {
  // In production build, the bundled file is at dist/index.cjs
  // and static files are at dist/public
  // process.cwd() gives us the project root, so we resolve from there
  const distPath = path.resolve(process.cwd(), "dist", "public");

  console.log("[static] webDir:", distPath);
  console.log("[static] webDir exists:", fs.existsSync(distPath));

  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`,
    );
  }

  try {
    const files = fs.readdirSync(distPath);
    console.log("[static] webDir contents:", files);
    console.log("[static] index.html exists:", files.includes("index.html"));
  } catch (err) {
    console.error("[static] error reading webDir:", err);
  }

  app.use(express.static(distPath));

  // SPA fallback: serve index.html for all non-API routes
  app.use((req, res, next) => {
    // Don't serve index.html for API routes
    if (req.path.startsWith("/api")) {
      return next();
    }
    res.sendFile(path.resolve(distPath, "index.html"));
  });
}
