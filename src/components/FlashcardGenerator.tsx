// src/components/FlashcardGenerator.tsx
import React, { useState } from 'react';
import { useOllama } from '../contexts/OllamaContext';
import { invoke } from '@tauri-apps/api/tauri';

interface Flashcard {
  question: string;
  answer: string;
}

interface FlashcardGeneratorProps {
  documentPath?: string;
  documentName?: string;
}

export const FlashcardGenerator: React.FC<FlashcardGeneratorProps> = ({
  documentPath,
  documentName,
}) => {
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const { queryOllama, isConnected } = useOllama();

  const generateFlashcards = async () => {
    if (!documentPath || !isConnected) return;

    setIsGenerating(true);
    try {
      // Read document content (base64 encoded)
      const documentContent = await invoke<string>('read_document', {
        filePath: documentPath,
      });

      // For now, we'll use a simpler approach - in production, you'd extract text from PDF
      // This is a placeholder for the actual implementation
      const prompt = `Generate 10 study flashcards based on this document. 
      Format your response as a valid JSON array with objects containing 'question' and 'answer' fields.
      Example format:
      [
        {"question": "What is...", "answer": "It is..."},
        {"question": "Define...", "answer": "..."}
      ]
      
      Only return the JSON array, nothing else.`;

      const response = await queryOllama(prompt);

      // Parse JSON response
      try {
        // Extract JSON from response (in case there's extra text)
        const jsonMatch = response.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]) as Flashcard[];
          setFlashcards(parsed);
          setCurrentIndex(0);
          setShowAnswer(false);
        } else {
          throw new Error('No valid JSON found in response');
        }
      } catch (parseError) {
        console.error('Failed to parse flashcards:', parseError);
        alert('Failed to generate flashcards. Please try again.');
      }
    } catch (error) {
      console.error('Error generating flashcards:', error);
      alert('Error generating flashcards. Please check your document and try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const nextCard = () => {
    setShowAnswer(false);
    setCurrentIndex((prev) => (prev + 1) % flashcards.length);
  };

  const previousCard = () => {
    setShowAnswer(false);
    setCurrentIndex((prev) => (prev - 1 + flashcards.length) % flashcards.length);
  };

  const exportFlashcards = () => {
    const json = JSON.stringify(flashcards, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `flashcards_${documentName || 'export'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Flashcard Generator</h2>

        {!documentPath ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-600">Select a document to generate flashcards</p>
          </div>
        ) : flashcards.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8">
            <div className="text-center">
              <h3 className="text-lg font-semibold mb-2">{documentName}</h3>
              <p className="text-gray-600 mb-6">
                Generate AI-powered flashcards from your document
              </p>
              <button
                onClick={generateFlashcards}
                disabled={isGenerating || !isConnected}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition"
              >
                {isGenerating ? 'Generating...' : 'Generate Flashcards'}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Flashcard Display */}
            <div className="bg-white rounded-lg shadow-lg p-8 min-h-[400px] flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-center mb-6">
                  <span className="text-sm font-medium text-gray-500">
                    Card {currentIndex + 1} of {flashcards.length}
                  </span>
                  <button
                    onClick={exportFlashcards}
                    className="text-sm text-blue-600 hover:text-blue-700"
                  >
                    Export JSON
                  </button>
                </div>

                <div className="mb-8">
                  <h4 className="text-sm font-semibold text-gray-500 mb-3">QUESTION</h4>
                  <p className="text-xl text-gray-800">{flashcards[currentIndex].question}</p>
                </div>

                {showAnswer && (
                  <div className="border-t pt-6">
                    <h4 className="text-sm font-semibold text-gray-500 mb-3">ANSWER</h4>
                    <p className="text-lg text-gray-700">{flashcards[currentIndex].answer}</p>
                  </div>
                )}
              </div>

              <div className="mt-8">
                <button
                  onClick={() => setShowAnswer(!showAnswer)}
                  className="w-full py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg transition mb-4"
                >
                  {showAnswer ? 'Hide Answer' : 'Show Answer'}
                </button>

                <div className="flex space-x-3">
                  <button
                    onClick={previousCard}
                    className="flex-1 py-3 border border-gray-300 hover:bg-gray-50 rounded-lg transition"
                  >
                    Previous
                  </button>
                  <button
                    onClick={nextCard}
                    className="flex-1 py-3 bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>

            {/* Regenerate Button */}
            <div className="text-center">
              <button
                onClick={generateFlashcards}
                disabled={isGenerating}
                className="px-6 py-2 text-sm text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition"
              >
                Regenerate Flashcards
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
