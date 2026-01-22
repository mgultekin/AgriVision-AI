export interface Coordinates {
  lat: number;
  lng: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
}

export interface Farm {
  id: string;
  userId: string;
  name: string;
  crop: string;
  location: Coordinates;
  boundaries?: Coordinates[]; // Polygon coordinates
  sizeHectares: number;
  createdAt: number;
}

export interface WeatherForecast {
  date: string;
  temp: number;
  condition: string;
  rainfall: number;
}

export interface SoilData {
  moisture: number; // 0-100%
  nitrogen: number; // Index
  ph: number;
}

export interface FarmAnalysis {
  farmId: string;
  timestamp: number;
  summary: string;
  recommendations: string[];
  weatherForecast: WeatherForecast[];
  soilEstimates: SoilData;
  satelliteInsight: string;
  alerts: string[];
}

export enum AppView {
  DASHBOARD = 'DASHBOARD',
  ADD_FARM = 'ADD_FARM',
  FARM_DETAIL = 'FARM_DETAIL'
}