import React, { useState, useEffect } from "react";
import { NLPTrace } from "../types";
import { HelpCircle, Sparkles, Wand2, RefreshCw, FileText, Delete, Database, ListFilter } from "lucide-react";
import { motion } from "motion/react";

export default function NlpPlayground() {
  const [inputText, setInputText] = useState("How does the EcoRide electric scooter handle battery charging or plurals like batteries?");
  const [trace, setTrace] = useState<NLPTrace | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const analyzeText = async (val: string) => {
    if (!val.trim()) {
      setTrace(null);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/preprocess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: val })
      });
      const data = await res.json();
      if (data.success) {
        setTrace(data.trace);
        setError(null);
      } else {
        setError(data.error || "Failed to preprocess text");
      }
    } catch (err) {
      setError("Server preprocessor is currently offline");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial analysis
    analyzeText(inputText);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setInputText(val);
    analyzeText(val);
  };

  const loadExample = (str: string) => {
    setInputText(str);
    analyzeText(str);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 font-sans shadow-sm" id="nlp-playground-container">
      
      {/* Page Header */}
      <div className="border-b border-slate-150 pb-5 mb-6">
        <div className="flex items-center gap-2.5 mb-1">
          <Wand2 className="w-5 h-5 text-indigo-600" />
          <h3 className="font-semibold text-slate-800 text-lg font-display">NLP Preprocessing Pipeline</h3>
        </div>
        <p className="text-xs text-slate-500 leading-relaxed">
          See step-by-step how text is parsed, cleaned, and simplified into root index keywords (stems). 
          This cleaned index is how the Classic NLP similarity calculator computes high-speed search scores.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Left Input card */}
        <div className="flex flex-col gap-4">
          <div>
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5 font-sans">
              Enter custom text to debug
            </label>
            <textarea
              rows={5}
              value={inputText}
              onChange={handleInputChange}
              placeholder="Type any sentence here to inspect token cleaner transitions..."
              className="w-full text-xs px-4 py-3 bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl outline-none text-slate-850 placeholder-slate-400 leading-relaxed resize-none shadow-inner transition-colors"
            />
          </div>

          {/* Quick interactive shortcuts */}
          <div>
            <span className="text-[10px] font-semibold text-slate-400 block mb-2 font-sans tracking-wide">TRY POPULAR LINGUISTIC EXAMPLES</span>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => loadExample("Connected the SmartClimate thermostat controllers easily!")}
                className="text-[10px] font-semibold bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 px-3 py-2 rounded-lg transition-colors cursor-pointer shadow-sm"
              >
                "Connected... easily!" (Suffix cleanup)
              </button>
              <button
                onClick={() => loadExample("Is the scooter certified for water-resistance in heavy rains?")}
                className="text-[10px] font-semibold bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 px-3 py-2 rounded-lg transition-colors cursor-pointer shadow-sm"
              >
                "water-resistance... rains?" (Stop-words and symbols)
              </button>
              <button
                onClick={() => loadExample("What is the difference between Gemini Flash and Gemini Pro models?")}
                className="text-[10px] font-semibold bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 px-3 py-2 rounded-lg transition-colors cursor-pointer shadow-sm"
              >
                "difference between..." (AI terms)
              </button>
            </div>
          </div>

          <div className="bg-indigo-50/60 rounded-xl p-4 border border-indigo-100 shadow-inner mt-4">
            <h4 className="text-xs font-bold text-indigo-900 mb-2 flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 text-indigo-600" /> Why Preprocess Text?
            </h4>
            <ul className="text-xs text-indigo-800 space-y-2 leading-relaxed">
              <li>
                <strong className="text-indigo-950 font-bold">Sentence standardisation:</strong> Converts terms to lowercase to assure "Scooter" and "scooter" match.
              </li>
              <li>
                <strong className="text-indigo-950 font-bold">Noise reduction:</strong> Strips out filler words (prepositions, conjunctions, e.g. "for", "the", "with") which do not carry intent, avoiding false term weight.
              </li>
              <li>
                <strong className="text-indigo-950 font-bold">Token Stemming:</strong> Reduces suffixes (e.g., plurals & tenses like "batteries" -&gt; "/batteri", "charging" -&gt; "/charg", "charges" -&gt; "/charg") to allow user variations to match a common root word.
              </li>
            </ul>
          </div>
        </div>

        {/* Right Output Pipeline Visualization */}
        <div className="bg-slate-50/50 border border-slate-200 rounded-xl p-5 flex flex-col justify-start shadow-sm">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-150">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Live Pipeline Stages
            </h4>
            {loading && (
              <RefreshCw className="w-3.5 h-3.5 text-indigo-600 animate-spin" />
            )}
          </div>

          {error && (
            <div className="text-xs text-red-650 p-3 bg-red-50 rounded-xl border border-red-100">
              {error}
            </div>
          )}

          {!trace && !loading && (
            <div className="text-center text-xs text-slate-400 py-32">
              Start typing on the left to test the natural language processing tokenizer.
            </div>
          )}

          {trace && (
            <div className="space-y-5 font-sans">
              
              {/* STAGE 1: Lowercased */}
              <div className="relative pl-6 border-l-2 border-slate-200 pb-1">
                <div className="absolute -left-[7px] top-0.5 w-3.5 h-3.5 rounded-full border-2 border-white bg-slate-400" />
                <h5 className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                  Stage 1: Case normalization
                </h5>
                <p className="text-xs text-slate-700 mt-1.5 font-mono bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg line-clamp-2 shadow-inner">
                  {trace.lowercased}
                </p>
              </div>

              {/* STAGE 2: Tokenized */}
              <div className="relative pl-6 border-l-2 border-slate-200 pb-1">
                <div className="absolute -left-[7px] top-0.5 w-3.5 h-3.5 rounded-full border-2 border-white bg-indigo-600" />
                <h5 className="text-[10px] uppercase font-bold text-indigo-700 tracking-wider">
                  Stage 2: Lexical Tokenization
                </h5>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed font-sans">
                  Split text into individual clean token arrays, discarding punctuation characters.
                </p>
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {trace.tokenized.map((word, i) => (
                    <span key={i} className="text-[10px] font-mono bg-indigo-50 text-indigo-700 border border-indigo-100/60 px-2 py-0.5 rounded-md">
                      {word}
                    </span>
                  ))}
                  {trace.tokenized.length === 0 && (
                    <span className="text-[10px] text-slate-400 italic">No alphanumeric tokens found</span>
                  )}
                </div>
              </div>

              {/* STAGE 3: Stop-words */}
              <div className="relative pl-6 border-l-2 border-slate-200 pb-1">
                <div className="absolute -left-[7px] top-0.5 w-3.5 h-3.5 rounded-full border-2 border-white bg-red-500" />
                <h5 className="text-[10px] uppercase font-bold text-red-600 tracking-wider">
                  Stage 3: Noise / Stop-words Filter
                </h5>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed font-sans">
                  Remove high-frequency grammatical functional terms that carry zero topic differentiation weight.
                </p>
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {trace.stopWordsRemoved.map((word, i) => (
                    <span key={i} className="text-[10px] font-mono bg-red-50 text-red-650 border border-red-100 px-2 by-0.5 rounded-md">
                      {word}
                    </span>
                  ))}
                  {trace.stopWordsRemoved.length === 0 && (
                    <span className="text-[10px] text-amber-600 italic">Every word was filtered out as noise</span>
                  )}
                </div>
              </div>

              {/* STAGE 4: Stemming */}
              <div className="relative pl-6 pb-1">
                <div className="absolute -left-[7px] top-0.5 w-3.5 h-3.5 rounded-full border-2 border-white bg-teal-500 animate-pulse" />
                <h5 className="text-[10px] uppercase font-bold text-teal-700 tracking-wider">
                  Stage 4: Suffix Removal (Stemming)
                </h5>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed font-sans">
                  Strip grammatical suffixes (like -es, -ing, -ly, -ies) to fetch parent root index words.
                </p>
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {trace.stemmed.map((word, i) => (
                    <div key={i} className="flex items-center text-[10px] font-mono bg-teal-50 text-teal-700 border border-teal-100 px-2 py-0.5 rounded-md font-bold">
                      <span className="opacity-50 text-[9px] mr-0.5">/</span>
                      <strong>{word}</strong>
                    </div>
                  ))}
                  {trace.stemmed.length === 0 && (
                    <span className="text-[10px] text-slate-400 italic">No resulting stemmed roots indexable</span>
                  )}
                </div>
              </div>

            </div>
          )}

        </div>

      </div>

    </div>
  );
}
