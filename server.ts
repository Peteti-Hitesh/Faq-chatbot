import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { FAQ, NLPTrace, MatchFAQResponse } from "./src/types.js"; // note: using relative import

const app = express();
const PORT = 3000;

app.use(express.json());

// Set up standard default FAQs
const DEFAULT_FAQS: { [category: string]: FAQ[] } = {
  "Google AI Studio": [
    {
      id: "ai-1",
      question: "What is Google AI Studio?",
      answer: "Google AI Studio is a web-based prototyping tool that enables developers to quickly experiment with Gemini models and build applications using API keys.",
      category: "Google AI Studio"
    },
    {
      id: "ai-2",
      question: "How do I get an API key for Google AI Studio?",
      answer: "You can obtain an API key by signing into Google AI Studio and clicking the 'Get API Key' button in the top left menu. This key is used to authenticate your requests server-side.",
      category: "Google AI Studio"
    },
    {
      id: "ai-3",
      question: "What is the difference between Gemini Flash and Gemini Pro?",
      answer: "Gemini Flash is optimized for speed, low latency, and cost efficiency, making it perfect for high-volume tasks. Gemini Pro is optimized for complex reasoning, multi-turn coding, and advanced logical problem-solving.",
      category: "Google AI Studio"
    },
    {
      id: "ai-4",
      question: "Which models require configuration of billing?",
      answer: "Models like Gemini 3.1 Pro, Lyria (music generation), and Veo (advanced video generation) are high-resource models and require billing configuration or a paid tier in your Google AI Studio account.",
      category: "Google AI Studio"
    },
    {
      id: "ai-5",
      question: "Does the Gemini API support visual input or image generation?",
      answer: "Yes, the Gemini API is natively multimodal. You can pass images as prompts to Gemini models to get text descriptions, or use gemini-2.5-flash-image / gemini-3.1-flash-image to generate and edit high-quality images.",
      category: "Google AI Studio"
    }
  ],
  "EcoRide Electric Scooter": [
    {
      id: "scooter-1",
      question: "What is the range of the EcoRide electric scooter on a single charge?",
      answer: "The EcoRide electric scooter has a maximum range of up to 45 miles (72 km) on a single charge under optimal riding conditions on flat terrain.",
      category: "EcoRide Electric Scooter"
    },
    {
      id: "scooter-2",
      question: "How long does it take to charge the battery fully?",
      answer: "A complete charge from 0% to 100% takes approximately 5 to 6 hours using the standard 2A wall charger provided in the box.",
      category: "EcoRide Electric Scooter"
    },
    {
      id: "scooter-3",
      question: "What is the top speed of the scooter?",
      answer: "The scooter features three speed modes, with a top speed of 25 mph (40 km/h) in Sport Mode. Economy Mode is limited to 12 mph, and Drive Mode goes up to 18 mph.",
      category: "EcoRide Electric Scooter"
    },
    {
      id: "scooter-4",
      question: "Is the EcoRide scooter water-resistant and safe in rain?",
      answer: "Yes, the scooter has an IPX5 water-resistance rating. This means it can withstand light rain and splashes, but it is not built to be submerged in water or ridden in heavy downpours.",
      category: "EcoRide Electric Scooter"
    },
    {
      id: "scooter-5",
      question: "How do I perform a hard factory reset on the console?",
      answer: "With the scooter powered off, hold the power button and the brake lever simultaneously for 10 seconds. The screen will flash twice to indicate a successful reset.",
      category: "EcoRide Electric Scooter"
    }
  ],
  "SmartClimate Nest Thermostat": [
    {
      id: "thermostat-1",
      question: "How do I connect the SmartClimate Thermostat to home Wi-Fi?",
      answer: "Go to Settings -> Wi-Fi on the thermostat screen, select your network from the list, and enter your password using the rotary dial or the SmartLife companion mobile app.",
      category: "SmartClimate Nest Thermostat"
    },
    {
      id: "thermostat-2",
      question: "My thermostat screen is blank. What should I check?",
      answer: "A blank screen is usually caused by lack of power. Check if your heating system breaker is on, verify that the C-wire is securely connected, or let the internal backup battery charge for 15 minutes.",
      category: "SmartClimate Nest Thermostat"
    },
    {
      id: "thermostat-3",
      question: "How does the 'Auto-Schedule' learning feature work?",
      answer: "Auto-Schedule learns your temperature preferences over 5 to 7 days based on manual adjustments you make, then automatically programs a personalized heating and cooling schedule for you.",
      category: "SmartClimate Nest Thermostat"
    },
    {
      id: "thermostat-4",
      question: "Can I control the thermostat with voice assistants like Google Assistant?",
      answer: "Yes, the SmartClimate Thermostat fully supports Google Assistant and Amazon Alexa. Simply link your SmartLife account in the Google Home or Amazon Alexa mobile application.",
      category: "SmartClimate Nest Thermostat"
    },
    {
      id: "thermostat-5",
      question: "What should I do if the thermostat shows error code E73?",
      answer: "Error E73 indicates that the thermostat has lost power on the Rc (cooling) wire. Check your air conditioner unit's drip pan for water or clogged pipes, and reset your AC unit's circuit breaker.",
      category: "SmartClimate Nest Thermostat"
    }
  ]
};

