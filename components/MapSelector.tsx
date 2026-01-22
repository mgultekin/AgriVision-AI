import React, { useState, useEffect, useCallback, useRef } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, Polygon, Polyline, Popup, useMap, Tooltip as LeafletTooltip } from 'react-leaflet';
import L from 'leaflet';
import { Coordinates } from '../types';
import { Search, Eraser, PenTool, CheckCircle2, MapPin, X, Undo2, Trash2, Move } from 'lucide-react';

// Custom Marker Icon for Center/Pin
const iconSvg = `
  <svg width="24" height="36" viewBox="0 0 24 36" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 0C5.37258 0 0 5.37258 0 12C0 21 12 36 12 36C12 36 24 21 24 12C24 5.37258 18.6274 0 12 0Z" fill="#ef4444"/>
    <circle cx="12" cy="12" r="4" fill="white"/>
  </svg>
`;

const customIcon = new L.DivIcon({
  className: 'custom-marker',
  html: iconSvg,
  iconSize: [24, 36],
  iconAnchor: [12, 36],
  popupAnchor: [0, -36]
});

// Helper: Calculate Area in Hectares
const calculateArea = (coords: Coordinates[]): number => {
  if (coords.length < 3) return 0;
  const R = 6378137; // Earth radius in meters
  let area = 0;
  for (let i = 0; i < coords.length; i++) {
    const p1 = coords[i];
    const p2 = coords[(i + 1) % coords.length];
    
    const x1 = (p1.lng * Math.PI) / 180;
    const y1 = (p1.lat * Math.PI) / 180;
    const x2 = (p2.lng * Math.PI) / 180;
    const y2 = (p2.lat * Math.PI) / 180;
    
    area += (x2 - x1) * (2 + Math.sin(y1) + Math.sin(y2));
  }
  area = (area * R * R) / 2;
  return parseFloat((Math.abs(area) / 10000).toFixed(2)); // Convert sq meters to hectares
};

// Helper: Get Centroid
const getCentroid = (coords: Coordinates[]): Coordinates => {
  if (coords.length === 0) return { lat: 0, lng: 0 };
  let lat = 0, lng = 0;
  coords.forEach(c => { lat += c.lat; lng += c.lng; });
  return { lat: lat / coords.length, lng: lng / coords.length };
};

// Map Controller for FlyTo actions
const MapController = ({ center }: { center: Coordinates | null }) => {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.flyTo(center, 15);
    }
  }, [center, map]);
  return null;
};

// Event Handler for Map Clicks & Moves
const MapEvents = ({ 
  isDrawing, 
  onMapClick,
  onMouseMove
}: { 
  isDrawing: boolean, 
  onMapClick: (e: L.LeafletMouseEvent) => void,
  onMouseMove?: (e: L.LeafletMouseEvent) => void
}) => {
  useMapEvents({
    click(e) {
      onMapClick(e);
    },
    mousemove(e) {
      if (onMouseMove) onMouseMove(e);
    }
  });
  return null;
};

interface MapSelectorProps {
  onLocationSelect: (coords: Coordinates) => void;
  onBoundariesSelect?: (coords: Coordinates[]) => void;
  onSizeCalculate?: (hectares: number) => void;
  initialCoords?: Coordinates;
  t: any;
}

