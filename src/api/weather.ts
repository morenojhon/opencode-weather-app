import type { City } from "../types/City.ts";
import type { Unit } from "../types/Config.ts";
import type { DailyForecast, Weather } from "../types/Weather.ts";
import { FORECAST_DAYS, FORECAST_ENDPOINT } from "../utils/constants.ts";
import { isRecord, requestJson } from "./client.ts";
import type { ApiOptions } from "./client.ts";

export function forecastUrl(city: City, unit: Unit): string {
  const url = forecastBaseUrl(city, unit);
  url.searchParams.set("current", "temperature_2m");
  return url.toString();
}

export function dailyForecastUrl(city: City, unit: Unit): string {
  const url = forecastBaseUrl(city, unit);
  url.searchParams.set("daily", "temperature_2m_max,temperature_2m_min");
  url.searchParams.set("forecast_days", String(FORECAST_DAYS));
  url.searchParams.set("timezone", "auto");
  return url.toString();
}

function forecastBaseUrl(city: City, unit: Unit): URL {
  const url = new URL(FORECAST_ENDPOINT);
  url.searchParams.set("latitude", String(city.latitude));
  url.searchParams.set("longitude", String(city.longitude));
  if (unit === "f") {
    url.searchParams.set("temperature_unit", "fahrenheit");
  }
  return url;
}

export async function getCurrentTemperature(
  city: City,
  unit: Unit,
  options: ApiOptions = {},
): Promise<Weather> {
  const data = await requestJson(forecastUrl(city, unit), options);
  const current = isRecord(data) ? data.current : undefined;
  const temperature = isRecord(current) ? current.temperature_2m : undefined;
  if (typeof temperature !== "number") {
    throw new Error(`La respuesta del clima para ${city.name} no incluye la temperatura.`);
  }
  return { temperature };
}

export async function getDailyForecast(
  city: City,
  unit: Unit,
  options: ApiOptions = {},
): Promise<DailyForecast[]> {
  const data = await requestJson(dailyForecastUrl(city, unit), options);
  const daily = isRecord(data) ? data.daily : undefined;
  const dates = isRecord(daily) ? daily.time : undefined;
  const maxima = isRecord(daily) ? daily.temperature_2m_max : undefined;
  const minima = isRecord(daily) ? daily.temperature_2m_min : undefined;
  if (
    !Array.isArray(dates) ||
    !Array.isArray(maxima) ||
    !Array.isArray(minima) ||
    dates.length === 0 ||
    dates.length !== maxima.length ||
    dates.length !== minima.length
  ) {
    throw new Error(`La respuesta del pronóstico para ${city.name} no incluye los datos diarios.`);
  }

  const forecast: DailyForecast[] = [];
  for (let index = 0; index < dates.length; index += 1) {
    const date = dates[index];
    const max = maxima[index];
    const min = minima[index];
    if (typeof date !== "string" || typeof max !== "number" || typeof min !== "number") {
      throw new Error(`La respuesta del pronóstico para ${city.name} no incluye los datos diarios.`);
    }
    forecast.push({ date, max, min });
  }
  return forecast;
}
