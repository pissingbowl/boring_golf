import express, { type Express } from "express";
import fs from "fs";
import path from "path";
import { BUILD_SHA } from "./version";

export function serveStatic(app: Express) {
  // In production build, the bundled file is at dist/index.cjs
  // and static files are at dist/public
  // When bundled to CJS, __dirname points to dist/, so resolve public/ from there
  const distPath = path.resolve(__dirname, "public");

  console.log("[static]", {
    BUILD_SHA,
    cwd: process.cwd(),
    __dirname,
    webDir: distPath,
    exists: fs.existsSync(distPath)
  });

  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`,
    );
  }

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
