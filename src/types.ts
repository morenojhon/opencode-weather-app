export type Unit = "c" | "f";

export interface City {
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
}

export interface Config {
  unit: Unit;
  defaultCity: string | null;
  cities: City[];
}

export interface Weather {
  temperature: number;
}

export interface DailyForecast {
  date: string;
  max: number;
  min: number;
}
