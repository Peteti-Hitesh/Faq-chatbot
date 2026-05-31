import React, { useState, useRef, useEffect } from "react";
import { FAQ, Message, MatchFAQResponse } from "../types";
import { Send, Bot, User, Trash2, Cpu, Sparkles, Sliders, ChevronRight, HelpCircle, CheckCircle, Info } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface ChatInterfaceProps {
  faqsCount: number;
}

export default function ChatInterface({ faqsCount }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      sender: "bot",
      text: "👋 Hello! I am your intelligent FAQ chatbot assistant. Ask me anything, and I'll match your question with our database of FAQs using advanced NLP text cleaning and cosine similarity!",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [input, setInput] = useState("");
  const [matchingMode, setMatchingMode] = useState<"nlp" | "embeddings">("nlp");
  const [sending, setSending] = useState(false);
  const [selectedMatchResult, setSelectedMatchResult] = useState<Message["matchDetails"] | null>(null);
  
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom of chats
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || sending) return;

    const userText = input;
    setInput("");
    
    const userMsgId = `msg-${Date.now()}`;
    const userMsg: Message = {
      id: userMsgId,
      sender: "user",
      text: userText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setSending(true);

    try {
      const res = await fetch("/api/match-faq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: userText,
          mode: matchingMode
        })
      });

      const data = await res.json();
      
      const botMsgId = `bot-${Date.now()}`;
      if (data.success) {
        const responseData: MatchFAQResponse = data;
        let botText = "";
        
        if (responseData.bestMatch && responseData.score > 0.1) {
          botText = responseData.bestMatch.answer;
        } else {
          botText = "🤖 I couldn't find a high-confidence FAQ in our database that matches your inquiry. Could you try rephrasing or adding some key terms?";
        }

        const botMsg: Message = {
          id: botMsgId,
          sender: "bot",
          text: botText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          matchDetails: {
            faq: responseData.bestMatch || undefined,
            score: responseData.score,
            mode: responseData.mode,
            breakdown: responseData.breakdown,
            userNlpTrace: responseData.userNlpTrace
          }
        };

        setMessages(prev => [...prev, botMsg]);
        // Auto-select the feedback details so client can inspect it
        setSelectedMatchResult(botMsg.matchDetails);
      } else {
        const botMsg: Message = {
          id: botMsgId,
          sender: "bot",
          text: `⚠️ Error matching FAQ on server: ${data.error || "Unknown response error."}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setMessages(prev => [...prev, botMsg]);
      }
    } catch (err: any) {
      const botMsgId = `bot-err-${Date.now()}`;
      const botMsg: Message = {
        id: botMsgId,
        sender: "bot",
        text: "⚠️ Sorry, there was internet disruption or a server-side error trying to calculate NLP similarity.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, botMsg]);
    } finally {
      setSending(false);
    }
  };

  const clearChat = () => {
    setMessages([
      {
        id: "welcome",
        sender: "bot",
        text: "👋 Hello! I am your intelligent FAQ chatbot assistant. Ask me anything, and I'll match your question with our database of FAQs using advanced NLP text cleaning and cosine similarity!",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
    setSelectedMatchResult(null);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 font-sans" id="chat-interface-section">
      {/* Left Area: Chat Client and Input (Span 7) */}
      <div className="xl:col-span-7 flex flex-col bg-white border border-slate-200 rounded-2xl h-[650px] shadow-sm relative overflow-hidden">
        
        {/* Chat Header */}
        <div className="px-5 py-4 border-b border-slate-150 bg-white/90 backdrop-blur-md flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800 text-sm font-display">FAQ AI Chatbot</h3>
              <p className="text-[11px] text-slate-400 flex items-center gap-1 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                Local Knowledge Base: {faqsCount} active
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Engine Selector */}
            <div className="bg-slate-50 p-1 rounded-xl border border-slate-200 flex items-center gap-1">
              <button
                onClick={() => setMatchingMode("nlp")}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold tracking-wide uppercase transition-all flex items-center gap-1.5 ${
                  matchingMode === "nlp" 
                    ? "bg-indigo-600 text-white shadow-sm" 
                    : "text-slate-500 hover:text-slate-800"
                }`}
                title="TF-IDF keyword stem matching"
              >
                <Cpu className="w-3 h-3" /> Classic NLP
              </button>
              <button
                onClick={() => setMatchingMode("embeddings")}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold tracking-wide uppercase transition-all flex items-center gap-1.5 ${
                  matchingMode === "embeddings" 
                    ? "bg-indigo-600 text-white shadow-sm" 
                    : "text-slate-500 hover:text-slate-800"
                }`}
                title="Gemini AI Semantic Vector matching"
              >
                <Sparkles className="w-3 h-3" /> AI Embeddings
              </button>
            </div>

            <button
              onClick={clearChat}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
              title="Clear entire logs"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Suggestions Helper */}
        <div className="bg-slate-50 px-4 py-2 border-b border-slate-200 text-[11px] font-mono text-slate-505 flex items-center gap-2 overflow-x-auto scrollbar-none shrink-0 border-t border-slate-100">
          <Info className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
          <span className="text-slate-500 shrink-0 font-sans">Suggested:</span>
          <button 
            onClick={() => setInput("What can Google AI Studio do?")} 
            className="bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-600 px-2.5 py-1 rounded-lg transition-colors shrink-0 font-sans"
          >
            "What is AI Studio?"
          </button>
          <button 
            onClick={() => setInput("What is the top speed of EcoRide?")} 
            className="bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-600 px-2.5 py-1 rounded-lg transition-colors shrink-0 font-sans"
          >
            "Scooter Top Speed"
          </button>
          <button 
            onClick={() => setInput("My thermostat screen is blank. What should I check?")} 
            className="bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-600 px-2.5 py-1 rounded-lg transition-colors shrink-0 font-sans"
          >
            "Blank Screen Fix"
          </button>
        </div>

        {/* Messages list */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50/40">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className={`flex gap-3.5 ${msg.sender === "user" ? "flex-row-reverse" : "flex-row"}`}
              >
                {/* Avatar Icon */}
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                  msg.sender === "user"
                    ? "bg-slate-200 border-slate-300 text-slate-600"
                    : "bg-indigo-50 border-indigo-100 text-indigo-600"
                }`}>
                  {msg.sender === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                {/* Message Box */}
                <div className="flex flex-col max-w-[80%] gap-1.5">
                  <div className={`px-4 py-3 rounded-2xl text-xs leading-relaxed ${
                    msg.sender === "user"
                      ? "bg-indigo-600 text-white shadow-md rounded-tr-none font-sans"
                      : "bg-white border border-slate-200 text-slate-700 rounded-tl-none font-sans shadow-sm"
                  }`}>
                    {msg.text}
                  </div>
                  
                  <div className={`flex items-center gap-2 px-1 text-[10px] text-slate-400 ${
                    msg.sender === "user" ? "justify-end" : "justify-start"
                  }`}>
                    <span>{msg.timestamp}</span>
                    {msg.matchDetails && (
                      <button
                        onClick={() => setSelectedMatchResult(msg.matchDetails)}
                        className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold hover:underline ml-1 cursor-pointer"
                      >
                        • Analyze Traceback (Score: {Math.round(msg.matchDetails.score * 100)}%)
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
            
            {sending && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex gap-4"
              >
                <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-400 font-sans">
                  <Bot className="w-4 h-4 text-indigo-600" />
                </div>
                <div className="bg-white border border-slate-200 p-4 rounded-2xl rounded-tl-none flex items-center gap-2 shadow-sm">
                  <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                  <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                  <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce"></div>
                  <span className="text-[10px] text-slate-400 font-mono ml-1">Evaluating similarity...</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <div ref={bottomRef} />
        </div>

        {/* Input Form */}
        <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-slate-150 flex gap-3 shadow-md">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask a question to match with our Knowledge Base (${matchingMode === "nlp" ? "NLP matching" : "AI Embeddings"})...`}
            className="flex-1 bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl px-4 py-3.5 text-xs text-slate-800 placeholder-slate-400 outline-none shadow-inner transition-colors"
          />
          <button
            type="submit"
            disabled={!input.trim() || sending}
            className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white p-4 rounded-xl transition-all cursor-pointer shadow-lg shadow-indigo-100 flex items-center justify-center"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Right Area: Cosine Similarity and Traceback Analyzer (Span 5) */}
      <div className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm h-[650px] flex flex-col overflow-hidden">
        <div className="flex items-center gap-2 pb-4 border-b border-slate-200 mb-4 shrink-0">
          <Sliders className="w-4 h-4 text-indigo-600" />
          <h3 className="font-semibold text-slate-800 text-sm font-display">Intent Similarity Analysis</h3>
        </div>

        {/* Dynamic Analyzer Content */}
        {!selectedMatchResult ? (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 py-12 px-6 border border-dashed border-slate-200 rounded-xl text-center">
            <HelpCircle className="w-10 h-10 text-slate-300 mb-3" />
            <h4 className="text-xs font-semibold text-slate-600 mb-1">No Active Trace Selected</h4>
            <p className="text-[11px] text-slate-400 max-w-[280px] leading-relaxed">
              Submit any question in the chat, or click <strong>'Analyze Traceback'</strong> on any chatbot response bubble to inspect NLP stem cleanup and database scoring values.
            </p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto space-y-4 pr-1">
            
            {/* User Input Preprocessing Trace */}
            <div className="bg-slate-50 p-4 border border-slate-200 rounded-xl">
              <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                1. Preprocessing Pipeline Trace
              </h4>
              <div className="space-y-1.5 font-mono text-[10px] bg-white p-2.5 rounded-lg border border-slate-200/60 text-slate-700 shadow-inner">
                <div className="flex items-start justify-between border-b border-slate-100 pb-1.5 mb-1.5 text-[9px]">
                  <span className="text-slate-400">Query Mode:</span>
                  <span className="text-indigo-600 font-bold uppercase">{selectedMatchResult.mode === "nlp" ? "Classic Local NLP" : "Gemini AI Embeddings"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Original:</span>
                  <span className="text-slate-800 block bg-slate-50 p-1 rounded border border-slate-200/40 font-sans break-words mb-2">
                    "{selectedMatchResult.userNlpTrace.original}"
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Stage 1 (Lowercase & Tokenize):</span>
                  <div className="flex flex-wrap gap-1 mb-2">
                    {selectedMatchResult.userNlpTrace.tokenized.map((tok, i) => (
                      <span key={i} className="bg-slate-100 text-slate-600 border border-slate-250 px-1.5 py-0.5 rounded text-[9px] font-sans">
                        {tok}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Stage 2 (Noise Filtered):</span>
                  <div className="flex flex-wrap gap-1 mb-2">
                    {selectedMatchResult.userNlpTrace.stopWordsRemoved.length === 0 ? (
                      <span className="text-amber-600/85 italic text-[9px]">(all tokens words filtered)</span>
                    ) : (
                      selectedMatchResult.userNlpTrace.stopWordsRemoved.map((tok, i) => (
                        <span key={i} className="bg-red-50 text-red-500 border border-red-50 px-1.5 py-0.5 rounded text-[9px] font-sans">
                          {tok}
                        </span>
                      ))
                    )}
                  </div>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Stage 3 (Stemmed Index Words):</span>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedMatchResult.userNlpTrace.stemmed.length === 0 ? (
                      <span className="text-amber-500/85 italic text-[9px]">(empty query)</span>
                    ) : (
                      selectedMatchResult.userNlpTrace.stemmed.map((tok, i) => (
                        <span key={i} className="bg-teal-50 text-teal-600 border border-teal-100 px-1.5 py-0.5 rounded text-[9px] font-bold">
                          /{tok}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Winning FAQ Highlight */}
            {selectedMatchResult.faq ? (
              <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100 shadow-sm">
                <div className="flex items-center gap-2 text-indigo-700 font-bold text-[10px] uppercase tracking-wider mb-2">
                  <CheckCircle className="w-3.5 h-3.5 text-indigo-600" /> Best Match QA
                </div>
                <h5 className="text-xs font-semibold text-indigo-950 mb-1 leading-snug">
                  {selectedMatchResult.faq.question}
                </h5>
                <div className="flex items-center gap-4 mt-2.5 pt-2 border-t border-indigo-100/60 text-[10px] font-mono text-indigo-500">
                  <div>
                    Category: <span className="font-semibold">{selectedMatchResult.faq.category || "General"}</span>
                  </div>
                  <div>
                    Score: <span className="font-bold">{Math.round(selectedMatchResult.score * 100)}% Match</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-red-50 p-4 rounded-xl border border-red-100 text-center">
                <span className="text-[10px] font-mono text-red-500 font-bold">Match Lower Than Confidence Limit</span>
                <p className="text-[11px] text-red-600 mt-1">
                  The calculated similarity score did not pass confidence threshold (&gt;10%). Try rephrasing with core keyword parameters.
                </p>
              </div>
            )}

            {/* Complete Database Scoring Ranking list */}
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="flex items-center justify-between mb-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1">
                <span>Subject Similarity Rankings</span>
                <span>Scanned: {selectedMatchResult.breakdown.length}</span>
              </div>
              
              <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                {selectedMatchResult.breakdown.map((row, index) => {
                  const isActiveScoreMode = selectedMatchResult.mode === "nlp";
                  const displayScore = isActiveScoreMode ? row.nlpScore : row.embeddingScore;
                  
                  return (
                    <div 
                      key={row.faqId}
                      className={`p-3 rounded-lg border text-xs flex flex-col gap-1 transition-colors ${
                        selectedMatchResult.faq?.id === row.faqId
                          ? "bg-indigo-50/50 border-indigo-200"
                          : "bg-slate-50/60 border-slate-200/80 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[10px] text-slate-700 truncate max-w-[80%] font-medium">
                          {index + 1}. {row.question}
                        </span>
                        <span className={`font-mono text-[10px] font-bold ${
                          displayScore > 0.4 ? "text-teal-600" : displayScore > 0.1 ? "text-indigo-600" : "text-slate-400"
                        }`}>
                          {Math.round(displayScore * 100)}%
                        </span>
                      </div>

                      {/* Visual score bars comparison */}
                      <div className="grid grid-cols-2 gap-2 mt-1.5 pt-1.5 border-t border-slate-100">
                        {/* NLP Bar */}
                        <div>
                          <div className="flex justify-between text-[8px] text-slate-400 font-mono mb-0.5">
                            <span>Classic NLP:</span>
                            <span>{Math.round(row.nlpScore * 100)}%</span>
                          </div>
                          <div className="w-full bg-slate-200 h-1 rounded-full overflow-hidden">
                            <div 
                              className="bg-indigo-600 h-full rounded-full transition-all" 
                              style={{ width: `${Math.min(100, Math.max(0, row.nlpScore * 100))}%` }}
                            />
                          </div>
                        </div>

                        {/* Embeddings Bar */}
                        <div>
                          <div className="flex justify-between text-[8px] text-slate-400 font-mono mb-0.5">
                            <span>Gemini AI:</span>
                            <span>{Math.round(row.embeddingScore * 105)}%</span>
                          </div>
                          <div className="w-full bg-slate-200 h-1 rounded-full overflow-hidden">
                            <div 
                              className="bg-amber-500 h-full rounded-full transition-all" 
                              style={{ width: `${Math.min(100, Math.max(0, row.embeddingScore * 100))}%` }}
                            />
                          </div>
                        </div>
                      </div>

                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
