"use server";

// Server Action: receives recorded audio from the browser and transcribes it
// with Groq's Whisper API. The API key never reaches the client.

export type ProcessAudioResult =
  | { transcript: string; error?: undefined; code?: undefined }
  | { transcript?: undefined; error: string; code: "missing_key" | "no_audio" | "too_large" | "api_error" | "server_error" };

const MAX_BYTES = 25 * 1024 * 1024; // Groq's transcription upload limit

const EXTENSIONS: Record<string, string> = {
  "audio/webm": "webm",
  "audio/mp4": "mp4",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/ogg": "ogg",
};

export async function processAudio(formData: FormData): Promise<ProcessAudioResult> {
  const file = formData.get("audio");

  if (!(file instanceof Blob) || file.size === 0) {
    return { error: "No audio was received. Record something first, then try again.", code: "no_audio" };
  }
  if (file.size > MAX_BYTES) {
    return { error: "That recording is too large to transcribe. Keep it under 2 minutes.", code: "too_large" };
  }
  if (!process.env.GROQ_API_KEY) {
    return {
      error:
        "Transcription isn't configured yet: the GROQ_API_KEY environment variable is missing. " +
        "Add it in your hosting provider's settings (or .env.local for local dev) and redeploy.",
      code: "missing_key",
    };
  }

  try {
    const baseType = file.type.split(";")[0];
    const extension = EXTENSIONS[baseType] ?? "webm";

    const groqData = new FormData();
    groqData.append("file", file, `speech.${extension}`);
    groqData.append("model", "whisper-large-v3-turbo");
    groqData.append("response_format", "json");

    const response = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: groqData,
    });

    const data = await response.json().catch(() => null);

    if (!response.ok || typeof data?.text !== "string") {
      console.error("Groq transcription error:", response.status, data);
      return {
        error:
          response.status === 401
            ? "Groq rejected the API key. Check GROQ_API_KEY in your environment settings."
            : "Transcription failed. Please try again in a moment.",
        code: "api_error",
      };
    }

    const transcript = data.text.trim();
    if (!transcript) {
      return { error: "We couldn't hear any speech in that recording. Try again closer to the mic.", code: "api_error" };
    }
    return { transcript };
  } catch (error) {
    console.error("Server error during transcription:", error);
    return { error: "Something went wrong on the server. Please try again.", code: "server_error" };
  }
}
