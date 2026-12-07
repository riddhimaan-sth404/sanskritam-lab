import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, "../../public");
const RENDERER = path.join(PUBLIC_DIR, "vacationhomework.js");

const readPublic = (name) => fs.readFileSync(path.join(PUBLIC_DIR, name), "utf8");

// ── Sample API payloads (mirrors lib/vacation-homework.mjs) ──────────────
const INDEX_PAYLOAD = {
  page: {
    docTitle: "संस्कृत छुट्टियों का गृहकार्य — SanskritLab",
    heroTitle: "संस्कृत छुट्टियों का गृहकार्य",
    heroDesc: "कक्षा 6 से 9 तक का संस्कृत विषय का छुट्टियों का गृहकार्य",
    heroPill: "कक्षा चुनें",
    sectionTitle: "कक्षाएँ चुनें",
    cardDesc: "संस्कृत छुट्टियों का गृहकार्य — पीडीएफ़ डाउनलोड करें",
    cardPill: "खोलें",
    hint: "सभी पीडीएफ़ नि:शुल्क डाउनलोड किए जा सकते हैं।",
    error: "कक्षाएँ लोड नहीं हो सकीं — कृपया दोबारा प्रयास करें।",
  },
  classes: [6, 7, 8, 9].map((n) => ({
    class: n,
    title: `कक्षा ${n}`,
    pageUrl: `/vacationhomework_${n}.html`,
    pdf: `/vacation-homework/Class_${n}/vacation_homework_class_${n}.pdf`,
    downloadUrl: `/api/vacation-homework?class=${n}&download=1`,
    available: true,
    gradient: "linear-gradient(135deg, #10b981 0%, #0284c7 100%)",
    boxShadow: "0 8px 24px rgba(16, 185, 129, 0.25)",
  })),
};

function classPayload(n, available) {
  return {
    page: {
      docTitle: `कक्षा ${n} — संस्कृत छुट्टियों का गृहकार्य — SanskritLab`,
      backLink: "संस्कृत छुट्टियों का गृहकार्य — सभी कक्षाएँ",
      heroTitle: `कक्षा ${n} — संस्कृत छुट्टियों का गृहकार्य`,
      heroDesc: `कक्षा ${n} के लिए संस्कृत विषय का छुट्टियों का गृहकार्य`,
      heroPill: "पीडीएफ़ डाउनलोड करें",
      cardTitle: "संस्कृत — छुट्टियों का गृहकार्य",
      cardDesc: `कक्षा ${n} · संस्कृत विषय का गृहकार्य पीडीएफ़`,
      downloadLabel: "डाउनलोड करें",
      pendingLabel: "जल्द उपलब्ध",
      hint: "पीडीएफ़ खुलने में समस्या हो तो लिंक पर राइट-क्लिक करें।",
      error: `कक्षा ${n} नहीं मिली — कृपया सभी कक्षाएँ देखें।`,
    },
    classes: [{ ...INDEX_PAYLOAD.classes[n - 6], available }],
  };
}

/** Load a shell HTML + execute the real renderer inside jsdom. */
function loadPage(html, { apiResponse, apiError = false } = {}) {
  document.open();
  document.write(html);
  document.close();

  global.fetch = vi.fn(() =>
    apiError
      ? Promise.reject(new Error("network down"))
      : Promise.resolve({
          ok: true,
          status: 200,
          headers: { get: () => "application/json" },
          json: () => Promise.resolve(apiResponse),
        })
  );

  // Execute the real shipped renderer (IIFE, binds on DOMContentLoaded/readyState).
  const src = fs.readFileSync(RENDERER, "utf8");
  new Function(src)();

  // Let the fetch promise chain settle.
  return new Promise((resolve) => setTimeout(() => resolve(document.getElementById("app")), 20));
}

describe("Vacation Homework pages — shell HTML", () => {
  const pages = ["vacationhomework.html", ...[6, 7, 8, 9].map((n) => `vacationhomework_${n}.html`)];

  it.each(pages)("%s is a thin shell pulling content from the backend", (name) => {
    const html = readPublic(name);
    expect(html.length).toBeLessThan(4000); // thin: no content markup inlined
    expect(html).toContain("/vacationhomework.css");
    expect(html).toContain("/vacationhomework.js");
    expect(html).toContain('id="app"');
    expect(html).toContain('id="themeToggle"');
    // No homework content hard-coded in the frontend
    expect(html).not.toContain("डाउनलोड करें");
    expect(html).not.toContain("कक्षाएँ चुनें");
    // Theme bootstrap must run before paint
    expect(html).toContain("sanskritlab-theme");
  });

  it("class pages declare their class to the renderer", () => {
    for (const n of [6, 7, 8, 9]) {
      const html = readPublic(`vacationhomework_${n}.html`);
      expect(html).toContain(`data-page="class"`);
      expect(html).toContain(`data-class="${n}"`);
    }
  });

  it("index page declares data-page=index", () => {
    expect(readPublic("vacationhomework.html")).toContain('data-page="index"');
  });

  it("no other-subject mentions anywhere in the new frontend files", () => {
    const banned = ["गणित", "हिन्दी", "अंग्रेज़ी", "समस्त विषय", "subject-wise"];
    for (const name of [...pages, "vacationhomework.js", "vacationhomework.css"]) {
      const text = readPublic(name);
      for (const word of banned) {
        expect(text, `${name} must not mention ${word}`).not.toContain(word);
      }
    }
  });
});

