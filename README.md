# SemesterMind - Local-First AI Study Helper

A privacy-focused desktop application that helps students interact with their study materials using local AI. Built with Tauri, React, and Ollama.

## Features

- 📚 **Document Management**: Upload and organize PDFs by subject and semester
- 💬 **RAG-Powered Chat**: Ask questions about your materials with context-aware responses
- 🎴 **Flashcard Generator**: Automatically extract key concepts from documents
- 📅 **Syllabus Tracker**: Parse syllabi and track exam dates
- 🔒 **100% Local**: All processing happens on your machine - no cloud dependencies

## Architecture

### Frontend
- **Framework**: Tauri + React + TypeScript
- **Styling**: Tailwind CSS
- **State Management**: React Context API

### Backend
- **Application**: Rust (Tauri)
- **AI Model**: Ollama (local LLM server)
- **Vector DB**: LanceDB (local vector store)
- **Database**: SQLite (metadata and calendar)

## Prerequisites

Before you begin, ensure you have the following installed:

1. **Node.js** (v16 or higher)
   - Download from: https://nodejs.org

2. **Rust** (latest stable)
   - Install via rustup: https://rustup.rs

3. **Ollama** (local AI runtime)
   - Download from: https://ollama.ai
   - Or install via: `curl -fsSL https://ollama.ai/install.sh | sh`

4. **System Dependencies**
   - **macOS**: Xcode Command Line Tools
   - **Linux**: `build-essential`, `libwebkit2gtk-4.0-dev`, `libssl-dev`
   - **Windows**: Microsoft Visual Studio C++ Build Tools

## First-Time Setup

### Step 1: Install and Configure Ollama

```bash
# Start Ollama service (run in separate terminal)
ollama serve

# Pull required models
ollama pull llama3.1
ollama pull nomic-embed-text
```

**Verify Ollama is running:**
```bash
curl http://localhost:11434/api/tags
```

You should see a JSON response with installed models.

### Step 2: Clone and Install Dependencies

```bash
# Clone repository
git clone <your-repo-url>
cd semestermind

# Install Node dependencies
npm install

# Install additional packages for RAG system
npm install vectordb pdf-parse
```

### Step 3: Run Setup Verification

```bash
# Run the setup checker
node scripts/setup-check.js
```

This will verify:
- ✓ Node.js version (>= 16)
- ✓ Ollama installation
- ✓ Ollama service running
- ✓ Required models installed
- ✓ NPM packages installed

### Step 4: Build and Run

```bash
# Development mode
npm run tauri dev

# Production build
npm run tauri build
```

## Project Structure

```
semestermind/
├── src-tauri/          # Rust backend
│   ├── src/
│   │   └── main.rs     # Tauri commands & Ollama integration
│   └── Cargo.toml
├── src/                # React frontend
│   ├── components/
│   │   ├── DocumentSidebar.tsx
│   │   ├── StudyChat.tsx
│   │   ├── FlashcardGenerator.tsx
│   │   └── SyllabusTracker.tsx
│   ├── contexts/
│   │   └── OllamaContext.tsx
│   └── App.tsx
├── scripts/
│   ├── rag-indexer.js  # RAG indexing system
│   └── setup-check.js  # First-run verification
└── package.json
```

## How It Works

### 1. Document Upload Flow

```
User selects PDF → Tauri saves to app_data/documents/ 
→ RAG indexer processes PDF → Chunks text → Generates embeddings (Ollama)
→ Stores in LanceDB → Metadata saved to SQLite
```

### 2. Chat Query Flow

```
User asks question → Generate query embedding (Ollama)
→ Vector similarity search (LanceDB) → Retrieve top chunks
→ Send chunks + question to LLM (Ollama) → Display response
```

### 3. RAG System

The RAG (Retrieval Augmented Generation) system:

- **Chunking**: Uses recursive character splitter (1000 chars, 200 overlap)
- **Embeddings**: Generated via `nomic-embed-text` (768-dimensional)
- **Storage**: LanceDB for fast vector similarity search
- **Retrieval**: Top-k similarity search with optional metadata filters

## Using the RAG Indexer

```javascript
const { RAGIndexer } = require('./scripts/rag-indexer');

// Initialize
const indexer = new RAGIndexer('./app_data/vector_store');
await indexer.initialize();

// Index a document
await indexer.indexDocument(
  'doc123',
  './documents/calculus.pdf',
  'Mathematics',
  'Fall 2024'
);

// Search
const results = await indexer.search('What is a derivative?', 5);
console.log(results);
```

## Configuration

### Ollama Settings

Default URL: `http://localhost:11434`

To change, update in `src/contexts/OllamaContext.tsx`:

```typescript
const [baseUrl, setBaseUrl] = useState('http://localhost:11434');
```

### Models

- **Chat Model**: `llama3.1` (or any Ollama model)
- **Embedding Model**: `nomic-embed-text` (768-dim, required)

Alternative models:
```bash
ollama pull mistral
ollama pull llama2
```

## Troubleshooting

### Ollama Not Connecting

```bash
# Check if Ollama is running
curl http://localhost:11434/api/tags

# Restart Ollama
pkill ollama
ollama serve
```

### Models Not Found

```bash
# List installed models
ollama list

# Pull missing models
ollama pull llama3.1
ollama pull nomic-embed-text
```

### Build Errors

```bash
# Clean build
npm run tauri clean
rm -rf node_modules
npm install
npm run tauri build
```

### Vector Store Issues

```bash
# Clear vector store (will require re-indexing)
rm -rf app_data/vector_store
```

## Performance Tips

1. **Model Selection**: Smaller models (7B params) run faster on consumer hardware
2. **Chunk Size**: Adjust in `rag-indexer.js` based on document type
3. **Batch Processing**: Index documents in batches to avoid memory issues
4. **GPU Acceleration**: Ollama automatically uses GPU if available

## Recommended Hardware

- **Minimum**: 8GB RAM, 4-core CPU
- **Recommended**: 16GB RAM, 6-core CPU, GPU (NVIDIA/AMD)
- **Storage**: ~10GB for models, ~1GB per 1000 documents

## Development

```bash
# Run in dev mode with hot reload
npm run tauri dev

# Build for production
npm run tauri build

# Run tests
npm test

# Lint
npm run lint
```

## Future Enhancements

- [ ] PDF annotation support
- [ ] Handwritten notes OCR
- [ ] Multi-document search
- [ ] Export to Anki format
- [ ] Study schedule optimizer
- [ ] Collaborative study groups

## License

MIT License - See LICENSE file for details

## Contributing

Contributions welcome! Please read CONTRIBUTING.md first.

## Support

For issues and questions:
- GitHub Issues: [your-repo]/issues
- Documentation: [your-docs-url]

---

Made with ❤️ for students who value privacy and control over their data.
