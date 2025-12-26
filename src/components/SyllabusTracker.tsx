// src/components/SyllabusTracker.tsx
import React, { useState, useEffect } from 'react';
import { useOllama } from '../contexts/OllamaContext';
import { invoke } from '@tauri-apps/api/tauri';

interface ExamDate {
  id: string;
  title: string;
  date: string;
  type: 'exam' | 'quiz' | 'assignment' | 'project';
  description?: string;
  subject: string;
}

interface SyllabusTrackerProps {
  documentPath?: string;
  documentName?: string;
  subject?: string;
}

export const SyllabusTracker: React.FC<SyllabusTrackerProps> = ({
  documentPath,
  documentName,
  subject,
}) => {
  const [examDates, setExamDates] = useState<ExamDate[]>([]);
  const [isExtracting, setIsExtracting] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const { queryOllama, isConnected } = useOllama();

  // Load saved exam dates from localStorage (in production, use SQLite via Tauri)
  useEffect(() => {
    const saved = localStorage.getItem('examDates');
    if (saved) {
      setExamDates(JSON.parse(saved));
    }
  }, []);

  // Save exam dates whenever they change
  useEffect(() => {
    if (examDates.length > 0) {
      localStorage.setItem('examDates', JSON.stringify(examDates));
    }
  }, [examDates]);

  const extractDatesFromSyllabus = async () => {
    if (!documentPath || !isConnected) return;

    setIsExtracting(true);
    try {
      // Read document content
      await invoke<string>('read_document', { filePath: documentPath });

      // Create a specialized prompt for extracting dates
      const prompt = `Analyze this syllabus document and extract all important dates including exams, quizzes, assignments, and project deadlines.

For each date found, determine:
1. The title/name of the event
2. The date (format as YYYY-MM-DD)
3. The type (exam, quiz, assignment, or project)
4. A brief description if available

Return the results as a valid JSON array with this exact format:
[
  {
    "title": "Midterm Exam",
    "date": "2024-10-15",
    "type": "exam",
    "description": "Chapters 1-5"
  }
]

Only return the JSON array, nothing else. If no dates are found, return an empty array: []`;

      const response = await queryOllama(prompt);

      // Parse JSON response
      try {
        const jsonMatch = response.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]) as Omit<ExamDate, 'id' | 'subject'>[];
          
          // Add IDs and subject to each date
          const datesWithMetadata = parsed.map((date) => ({
            ...date,
            id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            subject: subject || 'Unknown',
          }));

          // Merge with existing dates (avoid duplicates)
          setExamDates((prev) => {
            const existingDates = new Set(prev.map(d => `${d.title}_${d.date}`));
            const newDates = datesWithMetadata.filter(
              d => !existingDates.has(`${d.title}_${d.date}`)
            );
            return [...prev, ...newDates].sort((a, b) => 
              new Date(a.date).getTime() - new Date(b.date).getTime()
            );
          });

          if (datesWithMetadata.length === 0) {
            alert('No dates found in the syllabus. Try a different document.');
          }
        } else {
          throw new Error('No valid JSON found in response');
        }
      } catch (parseError) {
        console.error('Failed to parse dates:', parseError);
        alert('Failed to extract dates. Please try again.');
      }
    } catch (error) {
      console.error('Error extracting dates:', error);
      alert('Error processing syllabus. Please check your document and try again.');
    } finally {
      setIsExtracting(false);
    }
  };

  const deleteDate = (id: string) => {
    setExamDates((prev) => prev.filter(d => d.id !== id));
  };

  const addManualDate = () => {
    const title = prompt('Enter event title:');
    if (!title) return;

    const date = prompt('Enter date (YYYY-MM-DD):');
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      alert('Invalid date format. Use YYYY-MM-DD');
      return;
    }

    const type = prompt('Enter type (exam/quiz/assignment/project):') as ExamDate['type'];
    if (!['exam', 'quiz', 'assignment', 'project'].includes(type)) {
      alert('Invalid type');
      return;
    }

    const newDate: ExamDate = {
      id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      title,
      date,
      type,
      subject: subject || 'Unknown',
    };

    setExamDates((prev) => [...prev, newDate].sort((a, b) => 
      new Date(a.date).getTime() - new Date(b.date).getTime()
    ));
  };

  const exportToCalendar = () => {
    // Create iCal format
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//SemesterMind//Exam Tracker//EN',
      ...examDates.flatMap(exam => [
        'BEGIN:VEVENT',
        `UID:${exam.id}@semestermind.local`,
        `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`,
        `DTSTART:${exam.date.replace(/-/g, '')}`,
        `SUMMARY:${exam.title}`,
        `DESCRIPTION:${exam.description || exam.type} - ${exam.subject}`,
        'END:VEVENT',
      ]),
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${subject || 'calendar'}_dates.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Get unique months for filtering
  const months = Array.from(
    new Set(examDates.map(d => d.date.substring(0, 7)))
  ).sort();

  const filteredDates = selectedMonth === 'all' 
    ? examDates 
    : examDates.filter(d => d.date.startsWith(selectedMonth));

  const getTypeColor = (type: ExamDate['type']) => {
    const colors = {
      exam: 'bg-red-100 text-red-800 border-red-300',
      quiz: 'bg-yellow-100 text-yellow-800 border-yellow-300',
      assignment: 'bg-blue-100 text-blue-800 border-blue-300',
      project: 'bg-purple-100 text-purple-800 border-purple-300',
    };
    return colors[type] || 'bg-gray-100 text-gray-800 border-gray-300';
  };

  const getDaysUntil = (dateStr: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const examDate = new Date(dateStr);
    examDate.setHours(0, 0, 0, 0);
    const days = Math.floor((examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return days;
  };

  return (
    <div className="h-full bg-gray-50 flex flex-col">
      {/* Header */}
      <div className="bg-white border-b px-6 py-4">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Syllabus Tracker</h2>
            {documentName && (
              <p className="text-sm text-gray-600 mt-1">Document: {documentName}</p>
            )}
          </div>
          <div className="flex space-x-2">
            <button
              onClick={addManualDate}
              className="px-4 py-2 text-sm bg-gray-200 hover:bg-gray-300 rounded-lg transition"
            >
              + Add Date
            </button>
            {examDates.length > 0 && (
              <button
                onClick={exportToCalendar}
                className="px-4 py-2 text-sm bg-green-600 text-white hover:bg-green-700 rounded-lg transition"
              >
                Export to Calendar
              </button>
            )}
          </div>
        </div>

        {/* Extract Dates Section */}
        {documentPath && (
          <div className="flex items-center space-x-3">
            <button
              onClick={extractDatesFromSyllabus}
              disabled={isExtracting || !isConnected}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition"
            >
              {isExtracting ? 'Extracting...' : 'Extract Dates from Syllabus'}
            </button>
            {!isConnected && (
              <span className="text-sm text-red-600">⚠️ Ollama not connected</span>
            )}
          </div>
        )}
      </div>

      {/* Filters */}
      {examDates.length > 0 && (
        <div className="bg-white border-b px-6 py-3">
          <div className="flex items-center space-x-3">
            <label className="text-sm font-medium text-gray-700">Filter by month:</label>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3 py-1 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Months</option>
              {months.map((month) => (
                <option key={month} value={month}>
                  {new Date(month + '-01').toLocaleDateString('en-US', { 
                    year: 'numeric', 
                    month: 'long' 
                  })}
                </option>
              ))}
            </select>
            <span className="text-sm text-gray-600">
              {filteredDates.length} events
            </span>
          </div>
        </div>
      )}

      {/* Calendar View */}
      <div className="flex-1 overflow-y-auto p-6">
        {filteredDates.length === 0 ? (
          <div className="text-center text-gray-500 mt-16">
            <div className="text-6xl mb-4">📅</div>
            <p className="text-lg mb-2">No exam dates tracked yet</p>
            <p className="text-sm">
              {documentPath 
                ? 'Click "Extract Dates from Syllabus" to automatically find dates' 
                : 'Select a syllabus document or add dates manually'}
            </p>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto space-y-3">
            {filteredDates.map((exam) => {
              const daysUntil = getDaysUntil(exam.date);
              const isPast = daysUntil < 0;
              const isToday = daysUntil === 0;
              const isUpcoming = daysUntil > 0 && daysUntil <= 7;

              return (
                <div
                  key={exam.id}
                  className={`bg-white border rounded-lg p-4 transition hover:shadow-md ${
                    isPast ? 'opacity-60' : ''
                  } ${isToday ? 'ring-2 ring-red-500' : ''} ${
                    isUpcoming ? 'ring-2 ring-yellow-400' : ''
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${getTypeColor(exam.type)}`}>
                          {exam.type.toUpperCase()}
                        </span>
                        <span className="text-sm text-gray-600">{exam.subject}</span>
                      </div>
                      
                      <h3 className="text-lg font-semibold text-gray-800 mb-1">
                        {exam.title}
                      </h3>
                      
                      <div className="flex items-center space-x-4 text-sm text-gray-600">
                        <span className="font-medium">
                          {new Date(exam.date).toLocaleDateString('en-US', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                          })}
                        </span>
                        
                        {!isPast && (
                          <span className={`font-medium ${isToday ? 'text-red-600' : isUpcoming ? 'text-yellow-600' : ''}`}>
                            {isToday ? '📍 Today!' : `${daysUntil} days away`}
                          </span>
                        )}
                        
                        {isPast && (
                          <span className="text-gray-500">
                            ✓ {Math.abs(daysUntil)} days ago
                          </span>
                        )}
                      </div>
                      
                      {exam.description && (
                        <p className="text-sm text-gray-600 mt-2">{exam.description}</p>
                      )}
                    </div>

                    <button
                      onClick={() => deleteDate(exam.id)}
                      className="text-gray-400 hover:text-red-600 transition ml-4"
                      title="Delete"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Stats Footer */}
      {examDates.length > 0 && (
        <div className="bg-white border-t px-6 py-3">
          <div className="flex justify-around text-center text-sm">
            <div>
              <p className="text-gray-600">Total Events</p>
              <p className="text-lg font-semibold text-gray-800">{examDates.length}</p>
            </div>
            <div>
              <p className="text-gray-600">Upcoming</p>
              <p className="text-lg font-semibold text-blue-600">
                {examDates.filter(d => getDaysUntil(d.date) >= 0).length}
              </p>
            </div>
            <div>
              <p className="text-gray-600">This Week</p>
              <p className="text-lg font-semibold text-yellow-600">
                {examDates.filter(d => {
                  const days = getDaysUntil(d.date);
                  return days >= 0 && days <= 7;
                }).length}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
