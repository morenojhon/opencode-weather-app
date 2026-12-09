import type { City } from "./City.ts";

export type Unit = "c" | "f";

export interface Config {
  unit: Unit;
  defaultCity: string | null;
  cities: City[];
}
