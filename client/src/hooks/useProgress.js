import { useState, useCallback } from "react";
import { loadProgress, saveProgress, updateProgress, getRecommendedTrack } from "../services/learning";
import { lessons } from "../data/lessons";

async function syncToServer() {}
function useProgress() {
  const [progress, setProgress] = useState(loadProgress);
  const persist = useCallback((p) => {
    saveProgress(p);
    void syncToServer(p);
  }, []);
  const completeLesson = useCallback((lessonId, score, difficulty) => {
    setProgress((p) => {
      const next = updateProgress(p, lessonId, score, difficulty);
      persist(next);
      return next;
    });
  }, [persist]);
  const switchTrack = useCallback((track) => {
    setProgress((p) => {
      const next = { ...p, currentTrack: track };
      persist(next);
      return next;
    });
  }, [persist]);
  const switchClass = useCallback((govClassId) => {
    setProgress((p) => {
      const next = { ...p, currentGovClass: govClassId };
      persist(next);
      return next;
    });
  }, [persist]);
  const resetProgress = useCallback(() => {
    const fresh = loadProgress();
    fresh.currentLevel = 0;
    fresh.currentTrack = "child";
    fresh.currentGovClass = "class-1-2";
    fresh.completedLessons = [];
    fresh.quizScores = {};
    fresh.xp = 0;
    fresh.streak = 0;
    for (const s of Object.values(fresh.skills)) {
      s.unlocked = true;
      s.completed = false;
      s.progress = 0;
    }
    saveProgress(fresh);
    persist(fresh);
    setProgress(fresh);
  }, [persist]);
  const recommendedTrack = getRecommendedTrack(progress.xp);
  const availableLessons = lessons.filter((l) => {
    const trackLevels = {
      child: [0, 1],
      teen: [1, 2, 3],
      undergrad: [2, 3, 4],
      graduate: [3, 4, 5],
      phd: [5, 6]
    };
    return trackLevels[progress.currentTrack]?.includes(l.level);
  });
  return { progress, completeLesson, switchTrack, switchClass, resetProgress, recommendedTrack, availableLessons };
}
export {
  useProgress
};
