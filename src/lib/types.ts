// src/lib/types.ts

export interface Document {
  id: string;
  name: string;
  path: string;
  subject: string;
  semester: string;
  upload_date: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
}

export interface Flashcard {
  question: string;
  answer: string;
}

export interface ExamDate {
  id: string;
  title: string;
  date: string;
  type: 'exam' | 'quiz' | 'assignment' | 'project';
  description?: string;
  subject: string;
}

export interface VectorSearchResult {
  text: string;
  score: number;
  metadata: {
    document_id: string;
    chunk_index: number;
    subject: string;
    semester: string;
    file_path: string;
  };
}

export interface OllamaModel {
  name: string;
  modified_at: string;
  size: number;
}

export interface RAGIndexerConfig {
  chunkSize: number;
  chunkOverlap: number;
  embeddingModel: string;
  vectorStorePath: string;
}

export interface AppSettings {
  ollamaUrl: string;
  defaultModel: string;
  embedModel: string;
  autoIndex: boolean;
  theme: 'light' | 'dark';
}

// Tauri command result types
export interface TauriResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// Database types for SQLite
export interface DatabaseSchema {
  documents: Document[];
  exam_dates: ExamDate[];
  settings: AppSettings;
}

// RAG indexing job
export interface IndexingJob {
  id: string;
  document_id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  started_at?: string;
  completed_at?: string;
  error?: string;
}
