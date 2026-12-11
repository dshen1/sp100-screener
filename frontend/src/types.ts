export interface Constituent {
  symbol: string;
  name: string;
  sector: string;
}

export interface Bars {
  dates: string[];
  openings: number[];
  highs: number[];
  lows: number[];
  closings: number[];
  volumes: number[];
}

export type SymbolHistory = Bars | { error: string };

export type HistoryResponse = Record<string, SymbolHistory>;

export interface ScreenerRow {
  symbol: string;
  name: string;
  sector: string;
  close: number;
  changePct: number;
  rsi: number;
  macd: number;
  macdSignal: number;
  macdHist: number;
  sma20: number;
  sma50: number;
  aboveSma50: boolean;
  bbPosition: number;
  atrPct: number;
  volume: number;
}
