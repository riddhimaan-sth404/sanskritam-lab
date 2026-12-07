// Vercel serverless endpoint — production backend for the Vacation Homework pages.
//   GET /api/vacation-homework                 → all classes
//   GET /api/vacation-homework?class=6         → one class
//   GET /api/vacation-homework?class=6&download=1 → 307 redirect to the PDF
import { handleVacationHomework } from "../lib/vacation-homework.mjs";

export default async function handler(req, res) {
  await handleVacationHomework(req, res, {
    // PDFs are served from the static build output — verify them by asking
    // our own origin. We must check the Content-Type, not just `ok`: vercel.json
    // rewrites unknown paths to /index.html, so a MISSING pdf still answers
    // `200 text/html`. Accepting that would re-introduce the "downloaded an
    // .html file" bug in production.
    checkAvailable: async (pdfPath) => {
      try {
        const proto = String(req.headers["x-forwarded-proto"] || "https").split(",")[0].trim();
        const host = req.headers["x-forwarded-host"] || req.headers.host;
        if (!host) return true;
        const head = await fetch(`${proto}://${host}${pdfPath}`, { method: "HEAD" });
        const type = String(head.headers.get("content-type") || "").toLowerCase();
        return head.ok && type.includes("pdf");
      } catch {
        // Network hiccup → assume available; the static file speaks for itself.
        return true;
      }
    },
  });
}
