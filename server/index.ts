import express from "express";
import path from "path";

const app = express();

const distPath = path.join(process.cwd(), "dist/public");

app.use("/assets", express.static(path.join(distPath, "assets")));
app.use(express.static(distPath));

app.get("*", (_req, res) => {
  res.sendFile(path.join(distPath, "index.html"));
});

const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log("Server running on port", port);
});