// Local storage files for FAQs
const FAQS_PATH = path.join(process.cwd(), "faqs_store.json");

// Helper to load FAQs
function loadPersistedFAQs(): FAQ[] {
  try {
    if (fs.existsSync(FAQS_PATH)) {
      const data = fs.readFileSync(FAQS_PATH, "utf-8");
      return JSON.parse(data);
    }
  } catch (error) {
    console.error("Error reading faqs_store.json, resetting to default:", error);
  }
  // If not exists, combine all DEFAULT_FAQS
  const allDefaults = Object.values(DEFAULT_FAQS).flat();
  savePersistedFAQs(allDefaults);
  return allDefaults;
}

// Helper to save FAQs
function savePersistedFAQs(faqs: FAQ[]) {
  try {
    fs.writeFileSync(FAQS_PATH, JSON.stringify(faqs, null, 2), "utf-8");
  } catch (error) {
    console.error("Error writing to faqs_store.json:", error);
  }
}

// Initial load
let faqsDatabase = loadPersistedFAQs();

// Cache for generated embeddings to minimize duplicate model API requests
const embeddingCache: { [text: string]: number[] } = {};

// Lazy initialization of Gemini client
let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!geminiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY environment variable is not defined. Please add it via Settings > Secrets.");
    }
    geminiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return geminiClient;
}

// NLP Preprocessing logic
const STOP_WORDS = new Set([
  "a", "about", "above", "after", "again", "against", "all", "am", "an", "and", "any", "are", "arent", "as", "at", 
  "be", "because", "been", "before", "being", "below", "between", "both", "but", "by", "cant", "cannot", "could", "couldnt", 
  "did", "didnt", "do", "does", "doesnt", "doing", "dont", "down", "during", "each", "few", "for", "from", "further", 
  "had", "hadnt", "has", "hasnt", "have", "havent", "having", "he", "hed", "hell", "hes", "her", "here", "heres", "hers", 
  "herself", "him", "himself", "his", "how", "hows", "i", "id", "ill", "im", "ive", "if", "in", "into", "is", "isnt", "it", 
  "its", "itself", "lets", "me", "more", "most", "mustnt", "my", "myself", "no", "nor", "not", "of", "off", "on", "once", 
  "only", "or", "other", "ought", "our", "ours", "ourselves", "out", "over", "own", "same", "shant", "she", "shed", "shell", 
  "shes", "should", "shouldnt", "so", "some", "such", "than", "that", "thats", "the", "their", "theirs", "them", "themselves", 
  "then", "there", "theres", "these", "they", "theyd", "theyll", "theyre", "theyve", "this", "those", "through", "to", "too", 
  "under", "until", "up", "very", "was", "wasnt", "we", "wed", "well", "were", "weve", "werent", "what", "whats", "when", 
  "whens", "where", "wheres", "which", "while", "who", "whos", "whom", "why", "whys", "with", "wont", "would", "wouldnt", 
  "you", "youd", "youll", "youre", "youve", "your", "yours", "yourself", "yourselves"
]);

// A basic Porter-Style simulate stemming function
function stemToken(word: string): string {
  let w = word.trim().toLowerCase();
  if (w.length <= 2) return w;
  
  // Strip simple suffixes
  if (w.endsWith("ing")) {
    w = w.slice(0, -3);
    if (w.endsWith("at") || w.endsWith("bl") || w.endsWith("iz")) {
      w += "e";
    } else if (w.slice(-1) === w.slice(-2, -1) && !["l", "s", "z"].includes(w.slice(-1))) {
      w = w.slice(0, -1);
    }
  } else if (w.endsWith("ies")) {
    w = w.slice(0, -3) + "i";
  } else if (w.endsWith("es")) {
    w = w.slice(0, -2);
  } else if (w.endsWith("s") && !w.endsWith("ss")) {
    w = w.slice(0, -1);
  } else if (w.endsWith("ed")) {
    w = w.slice(0, -2);
  } else if (w.endsWith("ly")) {
    w = w.slice(0, -2);
  } else if (w.endsWith("ment")) {
    w = w.slice(0, -4);
  } else if (w.endsWith("ness")) {
    w = w.slice(0, -4);
  } else if (w.endsWith("ation")) {
    w = w.slice(0, -5) + "ate";
  } else if (w.endsWith("ative")) {
    w = w.slice(0, -5);
  } else if (w.endsWith("tional")) {
    w = w.slice(0, -6) + "tion";
  }
  return w;
}

