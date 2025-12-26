// scripts/rag-indexer.js
// RAG indexing system using LanceDB and Ollama embeddings

const fs = require('fs').promises;
const path = require('path');
const pdfParse = require('pdf-parse');
const lancedb = require('vectordb');

class RAGIndexer {
  constructor(dbPath, ollamaUrl = 'http://localhost:11434') {
    this.dbPath = dbPath;
    this.ollamaUrl = ollamaUrl;
    this.db = null;
    this.table = null;
  }

  async initialize() {
    // Connect to LanceDB
    this.db = await lancedb.connect(this.dbPath);
    
    try {
      // Try to open existing table
      this.table = await this.db.openTable('documents');
    } catch (error) {
      // Create new table if it doesn't exist
      this.table = await this.db.createTable('documents', [
        {
          id: 'init',
          text: 'initialization',
          vector: new Array(768).fill(0), // nomic-embed-text produces 768-dim vectors
          metadata: JSON.stringify({
            document_id: 'init',
            chunk_index: 0,
            subject: 'init',
            semester: 'init'
          })
        }
      ]);
    }
  }

  // Chunk text using recursive character splitter
  chunkText(text, chunkSize = 1000, overlap = 200) {
    const chunks = [];
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    
    let currentChunk = '';
    
    for (const sentence of sentences) {
      const trimmedSentence = sentence.trim() + '.';
      
      if ((currentChunk + trimmedSentence).length > chunkSize) {
        if (currentChunk.length > 0) {
          chunks.push(currentChunk.trim());
          
          // Create overlap by keeping last few sentences
          const words = currentChunk.split(' ');
          const overlapWords = words.slice(-Math.floor(overlap / 5));
          currentChunk = overlapWords.join(' ') + ' ' + trimmedSentence;
        } else {
          // Single sentence longer than chunk size
          chunks.push(trimmedSentence);
          currentChunk = '';
        }
      } else {
        currentChunk += ' ' + trimmedSentence;
      }
    }
    
    if (currentChunk.trim().length > 0) {
      chunks.push(currentChunk.trim());
    }
    
    return chunks;
  }

  // Generate embeddings using Ollama
  async generateEmbedding(text) {
    const response = await fetch(`${this.ollamaUrl}/api/embeddings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'nomic-embed-text',
        prompt: text
      })
    });
    
    const data = await response.json();
    return data.embedding;
  }

  // Extract text from PDF
  async extractTextFromPDF(pdfPath) {
    const dataBuffer = await fs.readFile(pdfPath);
    const pdfData = await pdfParse(dataBuffer);
    return pdfData.text;
  }

  // Index a document
  async indexDocument(documentId, filePath, subject, semester) {
    console.log(`Indexing document: ${filePath}`);
    
    // Extract text
    const text = await this.extractTextFromPDF(filePath);
    
    // Chunk the text
    const chunks = this.chunkText(text);
    console.log(`Created ${chunks.length} chunks`);
    
    // Generate embeddings for each chunk
    const records = [];
    
    for (let i = 0; i < chunks.length; i++) {
      console.log(`Processing chunk ${i + 1}/${chunks.length}`);
      
      const embedding = await this.generateEmbedding(chunks[i]);
      
      records.push({
        id: `${documentId}_chunk_${i}`,
        text: chunks[i],
        vector: embedding,
        metadata: JSON.stringify({
          document_id: documentId,
          chunk_index: i,
          subject,
          semester,
          file_path: filePath
        })
      });
      
      // Small delay to avoid overwhelming Ollama
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    // Add records to LanceDB
    await this.table.add(records);
    console.log(`Successfully indexed ${records.length} chunks`);
    
    return records.length;
  }

  // Search for relevant chunks
  async search(query, limit = 5, filter = null) {
    // Generate embedding for query
    const queryEmbedding = await this.generateEmbedding(query);
    
    // Search in LanceDB
    let searchQuery = this.table
      .search(queryEmbedding)
      .limit(limit);
    
    // Apply metadata filter if provided
    if (filter) {
      searchQuery = searchQuery.where(filter);
    }
    
    const results = await searchQuery.execute();
    
    return results.map(result => ({
      text: result.text,
      score: result._distance,
      metadata: JSON.parse(result.metadata)
    }));
  }

  // Delete document from index
  async deleteDocument(documentId) {
    // LanceDB delete requires a filter expression
    await this.table.delete(`metadata LIKE '%"document_id":"${documentId}"%'`);
    console.log(`Deleted all chunks for document: ${documentId}`);
  }

  async close() {
    // LanceDB handles connection closing automatically
    console.log('RAG indexer closed');
  }
}

// Example usage
async function main() {
  const indexer = new RAGIndexer('./vector_store');
  await indexer.initialize();
  
  // Example: Index a document
  // await indexer.indexDocument(
  //   'doc123',
  //   './documents/calculus_notes.pdf',
  //   'Mathematics',
  //   'Fall 2024'
  // );
  
  // Example: Search
  // const results = await indexer.search('What is the derivative of x^2?', 3);
  // console.log(results);
  
  await indexer.close();
}

// Export for use in Tauri app
module.exports = { RAGIndexer };

// Run if called directly
if (require.main === module) {
  main().catch(console.error);
}
