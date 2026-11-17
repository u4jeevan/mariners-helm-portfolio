import { GoogleGenerativeAI } from "@google/generative-ai";
import type { MarketDataItem, DgsExtractedData } from '../types';

// Ensure the API key is available from environment variables - try multiple sources
// @ts-ignore
const apiKey = import.meta.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY || process.env.API_KEY;

console.log("Gemini API Key Status:", apiKey ? "Loaded (Length: " + apiKey.length + ")" : "Missing");

if (!apiKey) {
  console.error("Gemini API Key is missing. Please check your .env file.");
}

const ai = new GoogleGenerativeAI(apiKey || "");


// --- Caching setup ---
interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

const CANDIDATE_MODELS = [
  "gemini-2.0-flash",
  "gemini-1.5-flash-latest",
  "gemini-1.5-flash",
  "gemini-2.5-flash",
  "gemini-1.5-pro"
];


// Helper to generate content with automatic model fallback if a specific model returns 404
const generateContentWithFallback = async (
  contents: any,
  tools?: any[]
): Promise<string> => {
  let lastError: any = null;

  for (const modelName of CANDIDATE_MODELS) {
    try {
      const model = ai.getGenerativeModel({
        model: modelName,
        ...(tools ? { tools } : {}),
      } as any);

      const result = await model.generateContent(contents);
      const text = result.response.text();
      if (text) {
        return text;
      }
    } catch (err: any) {
      lastError = err;
      const errMsg = err?.message || String(err);
      // If 404 model not found, continue to next candidate model
      if (errMsg.includes("404") || errMsg.includes("not found") || errMsg.includes("is not supported")) {
        console.warn(`Model ${modelName} not available on this API key, trying next model...`);
        continue;
      }
      // If it's another error (e.g. invalid key, quota), rethrow immediately
      throw err;
    }
  }

  throw lastError || new Error("All candidate Gemini models failed to respond.");
};

const marketRatesCache: CacheEntry<MarketDataItem[]> = {
  data: [],
  timestamp: 0,
};

export const getMarketRates = async (): Promise<MarketDataItem[]> => {
  const now = Date.now();
  if (marketRatesCache.data.length > 0 && (now - marketRatesCache.timestamp < CACHE_DURATION)) {
    return marketRatesCache.data;
  }

  let responseText = '';
  try {
    responseText = await generateContentWithFallback(
      "Get the latest market rates for USD to INR, NIFTY 50, SENSEX, Gold (10g in INR), and Silver (1kg in INR). Provide the current value and the change from the previous day. Respond with only a JSON array where each object has 'name', 'value', 'change', and 'isPositive' (boolean) keys. The 'change' value should be a string, prefixed with '+' or '-'. Do not include any other text or markdown formatting.",
      [{ googleSearch: {} }]
    );

    if (!responseText) {
      throw new Error("No content received from Gemini API.");
    }

    // Find the start and end of the JSON array. This is more robust
    // than cleaning markdown, as it ignores any surrounding text.
    const startIndex = responseText.indexOf('[');
    const endIndex = responseText.lastIndexOf(']');

    if (startIndex === -1 || endIndex === -1 || endIndex < startIndex) {
      throw new Error("Could not find a valid JSON array in the API response.");
    }

    // Extract just the JSON array string.
    const jsonString = responseText.substring(startIndex, endIndex + 1);

    const data = JSON.parse(jsonString);

    marketRatesCache.data = data;
    marketRatesCache.timestamp = now;

    return data as MarketDataItem[];

  } catch (error) {
    console.error("Error fetching market rates from Gemini:", error);
    console.error("Raw Gemini Response Text:", responseText); // Log the raw response for debugging

    const errorMessage = error instanceof Error ? error.toString() : JSON.stringify(error);
    if (errorMessage.includes("RESOURCE_EXHAUSTED") || errorMessage.includes("429")) {
      throw new Error("Live rates unavailable due to high request volume. Please try again soon.");
    }

    throw new Error("Failed to fetch live market rates. Please try again later.");
  }
};


const holdingsCache = new Map<string, CacheEntry<Array<{ symbol: string; currentPrice: number; change: number; changeIsPositive: boolean; }>>>();

