import { useCallback, useState } from "react";
import type { GenerationSpecs } from "../types";
import { getFolderById } from "../lib/db";
import { buildSystemPrompt, generateWritingStream } from "../lib/groq";

export interface GeneratedQA {
  question: string;
  answer: string;
}

export interface PromptWithSpecs {
  prompt: string;
  specs: GenerationSpecs;
}

export function useGeneration() {
  const [generatedResults, setGeneratedResults] = useState<GeneratedQA[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentPromptIndex, setCurrentPromptIndex] = useState(0);
  const [totalPrompts, setTotalPrompts] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const generate = useCallback(
    async (folderId: string | null, items: PromptWithSpecs[]) => {
      setError(null);
      setGeneratedResults([]);
      setIsStreaming(true);
      setTotalPrompts(0);

      const trimmed = items.filter((item) => item.prompt.trim());
      if (trimmed.length === 0) {
        setIsStreaming(false);
        return;
      }
      setTotalPrompts(trimmed.length);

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

        const results: GeneratedQA[] = [];

        for (let i = 0; i < trimmed.length; i++) {
          setCurrentPromptIndex(i + 1);
          const { prompt, specs } = trimmed[i];
          setGeneratedResults((prev) => {
            const next = [...prev];
            while (next.length <= i) next.push({ question: prompt, answer: "" });
            next[i] = { question: prompt, answer: "" };
            return next;
          });

          const systemPrompt = buildSystemPrompt(samples, specs);
          const userMessage =
            specs.additionalInstructions?.trim() ||
            specs.maxWords != null ||
            specs.minWords != null ||
            specs.maxCharacters != null ||
            specs.tone
              ? `${prompt}\n\nSpecifications to follow:\n${[
                  specs.maxWords != null ? `Maximum ${specs.maxWords} words` : null,
                  specs.minWords != null ? `Minimum ${specs.minWords} words` : null,
                  specs.maxCharacters != null ? `Maximum ${specs.maxCharacters} characters` : null,
                  specs.tone ? `Tone: ${specs.tone}` : null,
                  specs.additionalInstructions?.trim() || null,
                ]
                  .filter(Boolean)
                  .join("\n")}`
              : prompt;

          let answer = "";
          await generateWritingStream(systemPrompt, userMessage, (chunk) => {
            answer += chunk;
            setGeneratedResults((prev) => {
              const next = [...prev];
              next[i] = { question: prompt, answer };
              return next;
            });
          });
          results.push({ question: prompt, answer });
        }
        setGeneratedResults([...results]);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Generation failed");
      } finally {
        setIsStreaming(false);
        setCurrentPromptIndex(0);
      }
    },
    []
  );

  const updateAnswer = useCallback((index: number, answer: string) => {
    setGeneratedResults((prev) => {
      const next = [...prev];
      if (next[index]) next[index] = { ...next[index], answer };
      return next;
    });
  }, []);

  const clearOutput = useCallback(() => {
    setGeneratedResults([]);
    setError(null);
  }, []);

  return {
    generatedResults,
    setGeneratedResults,
    isStreaming,
    currentPromptIndex,
    totalPrompts,
    error,
    generate,
    updateAnswer,
    clearOutput,
  };
}
