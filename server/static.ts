import express, { type Express } from "express";
import fs from "fs";
import path from "path";
import { BUILD_SHA } from "./version";

export function serveStatic(app: Express) {
  // In CJS bundle, __dirname points to dist/ (where index.cjs lives)
  // So dist/public is at __dirname + "public"
  const distPath = path.resolve(__dirname, "public");
  const assetsDir = path.join(distPath, "assets");

  // LOUD STARTUP DIAGNOSTICS
  console.log("[static] ========================================");
  console.log("[static] BUILD_SHA=", BUILD_SHA);
  console.log("[static] cwd=", process.cwd());
  console.log("[static] __dirname=", __dirname);
  console.log("[static] distPath=", distPath);
  console.log("[static] exists=", fs.existsSync(distPath));
  if (fs.existsSync(distPath)) {
    console.log("[static] dist files=", fs.readdirSync(distPath).slice(0, 20));
    if (fs.existsSync(assetsDir)) {
      console.log("[static] assets files=", fs.readdirSync(assetsDir).slice(0, 20));
    } else {
      console.log("[static] assets dir MISSING");
    }
  }
  console.log("[static] ========================================");

  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`,
    );
  }

  // Health endpoint BEFORE express.static
  app.get("/__health", (_req, res) => {
    res.json({
      build: BUILD_SHA,
      cwd: process.cwd(),
      __dirname,
      distPath,
      distExists: fs.existsSync(distPath),
      assetsExists: fs.existsSync(assetsDir),
      assetsCount: fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir).length : 0,
      assetsList: fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir) : [],
    });
  });

  // Explicit /assets route FIRST to ensure Vite build output is served
  app.use("/assets", express.static(assetsDir));

  app.use(express.static(distPath));

  // SPA fallback: serve index.html for non-file, non-API routes
  app.use((req, res, next) => {
    // Don't serve index.html for API routes
    if (req.path.startsWith("/api")) {
      return next();
    }
    // Don't serve index.html for paths that look like files (have a dot in the last segment)
    const lastSegment = req.path.split("/").pop() || "";
    if (lastSegment.includes(".")) {
      // This is a file request that express.static didn't find - return 404
      return res.status(404).send(`File not found: ${req.path}`);
    }
    res.sendFile(path.resolve(distPath, "index.html"));
  });
}
