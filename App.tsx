import React, { useState, useEffect } from 'react';
import { Plus, LayoutGrid, Leaf, Map as MapIcon, ChevronRight, LogOut, Globe } from 'lucide-react';
import { Farm, AppView, Coordinates, User } from './types';
import { MapSelector } from './components/MapSelector';
import { FarmCard } from './components/FarmCard';
import { AnalysisView } from './components/AnalysisView';
import { translations, Language } from './constants/translations';

// Mock farms for demo
const DEMO_FARMS: Farm[] = [
  {
    id: '1',
    userId: 'demo_user',
    name: 'North River Field',
    crop: 'Wheat',
    location: { lat: 51.505, lng: -0.09 },
    sizeHectares: 12.5,
    createdAt: Date.now()
  }
];

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<AppView>(AppView.DASHBOARD);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [selectedFarm, setSelectedFarm] = useState<Farm | null>(null);
  const [lang, setLang] = useState<Language>('en');

  // New Farm State
  const [newFarmName, setNewFarmName] = useState('');
  const [newFarmCrop, setNewFarmCrop] = useState('');
  const [newFarmCoords, setNewFarmCoords] = useState<Coordinates | null>(null);
  const [newFarmBoundaries, setNewFarmBoundaries] = useState<Coordinates[]>([]);
  const [newFarmSize, setNewFarmSize] = useState('0');

  const t = translations[lang];

  // Load User and Data on Mount
  useEffect(() => {
    const storedUser = localStorage.getItem('agrivision_user');
    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);
      loadFarms(parsedUser.id);
    }
  }, []);

  const loadFarms = (userId: string) => {
    const storedFarms = localStorage.getItem(`agrivision_farms_${userId}`);
    if (storedFarms) {
      setFarms(JSON.parse(storedFarms));
    } else {
      setFarms([]);
    }
  };

  const handleLogin = () => {
    // Mock Google Login
    const mockUser: User = {
      id: 'user_' + Date.now(),
      name: 'Farm Owner',
      email: 'farmer@example.com',
      avatar: 'https://ui-avatars.com/api/?name=Farm+Owner&background=16a34a&color=fff'
    };
    
    setTimeout(() => {
      setUser(mockUser);
      localStorage.setItem('agrivision_user', JSON.stringify(mockUser));
      
      const existingData = localStorage.getItem(`agrivision_farms_${mockUser.id}`);
      if (!existingData) {
          localStorage.setItem(`agrivision_farms_${mockUser.id}`, JSON.stringify(DEMO_FARMS));
          setFarms(DEMO_FARMS);
      } else {
          setFarms(JSON.parse(existingData));
      }
    }, 800);
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('agrivision_user');
    setFarms([]);
    setView(AppView.DASHBOARD);
  };

  const handleAddFarm = () => {
    if (!newFarmName || !newFarmCrop || !newFarmCoords || !user) return;

    const newFarm: Farm = {
      id: Date.now().toString(),
      userId: user.id,
      name: newFarmName,
      crop: newFarmCrop,
      location: newFarmCoords,
      boundaries: newFarmBoundaries.length > 0 ? newFarmBoundaries : undefined,
      sizeHectares: parseFloat(newFarmSize) || 0,
      createdAt: Date.now()
    };

    const updatedFarms = [...farms, newFarm];
    setFarms(updatedFarms);
    localStorage.setItem(`agrivision_farms_${user.id}`, JSON.stringify(updatedFarms));
    
    setView(AppView.DASHBOARD);
    
    // Reset Form
    setNewFarmName('');
    setNewFarmCrop('');
    setNewFarmCoords(null);
    setNewFarmBoundaries([]);
    setNewFarmSize('0');
  };

  const openFarmDetail = (farm: Farm) => {
    setSelectedFarm(farm);
    setView(AppView.FARM_DETAIL);
  };

  const toggleLanguage = () => {
    setLang(prev => prev === 'en' ? 'tr' : 'en');
  };

  // LOGIN VIEW
  if (!user) {
    return (
      <div className="min-h-screen bg-green-50 flex items-center justify-center p-4 relative">
        <button 
          onClick={toggleLanguage}
          className="absolute top-4 right-4 flex items-center gap-2 px-3 py-1.5 bg-white rounded-full shadow-sm text-sm font-medium text-gray-600 hover:text-green-600 transition"
        >
          <Globe size={16} />
          {lang === 'en' ? 'TR' : 'EN'}
        </button>

        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center border border-green-100">
           <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 text-green-600">
              <Leaf size={40} />
           </div>
           <h1 className="text-3xl font-bold text-gray-900 mb-2">{t.appTitle}</h1>
           <p className="text-gray-500 mb-8">{t.loginSubtitle}</p>
           
           <button 
             onClick={handleLogin}
             className="w-full flex items-center justify-center gap-3 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 font-medium py-3 px-4 rounded-xl transition shadow-sm"
           >
             <img src="https://www.svgrepo.com/show/475656/google-color.svg" className="w-5 h-5" alt="Google" />
             {t.signIn}
           </button>
           <p className="text-xs text-gray-400 mt-6">{t.loginTerms}</p>
        </div>
      </div>
    );
  }

  // APP VIEW
  return (
    <div className="min-h-screen bg-green-50 text-gray-800 font-sans">
      {/* Navbar */}
      <nav className="bg-white border-b border-green-100 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView(AppView.DASHBOARD)}>
            <div className="bg-green-600 p-2 rounded-lg text-white">
              <Leaf size={24} />
            </div>
            <span className="text-xl font-bold text-green-900 tracking-tight hidden sm:block">{t.appTitle}</span>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden md:flex gap-6 text-sm font-medium text-gray-600 mr-4">
              <span className={`hover:text-green-700 cursor-pointer transition ${view === AppView.DASHBOARD ? 'text-green-700' : ''}`} onClick={() => setView(AppView.DASHBOARD)}>{t.dashboard}</span>
              <span className="hover:text-green-700 cursor-pointer transition">{t.market}</span>
            </div>
            
            <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
               <button 
                onClick={toggleLanguage}
                className="flex items-center gap-1 px-2 py-1 bg-gray-100 rounded text-xs font-bold text-gray-600 hover:text-green-600 hover:bg-green-50 transition"
               >
                 {lang.toUpperCase()}
               </button>
               <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-full border border-green-200" />
               <span className="text-sm font-medium text-gray-700 hidden sm:block">{user.name}</span>
               <button onClick={handleLogout} className="text-gray-400 hover:text-red-500 transition" title={t.signOut}>
                 <LogOut size={18} />
               </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 py-8">
        
        {/* VIEW: DASHBOARD */}
        {view === AppView.DASHBOARD && (
          <div className="space-y-8 animate-fade-in">
            <div className="flex justify-between items-end">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">{t.welcome}</h1>
                <p className="text-gray-500 mt-1">{t.welcomeSub}</p>
              </div>
              <button 
                onClick={() => setView(AppView.ADD_FARM)}
                className="bg-green-600 hover:bg-green-700 text-white px-5 py-2.5 rounded-lg font-medium flex items-center gap-2 shadow-sm transition-all transform hover:scale-105"
              >
                <Plus size={20} /> {t.addField}
              </button>
            </div>

            {farms.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-2xl border-2 border-dashed border-gray-200">
                <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4 text-green-600">
                  <MapIcon size={32} />
                </div>
                <h3 className="text-xl font-semibold text-gray-800">{t.noFields}</h3>
                <p className="text-gray-500 mt-2 max-w-sm mx-auto">{t.startMessage}</p>
                <button 
                  onClick={() => setView(AppView.ADD_FARM)}
                  className="mt-6 text-green-600 font-medium hover:underline"
                >
                  {t.createFirst}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {farms.map(farm => (
                  <FarmCard key={farm.id} farm={farm} onClick={openFarmDetail} t={t} />
                ))}
              </div>
            )}
            
            <div className="mt-12 bg-teal-900 rounded-2xl p-8 text-white relative overflow-hidden">
               <div className="relative z-10 max-w-xl">
                 <h2 className="text-2xl font-bold mb-4">{t.whySatellite}</h2>
                 <p className="text-teal-100 mb-6 leading-relaxed">
                   {t.whySatelliteText}
                 </p>
                 <button className="text-white border border-white/30 hover:bg-white/10 px-4 py-2 rounded-lg text-sm font-medium transition">
                   {t.learnMore}
                 </button>
               </div>
               <div className="absolute top-0 right-0 w-1/2 h-full opacity-30 bg-gradient-to-l from-black to-transparent"></div>
               <img 
                 src="https://images.unsplash.com/photo-1625246333195-58197bd47d26?auto=format&fit=crop&q=80&w=1000" 
                 className="absolute top-0 right-0 h-full w-2/3 object-cover opacity-20 mix-blend-overlay"
                 alt="Satellite view"
               />
            </div>
          </div>
        )}

        {/* VIEW: ADD FARM */}
        {view === AppView.ADD_FARM && (
          <div className="max-w-3xl mx-auto animate-fade-in">
             <div className="mb-6 flex items-center text-sm text-gray-500">
               <span className="cursor-pointer hover:text-green-600" onClick={() => setView(AppView.DASHBOARD)}>{t.dashboard}</span>
               <ChevronRight size={16} className="mx-2" />
               <span className="font-semibold text-gray-900">{t.addFarmTitle}</span>
             </div>

             <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
               <div className="p-6 border-b border-gray-100">
                 <h2 className="text-2xl font-bold text-gray-800">{t.addFarmTitle}</h2>
                 <p className="text-gray-500 mt-1">{t.addFarmSub}</p>
               </div>
               
               <div className="p-6 space-y-6">
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">{t.step1}</label>
                    <MapSelector 
                      onLocationSelect={setNewFarmCoords} 
                      onBoundariesSelect={setNewFarmBoundaries}
                      onSizeCalculate={(hectares) => setNewFarmSize(hectares.toString())}
                      initialCoords={newFarmCoords || undefined}
                      t={t}
                    />
                    <div className="flex justify-between items-start mt-2">
                       {newFarmCoords && (
                        <p className="text-xs text-green-600 flex items-center gap-1">
                          <MapIcon size={12} /> {t.center}: {newFarmCoords.lat.toFixed(5)}, {newFarmCoords.lng.toFixed(5)}
                        </p>
                      )}
                      {newFarmBoundaries.length > 2 && (
                         <p className="text-xs text-green-700 font-medium">
                            {newFarmBoundaries.length} {t.points}
                         </p>
                      )}
                    </div>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t.step2Name}</label>
                      <input 
                        type="text" 
                        className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition"
                        placeholder="e.g. South Corn Field"
                        value={newFarmName}
                        onChange={(e) => setNewFarmName(e.target.value)}
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t.step2Crop}</label>
                      <select 
                        className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition bg-white"
                        value={newFarmCrop}
                        onChange={(e) => setNewFarmCrop(e.target.value)}
                      >
                        <option value="">{t.selectCrop}</option>
                        {Object.entries(t.crops).map(([key, value]) => (
                          <option key={key} value={key}>{value}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t.step2Size}</label>
                      <input 
                        type="number" 
                        className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition"
                        placeholder="10"
                        value={newFarmSize}
                        onChange={(e) => setNewFarmSize(e.target.value)}
                      />
                    </div>
                 </div>
               </div>

               <div className="p-6 bg-gray-50 flex justify-end gap-3">
                 <button 
                   onClick={() => setView(AppView.DASHBOARD)}
                   className="px-5 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium transition"
                 >
                   {t.cancel}
                 </button>
                 <button 
                   onClick={handleAddFarm}
                   disabled={!newFarmName || !newFarmCrop || !newFarmCoords}
                   className={`px-6 py-2 rounded-lg font-medium text-white transition shadow-sm ${
                     (!newFarmName || !newFarmCrop || !newFarmCoords) 
                       ? 'bg-gray-400 cursor-not-allowed' 
                       : 'bg-green-600 hover:bg-green-700 transform hover:scale-105'
                   }`}
                 >
                   {t.save}
                 </button>
               </div>
             </div>
          </div>
        )}

        {/* VIEW: DETAILS & ANALYSIS */}
        {view === AppView.FARM_DETAIL && selectedFarm && (
          <AnalysisView 
            farm={selectedFarm} 
            onBack={() => setView(AppView.DASHBOARD)} 
            lang={lang}
            t={t}
          />
        )}
      </main>
    </div>
  );
}