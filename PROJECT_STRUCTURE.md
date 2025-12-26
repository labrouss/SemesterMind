# SemesterMind - Complete Project Structure

## 📁 Full Directory Tree

```
semestermind/
│
├── 📄 package.json                    # NPM dependencies & scripts
├── 📄 package-lock.json               # Lock file (generated)
├── 📄 .gitignore                      # Git ignore rules
├── 📄 README.md                       # Full documentation
├── 📄 QUICKSTART.md                   # Quick start guide
├── 📄 PROJECT_STRUCTURE.md            # This file
│
├── 📄 vite.config.ts                  # Vite configuration
├── 📄 tsconfig.json                   # TypeScript config (app)
├── 📄 tsconfig.node.json              # TypeScript config (node)
├── 📄 tailwind.config.js              # Tailwind CSS config
├── 📄 postcss.config.js               # PostCSS config
│
├── 📄 index.html                      # HTML entry point
│
├── 📂 src/                            # Frontend source code
│   ├── 📄 main.tsx                    # React entry point
│   ├── 📄 App.tsx                     # Main app component
│   ├── 📄 index.css                   # Global styles (Tailwind)
│   │
│   ├── 📂 components/                 # React components
│   │   ├── 📄 DocumentSidebar.tsx     # Document management sidebar
│   │   ├── 📄 StudyChat.tsx           # RAG-powered chat interface
│   │   ├── 📄 FlashcardGenerator.tsx  # AI flashcard generator
│   │   └── 📄 SyllabusTracker.tsx     # Exam date tracker
│   │
│   ├── 📂 contexts/                   # React contexts
│   │   ├── 📄 OllamaContext.tsx       # Ollama connection manager
│   │   └── 📄 DocumentContext.tsx     # Document state manager
│   │
│   ├── 📂 hooks/                      # Custom React hooks (optional)
│   │   ├── 📄 useOllama.ts            # (exported from context)
│   │   └── 📄 useRAG.ts               # (optional future hook)
│   │
│   └── 📂 lib/                        # Utilities & types
│       └── 📄 types.ts                # TypeScript type definitions
│
├── 📂 src-tauri/                      # Tauri/Rust backend
│   ├── 📄 Cargo.toml                  # Rust dependencies
│   ├── 📄 Cargo.lock                  # Rust lock file (generated)
│   ├── 📄 tauri.conf.json             # Tauri configuration
│   ├── 📄 build.rs                    # Build script (auto-generated)
│   │
│   ├── 📂 src/                        # Rust source code
│   │   ├── 📄 main.rs                 # Main Tauri application
│   │   ├── 📄 lib.rs                  # Library exports (optional)
│   │   │
│   │   └── 📂 commands/               # Tauri commands (optional)
│   │       ├── 📄 mod.rs              # Module exports
│   │       ├── 📄 ollama.rs           # Ollama API handlers
│   │       ├── 📄 documents.rs        # Document operations
│   │       └── 📄 database.rs         # SQLite operations
│   │
│   ├── 📂 target/                     # Rust build output (generated)
│   └── 📂 icons/                      # App icons
│       ├── 📄 32x32.png
│       ├── 📄 128x128.png
│       ├── 📄 icon.icns               # macOS
│       └── 📄 icon.ico                # Windows
│
├── 📂 scripts/                        # Utility scripts
│   ├── 📄 rag-indexer.js              # RAG indexing system (Node.js)
│   └── 📄 setup-check.js              # Environment verification
│
├── 📂 public/                         # Static assets (optional)
│   └── 📄 vite.svg                    # Vite logo
│
├── 📂 dist/                           # Build output (generated)
│   ├── index.html
│   └── assets/
│       ├── index-[hash].js
│       └── index-[hash].css
│
└── 📂 app_data/                       # Application data (runtime)
    ├── 📂 documents/                  # User-uploaded PDFs
    │   ├── 📂 Mathematics/
    │   ├── 📂 Computer Science/
    │   └── 📂 Physics/
    │
    ├── 📂 vector_store/               # LanceDB vector database
    │   ├── data.lance
    │   └── [metadata files]
    │
    └── 📂 database/                   # SQLite databases
        ├── documents.db               # Document metadata
        └── calendar.db                # Exam dates
```

## 📋 File Descriptions

### Root Configuration Files

| File | Purpose |
|------|---------|
| `package.json` | NPM dependencies, scripts, project metadata |
| `vite.config.ts` | Vite bundler configuration |
| `tsconfig.json` | TypeScript compiler options |
| `tailwind.config.js` | Tailwind CSS customization |
| `postcss.config.js` | PostCSS plugins (Tailwind + Autoprefixer) |

### Frontend (`src/`)

| File/Directory | Purpose |
|----------------|---------|
| `main.tsx` | React application entry point |
| `App.tsx` | Main application component with routing |
| `index.css` | Global styles and Tailwind imports |
| `components/` | Reusable React components |
| `contexts/` | React Context providers for global state |
| `lib/types.ts` | TypeScript type definitions |

### Backend (`src-tauri/`)