export const getHoldingsUpdate = async (symbols: string[]): Promise<Array<{ symbol: string; currentPrice: number; change: number; changeIsPositive: boolean; }>> => {
  if (symbols.length === 0) {
    return [];
  }

  const cacheKey = symbols.sort().join(',');
  const now = Date.now();

  const cachedEntry = holdingsCache.get(cacheKey);
  if (cachedEntry && (now - cachedEntry.timestamp < CACHE_DURATION)) {
    return cachedEntry.data;
  }

  const symbolsString = symbols.join(', ');
  let responseText = '';

  try {
    responseText = await generateContentWithFallback(
      `You are a financial data API. Return a JSON array of market data for these symbols: ${symbolsString}. Format: [{ "symbol": "exact symbol", "currentPrice": number, "change": number, "changeIsPositive": boolean }]. Strictly JSON only. No markdown.`,
      [{ googleSearch: {} }]
    );

    if (!responseText) {
      throw new Error("No content received from Gemini API for holdings update.");
    }

    const startIndex = responseText.indexOf('[');
    const endIndex = responseText.lastIndexOf(']');

    if (startIndex === -1 || endIndex === -1 || endIndex < startIndex) {
      throw new Error("Could not find a valid JSON array in the holdings API response.");
    }

    const jsonString = responseText.substring(startIndex, endIndex + 1);
    const data = JSON.parse(jsonString);

    holdingsCache.set(cacheKey, { data, timestamp: now });

    return data;

  } catch (error) {
    console.error("Error fetching holdings update from Gemini:", error);
    console.error("Raw Gemini Response Text for Holdings:", responseText);

    const errorMessage = error instanceof Error ? error.toString() : JSON.stringify(error);
    if (errorMessage.includes("RESOURCE_EXHAUSTED") || errorMessage.includes("429")) {
      throw new Error("Live market data is temporarily unavailable due to high request volume. Please try again in a few minutes.");
    }

    throw new Error("Failed to fetch live updates for your investments.");
  }
};

export const extractDocumentData = async (base64Image: string, docType: 'certificate' | 'official'): Promise<any> => {
  try {
    const prompt = docType === 'certificate'
      ? "Analyze this maritime certificate. Extract the following information and return it ONLY as a JSON object: { \"name\": \"full name of certificate\", \"number\": \"certificate or reg number\", \"issueDate\": \"YYYY-MM-DD\", \"expiryDate\": \"YYYY-MM-DD\", \"institute\": \"issuing body or school\" }. If a field is not found, use null. Any dates found should be converted to YYYY-MM-DD format."
      : "Analyze this official document (passport, CDC, visa, etc.). Extract the following information and return it ONLY as a JSON object: { \"name\": \"document type/name\", \"number\": \"document number\", \"issueDate\": \"YYYY-MM-DD\", \"expiryDate\": \"YYYY-MM-DD\", \"issuePlace\": \"city or country of issue\" }. If a field is not found, use null. Any dates found should be converted to YYYY-MM-DD format.";

    const imageData = base64Image.split(',')[1] || base64Image;
    const mimeType = base64Image.match(/^data:([^;]+);base64,/)?.[1] || 'image/jpeg';

    const responseText = await generateContentWithFallback([
      { text: prompt },
      {
        inlineData: {
          data: imageData,
          mimeType: mimeType
        }
      }
    ]);

    if (!responseText) {
      throw new Error("No response from AI scanning service.");
    }

    const startIndex = responseText.indexOf('{');
    const endIndex = responseText.lastIndexOf('}');
    if (startIndex === -1 || endIndex === -1) {
      throw new Error("Could not parse AI response for document data.");
    }

    const jsonString = responseText.substring(startIndex, endIndex + 1);
    return JSON.parse(jsonString);

  } catch (error) {
    console.error("Error scanning document with Gemini:", error);
    throw error;
  }
};

