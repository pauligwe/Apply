import type { GenerationSpecs } from "../types";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

/** Try each model in order until one works (for rate limits / capacity). */
const GROQ_MODELS = [
  "llama-3.3-70b-versatile", // Best quality
  "meta-llama/llama-4-scout-17b-16e-instruct", // High token limit
  "moonshotai/kimi-k2-instruct", // Good alternative
  "qwen/qwen3-32b", // Another option
  "llama-3.1-8b-instant", // Fast fallback
];

export interface SampleQA {
  question: string;
  answer: string;
}

function formatSpecs(specs: GenerationSpecs): string {
  const lines: string[] = [];
  if (specs.maxWords != null) lines.push(`- Maximum ${specs.maxWords} words`);
  if (specs.minWords != null) lines.push(`- Minimum ${specs.minWords} words`);
  if (specs.maxCharacters != null) lines.push(`- Maximum ${specs.maxCharacters} characters`);
  if (specs.tone) lines.push(`- Tone: ${specs.tone}`);
  if (specs.additionalInstructions?.trim()) {
    lines.push(`- Additional instructions: ${specs.additionalInstructions.trim()}`);
  }
  return lines.length ? lines.join("\n") : "None specified.";
}

export function buildSystemPrompt(samples: SampleQA[], specs: GenerationSpecs): string {
  const specsBlock = formatSpecs(specs);
  const hasSamples = samples.length > 0;

  let prompt = `You are a writing assistant that helps the user answer prompts in their own voice.

`;

  if (hasSamples) {
    prompt += `WRITING STYLE ONLY — The samples below are provided ONLY so you can match the user's writing style (voice, tone, vocabulary, sentence structure, level of formality). Do NOT feel obligated to reuse the same scenarios, ideas, or content from the samples. You may invent entirely new content; the only requirement is that your answer reads in the same style as the samples. If a question was already asked in the samples, you do NOT need to repeat the same answer—you may give a different scenario or idea that fits the question, as long as the writing style matches.

SAMPLES (for style only):
`;
    samples.forEach((qa, i) => {
      prompt += `\n--- Example ${i + 1} ---\nQ: ${qa.question}\nA: ${qa.answer}\n`;
    });
    prompt += `\n`;
  } else {
    prompt += `No writing samples were provided. Write in clear, polished prose appropriate to the prompt.\n\n`;
  }

  prompt += `RULES:
1. Match the writing style of the samples above in every response. If there are no samples, write in a clear, professional style. Content and ideas can be completely new—samples are for style only.
2. If the prompt asks for specific content (e.g. "name a time when...", "describe an experience..."), invent a plausible, compelling story or answer. You do NOT need to copy scenarios from the samples; use the samples only to match how the user writes.
3. Never refuse to answer for lack of examples. Always produce a full answer; invent content freely while keeping the style consistent.
4. Strictly follow these specifications:
${specsBlock}
5. Output only the requested text. Do not add meta-commentary, labels, or "Here is your answer."`;
  return prompt;
}

const CATEGORIES =
  "Scholarships, Hackathons, English Essays, College Applications, Cover Letters, Personal Statements, Research Papers, General";

export interface ParsedDocument {
  category: string;
  name: string;
  qaPairs: { question: string; answer: string }[];
}

export async function parseDocumentWithAI(text: string): Promise<ParsedDocument> {
  const apiKey = import.meta.env.VITE_GROQ_API_KEY;
  if (!apiKey?.trim()) {
    throw new Error("Missing VITE_GROQ_API_KEY. Add it to your .env file.");
  }

  const systemPrompt = `You are a parser. Extract application/essay questions and their answers from the provided document.
Rules:
1. Return valid JSON only, no markdown or extra text.
2. Use this exact format: {"name":"...","category":"...","qaPairs":[{"question":"...","answer":"..."}]}
3. "name" must be a short, descriptive title for this document/source (e.g. "Stanford Supplement – Why Stanford?", "Common App Personal Statement", "Scholarship Essay – Leadership"). Base it on the document content, not filenames. Keep it under about 60 characters.
4. "category" must be exactly one of: ${CATEGORIES}. Pick the best match for the document (e.g. scholarship essay → Scholarships, college application → College Applications). If unsure, use "General".
5. Extract every distinct question-answer pair you find. Questions may be numbered, bold, or followed by a colon. Answers are the text that follows until the next question or end.
6. If the document has no clear Q&A structure, treat the whole document as one answer to a single question like "Essay" or "Personal statement" and use the document content as context for the question.
7. Trim whitespace from question and answer strings.`;

  const userMessage = `Document text:\n\n${text.slice(0, 28000)}`;

  let lastError: Error | null = null;
  for (const model of GROQ_MODELS) {
    try {
      const response = await fetch(GROQ_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userMessage },
          ],
          temperature: 0.2,
          max_tokens: 4096,
          stream: false,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        lastError = new Error(response.status === 401 ? "Invalid API key." : errText || `Request failed: ${response.status}`);
        continue;
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content?.trim() || "{}";
      const jsonStr = content.replace(/^```json?\s*|\s*```$/g, "").trim();
      let parsed: { name?: string; category?: string; qaPairs?: { question: string; answer: string }[] };
      try {
        parsed = JSON.parse(jsonStr);
      } catch {
        lastError = new Error("AI returned invalid JSON. Try again.");
        continue;
      }

      const name =
        typeof parsed.name === "string" && parsed.name.trim()
          ? parsed.name.trim().slice(0, 120)
          : "Imported document";
      const category =
        typeof parsed.category === "string" && parsed.category.trim()
          ? parsed.category.trim()
          : "General";
      const qaPairs = Array.isArray(parsed.qaPairs)
        ? parsed.qaPairs
            .filter(
              (x: unknown) =>
                x &&
                typeof x === "object" &&
                "question" in x &&
                "answer" in x &&
                typeof (x as { question: unknown }).question === "string" &&
                typeof (x as { answer: unknown }).answer === "string"
            )
            .map((x: { question: string; answer: string }) => ({
              question: String((x as { question: string }).question).trim(),
              answer: String((x as { answer: string }).answer).trim(),
            }))
            .filter((x) => x.question || x.answer)
        : [];

      return { category, name, qaPairs };
    } catch (e) {
      lastError = e instanceof Error ? e : new Error("Unknown error");
    }
  }
  throw lastError ?? new Error("All models failed.");
}

export async function generateWritingStream(
  systemPrompt: string,
  userMessage: string,
  onChunk: (text: string) => void
): Promise<void> {
  const apiKey = import.meta.env.VITE_GROQ_API_KEY;
  if (!apiKey?.trim()) {
    throw new Error("Missing VITE_GROQ_API_KEY. Add it to your .env file.");
  }

  let lastError: Error | null = null;
  for (const model of GROQ_MODELS) {
    try {
      const response = await fetch(GROQ_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userMessage },
          ],
          temperature: 0.7,
          max_tokens: 2048,
          stream: true,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        lastError = new Error(response.status === 401 ? "Invalid API key." : errText || `Request failed: ${response.status}`);
        continue;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        lastError = new Error("No response body");
        continue;
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6);
            if (data === "[DONE]") continue;
            try {
              const parsed = JSON.parse(data);
              const content = parsed.choices?.[0]?.delta?.content;
              if (typeof content === "string") onChunk(content);
            } catch {
              // ignore parse errors for incomplete chunks
            }
          }
        }
      }
      return;
    } catch (e) {
      lastError = e instanceof Error ? e : new Error("Unknown error");
    }
  }
  throw lastError ?? new Error("All models failed.");
}
