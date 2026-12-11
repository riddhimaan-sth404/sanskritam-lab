import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import fs from "node:fs";
import { handleVacationHomework } from "./lib/vacation-homework.mjs";

// Local implementation of /api/vacation-homework (production runs the
// Vercel function in client/api/vacation-homework.mjs — same shared handler).
const publicDir = path.resolve(process.cwd(), "public");

function vacationHomeworkApi() {
  const middleware = (req, res) => {
    handleVacationHomework(req, res, {
      checkAvailable: async (pdfPath) =>
        fs.existsSync(path.join(publicDir, pdfPath.replace(/^\/+/, ""))),
    }).catch(() => {
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(JSON.stringify({ error: "internal error" }));
      }
    });
  };
  return {
    name: "vacation-homework-api",
    configureServer(server) {
      // Registered before internal middlewares → wins over the /api proxy.
      server.middlewares.use("/api/vacation-homework", middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use("/api/vacation-homework", middleware);
    },
  };
}

export default defineConfig({
  plugins: [react(), vacationHomeworkApi()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8080",
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
  },
});
