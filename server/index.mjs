import { app } from "./app.mjs";
import express from "express";
import path from "node:path";
if (process.env.NODE_ENV === "production") {
  app.use(
    "/media",
    express.static(path.resolve("public/media"), { maxAge: "1d" }),
  );
  app.use(express.static(path.resolve("dist")));
  app.get("/{*path}", (req, res) =>
    res.sendFile(path.resolve("dist/index.html")),
  );
} else {
  const { createServer } = await import("vite");
  const vite = await createServer({
    server: {
      middlewareMode: true,
      hmr: { port: Number(process.env.PORT || 3000) + 21678 },
    },
    appType: "spa",
  });
  app.use(vite.middlewares);
}
const port = Number(process.env.PORT || 3000);
app.listen(port, process.env.HOST || "127.0.0.1", () =>
  console.log(`Stepon Sports running at http://localhost:${port}`),
);
