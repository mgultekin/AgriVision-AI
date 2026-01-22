import React from 'react';
import { Farm } from '../types';
import { MapPin, Sprout, Ruler } from 'lucide-react';

interface FarmCardProps {
  farm: Farm;
  onClick: (farm: Farm) => void;
  t?: any; // translations
}

export const FarmCard: React.FC<FarmCardProps> = ({ farm, onClick, t }) => {
  // Translate crop if possible, else fallback to farm.crop
  const displayCrop = t && t.crops && t.crops[farm.crop] ? t.crops[farm.crop] : farm.crop;

  return (
    <div 
      onClick={() => onClick(farm)}
      className="bg-white rounded-xl shadow-sm hover:shadow-md transition-all cursor-pointer border border-green-100 overflow-hidden group"
    >
      <div className="h-32 bg-gradient-to-br from-green-600 to-teal-700 relative p-4 flex flex-col justify-end">
         <div className="absolute top-0 left-0 w-full h-full opacity-20 bg-[url('https://www.transparenttextures.com/patterns/ag-square.png')]"></div>
         <h3 className="text-white font-bold text-xl relative z-10">{farm.name}</h3>
         <p className="text-green-100 text-sm flex items-center gap-1 relative z-10">
            <MapPin size={14} /> {farm.location.lat.toFixed(4)}, {farm.location.lng.toFixed(4)}
         </p>
      </div>
      <div className="p-4 flex justify-between items-center">
        <div className="flex items-center gap-2 text-gray-700">
            <Sprout size={18} className="text-green-600" />
            <span className="font-medium">{displayCrop}</span>
        </div>
        <div className="flex items-center gap-2 text-gray-500 text-sm">
            <Ruler size={16} />
            <span>{farm.sizeHectares} ha</span>
        </div>
      </div>
    </div>
  );
};