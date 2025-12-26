# SemesterMind - Quick Start Guide

Get up and running in 5 minutes!

## Step 1: Install Prerequisites

### Install Ollama
```bash
# macOS/Linux
curl -fsSL https://ollama.ai/install.sh | sh

# Windows - Download from: https://ollama.ai
```

### Install Node.js
Download from: https://nodejs.org (v16 or higher)

### Install Rust
```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

## Step 2: Start Ollama & Pull Models

```bash
# Start Ollama service (keep this terminal open)
ollama serve

# In a new terminal, pull required models
ollama pull llama3.1
ollama pull nomic-embed-text
```

## Step 3: Clone & Setup Project

```bash
# Clone the repository
git clone <your-repo-url>
cd semestermind

# Install dependencies
npm install

# Run setup verification
npm run setup-check
```

If all checks pass ✅, you're ready!

## Step 4: Run the App

```bash
# Development mode (with hot reload)
npm run tauri:dev

# Or build for production
npm run tauri:build
```

## First Use

1. **Upload a Document**
   - Click "+ Upload Document" in the sidebar
   - Enter subject (e.g., "Calculus") and semester (e.g., "Fall 2024")
   - Select a PDF file
   - Wait for indexing to complete

2. **Study Chat**
   - Click on a document in the sidebar
   - Switch to "💬 Study Chat" tab
   - Ask questions about your materials
   - The AI will answer based on your documents

3. **Generate Flashcards**
   - Select a document
   - Switch to "🎴 Flashcards" tab
   - Click "Generate Flashcards"
   - Review and export as JSON

4. **Track Syllabus**
   - Upload a syllabus PDF
   - Switch to "📅 Syllabus Tracker" tab
   - Click "Extract Dates from Syllabus"
   - View your exam schedule

## Troubleshooting

### Ollama not connecting?
```bash
# Check if Ollama is running
curl http://localhost:11434/api/tags

# Restart Ollama
pkill ollama
ollama serve
```

### Models not found?
```bash
# List installed models
ollama list

# Pull missing models
ollama pull llama3.1
ollama pull nomic-embed-text
```

### Build errors?
```bash
# Clean and reinstall
rm -rf node_modules dist src-tauri/target
npm install
npm run tauri:dev
```

## Common Commands

```bash
# Development
npm run tauri:dev          # Run in dev mode

# Production
npm run tauri:build        # Build production app

# Utilities
npm run setup-check        # Verify setup
node scripts/rag-indexer.js  # Manual document indexing

# Testing
npm test                   # Run tests (when added)
npm run lint              # Lint code (when added)
```

## Directory Structure After First Run

```
semestermind/
├── app_data/              # Created automatically
│   ├── documents/         # Your uploaded PDFs
│   ├── vector_store/      # LanceDB vectors
│   └── database/          # SQLite databases
├── src/                   # Frontend code
├── src-tauri/            # Backend code
└── scripts/              # Utility scripts
```

## Tips for Best Performance

1. **Hardware**: 16GB RAM recommended for smooth operation
2. **Models**: Use smaller models (7B params) on laptops
3. **Batch Upload**: Upload multiple documents at once
4. **GPU**: Ollama automatically uses GPU if available

## Next Steps

- Read the full README.md for detailed documentation
- Check out the example workflows
- Join our community for support

## Need Help?

- 📖 Full docs: [README.md](./README.md)
- 🐛 Report issues: GitHub Issues
- 💬 Community: [Discord/Forum link]

---

Happy studying! 🎓
