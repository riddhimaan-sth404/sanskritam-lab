// Local-only persistence stubs (cloud sync removed; callers use localStorage directly).
const noopAsyncNull = async () => null;
const noopAsyncVoid = async () => {};

export {
  noopAsyncVoid as deleteStoryFromDb,
  noopAsyncVoid as persistCustomQuizzesToDb,
  noopAsyncVoid as persistJeopardyToDb,
  noopAsyncVoid as persistLabStatsToDb,
  noopAsyncVoid as persistSRSToDb,
  noopAsyncVoid as persistTestBestToDb,
  noopAsyncVoid as saveOcrToDb,
  noopAsyncVoid as saveStoryToDb,
  noopAsyncVoid as saveToolHistoryToDb,
  noopAsyncNull as syncCustomQuizzesFromDb,
  noopAsyncNull as syncJeopardyFromDb,
  noopAsyncNull as syncLabStatsFromDb,
  noopAsyncNull as syncOcrFromDb,
  noopAsyncNull as syncSRSFromDb,
  noopAsyncNull as syncStoriesFromDb,
  noopAsyncNull as syncTestBestFromDb,
  noopAsyncNull as syncToolHistoryFromDb
};
