import { pipeline } from "@huggingface/transformers";

class MatcherPipeline {
  static task = "feature-extraction";
  static model = "Xenova/all-MiniLM-L6-v2";
  static instance = null;

  static async getInstance() {
    if (this.instance === null) {
      console.log("--- Initializing AI Model (all-MiniLM-L6-v2) ---");
      this.instance = await pipeline(this.task, this.model);
    }
    return this.instance;
  }
}

/**
 * Manual Cosine Similarity Calculation
 */
function cosineSimilarity(vecA, vecB) {
  let dotProduct = 0;
  let mA = 0;
  let mB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    mA += vecA[i] * vecA[i];
    mB += vecB[i] * vecB[i];
  }

  const magnitude = Math.sqrt(mA) * Math.sqrt(mB);
  if (magnitude === 0) return 0;
  return dotProduct / magnitude;
}

/**
 * Lightweight lexical + character-bigram cosine similarity fallback
 * for low-memory environments (e.g., 512 MB free-tier hosts).
 */
function computeLightweightSimilarity(textA, textB) {
  const buildFreqMap = (text) => {
    const map = new Map();
    const tokens = text.split(" ").filter(Boolean);
    for (const token of tokens) {
      map.set(`w:${token}`, (map.get(`w:${token}`) || 0) + 1);
      if (token.length >= 3) {
        for (let i = 0; i < token.length - 1; i++) {
          const bg = `b:${token.slice(i, i + 2)}`;
          map.set(bg, (map.get(bg) || 0) + 0.5);
        }
      }
    }
    return map;
  };

  const mapA = buildFreqMap(textA);
  const mapB = buildFreqMap(textB);
  if (mapA.size === 0 || mapB.size === 0) return 0;

  let dot = 0;
  let magA = 0;
  let magB = 0;

  for (const [k, vA] of mapA) {
    magA += vA * vA;
    if (mapB.has(k)) {
      dot += vA * mapB.get(k);
    }
  }
  for (const vB of mapB.values()) {
    magB += vB * vB;
  }

  const magnitude = Math.sqrt(magA) * Math.sqrt(magB);
  return magnitude === 0 ? 0 : dot / magnitude;
}

export const getLocalMatchScore = async (userProof, hiddenDetails) => {
  // This helper extracts ONLY the values from an object and merges them into a sentence
  const flattenAnyInput = (input) => {
    if (!input) return "";
    if (typeof input === "string") return input;
    if (typeof input === "object") {
      return Object.values(input)
        .map((val) => (typeof val === "object" ? flattenAnyInput(val) : val))
        .join(" ");
    }
    return String(input);
  };

  const cleanText = (text) => {
    const raw = flattenAnyInput(text);

    // Remove common filler words but preserve key identifiers
    const stopWords = [
      "i have a",
      "it is a",
      "the",
      "is",
      "on",
      "at",
      "from my",
      "there is a",
      "a",
      "an",
      "my",
      "i",
      "and",
      "or",
      "that",
      "with",
      "in",
      "to",
      "for",
    ];

    let cleaned = raw
      .toLowerCase()
      .replace(new RegExp(`\\b(${stopWords.join("|")})\\b`, "g"), "")
      .replace(/[^\w\s]/g, "") // Remove punctuation
      .replace(/\s+/g, " ")
      .trim();

    // Boost weight for specific keywords (IMEI, serial, model numbers, colors)
    const keywordBoosts = [
      "imei",
      "serial",
      "model",
      "black",
      "white",
      "red",
      "blue",
      "gold",
      "silver",
      "space gray",
      "pro",
      "max",
      "plus",
    ];
    const foundKeywords = keywordBoosts.filter((kw) => cleaned.includes(kw));

    // If important keywords match, duplicate them to increase similarity score
    if (foundKeywords.length > 0) {
      cleaned += " " + foundKeywords.join(" ");
    }

    return cleaned;
  };

  const processedTruth = cleanText(hiddenDetails);
  const processedProof = cleanText(userProof);

  console.log("\n--- AI Matching Start ---");
  console.log("Comparing Cleaned Truth:", processedTruth);
  console.log("Comparing Cleaned Proof:", processedProof);

  if (!processedProof) {
    console.log("⚠️ Result: 0% (Proof was empty after cleaning)");
    return { percentage: 0 };
  }

  const runLightweightFallback = () => {
    const similarity = computeLightweightSimilarity(
      processedTruth,
      processedProof,
    );
    const percentage = Math.max(0, Math.min(100, Math.round(similarity * 100)));
    console.log("Final Percentage (lightweight):", percentage + "%");
    console.log("--- AI Matching End ---\n");
    return { percentage };
  };

  if (process.env.USE_LIGHTWEIGHT_MATCHER === "true") {
    return runLightweightFallback();
  }

  try {
    const extractor = await MatcherPipeline.getInstance();

    const output1 = await extractor(processedTruth, {
      pooling: "mean",
      normalize: true,
    });
    const output2 = await extractor(processedProof, {
      pooling: "mean",
      normalize: true,
    });

    const similarity = cosineSimilarity(
      Array.from(output1.data),
      Array.from(output2.data),
    );
    const percentage = Math.max(0, Math.min(100, Math.round(similarity * 100)));

    console.log("Final Percentage:", percentage + "%");
    console.log("--- AI Matching End ---\n");

    return { percentage };
  } catch (error) {
    console.error(
      "Local Matcher Error, falling back to lightweight similarity:",
      error,
    );
    return runLightweightFallback();
  }
};
