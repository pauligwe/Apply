export interface Entry {
  id: string;
  question: string;
  answer: string;
  embedding?: number[];
  createdAt: Date;
}

export interface Source {
  id: string;
  folderId: string;
  name: string;
  createdAt: Date;
  entries: Entry[];
}

export interface Folder {
  id: string;
  name: string;
  createdAt: Date;
  sources: Source[];
}

export interface GenerationSpecs {
  maxWords?: number;
  minWords?: number;
  maxCharacters?: number;
  tone?: "formal" | "casual" | "academic" | "creative";
  additionalInstructions?: string;
}

export interface GenerationRequest {
  folderId: string | null;
  prompt: string;
  specifications: GenerationSpecs;
}

export const DEFAULT_CATEGORIES = [
  "Scholarships",
  "Hackathons",
  "English Essays",
  "College Applications",
  "Cover Letters",
  "Personal Statements",
  "Research Papers",
  "General",
] as const;
