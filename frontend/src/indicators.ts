import { atr, bb, ema, macd, rsi, sma, stoch } from "indicatorts";
import type { Bars, ScreenerRow } from "./types";

export function lastValid(values: number[]): number {
  for (let i = values.length - 1; i >= 0; i--) {
    if (Number.isFinite(values[i])) {
      return values[i];
    }
  }
  return NaN;
}

export interface IndicatorSeries {
  sma20: number[];
  sma50: number[];
  ema12: number[];
  bbUpper: number[];
  bbMiddle: number[];
  bbLower: number[];
  rsi: number[];
  macdLine: number[];
  macdSignal: number[];
  stochK: number[];
  stochD: number[];
  atr: number[];
}

export function computeSeries(bars: Bars): IndicatorSeries {
  const { closings, highs, lows } = bars;
  const bands = bb(closings, { period: 20 });
  const macdResult = macd(closings, { fast: 12, slow: 26, signal: 9 });
  const stochResult = stoch(highs, lows, closings, { kPeriod: 14, dPeriod: 3 });
  return {
    sma20: sma(closings, { period: 20 }),
    sma50: sma(closings, { period: 50 }),
    ema12: ema(closings, { period: 12 }),
    bbUpper: bands.upper,
    bbMiddle: bands.middle,
    bbLower: bands.lower,
    rsi: rsi(closings, { period: 14 }),
    macdLine: macdResult.macdLine,
    macdSignal: macdResult.signalLine,
    stochK: stochResult.k,
    stochD: stochResult.d,
    atr: atr(highs, lows, closings, { period: 14 }).atrLine,
  };
}

export function toRow(
  symbol: string,
  name: string,
  sector: string,
  bars: Bars,
): ScreenerRow {
  const series = computeSeries(bars);
  const close = bars.closings[bars.closings.length - 1];
  const prevClose = bars.closings[bars.closings.length - 2];
  const rsiValue = lastValid(series.rsi);
  const macdValue = lastValid(series.macdLine);
  const signalValue = lastValid(series.macdSignal);
  const sma50 = lastValid(series.sma50);
  const upper = lastValid(series.bbUpper);
  const lower = lastValid(series.bbLower);
  const atrValue = lastValid(series.atr);
  return {
    symbol,
    name,
    sector,
    close,
    changePct: prevClose ? ((close - prevClose) / prevClose) * 100 : NaN,
    rsi: rsiValue,
    macd: macdValue,
    macdSignal: signalValue,
    macdHist: macdValue - signalValue,
    sma20: lastValid(series.sma20),
    sma50,
    aboveSma50: Number.isFinite(sma50) && close > sma50,
    bbPosition: upper > lower ? (close - lower) / (upper - lower) : NaN,
    atrPct: close ? (atrValue / close) * 100 : NaN,
    volume: bars.volumes[bars.volumes.length - 1],
  };
}
