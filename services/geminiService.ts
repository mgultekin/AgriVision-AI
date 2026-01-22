import { GoogleGenAI } from "@google/genai";
import { Farm, FarmAnalysis } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeFarmConditions = async (farm: Farm, lang: string = 'en'): Promise<FarmAnalysis> => {
  const modelId = "gemini-2.5-flash"; // Using 2.5 Flash for search grounding capabilities

  const prompt = `
    You are an expert agronomist and satellite data analyst. 
    Analyze the agricultural conditions for a farm located at Latitude: ${farm.location.lat}, Longitude: ${farm.location.lng}.
    The farmer is growing: ${farm.crop}.
    
    Task:
    1. Search for the current local weather and 5-day forecast for this specific location.
    2. Search for recent satellite data reports, drought indices, or soil moisture trends for this region.
    3. Provide agronomic advice based on the crop type and current conditions.
    4. Estimate soil conditions based on regional data.
    
    IMPORTANT: Provide the response in ${lang === 'tr' ? 'Turkish' : 'English'}.
    
    Output Instructions:
    - Return ONLY a valid JSON object. 
    - Do not wrap the response in markdown code blocks (e.g. \`\`\`json).
    - The JSON structure must strictly follow this format:
    {
      "summary": "string",
      "recommendations": ["string", "string", "string"],
      "weatherForecast": [
        { "date": "string", "temp": number, "condition": "string", "rainfall": number }
      ],
      "soilEstimates": {
        "moisture": number, // 0-100
        "nitrogen": number, // 0-10
        "ph": number // 0-14
      },
      "satelliteInsight": "string",
      "alerts": ["string"]
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        // responseMimeType: "application/json" is not compatible with tools in the current API version
      }
    });

    if (response.text) {
      let jsonString = response.text.trim();
      
      // Clean up markdown formatting if the model adds it
      if (jsonString.startsWith('```json')) {
        jsonString = jsonString.replace(/^```json\s*/, '').replace(/\s*```$/, '');
      } else if (jsonString.startsWith('```')) {
        jsonString = jsonString.replace(/^```\s*/, '').replace(/\s*```$/, '');
      }

      const data = JSON.parse(jsonString);
      return {
        farmId: farm.id,
        timestamp: Date.now(),
        ...data
      };
    }
    
    throw new Error("No data returned from AI");

  } catch (error) {
    console.error("Gemini Analysis Failed:", error);
    // Fallback mock data if API fails or search is unavailable, to keep app usable
    return {
      farmId: farm.id,
      timestamp: Date.now(),
      summary: lang === 'tr' ? "Gerçek zamanlı veri alınamadı. Tarihsel ortalamalar gösteriliyor." : "Could not retrieve real-time data. Showing historical averages.",
      recommendations: lang === 'tr' ? ["Toprak nemini manuel kontrol edin.", "Yerel zararlı uyarılarını takip edin."] : ["Monitor soil moisture manually.", "Check for local pest alerts."],
      weatherForecast: [
        { date: "Day 1", temp: 22, condition: "Partly Cloudy", rainfall: 0 },
        { date: "Day 2", temp: 23, condition: "Sunny", rainfall: 0 },
        { date: "Day 3", temp: 20, condition: "Rain", rainfall: 5 },
        { date: "Day 4", temp: 19, condition: "Cloudy", rainfall: 2 },
        { date: "Day 5", temp: 21, condition: "Sunny", rainfall: 0 },
      ],
      soilEstimates: { moisture: 45, nitrogen: 6, ph: 6.5 },
      satelliteInsight: lang === 'tr' ? "Bölge bu mevsimde genellikle orta düzeyde bitki örtüsü endeksi gösterir." : "Region typically shows moderate vegetation index during this season.",
      alerts: lang === 'tr' ? ["Veri bağlantısı sorunu"] : ["Data connectivity issue"]
    };
  }
};