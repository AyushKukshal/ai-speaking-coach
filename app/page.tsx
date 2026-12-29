import AudioRecorder from "@/components/AudioRecorder";

const FEATURES = [
  {
    title: "Real topics, zero prep",
    body: "Impromptu, interview, storytelling, tech and debate prompts — hit record and think on your feet, like the real thing.",
  },
  {
    title: "Instant AI transcript",
    body: "Your speech is transcribed in seconds with Groq's Whisper model, so you can read exactly what you said.",
  },
  {
    title: "Feedback that matters",
    body: "Pace in words per minute, filler-word count, vocabulary variety and a score — plus concrete tips for the next attempt.",
  },
  {
    title: "Track your progress",
    body: "Every session is saved in your browser with its score, so you can watch yourself improve attempt by attempt.",
  },
];

const STEPS = [
  { step: "1", title: "Get a topic", body: "Pick a time limit — 30 seconds, 1 or 2 minutes." },
  { step: "2", title: "Record your speech", body: "Speak in the browser. No installs, no sign-up." },
  { step: "3", title: "Get coached", body: "Transcript, score and tips in seconds. Then go again." },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-indigo-50 via-white to-white px-4 py-12 sm:px-6 sm:py-16 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900">
      <header className="mx-auto mb-10 max-w-3xl text-center">
        <p className="text-sm font-semibold tracking-widest text-indigo-600 uppercase dark:text-indigo-400">
          Practice · Record · Improve
        </p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
          AI Speaking Coach
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-slate-600 dark:text-slate-300">
          Get a topic, record your speech, and receive an AI transcript with honest feedback on your
          pace, filler words and delivery.
        </p>
      </header>

      <AudioRecorder />

      <section className="mx-auto mt-16 grid max-w-5xl gap-8 sm:grid-cols-3">
        {STEPS.map((item) => (
          <div key={item.step} className="text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-indigo-600 font-bold text-white">
              {item.step}
            </div>
            <h2 className="mt-3 font-semibold text-slate-900 dark:text-white">{item.title}</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{item.body}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto mt-16 grid max-w-5xl gap-4 sm:grid-cols-2">
        {FEATURES.map((feature) => (
          <article
            key={feature.title}
            className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <h2 className="font-semibold text-slate-900 dark:text-white">{feature.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {feature.body}
            </p>
          </article>
        ))}
      </section>

      <footer className="mx-auto mt-16 max-w-5xl border-t border-slate-200 pt-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
        Built by{" "}
        <a
          href="https://github.com/AyushKukshal"
          className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
        >
          Ayush Kukshal
        </a>{" "}
        with Next.js, TypeScript and Groq Whisper.
      </footer>
    </main>
  );
}
