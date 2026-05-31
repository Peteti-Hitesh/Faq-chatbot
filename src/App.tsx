import { useState, useEffect } from "react";
import FaqManager from "./components/FaqManager";
import ChatInterface from "./components/ChatInterface";
import NlpPlayground from "./components/NlpPlayground";
import { FAQ } from "./types";
import { MessageSquare, Library, Wand2, Terminal, Info } from "lucide-react";
import { motion } from "motion/react";

export default function App() {
  const [activeTab, setActiveTab] = useState<"chatbot" | "knowledge" | "pipeline">("chatbot");
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchFaqs = async () => {
    try {
      const res = await fetch("/api/faqs");
      const data = await res.json();
      if (data.success) {
        setFaqs(data.faqs);
      }
    } catch (err) {
      console.error("Error fetching FAQs:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFaqs();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans transition-all selection:bg-indigo-500/30 selection:text-white" id="main-app-container">
      
      {/* Top Navigation Hub */}
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur-md sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Logo Identity */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/10">
              <Terminal className="w-4.5 h-4.5" />
            </div>
            <div>
              <h1 className="font-bold text-base sm:text-lg tracking-tight font-display text-slate-800">
                ASK-2 Intelligent FAQ Chatbot
              </h1>
              <p className="text-[10px] text-slate-400 font-medium tracking-wider flex items-center gap-1.5 uppercase">
                <span>Computational Linguistics Setup</span>
                <span>•</span>
                <span className="text-emerald-600 font-bold">NLP Engine Active</span>
              </p>
            </div>
          </div>

          {/* Interactive Navigation menu */}
          <nav className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-xl">
            <button
              onClick={() => setActiveTab("chatbot")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === "chatbot"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-800 hover:bg-slate-200/50"
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>QA Chatbot</span>
            </button>
            <button
              onClick={() => setActiveTab("knowledge")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === "knowledge"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-800 hover:bg-slate-200/50"
              }`}
            >
              <Library className="w-3.5 h-3.5" />
              <span>Configure FAQs</span>
            </button>
            <button
              onClick={() => setActiveTab("pipeline")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === "pipeline"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-800 hover:bg-slate-200/50"
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>NLP Explorer</span>
            </button>
          </nav>

        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col justify-start">
        
        {/* Connection Notice / Key Info bar */}
        <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-xl mb-8 flex items-start sm:items-center gap-3.5 shadow-sm">
          <div className="w-8 h-8 rounded-lg bg-indigo-100 border border-indigo-200 flex items-center justify-center text-indigo-600 shrink-0">
            <Info className="w-4 h-4" />
          </div>
          <div className="flex-1 text-xs">
            <h4 className="font-semibold text-indigo-900 mb-0.5">Explore Dual Matching Modes</h4>
            <span className="text-indigo-600 leading-normal">
              Compare <strong>Classic Local token TF-IDF matching</strong> against <strong>AI Vector Semantics matching</strong> using the Gemini Embeddings API. Check out how lexical suffix STEM cleaning improves search accuracy offline, and how vector embeddings match on target meaning even when different phrases are used.
            </span>
          </div>
        </div>

        {/* Tab Router Switch */}
        <div className="flex-1">
          {activeTab === "chatbot" && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
            >
              <ChatInterface faqsCount={faqs.length} />
            </motion.div>
          )}

          {activeTab === "knowledge" && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
            >
              <FaqManager onFaqsChanged={fetchFaqs} faqs={faqs} setFaqs={setFaqs} />
            </motion.div>
          )}

          {activeTab === "pipeline" && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
            >
              <NlpPlayground />
            </motion.div>
          )}
        </div>

      </main>

      {/* Footer credits */}
      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-400 mt-12 shadow-inner">
        <p>© 2026 ASK-2 NLP Lab. Designed with a sleek high-contrast layout, custom typography, and real-time similarity visualization.</p>
      </footer>

    </div>
  );
}
