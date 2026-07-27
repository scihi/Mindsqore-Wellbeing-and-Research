import React, { useState, useEffect, useRef } from 'react';
import Markdown from 'react-markdown';
import { Send, Bot, User, Loader2, Sparkles, RefreshCw, AlertCircle, FileText } from 'lucide-react';
import { getStoredUserId, getStoredToken } from '../../services/researchBackend';

interface GeminiChatboxProps {
  mode: 'participant' | 'researcher';
  contextId: string;
  contextData?: any;
}

interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
}

function MarkdownRenderer({ content }: { content: string }) {
  if (!content) return null;
  return (
    <div className="prose prose-purple max-w-none text-slate-800 text-sm leading-relaxed space-y-3">
      <Markdown
        components={{
          h1: ({ children }) => (
            <h1 className="text-base sm:text-lg font-bold text-slate-900 border-b border-purple-100 pb-2 mt-4 mb-2 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-600 shrink-0" />
              <span>{children}</span>
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-sm sm:text-base font-bold text-slate-900 border-b border-slate-100 pb-1.5 mt-4 mb-2">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-xs sm:text-sm font-semibold text-purple-900 mt-3 mb-1.5 flex items-center gap-1.5">
              {children}
            </h3>
          ),
          p: ({ children }) => (
            <p className="mb-2.5 leading-relaxed text-slate-700 text-xs sm:text-sm">
              {children}
            </p>
          ),
          ul: ({ children }) => (
            <ul className="list-disc pl-5 my-2 space-y-1 text-slate-700 text-xs sm:text-sm">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-5 my-2 space-y-1 text-slate-700 text-xs sm:text-sm">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="pl-0.5 leading-normal">{children}</li>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-slate-900 bg-purple-50/80 px-1 py-0.5 rounded border border-purple-100">
              {children}
            </strong>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-purple-500 pl-3.5 py-1.5 my-2.5 bg-purple-50/50 rounded-r-xl text-slate-700 italic text-xs sm:text-sm">
              {children}
            </blockquote>
          ),
          code: ({ children }) => (
            <code className="bg-slate-100 text-purple-800 px-1.5 py-0.5 rounded text-xs font-mono border border-slate-200/60">
              {children}
            </code>
          )
        }}
      >
        {content}
      </Markdown>
    </div>
  );
}

