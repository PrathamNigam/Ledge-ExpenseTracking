import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, Bot, User, Lightbulb } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface Message {
  id: string;
  text: string;
  sender: 'ai' | 'user';
  timestamp: Date;
}

export const AICoach: React.FC = () => {
  const { token, user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      text: `Hello ${user?.username || 'there'}! I'm your Gemini AI Financial Coach. Ask me anything about your expenses, budgets, or savings. Try clicking one of the suggestions below!`,
      sender: 'ai',
      timestamp: new Date()
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const suggestions = [
    "How much did I spend on food recently?",
    "Where can I reduce spending?",
    "Give me a monthly spend summary",
    "What savings opportunities are there?"
  ];

  // Auto-scroll chat to bottom on new messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || loading) return;

    const userMsg: Message = {
      id: Math.random().toString(),
      text,
      sender: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setLoading(true);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/ai/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ message: text })
      });

      if (!response.ok) {
        throw new Error('Network reply was not ok');
      }

      const data = await response.json();
      
      const aiMsg: Message = {
        id: Math.random().toString(),
        text: data.reply,
        sender: 'ai',
        timestamp: new Date()
      };

      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      console.error(err);
      setMessages(prev => [
        ...prev,
        {
          id: Math.random().toString(),
          text: "I'm having trouble connecting to my servers right now. Please ensure the backend and Gemini keys are configured.",
          sender: 'ai',
          timestamp: new Date()
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-h-[85vh] flex flex-col h-[75vh]">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight">AI Coach</h2>
        <p className="text-muted-foreground text-sm">Have a conversation with Google Gemini about your spending habits.</p>
      </div>

      {/* Chat Area Panel */}
      <div className="flex-1 bg-card border border-border rounded-2xl shadow-premium flex flex-col overflow-hidden">
        {/* Top suggestion chips */}
        <div className="p-3 bg-secondary/30 border-b border-border flex items-center overflow-x-auto gap-2 scrollbar-none select-none">
          <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 ml-1" />
          {suggestions.map((s, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(s)}
              className="py-1 px-3 bg-background hover:bg-secondary border border-border text-[10px] font-bold rounded-full transition-all shrink-0 text-foreground"
            >
              {s}
            </button>
          ))}
        </div>

        {/* Message Log */}
        <div className="flex-1 p-6 overflow-y-auto space-y-4">
          {messages.map((msg) => {
            const isAI = msg.sender === 'ai';
            return (
              <div 
                key={msg.id}
                className={`flex items-start space-x-3 max-w-[85%] ${isAI ? '' : 'ml-auto flex-row-reverse space-x-reverse'}`}
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border ${
                  isAI 
                    ? 'bg-primary/10 text-primary border-primary/20' 
                    : 'bg-secondary text-foreground border-border'
                }`}>
                  {isAI ? <Bot className="w-4.5 h-4.5" /> : <User className="w-4.5 h-4.5" />}
                </div>

                <div className={`p-4 rounded-2xl text-xs leading-relaxed whitespace-pre-line ${
                  isAI 
                    ? 'bg-secondary/40 text-foreground border border-border/40' 
                    : 'bg-primary text-primary-foreground font-medium shadow-md shadow-primary/10'
                }`}>
                  {msg.text}
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-primary/10 text-primary border border-primary/20">
                <Bot className="w-4.5 h-4.5" />
              </div>
              <div className="p-4 rounded-2xl bg-secondary/40 border border-border/40 flex items-center space-x-2 text-xs text-muted-foreground font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-primary animate-pulse" />
                <span>Coach is thinking...</span>
              </div>
            </div>
          )}
          
          <div ref={chatEndRef} />
        </div>

        {/* Text Input Footer */}
        <div className="p-4 border-t border-border bg-secondary/10 flex items-center space-x-3">
          <input
            type="text"
            placeholder="Ask a question about food, bills, or reduction plans..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage(inputText)}
            className="flex-1 px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 text-xs"
          />
          <button
            onClick={() => handleSendMessage(inputText)}
            disabled={!inputText.trim() || loading}
            className="p-3 bg-primary text-primary-foreground hover:bg-primary/95 disabled:opacity-55 rounded-xl transition-all shadow-md shadow-primary/10"
          >
            <Send className="w-4.5 h-4.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
export default AICoach;