export const MapSelector: React.FC<MapSelectorProps> = ({ 
  onLocationSelect, 
  onBoundariesSelect,
  onSizeCalculate,
  initialCoords,
  t
}) => {
  const [points, setPoints] = useState<Coordinates[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [center, setCenter] = useState<Coordinates | null>(initialCoords || null);
  const [mousePos, setMousePos] = useState<Coordinates | null>(null);
  const [snappedToStart, setSnappedToStart] = useState(false);
  
  // Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);

  // Initialize with initialCoords
  useEffect(() => {
    if (initialCoords && points.length === 0) {
      setCenter(initialCoords);
    }
  }, [initialCoords]);

  const updateParent = (newPoints: Coordinates[]) => {
    if (onBoundariesSelect) onBoundariesSelect(newPoints);
    if (onSizeCalculate && newPoints.length >= 3) {
      onSizeCalculate(calculateArea(newPoints));
    }
    // Update center if we have a polygon
    if (newPoints.length >= 3) {
      const centroid = getCentroid(newPoints);
      onLocationSelect(centroid);
    }
  };

  const handleMapClick = (e: L.LeafletMouseEvent) => {
    // If we are snapped to start, close the polygon
    if (isDrawing && snappedToStart && points.length >= 3) {
      finishDrawing();
      return;
    }

    const clickedPoint = { lat: e.latlng.lat, lng: e.latlng.lng };

    if (isDrawing) {
      // Add point to polygon
      const newPoints = [...points, clickedPoint];
      setPoints(newPoints);
      updateParent(newPoints);

      // If it's the first point, set it as location too (but don't finish)
      if (newPoints.length === 1) {
          setCenter(clickedPoint);
      }
    } else {
      // Just move the marker (Single Point Selection)
      // Only allowed if we are NOT in polygon mode (or points is empty)
      // If points exist, clicking map shouldn't move the whole polygon pin unless we implement that logic.
      // For now, let's allow moving the pin if points are empty, OR if we treat it as resetting the location.
      if (points.length === 0) {
        setCenter(clickedPoint);
        onLocationSelect(clickedPoint);
      }
    }
  };

  const handleMouseMove = useCallback((e: L.LeafletMouseEvent) => {
    if (isDrawing) {
       const currentPos = { lat: e.latlng.lat, lng: e.latlng.lng };
       
       // Snap to start point if we have enough points to close
       if (points.length >= 3) {
         const startPoint = points[0];
         // Simple distance check (approximate degrees to meters check not needed for visual snap, just use map distance)
         // But Leaflet 'distanceTo' gives meters.
         const dist = L.latLng(currentPos).distanceTo(startPoint);
         
         if (dist < 40) { // Snap within 40 meters
           setMousePos(startPoint);
           setSnappedToStart(true);
           return;
         }
       }
       
       setMousePos(currentPos);
       setSnappedToStart(false);
    }
  }, [isDrawing, points]);

  const handleVertexDrag = (index: number, e: L.LeafletEvent) => {
     const marker = e.target;
     const position = marker.getLatLng();
     const newPoints = [...points];
     newPoints[index] = { lat: position.lat, lng: position.lng };
     setPoints(newPoints);
     updateParent(newPoints);
  };

  const undoLastPoint = () => {
    if (points.length > 0) {
      const newPoints = points.slice(0, -1);
      setPoints(newPoints);
      updateParent(newPoints);
    }
  };

  const removePoint = (index: number) => {
    const newPoints = points.filter((_, i) => i !== index);
    setPoints(newPoints);
    updateParent(newPoints);
  };

  const resetDrawing = () => {
    setPoints([]);
    setIsDrawing(true); 
    updateParent([]);
    setMousePos(null);
  };

  const finishDrawing = () => {
    setIsDrawing(false);
    setMousePos(null);
    setSnappedToStart(false);
    if (points.length >= 3) {
         const centroid = getCentroid(points);
         setCenter(centroid); 
         onLocationSelect(centroid);
    }
  };

  const toggleDrawingMode = () => {
    if (isDrawing && points.length >= 3) {
      finishDrawing();
    } else {
      setIsDrawing(!isDrawing);
      setMousePos(null);
      setSnappedToStart(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery) return;
    
    setIsSearching(true);
    setSearchResults([]);
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=5`);
      const data = await response.json();
      setSearchResults(data);
    } catch (err) {
      console.error("Search failed", err);
    } finally {
      setIsSearching(false);
    }
  };

  const selectSearchResult = (result: any) => {
    const newCenter = { lat: parseFloat(result.lat), lng: parseFloat(result.lon) };
    setCenter(newCenter);
    // If we are not drawing, we can set this as the location.
    // If we are drawing, we just fly there so user can continue drawing.
    if (!isDrawing && points.length === 0) {
        onLocationSelect(newCenter);
    }
    setSearchResults([]);
    setSearchQuery(result.display_name.split(',')[0]); 
  };

  const clearSearch = () => {
    setSearchQuery('');
    setSearchResults([]);
  };

  return (
    <div className="h-[450px] w-full rounded-xl overflow-hidden shadow-inner border border-green-200 z-0 relative group">
      {/* Search Bar Overlay - Adjusted positioning to avoid overlap with controls */}
      <div className="absolute top-4 left-4 z-[500] w-full max-w-sm flex flex-col gap-1 pointer-events-none">
        <form onSubmit={handleSearch} className="relative pointer-events-auto shadow-lg rounded-lg">
          <input 
            type="text" 
            placeholder={t.mapSearch}
            className="w-full pl-10 pr-8 py-2 rounded-lg border-0 focus:ring-2 focus:ring-green-500 outline-none text-sm bg-white/95 backdrop-blur-sm"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <Search className="absolute left-3 top-2.5 text-gray-400" size={16} />
          {isSearching ? (
            <div className="absolute right-3 top-2.5 w-4 h-4 border-2 border-green-500 border-t-transparent rounded-full animate-spin"></div>
          ) : searchQuery && (
            <button type="button" onClick={clearSearch} className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600">
              <X size={16} />
            </button>
          )}
        </form>

        {/* Search Results Dropdown */}
        {searchResults.length > 0 && (
          <div className="bg-white rounded-lg shadow-xl border border-gray-100 overflow-hidden animate-fade-in max-h-60 overflow-y-auto pointer-events-auto">
            {searchResults.map((result, idx) => (
              <button 
                key={idx}
                onClick={() => selectSearchResult(result)}
                className="w-full text-left px-4 py-3 text-sm hover:bg-green-50 border-b border-gray-100 last:border-0 text-gray-700 transition-colors flex items-start gap-2"
              >
                <MapPin size={14} className="mt-0.5 text-green-600 shrink-0" />
                <span className="line-clamp-2">{result.display_name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Controls Overlay - ensured z-index is distinct and high */}
      <div className="absolute top-4 right-4 z-[500] flex flex-col gap-2 pointer-events-none">
        <button 
          onClick={toggleDrawingMode}
          className={`p-2 rounded-lg shadow-md transition-all flex items-center gap-2 pointer-events-auto min-w-[120px] justify-center ${
              isDrawing 
              ? 'bg-green-600 text-white ring-2 ring-green-300' 
              : 'bg-white text-gray-700 hover:bg-gray-50'
          }`}
          title={isDrawing ? (points.length >= 3 ? "Finish Drawing" : "Drawing...") : "Start Drawing Boundaries"}
        >
          {isDrawing ? <CheckCircle2 size={18} /> : <PenTool size={18} />}
          <span className="text-xs font-semibold">
            {isDrawing ? (points.length >= 3 ? t.mapFinish : t.mapDraw) : t.mapDraw}
          </span>
        </button>
        
        {points.length > 0 && isDrawing && (
           <button 
            onClick={undoLastPoint}
            className="p-2 bg-white text-gray-700 rounded-lg shadow-md hover:bg-gray-50 transition-all flex items-center justify-center pointer-events-auto"
            title="Undo last point"
           >
             <Undo2 size={18} />
           </button>
        )}

        {points.length > 0 && (
          <button 
            onClick={resetDrawing}
            className="p-2 bg-white text-red-500 rounded-lg shadow-md hover:bg-red-50 transition-all flex items-center justify-center pointer-events-auto"
            title="Clear Boundaries"
          >
            <Eraser size={18} />
          </button>
        )}
      </div>

      {/* Instructions Overlay (Bottom) */}
      <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 z-[400] bg-white/90 px-4 py-2 rounded-full shadow-lg text-xs font-semibold text-gray-700 backdrop-blur-sm pointer-events-none transition-opacity duration-300 opacity-90 whitespace-nowrap border border-gray-100 flex items-center gap-2">
         {isDrawing ? (
             <>
                <PenTool size={12} className="text-green-600"/>
                {points.length >= 3 ? t.mapInstructionsClose : t.mapInstructionsDraw}
             </>
         ) : (
             <>
                <MapPin size={12} className="text-red-500"/>
                {t.mapInstructionsPin}
             </>
         )}
      </div>

      <MapContainer 
        center={center || { lat: 51.505, lng: -0.09 }} 
        zoom={13} 
        scrollWheelZoom={true} 
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <TileLayer 
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          attribution='Tiles &copy; Esri'
          opacity={0.6} 
        />
        
        <MapController center={center} />
        
        <MapEvents 
            key={`events-${isDrawing}-${points.length}`} 
            isDrawing={isDrawing} 
            onMapClick={handleMapClick} 
            onMouseMove={handleMouseMove}
        />

        {/* Drawn Polygon */}
        {points.length >= 2 && (
          <Polygon positions={points} pathOptions={{ color: '#16a34a', fillColor: '#22c55e', fillOpacity: 0.4 }} />
        )}
        
        {/* Ghost Line (Rubber-banding) */}
        {isDrawing && points.length > 0 && mousePos && (
             <Polyline 
                positions={[points[points.length - 1], mousePos]} 
                pathOptions={{ 
                    color: snappedToStart ? '#eab308' : '#65a30d', // Yellow if snapped
                    dashArray: '10, 10', 
                    weight: snappedToStart ? 4 : 2, 
                    opacity: 0.7 
                }} 
                eventHandlers={{ mousedown: () => {} }}
             />
        )}

        {/* Start Point Marker (Closing Indicator) */}
        {isDrawing && points.length > 0 && (
             <Marker 
                position={points[0]} 
                eventHandlers={{
                  click: (e) => {
                      if (isDrawing && points.length >= 3) {
                          L.DomEvent.stopPropagation(e.originalEvent);
                          finishDrawing();
                      }
                  }
                }}
                icon={L.divIcon({ 
                    className: `w-4 h-4 border-2 rounded-full transition-all duration-300 ${
                        (points.length >= 3 && snappedToStart)
                        ? 'bg-yellow-400 border-yellow-600 scale-150 shadow-[0_0_15px_rgba(250,204,21,0.9)]' // Highlight strongly if snapped
                        : points.length >= 3 
                            ? 'bg-yellow-400 border-yellow-600 scale-125'
                            : 'bg-white border-green-600'
                    }`, 
                    iconSize: [16, 16] 
                })}
             >
                {points.length >= 3 && (
                    <LeafletTooltip direction="top" offset={[0, -10]} opacity={1} permanent={snappedToStart}>
                        <span className="font-bold text-xs">Click to Close</span>
                    </LeafletTooltip>
                )}
             </Marker>
        )}

        {/* Draggable Vertex Markers */}
        {points.map((p, i) => {
           // Skip rendering start point as a draggable vertex if it is being handled by the "Start Point Marker" above for closing logic
           // Actually, we can make the start point draggable too, but separating logic is safer for "click to close".
           // Let's render all as draggable, but index 0 needs special care if drawing.
           if (isDrawing && i === 0) return null; 

           return (
            <Marker 
                key={`p-${i}-${p.lat}-${p.lng}`} 
                position={p} 
                draggable={true}
                eventHandlers={{
                    dragend: (e) => handleVertexDrag(i, e)
                }}
                icon={L.divIcon({ 
                    html: `<div class="w-3 h-3 bg-white border-2 border-green-600 rounded-full shadow-sm hover:scale-150 hover:bg-green-100 transition-transform cursor-move"></div>`,
                    iconSize: [12, 12],
                    className: '' // Clear default leafet class to use HTML above
                })}
            >
                <Popup>
                    <div className="flex flex-col gap-2 p-1 min-w-[120px]">
                        <span className="text-xs font-semibold text-gray-600">Point #{i + 1}</span>
                        <div className="flex items-center gap-1 text-xs text-gray-400 mb-1">
                            <Move size={10} /> Drag to move
                        </div>
                        <button 
                            onClick={() => removePoint(i)}
                            className="flex items-center gap-1 text-xs bg-red-50 text-red-600 px-2 py-1.5 rounded hover:bg-red-100 transition-colors w-full justify-center font-medium"
                        >
                            <Trash2 size={12} /> {t.mapRemovePoint || "Remove"}
                        </button>
                    </div>
                </Popup>
            </Marker>
           );
        })}

        {/* Center/Pin Marker (Only show if NO polygon points, otherwise it confuses the view) */}
        {center && points.length === 0 && (
           <Marker position={center} icon={customIcon}>
              <Popup>{t.center}</Popup>
           </Marker>
        )}
      </MapContainer>
    </div>
  );
};