import React, { useEffect, useState, useCallback } from 'react';
import { Farm, FarmAnalysis } from '../types';
import { analyzeFarmConditions } from '../services/geminiService';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell 
} from 'recharts';
import { 
  Loader2, AlertTriangle, Droplets, Thermometer, CloudRain, Satellite, 
  ArrowLeft, RefreshCw 
} from 'lucide-react';

interface AnalysisViewProps {
  farm: Farm;
  onBack: () => void;
  lang: string;
  t: any;
}

export const AnalysisView: React.FC<AnalysisViewProps> = ({ farm, onBack, lang, t }) => {
  const [analysis, setAnalysis] = useState<FarmAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await analyzeFarmConditions(farm, lang);
      setAnalysis(result);
    } catch (e) {
      setError("Failed to generate analysis. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [farm, lang]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4 text-green-800">
        <Loader2 className="animate-spin w-12 h-12" />
        <div className="text-center">
          <p className="text-lg font-semibold">{t.analyzing}</p>
          <p className="text-sm opacity-70">{t.consulting}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4 text-red-600">
        <AlertTriangle className="w-12 h-12" />
        <p>{error}</p>
        <button onClick={fetchData} className="px-4 py-2 bg-red-100 rounded-lg hover:bg-red-200">{t.retry}</button>
      </div>
    );
  }

  if (!analysis) return null;

  // Data for Gauges
  const moistureData = [
    { name: 'Value', value: analysis.soilEstimates.moisture },
    { name: 'Remaining', value: 100 - analysis.soilEstimates.moisture }
  ];
  
  const nitrogenData = [
    { name: 'Value', value: analysis.soilEstimates.nitrogen },
    { name: 'Remaining', value: 10 - analysis.soilEstimates.nitrogen }
  ];

  return (
    <div className="space-y-6 pb-20 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="flex items-center gap-2 text-gray-600 hover:text-green-700 transition-colors">
          <ArrowLeft size={20} /> {t.back}
        </button>
        <button onClick={fetchData} className="flex items-center gap-2 text-green-600 hover:bg-green-50 px-3 py-1 rounded-full text-sm font-medium transition-colors">
          <RefreshCw size={16} /> {t.refresh}
        </button>
      </div>

      <div className="bg-gradient-to-r from-green-800 to-teal-900 rounded-2xl p-6 text-white shadow-lg">
        <h1 className="text-3xl font-bold mb-2">{farm.name}</h1>
        <p className="opacity-90 flex items-center gap-2">
          <Satellite size={18} /> {t.analysisTitle}
        </p>
        <div className="mt-4 p-4 bg-white/10 rounded-xl backdrop-blur-sm border border-white/20">
          <p className="text-lg leading-relaxed">{analysis.summary}</p>
        </div>
      </div>

      {/* Alerts */}
      {analysis.alerts.length > 0 && (
        <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-lg shadow-sm">
          <h3 className="text-amber-800 font-bold flex items-center gap-2 mb-2">
            <AlertTriangle size={20} /> {t.alerts}
          </h3>
          <ul className="list-disc list-inside space-y-1 text-amber-900">
            {analysis.alerts.map((alert, idx) => (
              <li key={idx}>{alert}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Soil Moisture Gauge */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-blue-100 flex flex-col items-center relative">
          <div className="absolute top-4 left-4 right-4 flex justify-between items-start z-10">
            <p className="text-sm text-gray-500 font-medium">{t.soilMoisture}</p>
            <div className="p-1.5 bg-blue-50 rounded-lg text-blue-600">
              <Droplets size={18} />
            </div>
          </div>
          
          <div className="h-40 w-full relative mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={moistureData}
                  cx="50%"
                  cy="70%"
                  startAngle={180}
                  endAngle={0}
                  innerRadius="60%"
                  outerRadius="80%"
                  dataKey="value"
                  stroke="none"
                  paddingAngle={0}
                  cornerRadius={6}
                >
                  <Cell fill="#3b82f6" />
                  <Cell fill="#e0f2fe" />
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-end pb-8 pointer-events-none">
              <span className="text-3xl font-bold text-gray-800">{analysis.soilEstimates.moisture}%</span>
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-[-20px]">{t.optimal}: 40-70%</p>
        </div>

        {/* Nitrogen Gauge */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-green-100 flex flex-col items-center relative">
           <div className="absolute top-4 left-4 right-4 flex justify-between items-start z-10">
            <p className="text-sm text-gray-500 font-medium">{t.nitrogenIndex}</p>
            <div className="p-1.5 bg-green-50 rounded-lg text-green-600">
              <SproutIcon size={18} />
            </div>
          </div>
           <div className="h-40 w-full relative mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={nitrogenData}
                  cx="50%"
                  cy="70%"
                  startAngle={180}
                  endAngle={0}
                  innerRadius="60%"
                  outerRadius="80%"
                  dataKey="value"
                  stroke="none"
                  cornerRadius={6}
                >
                  <Cell fill="#16a34a" />
                  <Cell fill="#dcfce7" />
                </Pie>
              </PieChart>
            </ResponsiveContainer>
             <div className="absolute inset-0 flex flex-col items-center justify-end pb-8 pointer-events-none">
              <span className="text-3xl font-bold text-gray-800">{analysis.soilEstimates.nitrogen}<span className="text-sm text-gray-400 font-normal">/10</span></span>
             </div>
          </div>
          <p className="text-xs text-gray-400 mt-[-20px]">{t.satelliteInsight}</p>
        </div>

        {/* pH */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-purple-100">
           <div className="flex justify-between items-start mb-2">
            <div>
              <p className="text-sm text-gray-500 font-medium">{t.soilPh}</p>
              <h4 className="text-3xl font-bold text-purple-700">{analysis.soilEstimates.ph}</h4>
            </div>
            <div className="p-2 bg-purple-50 rounded-lg text-purple-600">
              <Thermometer size={24} />
            </div>
          </div>
          <div className="flex justify-between text-xs text-gray-400 mt-4 px-1">
             <span>Acidic</span>
             <span>Neutral</span>
             <span>Alkaline</span>
          </div>
          <div className="relative w-full h-2 bg-gradient-to-r from-red-400 via-green-400 to-blue-400 rounded-full mt-1">
             <div className="absolute w-3 h-3 bg-white border-2 border-gray-600 rounded-full -top-0.5 shadow-sm" style={{ left: `${(analysis.soilEstimates.ph / 14) * 100}%` }}></div>
          </div>
          <p className="text-xs text-gray-400 mt-4 text-center">{t.optimal}: 6.0 - 7.5</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weather Chart */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2">
            <CloudRain size={20} className="text-blue-500"/> {t.forecast}
          </h3>
          <div className="h-64">
             <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analysis.weatherForecast}>
                   <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                   <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#888'}} dy={10} />
                   <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#888'}} />
                   <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#888'}} />
                   <Tooltip 
                      contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)'}}
                   />
                   <Line yAxisId="left" type="monotone" dataKey="temp" stroke="#f59e0b" strokeWidth={3} dot={{r: 4}} name={`${t.temp} (°C)`} />
                   <Line yAxisId="right" type="monotone" dataKey="rainfall" stroke="#3b82f6" strokeWidth={3} dot={{r: 4}} name={`${t.rain} (mm)`} />
                </LineChart>
             </ResponsiveContainer>
          </div>
        </div>

        {/* Satellite Insight & Recs */}
        <div className="space-y-6">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
               <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <Satellite size={20} className="text-purple-500"/> {t.satelliteInsight}
               </h3>
               <p className="text-gray-600 text-sm leading-relaxed border-l-2 border-purple-200 pl-4">
                  {analysis.satelliteInsight}
               </p>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
               <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <SproutIcon size={20} className="text-green-500"/> {t.recommendations}
               </h3>
               <div className="space-y-3">
                  {analysis.recommendations.map((rec, i) => (
                    <div key={i} className="flex gap-3 items-start">
                       <div className="min-w-6 h-6 rounded-full bg-green-100 text-green-700 flex items-center justify-center text-xs font-bold mt-0.5">
                          {i + 1}
                       </div>
                       <p className="text-gray-700 text-sm">{rec}</p>
                    </div>
                  ))}
               </div>
            </div>
        </div>
      </div>
    </div>
  );
};

// Simple Sprout Icon component wrapper for reuse
const SproutIcon = ({ size, className }: { size: number, className?: string }) => (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <path d="M7 20h10" />
      <path d="M10 20c5.5-2.5.8-6.4 3-10" />
      <path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.2.4-4.8-.4-2-1-3.1-2.7-1.3-4.3 1.5-1.4 3.3-1.7 5.5-1.7" />
      <path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1.7-1.6 2.9-3.4 1.1-4.3-1.6-.8-3.5-.6-5.3 1.7" />
    </svg>
);
