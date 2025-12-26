// src/components/DocumentSidebar.tsx
import React, { useState } from 'react';
import { open } from '@tauri-apps/api/dialog';
import { invoke } from '@tauri-apps/api/tauri';

interface Document {
  id: string;
  name: string;
  path: string;
  subject: string;
  semester: string;
  upload_date: string;
}

interface DocumentSidebarProps {
  documents: Document[];
  onDocumentSelect: (doc: Document) => void;
  onDocumentUpload: (doc: Document) => void;
  selectedDocument?: Document;
}

export const DocumentSidebar: React.FC<DocumentSidebarProps> = ({
  documents,
  onDocumentSelect,
  onDocumentUpload,
  selectedDocument,
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [subject, setSubject] = useState('');
  const [semester, setSemester] = useState('');
  const [showUploadForm, setShowUploadForm] = useState(false);

  // Group documents by subject
  const documentsBySubject = documents.reduce((acc, doc) => {
    if (!acc[doc.subject]) {
      acc[doc.subject] = [];
    }
    acc[doc.subject].push(doc);
    return acc;
  }, {} as Record<string, Document[]>);

  const handleUpload = async () => {
    if (!subject.trim() || !semester.trim()) {
      alert('Please enter both subject and semester');
      return;
    }

    try {
      setIsUploading(true);
      
      // Open file picker
      const selected = await open({
        multiple: false,
        filters: [
          {
            name: 'PDF Files',
            extensions: ['pdf'],
          },
        ],
      });

      if (selected && typeof selected === 'string') {
        // Save document via Tauri backend
        const document = await invoke<Document>('save_document', {
          filePath: selected,
          subject: subject.trim(),
          semester: semester.trim(),
        });

        onDocumentUpload(document);
        
        // Reset form
        setSubject('');
        setSemester('');
        setShowUploadForm(false);
      }
    } catch (error) {
      console.error('Upload failed:', error);
      alert('Failed to upload document. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="w-80 bg-white border-r flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b">
        <h2 className="text-lg font-semibold text-gray-800 mb-3">Documents</h2>
        <button
          onClick={() => setShowUploadForm(!showUploadForm)}
          className="w-full py-2 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          + Upload Document
        </button>
      </div>

      {/* Upload Form */}
      {showUploadForm && (
        <div className="p-4 bg-gray-50 border-b space-y-3">
          <input
            type="text"
            placeholder="Subject (e.g., Calculus)"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="text"
            placeholder="Semester (e.g., Fall 2024)"
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <div className="flex space-x-2">
            <button
              onClick={handleUpload}
              disabled={isUploading}
              className="flex-1 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-300 transition"
            >
              {isUploading ? 'Uploading...' : 'Select File'}
            </button>
            <button
              onClick={() => setShowUploadForm(false)}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Document List */}
      <div className="flex-1 overflow-y-auto p-4">
        {Object.keys(documentsBySubject).length === 0 ? (
          <div className="text-center text-gray-500 mt-8">
            <p className="text-sm">No documents yet</p>
            <p className="text-xs mt-2">Upload your first document to get started</p>
          </div>
        ) : (
          <div className="space-y-4">
            {Object.entries(documentsBySubject).map(([subjectName, docs]) => (
              <div key={subjectName}>
                <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center">
                  <span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
                  {subjectName}
                </h3>
                <div className="space-y-1 ml-4">
                  {docs.map((doc) => (
                    <button
                      key={doc.id}
                      onClick={() => onDocumentSelect(doc)}
                      className={`w-full text-left px-3 py-2 rounded-lg transition ${
                        selectedDocument?.id === doc.id
                          ? 'bg-blue-100 text-blue-800 border border-blue-300'
                          : 'hover:bg-gray-100 text-gray-700'
                      }`}
                    >
                      <p className="text-sm font-medium truncate">{doc.name}</p>
                      <p className="text-xs text-gray-500 mt-1">{doc.semester}</p>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer Stats */}
      <div className="p-4 border-t bg-gray-50">
        <div className="text-xs text-gray-600">
          <p>{documents.length} documents</p>
          <p>{Object.keys(documentsBySubject).length} subjects</p>
        </div>
      </div>
    </div>
  );
};