function preprocessText(text: string): NLPTrace {
  const lowercased = text.toLowerCase();
  // match alphanumeric continuous streams
  const tokenized = lowercased.match(/[a-z0-9]+/g) || [];
  const stopWordsRemoved = tokenized.filter(token => !STOP_WORDS.has(token));
  const stemmed = stopWordsRemoved.map(token => stemToken(token));

  return {
    original: text,
    lowercased,
    tokenized,
    stopWordsRemoved,
    stemmed
  };
}

// Math helpers for similarities
function getTermVector(stemmedWords: string[], vocabulary: string[]): { [term: string]: number } {
  const vector: { [term: string]: number } = {};
  vocabulary.forEach(v => vector[v] = 0);
  stemmedWords.forEach(w => {
    if (w in vector) {
      vector[w] += 1;
    }
  });
  return vector;
}

function computeTFIDFCosineSimilarity(userTrace: NLPTrace, faqTrace: NLPTrace): number {
  const vocabSet = new Set([...userTrace.stemmed, ...faqTrace.stemmed]);
  const vocabulary = Array.from(vocabSet);

  if (vocabulary.length === 0) return 0;

  const vecUser = getTermVector(userTrace.stemmed, vocabulary);
  const vecFaq = getTermVector(faqTrace.stemmed, vocabulary);

  let dotProduct = 0;
  let magUserSq = 0;
  let magFaqSq = 0;

  vocabulary.forEach(term => {
    const uVal = vecUser[term];
    const fVal = vecFaq[term];
    dotProduct += uVal * fVal;
    magUserSq += uVal * uVal;
    magFaqSq += fVal * fVal;
  });

  if (magUserSq === 0 || magFaqSq === 0) return 0;
  return dotProduct / (Math.sqrt(magUserSq) * Math.sqrt(magFaqSq));
}

// Cosine similarity for real vector arrays
function dotProduct(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    sum += a[i] * b[i];
  }
  return sum;
}

function magnitude(a: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    sum += a[i] * a[i];
  }
  return Math.sqrt(sum);
}

function computeVectorCosineSimilarity(a: number[], b: number[]): number {
  const magA = magnitude(a);
  const magB = magnitude(b);
  if (magA === 0 || magB === 0) return 0;
  return dotProduct(a, b) / (magA * magB);
}

// Embedding helper with cache support
async function getEmbedding(text: string): Promise<number[]> {
  const trimmed = text.trim();
  if (embeddingCache[trimmed]) {
    return embeddingCache[trimmed];
  }

  const client = getGeminiClient();
  const response = await client.models.embedContent({
    model: "gemini-embedding-2-preview",
    contents: trimmed
  });

  const resAny = response as any;
  const values = resAny.embedding?.values || resAny.embeddings?.values;
  if (!values || !Array.isArray(values)) {
    throw new Error("Could not fetch embedding values from Gemini API response");
  }

  embeddingCache[trimmed] = values;
  return values;
}

// API Routes

// 1. Get current FAQs
app.get("/api/faqs", (req, res) => {
  res.json({ success: true, faqs: faqsDatabase });
});

