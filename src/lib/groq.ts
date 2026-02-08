import type { GenerationSpecs } from "../types";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "llama-3.3-70b-versatile";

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
    prompt += `WRITING STYLE — Match the user's style from these examples (voice, tone, vocabulary, sentence structure, level of formality). Even when you invent content, your answer must read as if the user wrote it.

RELEVANT SAMPLES (use for style; use for content only when directly relevant):
`;
    samples.forEach((qa, i) => {
      prompt += `\n--- Example ${i + 1} ---\nQ: ${qa.question}\nA: ${qa.answer}\n`;
    });
    prompt += `\n`;
  } else {
    prompt += `No writing samples were provided. Write in clear, polished prose appropriate to the prompt.\n\n`;
  }

  prompt += `RULES:
1. Match the writing style of the samples above in every response. If there are no samples, write in a clear, professional style.
2. If the prompt asks for specific content (e.g. "name a time when...", "describe an experience...") and the samples do not contain a suitable example, invent a plausible, compelling story or answer—but still write it in the same style as the samples (or in a professional style if no samples).
3. Never refuse to answer for lack of examples. Always produce a full answer; invent content when needed while keeping the style consistent.
4. Strictly follow these specifications:
${specsBlock}
5. Output only the requested text. Do not add meta-commentary, labels, or "Here is your answer."`;
  return prompt;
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

  const response = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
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
    const err = await response.text();
    throw new Error(response.status === 401 ? "Invalid API key." : err || `Request failed: ${response.status}`);
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error("No response body");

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
}