export function GeminiChatbox({ mode, contextId, contextData }: GeminiChatboxProps) {
  // Participant Mode State (Single Run Test)
  const [interpretation, setInterpretation] = useState<string>('');
  const [hasRun, setHasRun] = useState<boolean>(false);

  // Researcher Mode State (Multi-turn Chat)
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const endpoint = mode === 'participant' 
    ? '/api/ai/participant-interpreter' 
    : '/api/ai/researcher-assistant';

  const contextKey = mode === 'participant' ? 'submissionId' : 'datasetVersionId';

  // Load cached participant interpretation if available
  useEffect(() => {
    if (mode === 'participant' && contextId) {
      const cacheKey = `ai_interpretation_${contextId}`;
      const cached = sessionStorage.getItem(cacheKey);
      if (cached) {
        setInterpretation(cached);
        setHasRun(true);
      }
    }
  }, [mode, contextId]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (mode === 'researcher') {
      scrollToBottom();
    }
  }, [messages, mode]);

  // Handle single-run interpretation test for participants
  const handleRunTest = async () => {
    if (isLoading) return;

    setIsLoading(true);
    setError(null);
    setInterpretation('');
    setHasRun(true);

    try {
      const userId = getStoredUserId();
      const token = getStoredToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      if (userId) headers['X-User-Id'] = userId;
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: "Please provide a comprehensive, structured clinical and psychological interpretation of my assessment scores, explaining my subscale results and growth insights.",
          history: [],
          [contextKey]: contextId,
          contextData
        })
      });

      if (!res.ok) {
        let errStr = await res.text();
        try {
          const parsed = JSON.parse(errStr);
          errStr = parsed.error || errStr;
        } catch (e) {}
        throw new Error(errStr || 'Failed to fetch AI interpretation.');
      }

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error("No response reader stream available");

      let buffer = '';
      let fullText = '';
      let done = false;

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const dataStr = line.substring(6).trim();
              if (!dataStr || dataStr === '{}') continue;

              try {
                let cleanDataStr = dataStr;
                if (cleanDataStr.includes('}{')) {
                  cleanDataStr = '[' + cleanDataStr.replace(/\}\{/g, '},{') + ']';
                  const arr = JSON.parse(cleanDataStr);
                  for (const data of arr) {
                    if (data.error) throw new Error(data.error);
                    if (data.text) {
                      fullText += data.text;
                      setInterpretation(fullText);
                    }
                  }
                } else {
                  const data = JSON.parse(cleanDataStr);
                  if (data.error) throw new Error(data.error);
                  if (data.text) {
                    fullText += data.text;
                    setInterpretation(fullText);
                  }
                }
              } catch (err) {
                console.error("Parse error on streaming chunk:", dataStr, err);
              }
            }
          }
        }
      }

      if (contextId && fullText) {
        sessionStorage.setItem(`ai_interpretation_${contextId}`, fullText);
      }

    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Error executing AI analysis.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle conversational researcher chat
  const handleSendResearcher = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userText = input.trim();
    setInput('');
    
    const userMsg: Message = { id: Date.now().toString(), role: 'user', text: userText };
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    const modelMsgId = (Date.now() + 1).toString();
    setMessages(prev => [...prev, { id: modelMsgId, role: 'model', text: '' }]);

    try {
      const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

      const userId = getStoredUserId();
      const token = getStoredToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      if (userId) headers['X-User-Id'] = userId;
      if (token) headers['Authorization'] = `Bearer ${token}`;
      
      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: userText,
          history,
          [contextKey]: contextId,
          contextData
        })
      });

      if (!res.ok) {
        let errStr = await res.text();
        try {
           const parsed = JSON.parse(errStr);
           errStr = parsed.error || errStr;
        } catch(e) {}
        throw new Error(errStr || 'Failed to fetch response.');
      }

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error("No reader stream");

      let buffer = '';
      let done = false;
      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const dataStr = line.substring(6).trim();
              if (!dataStr || dataStr === '{}') continue;

              try {
                let cleanDataStr = dataStr;
                if (cleanDataStr.includes('}{')) {
                   cleanDataStr = '[' + cleanDataStr.replace(/\}\{/g, '},{') + ']';
                   const arr = JSON.parse(cleanDataStr);
                   for (const data of arr) {
                     if (data.error) throw new Error(data.error);
                     if (data.text) {
                       setMessages(prev => prev.map(m => m.id === modelMsgId ? { ...m, text: m.text + data.text } : m));
                     }
                   }
                } else {
                  const data = JSON.parse(cleanDataStr);
                  if (data.error) throw new Error(data.error);
                  if (data.text) {
                    setMessages(prev => prev.map(m => 
                      m.id === modelMsgId ? { ...m, text: m.text + data.text } : m
                    ));
                  }
                }
              } catch (err) {
                console.error("Parse error on chunk:", dataStr, err);
              }
            }
          }
        }
      }

    } catch (error: any) {
      console.error(error);
      setMessages(prev => prev.map(m => 
        m.id === modelMsgId ? { ...m, text: m.text + '\n\n[Error: ' + error.message + ']' } : m
      ));
    } finally {
      setIsLoading(false);
    }
  };

  // Participant Single-Run View
  if (mode === 'participant') {
    return (
      <div className="flex flex-col h-full bg-white/90 border border-slate-200/80 rounded-2xl overflow-hidden shadow-sm">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-slate-50/80 border-b border-slate-200/60">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-purple-100 flex items-center justify-center text-purple-700">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-slate-800">AI Clinical Feedback Report</h4>
              <p className="text-[11px] text-slate-500">Single-run token-efficient evaluation</p>
            </div>
          </div>
          {hasRun && !isLoading && (
            <button
              onClick={handleRunTest}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-lg transition-all shadow-2xs cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
              <span>Re-run Test</span>
            </button>
          )}
        </div>

        {/* Content Body */}
        <div className="flex-1 p-5 overflow-y-auto">
          {!hasRun ? (
            <div className="py-8 px-4 text-center flex flex-col items-center justify-center max-w-lg mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center mb-3 text-purple-600 shadow-2xs">
                <FileText className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-slate-900 text-sm sm:text-base mb-1">
                Run Personalized AI Interpretation Test
              </h4>
              <p className="text-slate-600 text-xs sm:text-sm mb-5 leading-relaxed">
                Generate a comprehensive, token-optimized report summarizing your score breakdown, trait profile, and actionable clinical insights.
              </p>
              <button
                onClick={handleRunTest}
                disabled={isLoading}
                className="inline-flex items-center gap-2 px-6 py-3 bg-purple-700 hover:bg-purple-800 text-white font-semibold text-xs sm:text-sm rounded-xl transition-all shadow-md hover:shadow-lg cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Click to Run AI Interpretation Test</span>
              </button>
            </div>
          ) : isLoading && !interpretation ? (
            <div className="py-12 text-center flex flex-col items-center justify-center space-y-3">
              <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center text-purple-700 animate-pulse">
                <Sparkles className="w-5 h-5 animate-spin" />
              </div>
              <p className="text-xs sm:text-sm font-semibold text-purple-900">
                Analyzing assessment metrics & calculating trait insights...
              </p>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-800 text-xs sm:text-sm">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold mb-1">Analysis Failed</p>
                <p>{error}</p>
                <button
                  onClick={handleRunTest}
                  className="mt-3 px-3 py-1.5 bg-rose-600 text-white font-medium rounded-lg text-xs"
                >
                  Retry Analysis
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-100 shadow-2xs">
              <MarkdownRenderer content={interpretation} />
              {isLoading && (
                <div className="mt-3 flex items-center gap-2 text-xs text-purple-600 font-medium animate-pulse">
                  <Sparkles className="w-3.5 h-3.5 animate-spin" />
                  <span>Streaming response...</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Researcher Mode View (Conversational)
  return (
    <div className="flex flex-col h-full bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 space-y-2">
            <Bot className="w-8 h-8 opacity-50" />
            <p className="text-sm">Start a conversation...</p>
          </div>
        ) : (
          messages.map(msg => (
            <div 
              key={msg.id} 
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'model' && (
                <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center shrink-0">
                  <Bot className="w-5 h-5 text-purple-600" />
                </div>
              )}
              <div 
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                  msg.role === 'user' 
                    ? 'bg-purple-600 text-white rounded-tr-sm' 
                    : 'bg-slate-50 text-slate-800 rounded-tl-sm border border-slate-100'
                }`}
              >
                {msg.role === 'model' ? (
                  <MarkdownRenderer content={msg.text} />
                ) : (
                  msg.text
                )}
              </div>
              {msg.role === 'user' && (
                <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center shrink-0">
                  <User className="w-5 h-5 text-slate-500" />
                </div>
              )}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-3 border-t border-slate-100 bg-slate-50">
        <form 
          onSubmit={handleSendResearcher}
          className="flex items-center gap-2 bg-white border border-slate-200 p-1.5 rounded-xl focus-within:border-purple-400 focus-within:ring-2 focus-within:ring-purple-100 transition-all"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isLoading ? 'Gemini is typing...' : 'Ask a question...'}
            disabled={isLoading}
            className="flex-1 bg-transparent px-3 py-1.5 text-sm outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="p-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:hover:bg-purple-600 transition-colors cursor-pointer"
          >
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </form>
      </div>
    </div>
  );
}

