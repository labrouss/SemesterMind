// src/contexts/DocumentContext.tsx
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { invoke } from '@tauri-apps/api/tauri';

interface Document {
  id: string;
  name: string;
  path: string;
  subject: string;
  semester: string;
  upload_date: string;
}

interface DocumentContextType {
  documents: Document[];
  selectedDocument: Document | null;
  isIndexing: boolean;
  addDocument: (doc: Document) => Promise<void>;
  selectDocument: (doc: Document | null) => void;
  deleteDocument: (id: string) => Promise<void>;
  indexDocument: (doc: Document) => Promise<void>;
  refreshDocuments: () => Promise<void>;
  getDocumentsBySubject: (subject: string) => Document[];
  getSubjects: () => string[];
}

const DocumentContext = createContext<DocumentContextType | undefined>(undefined);

export const DocumentProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [isIndexing, setIsIndexing] = useState(false);

  // Load documents from localStorage on mount (in production, use SQLite via Tauri)
  useEffect(() => {
    loadDocuments();
  }, []);

  // Save documents to localStorage whenever they change
  useEffect(() => {
    if (documents.length > 0) {
      localStorage.setItem('documents', JSON.stringify(documents));
    }
  }, [documents]);

  const loadDocuments = async () => {
    try {
      const saved = localStorage.getItem('documents');
      if (saved) {
        setDocuments(JSON.parse(saved));
      }
    } catch (error) {
      console.error('Failed to load documents:', error);
    }
  };

  const addDocument = async (doc: Document) => {
    setDocuments((prev) => {
      // Check if document already exists
      const exists = prev.some(d => d.id === doc.id);
      if (exists) {
        return prev;
      }
      return [...prev, doc];
    });

    // Automatically index the document
    await indexDocument(doc);
  };

  const selectDocument = (doc: Document | null) => {
    setSelectedDocument(doc);
  };

  const deleteDocument = async (id: string) => {
    try {
      // Remove from state
      setDocuments((prev) => prev.filter(d => d.id !== id));
      
      // Clear selection if deleted document was selected
      if (selectedDocument?.id === id) {
        setSelectedDocument(null);
      }

      // In production, also delete from vector store and file system
      // await invoke('delete_document', { documentId: id });
      
      console.log(`Document ${id} deleted`);
    } catch (error) {
      console.error('Failed to delete document:', error);
      throw error;
    }
  };

  const indexDocument = async (doc: Document) => {
    setIsIndexing(true);
    try {
      // Get app data directory
      const appDataDir = await invoke<string>('get_app_data_dir');
      const vectorStorePath = `${appDataDir}/vector_store`;

      // In production, call the RAG indexer via Tauri command or Node.js child process
      // For now, we'll simulate the indexing process
      console.log(`Indexing document: ${doc.name}`);
      console.log(`Vector store path: ${vectorStorePath}`);

      // Simulate indexing delay
      await new Promise(resolve => setTimeout(resolve, 2000));

      // In production, use something like:
      // await invoke('index_document', {
      //   documentId: doc.id,
      //   filePath: doc.path,
      //   subject: doc.subject,
      //   semester: doc.semester,
      //   vectorStorePath
      // });

      console.log(`Document ${doc.name} indexed successfully`);
    } catch (error) {
      console.error('Failed to index document:', error);
      throw error;
    } finally {
      setIsIndexing(false);
    }
  };

  const refreshDocuments = async () => {
    await loadDocuments();
  };

  const getDocumentsBySubject = (subject: string): Document[] => {
    return documents.filter(doc => doc.subject === subject);
  };

  const getSubjects = (): string[] => {
    const subjects = new Set(documents.map(doc => doc.subject));
    return Array.from(subjects).sort();
  };

  return (
    <DocumentContext.Provider
      value={{
        documents,
        selectedDocument,
        isIndexing,
        addDocument,
        selectDocument,
        deleteDocument,
        indexDocument,
        refreshDocuments,
        getDocumentsBySubject,
        getSubjects,
      }}
    >
      {children}
    </DocumentContext.Provider>
  );
};

export const useDocuments = () => {
  const context = useContext(DocumentContext);
  if (!context) {
    throw new Error('useDocuments must be used within DocumentProvider');
  }
  return context;
};
