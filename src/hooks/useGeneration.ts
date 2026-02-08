import { useCallback, useState } from "react";
import type { GenerationSpecs } from "../types";
import { getFolderById } from "../lib/db";
import { buildSystemPrompt, generateWritingStream } from "../lib/groq";

export function useGeneration() {
  const [generatedText, setGeneratedText] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = useCallback(
    async (
      folderId: string | null,
      prompt: string,
      specifications: GenerationSpecs
    ) => {
      setError(null);
      setGeneratedText("");
      setIsStreaming(true);

      try {
        let samples: { question: string; answer: string }[] = [];
        if (folderId) {
          const folder = await getFolderById(folderId);
          if (folder?.sources) {
            for (const source of folder.sources) {
              for (const entry of source.entries ?? []) {
                samples.push({ question: entry.question, answer: entry.answer });
              }
            }
          }
        }

        const systemPrompt = buildSystemPrompt(samples, specifications);
        const userMessage =
          specifications.additionalInstructions?.trim() || specifications.maxWords != null || specifications.minWords != null || specifications.maxCharacters != null || specifications.tone
            ? `${prompt}\n\nSpecifications to follow:\n${[
                specifications.maxWords != null ? `Maximum ${specifications.maxWords} words` : null,
                specifications.minWords != null ? `Minimum ${specifications.minWords} words` : null,
                specifications.maxCharacters != null ? `Maximum ${specifications.maxCharacters} characters` : null,
                specifications.tone ? `Tone: ${specifications.tone}` : null,
                specifications.additionalInstructions?.trim() || null,
              ]
                .filter(Boolean)
                .join("\n")}`
            : prompt;

        await generateWritingStream(systemPrompt, userMessage, (chunk) => {
          setGeneratedText((prev) => prev + chunk);
        });
      } catch (e) {
        setError(e instanceof Error ? e.message : "Generation failed");
      } finally {
        setIsStreaming(false);
      }
    },
    []
  );

  const clearOutput = useCallback(() => {
    setGeneratedText("");
    setError(null);
  }, []);

  return {
    generatedText,
    setGeneratedText,
    isStreaming,
    error,
    generate,
    clearOutput,
  };
}
