import { lessons as localLessons } from "../data/lessons";
import { tracks as localTracks } from "../data/tracks";

async function fetchTracks() {
  return localTracks;
}

async function fetchLessons(level) {
  return level !== void 0 ? localLessons.filter((l) => l.level === level) : localLessons;
}

async function fetchLesson(id) {
  return localLessons.find((l) => l.id === id) ?? null;
}

async function fetchBooks() {
  return null;
}

async function fetchNCERTBooks() {
  return null;
}

async function fetchChapters() {
  return null;
}

async function fetchBookChapters() {
  return null;
}

async function fetchChapterVerses() {
  return [];
}

async function fetchGrammarBooks() {
  return null;
}

async function fetchNCERTGrammarBooks() {
  return null;
}

async function fetchTexts() {
  return [
    {
      id: "rv-1-1",
      title: "\u1E5Agveda 1.1",
      author: "Traditional",
      period: "1500-1200 BCE",
      content:
        "\u0905\u0917\u094D\u0928\u093F\u092E\u0940\u0933\u0947 \u092A\u0941\u0930\u094B\u0939\u093F\u0924\u0902 \u092F\u091C\u094D\u091E\u0938\u094D\u092F \u0926\u0947\u0935\u0902 \u0930\u0924\u094D\u0935\u0940\u091C\u092E\u094D \u0964 \u0939\u094B\u0924\u093E\u0930\u0902 \u0930\u0924\u094D\u0928\u0927\u093E\u0924\u092E\u092E\u094D \u0965",
      language: "Vedic Sanskrit"
    }
  ];
}

async function lookupWord() {
  return null;
}

async function fetchProgress() {
  return null;
}

async function saveProgress() {
  return;
}

export {
  fetchBookChapters,
  fetchBooks,
  fetchChapterVerses,
  fetchChapters,
  fetchGrammarBooks,
  fetchLesson,
  fetchLessons,
  fetchNCERTBooks,
  fetchNCERTGrammarBooks,
  fetchProgress,
  fetchTexts,
  fetchTracks,
  lookupWord,
  saveProgress
};
