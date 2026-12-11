import type { Constituent, HistoryResponse } from "./types";

const BASE_URL = import.meta.env.VITE_API_URL ?? "/api";

export async function getConstituents(): Promise<Constituent[]> {
  const response = await fetch(`${BASE_URL}/constituents`);
  if (!response.ok) {
    throw new Error(`Failed to load constituents: ${response.status}`);
  }
  return response.json();
}

export async function getHistory(
  symbols: string[],
  period: string,
  interval = "1d",
): Promise<HistoryResponse> {
  const params = new URLSearchParams({
    symbols: symbols.join(","),
    period,
    interval,
  });
  const response = await fetch(`${BASE_URL}/history?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`Failed to load history: ${response.status}`);
  }
  return response.json();
}
