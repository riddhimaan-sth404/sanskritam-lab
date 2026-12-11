// ─────────────────────────────────────────────────────────────────────────────
// Backend source of truth for the "Vacation Homework" pages.
//
// Every string, class entry, PDF path and download rule lives HERE — the
// frontend pages (client/public/vacationhomework*.html) are thin shells that
// only fetch this API and render it.
//
// Served by:
//   • client/api/vacation-homework.mjs → Vercel serverless function (production)
//   • client/vite.config.js middleware → local dev / preview server
// ─────────────────────────────────────────────────────────────────────────────

export const CLASS_NUMBERS = [6, 7, 8, 9];

const GRADIENTS = {
  6: { background: "linear-gradient(135deg, #10b981 0%, #0284c7 100%)", boxShadow: "0 8px 24px rgba(16, 185, 129, 0.25)" },
  7: { background: "linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)", boxShadow: "0 8px 24px rgba(245, 158, 11, 0.25)" },
  8: { background: "linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%)", boxShadow: "0 8px 24px rgba(139, 92, 246, 0.25)" },
  9: { background: "linear-gradient(135deg, #3f51b5 0%, #06b6d4 100%)", boxShadow: "0 8px 24px rgba(63, 81, 181, 0.25)" },
};

/** Content of the class-selector page (vacationhomework.html) */
export const INDEX_PAGE = {
  docTitle: "संस्कृत छुट्टियों का गृहकार्य — SanskritLab",
  heroTitle: "संस्कृत छुट्टियों का गृहकार्य",
  heroDesc:
    "कक्षा 6 से 9 तक का संस्कृत विषय का छुट्टियों का गृहकार्य — अपनी कक्षा चुनें और पीडीएफ़ सीधे डाउनलोड करें।",
  heroPill: "कक्षा चुनें",
  sectionTitle: "कक्षाएँ चुनें",
  cardDesc: "संस्कृत छुट्टियों का गृहकार्य — पीडीएफ़ डाउनलोड करें",
  cardPill: "खोलें",
  hint: "सभी पीडीएफ़ नि:शुल्क डाउनलोड किए जा सकते हैं।",
  error: "कक्षाएँ लोड नहीं हो सकीं — कृपया दोबारा प्रयास करें।",
};

/** Content of a per-class page (vacationhomework_{class}.html) */
export function classPage(n) {
  return {
    docTitle: `कक्षा ${n} — संस्कृत छुट्टियों का गृहकार्य — SanskritLab`,
    backLink: "संस्कृत छुट्टियों का गृहकार्य — सभी कक्षाएँ",
    heroTitle: `कक्षा ${n} — संस्कृत छुट्टियों का गृहकार्य`,
    heroDesc: `कक्षा ${n} के लिए संस्कृत विषय का छुट्टियों का गृहकार्य — नीचे दिए गए बटन से पीडीएफ़ सीधे डाउनलोड करें।`,
    heroPill: "पीडीएफ़ डाउनलोड करें",
    cardTitle: "संस्कृत — छुट्टियों का गृहकार्य",
    cardDesc: `कक्षा ${n} · संस्कृत विषय का गृहकार्य पीडीएफ़`,
    downloadLabel: "डाउनलोड करें",
    pendingLabel: "जल्द उपलब्ध",
    hint: "पीडीएफ़ खुलने में समस्या हो तो लिंक पर राइट-क्लिक करके “सेव लिंक एज़…” चुनें।",
    error: `कक्षा ${n} नहीं मिली — कृपया सभी कक्षाएँ देखें।`,
  };
}

/** Static location of a class PDF (served from client/public) */
export function pdfPathFor(n) {
  return `/vacation-homework/Class_${n}/vacation_homework_class_${n}.pdf`;
}

/** The class page URL */
export function pageUrlFor(n) {
  return `/vacationhomework_${n}.html`;
}

/** API URL that streams/redirects to the PDF download */
export function downloadUrlFor(n) {
  return `/api/vacation-homework?class=${n}&download=1`;
}

/** One class entry as returned by the API */
export function classEntry(n, available) {
  const g = GRADIENTS[n] || {};
  return {
    class: n,
    title: `कक्षा ${n}`,
    pageUrl: pageUrlFor(n),
    pdf: pdfPathFor(n),
    downloadUrl: downloadUrlFor(n),
    available: Boolean(available),
    gradient: g.background || "linear-gradient(135deg, #10b981 0%, #0284c7 100%)",
    boxShadow: g.boxShadow || "0 8px 24px rgba(16, 185, 129, 0.25)",
  };
}

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}

/**
 * Framework-agnostic request handler (plain Node req/res).
 *
 * GET /api/vacation-homework                → { page, classes:[…all] }
 * GET /api/vacation-homework?class=6        → { page, classes:[…one] }
 * GET /api/vacation-homework?class=6&download=1 → 307 redirect to the PDF
 * GET /api/vacation-homework?class=99       → 404
 *
 * @param {{ checkAvailable: (pdfPath: string) => Promise<boolean> | boolean }} deps
 */
export async function handleVacationHomework(req, res, deps) {
  const method = (req.method || "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    sendJson(res, 405, { error: "method not allowed" });
    return;
  }

  let url;
  try {
    url = new URL(req.url || "/", "http://localhost");
  } catch {
    sendJson(res, 400, { error: "bad request" });
    return;
  }

  const classParam = url.searchParams.get("class");
  const wantsDownload = url.searchParams.get("download") === "1";
  const check = deps && typeof deps.checkAvailable === "function" ? deps.checkAvailable : () => true;

  // ── No class given → full list (index page) ──
  if (classParam === null || classParam === "") {
    const classes = await Promise.all(
      CLASS_NUMBERS.map(async (n) => classEntry(n, await check(pdfPathFor(n))))
    );
    sendJson(res, 200, { page: INDEX_PAGE, classes });
    return;
  }

  const n = Number(classParam);
  if (!Number.isInteger(n) || !CLASS_NUMBERS.includes(n)) {
    sendJson(res, 404, { error: "class not found", availableClasses: CLASS_NUMBERS });
    return;
  }

  const pdfPath = pdfPathFor(n);
  const available = await check(pdfPath);

  // ── Download → redirect to the real PDF file ──
  if (wantsDownload) {
    if (!available) {
      sendJson(res, 404, { error: "pdf not available yet", class: n });
      return;
    }
    res.statusCode = 307;
    res.setHeader("Location", pdfPath);
    res.setHeader("Cache-Control", "no-store");
    res.end();
    return;
  }

  // ── Single class page data ──
  sendJson(res, 200, { page: classPage(n), classes: [classEntry(n, available)] });
}
