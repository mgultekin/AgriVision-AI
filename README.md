# AgriVision AI

AgriVision AI is a smart farming assistant that allows users to map their fields and receive AI-driven agricultural insights, weather forecasts, and soil condition estimates.

## 📡 Data Sources & Architecture

This application acts as an intelligent interface that aggregates data from various sources to provide actionable advice to farmers.

### 1. Satellite & Environmental Data Logic
Unlike traditional GIS systems that process raw GeoTIFF files, AgriVision uses **Generative AI with Search Grounding** to interpret environmental data.

*   **Provider**: Google Gemini API (`gemini-2.5-flash`).
*   **Mechanism**: The app uses the **Google Search Tool** (`tools: [{ googleSearch: {} }]`) integrated into the Gemini API.
*   **Process**:
    1.  **Context**: The app sends the specific **Latitude/Longitude** and **Crop Type** to the AI.
    2.  **Grounding**: The AI performs real-time Google searches for:
        *   Local weather stations and forecasts.
        *   Regional drought monitors and vegetation health reports.
        *   Soil composition databases relevant to the region.
    3.  **Synthesis**: The model aggregates these search results and synthesized a "Virtual Agronomist" report, converting unstructured web data into structured JSON (Soil Moisture %, pH estimates, etc.).

**Note**: Soil metrics (Moisture, Nitrogen, pH) are **AI-generated estimates** based on regional data found via search, not direct IoT sensor readings.

### 2. Map & Visual Data
*   **Base Maps**: OpenStreetMap (OSM) for standard view.
*   **Satellite Imagery**: Esri World Imagery (ArcGIS REST Services) for the visual satellite layer on the map interface.
*   **Library**: `Leaflet` and `react-leaflet`.

## 🛠 Tech Stack

*   **Frontend**: React (v19), TypeScript, Tailwind CSS.
*   **AI Engine**: @google/genai SDK.
*   **Visualization**: Recharts (for data graphing), Lucide React (Icons).
*   **State**: LocalStorage (for persisting user farms and sessions without a backend DB).

## 🚀 Getting Started

1.  **API Key**: You must have a valid Google Gemini API Key.
2.  **Environment**: The API Key is injected via `process.env.API_KEY`.
3.  **Run**:
    *   The app requires a standard React build environment.
    *   Ensure internet access is available for the Map Tiles and Gemini API calls.

## ⚠️ Disclaimer
The data provided by AgriVision AI is for informational purposes only. Farmers should verify critical decisions (like fertilization quantities) with local laboratory soil tests.