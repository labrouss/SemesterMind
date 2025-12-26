// src/contexts/OllamaContext.tsx
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { invoke } from '@tauri-apps/api/tauri';

interface OllamaContextType {
  isConnected: boolean;
  baseUrl: string;
  models: string[];
  selectedModel: string;
  embedModel: string;
  checkConnection: () => Promise<void>;
  setBaseUrl: (url: string) => void;
  setSelectedModel: (model: string) => void;
  queryOllama: (prompt: string, context?: string) => Promise<string>;
  generateEmbeddings: (text: string) => Promise<number[]>;
}

const OllamaContext = createContext<OllamaContextType | undefined>(undefined);

export const OllamaProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [baseUrl, setBaseUrl] = useState('http://localhost:11434');
  const [models, setModels] = useState<string[]>([]);
  const [selectedModel, setSelectedModel] = useState('llama3.1');
  const [embedModel] = useState('nomic-embed-text');

  const checkConnection = async () => {
    try {
      const status = await invoke<boolean>('check_ollama_status', { baseUrl });
      setIsConnected(status);
      
      if (status) {
        const availableModels = await invoke<string[]>('get_ollama_models', { baseUrl });
        setModels(availableModels);
        
        // Auto-select first available model if current selection not available
        if (availableModels.length > 0 && !availableModels.includes(selectedModel)) {
          setSelectedModel(availableModels[0]);
        }
      }
    } catch (error) {
      console.error('Failed to check Ollama connection:', error);
      setIsConnected(false);
    }
  };

  const queryOllama = async (prompt: string, context?: string): Promise<string> => {
    if (!isConnected) {
      throw new Error('Ollama is not connected');
    }

    const fullPrompt = context 
      ? `Context:\n${context}\n\nQuestion: ${prompt}\n\nAnswer based only on the context provided above.`
      : prompt;

    try {
      const response = await invoke<string>('query_ollama', {
        baseUrl,
        model: selectedModel,
        prompt: fullPrompt,
      });
      return response;
    } catch (error) {
      console.error('Ollama query failed:', error);
      throw error;
    }
  };

  const generateEmbeddings = async (text: string): Promise<number[]> => {
    if (!isConnected) {
      throw new Error('Ollama is not connected');
    }

    try {
      const embeddings = await invoke<number[]>('generate_embeddings', {
        baseUrl,
        model: embedModel,
        text,
      });
      return embeddings;
    } catch (error) {
      console.error('Embedding generation failed:', error);
      throw error;
    }
  };

  useEffect(() => {
    checkConnection();
    const interval = setInterval(checkConnection, 10000); // Check every 10s
    return () => clearInterval(interval);
  }, [baseUrl]);

  return (
    <OllamaContext.Provider
      value={{
        isConnected,
        baseUrl,
        models,
        selectedModel,
        embedModel,
        checkConnection,
        setBaseUrl,
        setSelectedModel,
        queryOllama,
        generateEmbeddings,
      }}
    >
      {children}
    </OllamaContext.Provider>
  );
};

export const useOllama = () => {
  const context = useContext(OllamaContext);
  if (!context) {
    throw new Error('useOllama must be used within OllamaProvider');
  }
  return context;
};
