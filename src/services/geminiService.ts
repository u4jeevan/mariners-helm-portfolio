import { GoogleGenerativeAI } from "@google/generative-ai";
import type { MarketDataItem } from '../types';

// Ensure the API key is available from environment variables - try multiple sources
// @ts-ignore
const apiKey = import.meta.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY || process.env.API_KEY;

console.log("Gemini API Key Status:", apiKey ? "Loaded (Length: " + apiKey.length + ")" : "Missing");

if (!apiKey) {
  console.error("Gemini API Key is missing. Please check your .env file.");
}

const ai = new GoogleGenerativeAI(apiKey);


// --- Caching setup ---
interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
// --- Service Functions ---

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
    const model = ai.getGenerativeModel({
      model: "gemini-1.5-flash",
      tools: [{ googleSearch: {} }] as any,
    });
    const response = await model.generateContent("Get the latest market rates for USD to INR, NIFTY 50, SENSEX, Gold (10g in INR), and Silver (1kg in INR). Provide the current value and the change from the previous day. Respond with only a JSON array where each object has 'name', 'value', 'change', and 'isPositive' (boolean) keys. The 'change' value should be a string, prefixed with '+' or '-'. Do not include any other text or markdown formatting.");

    responseText = response.response.text();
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
    const model = ai.getGenerativeModel({
      model: "gemini-1.5-flash",
      tools: [{ googleSearch: {} }] as any,
    });
    const response = await model.generateContent(`You are a financial data API. Return a JSON array of market data for these symbols: ${symbolsString}. Format: [{ "symbol": "exact symbol", "currentPrice": number, "change": number, "changeIsPositive": boolean }]. Strictly JSON only. No markdown.`);

    responseText = response.response.text();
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

    const model = ai.getGenerativeModel({ model: "gemini-1.5-flash" });
    const result = await model.generateContent([
      { text: prompt },
      {
        inlineData: {
          data: imageData,
          mimeType: mimeType
        }
      }
    ]);

    const responseText = result.response.text();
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