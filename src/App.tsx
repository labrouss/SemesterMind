// src/App.tsx
import React, { useState } from 'react';
import { OllamaProvider } from './contexts/OllamaContext';
import { DocumentProvider, useDocuments } from './contexts/DocumentContext';
import { DocumentSidebar } from './components/DocumentSidebar';
import { StudyChat } from './components/StudyChat';
import { FlashcardGenerator } from './components/FlashcardGenerator';
import { SyllabusTracker } from './components/SyllabusTracker';

type View = 'chat' | 'flashcards' | 'syllabus';

const AppContent: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>('chat');
  const { documents, selectedDocument, addDocument, selectDocument, isIndexing } = useDocuments();

  // Mock RAG search function - in production, this would call the actual RAG indexer
  const ragSearch = async (query: string, subject?: string): Promise<string> => {
    // Simulate RAG retrieval
    console.log(`RAG Search - Query: ${query}, Subject: ${subject}`);
    
    // In production, this would:
    // 1. Generate embeddings for the query
    // 2. Search the vector store
    // 3. Retrieve relevant chunks
    // 4. Return context string
    
    return `[Context from ${subject || 'all documents'}: This is simulated context. In production, this would contain relevant excerpts from the indexed documents.]`;
  };

  return (
    <div className="h-screen flex flex-col bg-gray-100">
      {/* Top Navigation Bar */}
      <header className="bg-white border-b shadow-sm">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white text-xl font-bold">SM</span>
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-800">SemesterMind</h1>
              <p className="text-xs text-gray-500">Local AI Study Helper</p>
            </div>
          </div>

          {/* View Selector */}
          <nav className="flex space-x-2">
            <button
              onClick={() => setCurrentView('chat')}
              className={`px-4 py-2 rounded-lg transition ${
                currentView === 'chat'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              💬 Study Chat
            </button>
            <button
              onClick={() => setCurrentView('flashcards')}
              className={`px-4 py-2 rounded-lg transition ${
                currentView === 'flashcards'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              🎴 Flashcards
            </button>
            <button
              onClick={() => setCurrentView('syllabus')}
              className={`px-4 py-2 rounded-lg transition ${
                currentView === 'syllabus'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              📅 Syllabus Tracker
            </button>
          </nav>

          {/* Status Indicator */}
          {isIndexing && (
            <div className="flex items-center space-x-2 text-sm text-blue-600">
              <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <span>Indexing document...</span>
            </div>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <DocumentSidebar
          documents={documents}
          selectedDocument={selectedDocument}
          onDocumentSelect={selectDocument}
          onDocumentUpload={addDocument}
        />

        {/* Main View */}
        <main className="flex-1 overflow-hidden">
          {currentView === 'chat' && (
            <StudyChat
              selectedSubject={selectedDocument?.subject}
              ragSearchFunction={ragSearch}
            />
          )}

          {currentView === 'flashcards' && (
            <FlashcardGenerator
              documentPath={selectedDocument?.path}
              documentName={selectedDocument?.name}
            />
          )}

          {currentView === 'syllabus' && (
            <SyllabusTracker
              documentPath={selectedDocument?.path}
              documentName={selectedDocument?.name}
              subject={selectedDocument?.subject}
            />
          )}
        </main>
      </div>

      {/* Status Bar */}
      <footer className="bg-white border-t px-6 py-2">
        <div className="flex items-center justify-between text-xs text-gray-600">
          <div className="flex items-center space-x-4">
            <span>📚 {documents.length} documents</span>
            {selectedDocument && (
              <span>📄 Selected: {selectedDocument.name}</span>
            )}
          </div>
          <div className="flex items-center space-x-4">
            <span>🔒 100% Local Processing</span>
            <span>v1.0.0</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <OllamaProvider>
      <DocumentProvider>
        <AppContent />
      </DocumentProvider>
    </OllamaProvider>
  );
};

export default App;
