import React, { useState, useEffect } from "react";
import { FAQ } from "../types";
import { Plus, Trash2, RotateCcw, Search, BookOpen, AlertCircle, FileText, Check } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface FaqManagerProps {
  onFaqsChanged: () => void;
  faqs: FAQ[];
  setFaqs: React.Dispatch<React.SetStateAction<FAQ[]>>;
}

export default function FaqManager({ onFaqsChanged, faqs, setFaqs }: FaqManagerProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Form state
  const [newQuestion, setNewQuestion] = useState("");
  const [newAnswer, setNewAnswer] = useState("");
  const [newCategory, setNewCategory] = useState("Custom Support");
  const [successMsg, setSuccessMsg] = useState("");

  // Filters state
  const [searchText, setSearchText] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const categories = ["All", ...Array.from(new Set(faqs.map(f => f.category || "General")))];

  const fetchFaqs = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/faqs");
      const data = await res.json();
      if (data.success) {
        setFaqs(data.faqs);
      } else {
        setError(data.error || "Failed to load FAQs");
      }
    } catch (err) {
      setError("Failed to fetch FAQs from server");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFaqs();
  }, []);

  const handleAddFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestion.trim() || !newAnswer.trim()) {
      setError("Please fill in both the Question and Answer fields.");
      return;
    }

    try {
      setError(null);
      const res = await fetch("/api/faqs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: newQuestion,
          answer: newAnswer,
          category: newCategory
        })
      });
      const data = await res.json();
      if (data.success) {
        setNewQuestion("");
        setNewAnswer("");
        setSuccessMsg("FAQ added successfully!");
        setTimeout(() => setSuccessMsg(""), 3000);
        fetchFaqs();
        onFaqsChanged();
      } else {
        setError(data.error || "Could not add FAQ");
      }
    } catch (err) {
      setError("Server error adding FAQ");
    }
  };

  const handleDeleteFaq = async (id: string) => {
    try {
      setError(null);
      const res = await fetch(`/api/faqs/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        fetchFaqs();
        onFaqsChanged();
      } else {
        setError(data.error || "Could not delete FAQ");
      }
    } catch (err) {
      setError("Server error deleting FAQ");
    }
  };

  const handleResetPreset = async (presetName: string) => {
    setLoading(true);
    try {
      setError(null);
      const res = await fetch("/api/faqs/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categorySet: presetName })
      });
      const data = await res.json();
      if (data.success) {
        setFaqs(data.faqs);
        onFaqsChanged();
      } else {
        setError(data.error || "Failed to load product preset");
      }
    } catch (err) {
      setError("Server error replacing FAQs");
    } finally {
      setLoading(false);
    }
  };

  const filteredFaqs = faqs.filter(faq => {
    const matchesSearch = 
      faq.question.toLowerCase().includes(searchText.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchText.toLowerCase());
    const matchesCategory = selectedCategory === "All" || (faq.category || "General") === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 font-sans" id="faq-manager-section">
      {/* Left Column: Form & Presets (Span 5) */}
      <div className="lg:col-span-5 flex flex-col gap-6">
        
        {/* Rapid Preset Switcher */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <BookOpen className="w-5 h-5 text-indigo-600" />
            <h3 className="font-semibold text-slate-800 font-display">FAQ Subject Templates</h3>
          </div>
          <p className="text-xs text-slate-500 mb-4 leading-relaxed">
            Quickly load standard mock product or service FAQs to test the NLP chatbot matching capabilities instantly.
          </p>
          <div className="flex flex-col gap-2.5">
            <button
              onClick={() => handleResetPreset("Google AI Studio")}
              className="w-full text-left px-4 py-3 text-xs font-semibold rounded-xl border border-blue-100 bg-blue-50/60 text-blue-800 hover:bg-blue-100/60 hover:border-blue-200 transition-colors flex items-center justify-between group cursor-pointer"
            >
              <span>Google AI Studio / Gemini API SDK</span>
              <RotateCcw className="w-3.5 h-3.5 text-blue-500 opacity-60 group-hover:rotate-180 transition-transform duration-300" />
            </button>
            <button
              onClick={() => handleResetPreset("EcoRide Electric Scooter")}
              className="w-full text-left px-4 py-3 text-xs font-semibold rounded-xl border border-teal-100 bg-teal-50/60 text-teal-800 hover:bg-teal-100/60 hover:border-teal-200 transition-colors flex items-center justify-between group cursor-pointer"
            >
              <span>EcoRide Electric Rideables</span>
              <RotateCcw className="w-3.5 h-3.5 text-teal-500 opacity-60 group-hover:rotate-180 transition-transform duration-300" />
            </button>
            <button
              onClick={() => handleResetPreset("SmartClimate Nest Thermostat")}
              className="w-full text-left px-4 py-3 text-xs font-semibold rounded-xl border border-amber-100 bg-amber-50/60 text-amber-800 hover:bg-amber-100/60 hover:border-amber-200 transition-colors flex items-center justify-between group cursor-pointer"
            >
              <span>SmartClimate Wi-Fi Thermostat</span>
              <RotateCcw className="w-3.5 h-3.5 text-amber-500 opacity-60 group-hover:rotate-180 transition-transform duration-300" />
            </button>
            <div className="border-t border-slate-100 my-1"></div>
            <button
              onClick={() => handleResetPreset("All")}
              className="w-full text-center px-4 py-2.5 text-xs font-bold rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
            >
              Merge & Load All Subjects ({faqs.length} total)
            </button>
          </div>
        </div>

        {/* Create Custom FAQ */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Plus className="w-5 h-5 text-indigo-600" />
            <h3 className="font-semibold text-slate-800 font-display">Add Custom FAQ</h3>
          </div>
          
          <form onSubmit={handleAddFaq} className="flex flex-col gap-4">
            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Question Text</label>
              <input
                type="text"
                placeholder="e.g. How do I request a refund?"
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                className="w-full text-xs px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl outline-none text-slate-800 placeholder-slate-400 transition-colors shadow-inner"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Answer Text</label>
              <textarea
                rows={4}
                placeholder="Provide a detailed official response..."
                value={newAnswer}
                onChange={(e) => setNewAnswer(e.target.value)}
                className="w-full text-xs px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl outline-none text-slate-800 placeholder-slate-400 transition-colors resize-none shadow-inner"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">FAQ Classification / Category</label>
              <input
                type="text"
                placeholder="e.g., Billing, Troubleshooting"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full text-xs px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl outline-none text-slate-800 placeholder-slate-400 transition-colors shadow-inner"
              />
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-100 text-red-600 text-xs rounded-xl flex items-start gap-2 shadow-sm">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-500" />
                <span>{error}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-3 bg-teal-50 border border-teal-100 text-teal-700 text-xs rounded-xl flex items-center gap-2 shadow-sm">
                <Check className="w-4 h-4 shrink-0 text-teal-600" />
                <span>{successMsg}</span>
              </div>
            )}

            <button
              type="submit"
              className="mt-2 w-full py-3 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-md shadow-indigo-100"
            >
              <Plus className="w-4 h-4" /> Save Question & Answer
            </button>
          </form>
        </div>

      </div>

      {/* Right Column: FAQ Explorer (Span 7) */}
      <div className="lg:col-span-7 flex flex-col gap-6 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        
        {/* Explorer Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-150 pb-5">
          <div>
            <h3 className="font-semibold text-slate-800 text-base font-display">FAQ Collection Explorer</h3>
            <p className="text-xs text-slate-500">Browse and manage the indexed Q&amp;As parsed by the similarity match engine.</p>
          </div>
          <div className="text-xs bg-indigo-50 border border-indigo-100 text-indigo-700 px-3.5 py-1.5 rounded-full inline-flex self-start tracking-wide font-bold shadow-sm">
            {filteredFaqs.length} FAQs loaded
          </div>
        </div>

        {/* Search and Category Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              placeholder="Search content keywords..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-full text-xs pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl outline-none text-slate-800 placeholder-slate-400 shadow-inner"
            />
          </div>
          <div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full text-xs px-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl outline-none text-slate-700"
            >
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>

        {/* FAQs List Area */}
        <div className="flex-1 max-h-[580px] overflow-y-auto pr-1">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3">
              <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
              <span className="text-xs font-semibold tracking-wider">Synchronizing FAQ database...</span>
            </div>
          ) : filteredFaqs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400 border border-dashed border-slate-200 rounded-xl">
              <FileText className="w-8 h-8 text-slate-300 mb-3" />
              <span className="text-sm font-semibold text-slate-600 mb-1">No FAQs matched filters</span>
              <span className="text-xs text-slate-400 px-10 text-center">Try typing different search keywords or choose another subject preset category.</span>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <AnimatePresence initial={false}>
                {filteredFaqs.map((faq) => (
                  <motion.div
                    key={faq.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.2 }}
                    className="p-4 bg-slate-50/50 border border-slate-200 rounded-xl flex flex-col gap-2.5 relative group hover:border-slate-300 transition-colors shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider font-bold text-indigo-700 bg-indigo-50 px-2 py-1 rounded-md border border-indigo-100/50">
                          {faq.category || "General"}
                        </span>
                        <h4 className="font-bold text-slate-800 text-xs sm:text-sm mt-3.5 leading-snug">
                          {faq.question}
                        </h4>
                      </div>
                      <button
                        onClick={() => handleDeleteFaq(faq.id)}
                        className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors shrink-0 cursor-pointer"
                        title="Delete FAQ"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="text-slate-600 text-xs bg-white p-3.5 rounded-lg border border-slate-150 leading-relaxed font-sans shadow-inner">
                      {faq.answer}
                    </div>
                    <span className="absolute bottom-2.5 right-3.5 font-mono text-[9px] text-slate-400">
                      ID: {faq.id}
                    </span>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
