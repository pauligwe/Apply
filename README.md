# Apply – AI Writing Assistant

A web app that helps you write assignments and applications by learning from your past writing samples. Uses **local storage (IndexedDB)** for privacy and **Groq's API** for AI generation.

## Tech Stack

- **Frontend:** React 19 + TypeScript
- **Styling:** Tailwind CSS (v4)
- **Storage:** Browser IndexedDB
- **Vector search:** @xenova/transformers (client-side embeddings)
- **AI:** Groq API (llama-3.3-70b-versatile)
- **State:** Zustand / React hooks
- **Routing:** React Router 7

## Setup

```bash
npm install
cp .env.example .env
# Edit .env and add your VITE_GROQ_API_KEY (from https://console.groq.com)
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## What’s Implemented

- **Project structure** – Vite + React + TS, Tailwind, React Router, Zustand
- **IndexedDB schema** – `Folder` and `Sample` (with `QuestionAnswer`, metadata, optional embeddings)
- **Folder management UI**
  - Left sidebar with default categories (Scholarships, Hackathons, English Essays, etc.)
  - Grid/list view of folders with search and “New Folder”
  - Create folder modal (name + category)
  - Delete folder (with confirmation)
- **Folder detail page** – Placeholder; sample upload and Q&A parsing next
- **Generate page** – Placeholder; generation form and output editor next

## File Structure

```
src/
├── components/
│   ├── folders/     FolderGrid, FolderCard, CreateFolderModal
│   ├── samples/     SampleUpload, SampleCard, QuestionAnswerEditor (placeholders)
│   ├── generation/  GenerationForm, OutputEditor, StreamingResponse (placeholders)
│   └── common/      SearchBar, Navbar
├── lib/             db.ts, embeddings.ts, groq.ts, parser.ts
├── hooks/           useFolders, useFolder, useSamples, useGeneration
├── types/           index.ts (Folder, Sample, QuestionAnswer, GenerationRequest)
└── pages/           FoldersPage, FolderDetailPage, GeneratePage
```

## Next Steps

1. **Sample upload & parsing** – Drag-and-drop (.txt, .pdf, .docx), paste, regex + AI Q&A parsing, manual Q&A edit.
2. **Embeddings** – Integrate @xenova/transformers (Xenova/all-MiniLM-L6-v2), store embeddings in IndexedDB.
3. **Semantic search** – Cosine similarity over folder Q&A pairs.
4. **Groq integration** – System prompt from relevant Q&A, streaming generation.
5. **Generation UI** – Form (folder category, prompt, specs), streaming output, edit & save.
6. **Export & extras** – Export .txt/.pdf/.docx, analytics, version history, batch generation, style presets.

## Privacy

- All writing samples and folders live in your browser (IndexedDB).
- Only prompts and context sent to Groq use the network; keep your API key in `.env` (and consider a user-provided key option).

## Scripts

- `npm run dev` – Start dev server
- `npm run build` – Production build
- `npm run preview` – Preview production build
- `npm run lint` – Run ESLint