export const extractDgsProfileData = async (base64Pdf: string): Promise<DgsExtractedData> => {
  const pdfData = base64Pdf.includes(',') ? base64Pdf.split(',')[1] : base64Pdf;

  const prompt = `You are an expert data extraction system for Indian maritime documents.
Analyze this DG Shipping (Directorate General of Shipping, India) seafarer profile PDF and extract all information.

Return ONLY a valid JSON object with this exact structure (no markdown, no extra text):
{
  "profile": {
    "name": "full name of the seafarer",
    "dateOfBirth": "YYYY-MM-DD",
    "phone": "phone number",
    "email": "email address",
    "address": "permanent address",
    "cdcNumber": "CDC document number",
    "passportNumber": "passport number",
    "indosNumber": "INDOS number",
    "rank": "current rank or highest rank"
  },
  "certificates": [
    {
      "name": "full certificate or authorized document name",
      "shortName": "abbreviation if any (e.g. STCW, BST, PDSD, COP, COC, GMDSS, SSO)",
      "institute": "issuing institute, authority, or MMD",
      "number": "certificate / document / registration / endorsement number",
      "issueDate": "YYYY-MM-DD",
      "expiryDate": "YYYY-MM-DD or empty string if no expiry"
    }
  ],
  "seaService": [
    {
      "name": "vessel name",
      "imo": "IMO number",
      "flag": "flag state country",
      "rank": "rank served on this vessel",
      "grtNrt": "GRT / NRT or tonnage",
      "serviceStart": "YYYY-MM-DD",
      "serviceEnd": "YYYY-MM-DD",
      "company": "shipping company name",
      "mainEngine": "main engine type or maker"
    }
  ]
}

Rules:
- Convert ALL dates to YYYY-MM-DD format.
- If a value is unknown or not present, use null for objects and empty string "" for date fields.
- Include ALL certificates and documents listed across ALL sections of the PDF, especially:
  1. "Authorized Documents" / "Authorized Docs" / "Authorised Documents" (IMPORTANT: Every single row in the Authorized Documents table MUST be included in the certificates array. For each row: set "name" to the document type/name (e.g. Passport, CDC, Yellow Fever, Medical, SID, etc.), "number" to the document number, "institute" to the issuing authority or place of issue, "issueDate" to the issue date, and "expiryDate" to the expiry date if available).
  2. "Certificates of Competency" (CoC) and Endorsements.
  3. "Certificates of Proficiency" (CoP).
  4. "Modular Courses" / "STCW Courses" (e.g. BST, PSCRB, AFF, MFA, SSO, ARPA, ECDIS, GMDSS, PDSD, Refresher courses).
  5. "Watchkeeping Certificates" and Sea Service Testimonials.
  6. Any other qualification / medical fitness / maritime documents listed anywhere in the PDF.
- Include ALL sea service entries.
- Return valid JSON only — no explanation, no markdown code fences.`;


  try {
    const responseText = await generateContentWithFallback([
      { text: prompt },
      {
        inlineData: {
          data: pdfData,
          mimeType: "application/pdf",
        },
      },
    ]);

    if (!responseText) {
      throw new Error("No response from AI service.");
    }


    const startIndex = responseText.indexOf('{');
    const endIndex = responseText.lastIndexOf('}');
    if (startIndex === -1 || endIndex === -1) {
      throw new Error("Could not parse AI response. Please ensure you uploaded a valid DG Shipping PDF.");
    }

    const jsonString = responseText.substring(startIndex, endIndex + 1);
    const parsed = JSON.parse(jsonString) as DgsExtractedData;

    // Ensure arrays exist even if Gemini omitted them
    return {
      profile: parsed.profile || {},
      certificates: Array.isArray(parsed.certificates) ? parsed.certificates : [],
      seaService: Array.isArray(parsed.seaService) ? parsed.seaService : [],
    };
  } catch (error: any) {
    console.error("Error extracting DGS profile data:", error);
    const errorMsg = error?.message || String(error);
    if (errorMsg.includes("API_KEY_INVALID") || errorMsg.includes("API key not valid")) {
      throw new Error("Invalid Gemini API Key. Please provide a valid API key in your .env file (VITE_GEMINI_API_KEY).");
    }
    if (errorMsg.includes("RESOURCE_EXHAUSTED") || errorMsg.includes("429")) {
      throw new Error("Gemini API rate limit exceeded. Please try again in a few moments.");
    }
    if (error instanceof SyntaxError) {
      throw new Error("Could not read the PDF data. Please ensure it is a valid DG Shipping profile PDF.");
    }
    throw new Error(errorMsg || "Failed to process PDF with Gemini.");
  }
};