describe("Vacation Homework pages — index rendering (real renderer)", () => {
  let app;

  beforeEach(() => { document.body.innerHTML = ""; });
  afterEach(() => { vi.restoreAllMocks(); });

  it("renders the hero banner and all 4 class cards from API data", async () => {
    app = await loadPage(readPublic("vacationhomework.html"), { apiResponse: INDEX_PAYLOAD });
    expect(app.querySelector(".hero-banner h1").textContent).toBe("संस्कृत छुट्टियों का गृहकार्य");
    const cards = app.querySelectorAll(".class-card");
    expect(cards.length).toBe(4);
    expect([...cards].map((c) => c.getAttribute("href"))).toEqual([
      "/vacationhomework_6.html",
      "/vacationhomework_7.html",
      "/vacationhomework_8.html",
      "/vacationhomework_9.html",
    ]);
    expect(cards[0].querySelector("h3").textContent).toBe("कक्षा 6");
    // gradient styling comes from the backend, not hard-coded in HTML
    expect(cards[0].getAttribute("style")).toContain("linear-gradient");
  });

  it("fetches the backend endpoint", async () => {
    await loadPage(readPublic("vacationhomework.html"), { apiResponse: INDEX_PAYLOAD });
    expect(global.fetch).toHaveBeenCalledWith("/api/vacation-homework", expect.anything());
  });

  it("shows an error state when the backend is unreachable", async () => {
    app = await loadPage(readPublic("vacationhomework.html"), { apiError: true });
    expect(app.querySelector(".error-state")).toBeTruthy();
    expect(app.querySelectorAll(".class-card").length).toBe(0);
  });
});

describe("Vacation Homework pages — class page rendering (real renderer)", () => {
  beforeEach(() => { document.body.innerHTML = ""; });
  afterEach(() => { vi.restoreAllMocks(); });

  it.each([6, 7, 8, 9])("class %i shows a live download button when PDF is available", async (n) => {
    const app = await loadPage(readPublic(`vacationhomework_${n}.html`), {
      apiResponse: classPayload(n, true),
    });
    const btn = app.querySelector("a.btn-download");
    expect(btn).toBeTruthy();
    expect(btn.getAttribute("href")).toBe(`/api/vacation-homework?class=${n}&download=1`);
    expect(btn.textContent).toContain("डाउनलोड करें");
    expect(btn.classList.contains("is-pending")).toBe(false);
    expect(app.querySelector(".back-link").getAttribute("href")).toBe("/vacationhomework.html");
    expect(app.querySelector(".hero-banner h1").textContent).toContain(`कक्षा ${n}`);
  });

  it.each([6, 7, 8, 9])("class %i shows a pending state when the PDF is missing", async (n) => {
    const app = await loadPage(readPublic(`vacationhomework_${n}.html`), {
      apiResponse: classPayload(n, false),
    });
    const pending = app.querySelector(".btn-download.is-pending");
    expect(pending).toBeTruthy();
    expect(pending.tagName).toBe("SPAN"); // not clickable
    expect(pending.textContent).toBe("जल्द उपलब्ध");
    expect(app.querySelector("a.btn-download")).toBeNull();
  });

  it("only offers the Sanskrit homework PDF (no other subjects)", async () => {
    const app = await loadPage(readPublic("vacationhomework_6.html"), {
      apiResponse: classPayload(6, true),
    });
    const text = app.textContent;
    for (const word of ["गणित", "हिन्दी", "अंग्रेज़ी", "समस्त विषय"]) {
      expect(text).not.toContain(word);
    }
    expect(app.querySelectorAll(".pdf-card").length).toBe(1);
  });

  it("handles an invalid/empty class payload with an error state", async () => {
    const app = await loadPage(readPublic("vacationhomework_7.html"), {
      apiResponse: { page: classPayload(7, true).page, classes: [] },
    });
    expect(app.querySelector(".error-state")).toBeTruthy();
    expect(app.querySelector(".error-state a").getAttribute("href")).toBe("/vacationhomework.html");
  });
});

describe("Vacation Homework pages — theme toggle", () => {
  beforeEach(() => { document.body.innerHTML = ""; });

  it("flips data-theme and persists to localStorage (same key as the app)", async () => {
    document.documentElement.setAttribute("data-theme", "dark");
    const app = await loadPage(readPublic("vacationhomework.html"), { apiResponse: INDEX_PAYLOAD });
    expect(app).toBeTruthy();

    const btn = document.getElementById("themeToggle");
    expect(btn).toBeTruthy();
    btn.click();

    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(localStorage.getItem("sanskritlab-theme")).toBe("light");
  });
});