// 2. Add an FAQ
app.post("/api/faqs", (req, res) => {
  const { question, answer, category } = req.body;
  if (!question || !answer) {
    return res.status(400).json({ success: false, error: "Question and answer are required" });
  }

  const newFaq: FAQ = {
    id: `custom-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    question,
    answer,
    category: category || "Custom Support"
  };

  faqsDatabase.unshift(newFaq);
  savePersistedFAQs(faqsDatabase);

  res.json({ success: true, faq: newFaq });
});

// 3. Delete an FAQ
app.delete("/api/faqs/:id", (req, res) => {
  const { id } = req.params;
  const initialLen = faqsDatabase.length;
  faqsDatabase = faqsDatabase.filter(faq => faq.id !== id);

  if (faqsDatabase.length === initialLen) {
    return res.status(404).json({ success: false, error: "FAQ not found" });
  }

  savePersistedFAQs(faqsDatabase);
  res.json({ success: true, message: "FAQ deleted successfully" });
});

// 4. Batch Load or Reset FAQs (e.g. loads template scooter, thermostat or ai)
app.post("/api/faqs/reset", (req, res) => {
  const { categorySet } = req.body; // "Google AI Studio" | "EcoRide Electric Scooter" | "SmartClimate Nest Thermostat" | "All"
  
  if (categorySet && categorySet !== "All") {
    const selected = DEFAULT_FAQS[categorySet];
    if (selected) {
      faqsDatabase = [...selected];
    } else {
      return res.status(400).json({ success: false, error: "Invalid category set" });
    }
  } else {
    faqsDatabase = Object.values(DEFAULT_FAQS).flat();
  }

  savePersistedFAQs(faqsDatabase);
  res.json({ success: true, faqs: faqsDatabase });
});

// 5. Test Live Preprocessing
app.post("/api/preprocess", (req, res) => {
  const { text } = req.body;
  if (typeof text !== "string") {
    return res.status(400).json({ success: false, error: "Text string is required" });
  }

  const trace = preprocessText(text);
  res.json({
    success: true,
    trace,
    keywords: trace.stemmed
  });
});

// 6. Match User Question (the heart of the NLP/Embedding matching system)
app.post("/api/match-faq", async (req, res) => {
  try {
    const { question, mode } = req.body; // mode: "nlp" | "embeddings"
    if (!question || typeof question !== "string") {
      return res.status(400).json({ success: false, error: "Question must be a valid non-empty string" });
    }

    const selectedMode = mode || "nlp";
    const userTrace = preprocessText(question);
    
    let bestMatch: FAQ | null = null;
    let highestScore = -1;
    const breakdown: { faqId: string; question: string; answer: string; nlpScore: number; embeddingScore: number }[] = [];

    // Pre-calculate TF-IDF vectors for all database questions
    const faqTraces = faqsDatabase.map(faq => ({
      faq,
      trace: preprocessText(faq.question)
    }));

    // Generate NLP score for all matches first
    faqTraces.forEach(item => {
      const nlpScore = computeTFIDFCosineSimilarity(userTrace, item.trace);
      item.faq.category = item.faq.category || "General";
      
      // Store standard structural breakdown
      breakdown.push({
        faqId: item.faq.id,
        question: item.faq.question,
        answer: item.faq.answer,
        nlpScore: parseFloat(nlpScore.toFixed(4)),
        embeddingScore: 0 // Will fill if in embedding mode
      });
    });

    if (selectedMode === "embeddings") {
      // Fetch user embedding
      let userVec: number[];
      try {
        userVec = await getEmbedding(question);
      } catch (geminiError: any) {
        console.error("Gemini Embedding API Error:", geminiError);
        return res.status(500).json({
          success: false,
          error: "Failed to generate embeddings from Gemini API. " + (geminiError.message || "Please check your network, models, or service keys in Settings > Secrets.")
        });
      }

      // Compute embedding scores
      for (let i = 0; i < faqsDatabase.length; i++) {
        const faq = faqsDatabase[i];
        try {
          const faqVec = await getEmbedding(faq.question);
          const embScore = computeVectorCosineSimilarity(userVec, faqVec);
          breakdown[i].embeddingScore = parseFloat(embScore.toFixed(4));
        } catch (apiError) {
          console.error(`Failed to embed FAQ question id: ${faq.id}`, apiError);
          breakdown[i].embeddingScore = 0;
        }
      }

      // Sort breakdown by embedding score
      breakdown.sort((a, b) => b.embeddingScore - a.embeddingScore);
      
      // Set best match based on embedding score
      if (breakdown.length > 0) {
        const best = breakdown[0];
        highestScore = best.embeddingScore;
        bestMatch = faqsDatabase.find(f => f.id === best.faqId) || null;
      }
    } else {
      // Local NLP Mode (TF-IDF Term Matching)
      // Sort breakdown by nlpScore
      breakdown.sort((a, b) => b.nlpScore - a.nlpScore);
      if (breakdown.length > 0) {
        const best = breakdown[0];
        highestScore = best.nlpScore;
        bestMatch = faqsDatabase.find(f => f.id === best.faqId) || null;
      }
    }

    const matchNlpTrace = bestMatch ? preprocessText(bestMatch.question) : undefined;

    const matchResponse: MatchFAQResponse = {
      bestMatch,
      score: highestScore,
      mode: selectedMode,
      breakdown,
      userNlpTrace: userTrace,
      matchNlpTrace
    };

    res.json({
      success: true,
      ...matchResponse
    });

  } catch (error: any) {
    console.error("Error in match-faq API:", error);
    res.status(500).json({ success: false, error: error.message || "An unexpected error occurred during FAQ matching." });
  }
});

// Configure Vite integration
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // SPA fallback pattern for production CJS bundle
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express server successfully initialized on port ${PORT}`);
  });
}

startServer();
