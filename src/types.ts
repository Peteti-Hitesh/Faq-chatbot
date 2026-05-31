export interface FAQ {
  id: string;
  question: string;
  answer: string;
  category?: string;
}

export interface NLPTrace {
  original: string;
  lowercased: string;
  tokenized: string[];
  stopWordsRemoved: string[];
  stemmed: string[];
}

export interface ScoreBreakdown {
  faqId: string;
  question: string;
  nlpScore: number;
  embeddingScore: number;
  nlpTrace: NLPTrace;
}

export interface MatchFAQResponse {
  bestMatch: FAQ | null;
  score: number; // The score of the best match
  mode: "nlp" | "embeddings";
  breakdown: {
    faqId: string;
    question: string;
    answer: string;
    nlpScore: number;
    embeddingScore: number;
  }[];
  userNlpTrace: NLPTrace;
  matchNlpTrace?: NLPTrace;
}

export interface Message {
  id: string;
  sender: "user" | "bot";
  text: string;
  timestamp: string;
  matchDetails?: {
    faq?: FAQ;
    score: number;
    mode: "nlp" | "embeddings";
    breakdown: MatchFAQResponse["breakdown"];
    userNlpTrace: NLPTrace;
  };
}

export interface PreprocessResponse {
  trace: NLPTrace;
  keywords: string[];
}
