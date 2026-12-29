export interface SpeechAnalysis {
  wordCount: number;
  wordsPerMinute: number;
  fillerCount: number;
  fillers: { word: string; count: number }[];
  uniqueWordRatio: number;
  sentenceCount: number;
  avgSentenceLength: number;
  score: number;
  paceLabel: string;
  tips: string[];
}

const FILLER_WORDS = [
  "um", "uh", "erm", "like", "actually", "basically", "literally",
  "you know", "i mean", "sort of", "kind of", "so yeah", "right",
];

export function analyzeSpeech(transcript: string, durationSeconds: number): SpeechAnalysis {
  const words = transcript.toLowerCase().match(/[a-z']+/g) ?? [];
  const wordCount = words.length;
  const minutes = Math.max(durationSeconds, 1) / 60;
  const wordsPerMinute = Math.round(wordCount / minutes);

  const fillers = FILLER_WORDS.map((word) => {
    const pattern = new RegExp(`\\b${word.replace(/ /g, "\\s+")}\\b`, "gi");
    return { word, count: transcript.match(pattern)?.length ?? 0 };
  }).filter((f) => f.count > 0).sort((a, b) => b.count - a.count);
  const fillerCount = fillers.reduce((sum, f) => sum + f.count, 0);

  const uniqueWordRatio = wordCount ? new Set(words).size / wordCount : 0;
  const sentences = transcript.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  const sentenceCount = Math.max(sentences.length, wordCount ? 1 : 0);
  const avgSentenceLength = sentenceCount ? Math.round(wordCount / sentenceCount) : 0;

  // Score: start at 100, deduct for pace outside 120-160 wpm, filler density,
  // very short answers and low vocabulary variety. Clamped to 5-98.
  let score = 100;
  if (wordsPerMinute < 120) score -= Math.min(25, (120 - wordsPerMinute) / 2);
  if (wordsPerMinute > 160) score -= Math.min(25, (wordsPerMinute - 160) / 2);
  const fillerRate = wordCount ? fillerCount / wordCount : 0;
  score -= Math.min(30, fillerRate * 300);
  if (durationSeconds < 20) score -= 15;
  if (uniqueWordRatio < 0.45 && wordCount > 40) score -= 10;
  score = Math.round(Math.max(5, Math.min(98, score)));

  const paceLabel =
    wordsPerMinute < 100 ? "Too slow" :
    wordsPerMinute < 120 ? "A little slow" :
    wordsPerMinute <= 160 ? "Great pace" :
    wordsPerMinute <= 180 ? "A little fast" : "Too fast";

  const tips: string[] = [];
  if (fillerCount > 0)
    tips.push(`You used ${fillerCount} filler word${fillerCount > 1 ? "s" : ""} (${fillers.slice(0, 3).map((f) => `"${f.word}" ×${f.count}`).join(", ")}). Pause silently instead — it sounds more confident.`);
  else tips.push("Zero filler words — excellent control.");
  if (wordsPerMinute < 120) tips.push("Pick up the pace slightly; aim for 120–160 words per minute.");
  if (wordsPerMinute > 160) tips.push("Slow down a touch; 120–160 words per minute is easiest to follow.");
  if (avgSentenceLength > 25) tips.push("Your sentences run long. Shorter sentences land harder.");
  if (durationSeconds < 20) tips.push("Speak for longer — aim to fill at least 30 seconds with a clear beginning, middle and end.");
  if (uniqueWordRatio >= 0.55 && wordCount > 40) tips.push("Good vocabulary variety — keep that range.");

  return {
    wordCount, wordsPerMinute, fillerCount, fillers,
    uniqueWordRatio, sentenceCount, avgSentenceLength,
    score, paceLabel, tips: tips.slice(0, 4),
  };
}