| File/Directory | Purpose |
|----------------|---------|
| `Cargo.toml` | Rust dependencies and metadata |
| `tauri.conf.json` | Tauri app configuration (permissions, build) |
| `src/main.rs` | Main Tauri application with commands |
| `commands/` | Organized command modules (optional) |

### Scripts (`scripts/`)

| File | Purpose |
|------|---------|
| `rag-indexer.js` | Document indexing with LanceDB |
| `setup-check.js` | Verify Ollama, models, dependencies |

## 🔄 Data Flow

### Document Upload Flow
```
User → DocumentSidebar → Tauri save_document
→ File saved to app_data/documents/
→ RAG indexer → PDF parsing → Text chunking
→ Ollama embeddings → LanceDB storage
→ Metadata → SQLite → DocumentContext update
```

### Chat Query Flow
```
User question → StudyChat → RAG search
→ Generate query embedding (Ollama)
→ Vector similarity search (LanceDB)
→ Retrieve top chunks → Context assembly
→ Query LLM (Ollama) with context
→ Stream response → Display to user
```

## 🏗️ Component Hierarchy

```
App (OllamaProvider + DocumentProvider)
├── Header (Navigation + Status)
├── Main Content Area
│   ├── DocumentSidebar
│   │   ├── Upload Form
│   │   └── Document List (grouped by subject)
│   │
│   └── View Router
│       ├── StudyChat (when currentView === 'chat')
│       ├── FlashcardGenerator (when currentView === 'flashcards')
│       └── SyllabusTracker (when currentView === 'syllabus')
│
└── Footer (Stats + Version)
```

## 🔧 Build Process

### Development
```bash
npm run tauri:dev
├── Vite dev server (port 1420)
│   └── Hot module replacement
└── Tauri dev build
    └── Opens desktop window
```

### Production
```bash
npm run tauri:build
├── Vite production build → dist/
├── Tauri bundle → src-tauri/target/release/
└── Platform-specific installers
    ├── .dmg (macOS)
    ├── .exe (Windows)
    └── .deb/.AppImage (Linux)
```

## 🗄️ Database Schema

### SQLite - documents.db
```sql
CREATE TABLE documents (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  subject TEXT NOT NULL,
  semester TEXT NOT NULL,
  upload_date TEXT NOT NULL
);

CREATE TABLE indexing_jobs (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL,
  status TEXT NOT NULL,
  progress INTEGER,
  started_at TEXT,
  completed_at TEXT,
  FOREIGN KEY (document_id) REFERENCES documents(id)
);
```

### SQLite - calendar.db
```sql
CREATE TABLE exam_dates (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  date TEXT NOT NULL,
  type TEXT NOT NULL,
  description TEXT,
  subject TEXT NOT NULL
);
```

### LanceDB - vector_store/
```
documents (table)
├── id: String
├── text: String (chunk content)
├── vector: Float32Array[768] (embeddings)
└── metadata: JSON
    ├── document_id: String
    ├── chunk_index: Integer
    ├── subject: String
    ├── semester: String
    └── file_path: String
```

## 🚀 Extension Points

### Adding New Features

1. **New Component**: Add to `src/components/`
2. **New Context**: Add to `src/contexts/`
3. **New Tauri Command**: Add to `src-tauri/src/main.rs`
4. **New Utility Script**: Add to `scripts/`

### Example: Adding a Quiz Generator

```typescript
// 1. Create component
src/components/QuizGenerator.tsx

// 2. Add to App.tsx navigation
<button onClick={() => setCurrentView('quiz')}>
  🎯 Quiz
</button>

// 3. Add route in App.tsx
{currentView === 'quiz' && <QuizGenerator />}

// 4. (Optional) Add Tauri command if needed
#[tauri::command]
async fn generate_quiz(...) { ... }
```

## 📦 Dependency Management

### NPM Dependencies
```bash
npm install [package]      # Add dependency
npm install -D [package]   # Add dev dependency
npm update                 # Update all dependencies
```

### Rust Dependencies
```bash
cd src-tauri
cargo add [crate]          # Add dependency
cargo update              # Update dependencies
```

## 🧪 Testing Strategy (Future)

```
tests/
├── unit/
│   ├── components/
│   ├── contexts/
│   └── utils/
├── integration/
│   ├── rag-indexer.test.js
│   └── tauri-commands.test.rs
└── e2e/
    └── user-flows.spec.ts
```

## 📚 Key Technologies

| Technology | Purpose | Location |
|------------|---------|----------|
| **React** | UI framework | `src/` |
| **TypeScript** | Type safety | `src/` |
| **Tailwind CSS** | Styling | `src/index.css` |
| **Tauri** | Desktop framework | `src-tauri/` |
| **Rust** | Backend logic | `src-tauri/src/` |
| **Ollama** | Local LLM | External service |
| **LanceDB** | Vector database | `scripts/rag-indexer.js` |
| **SQLite** | Metadata storage | Via Tauri (future) |
| **Vite** | Build tool | `vite.config.ts` |

---

This structure provides a solid foundation for a production-ready local-first AI application! 🎓
