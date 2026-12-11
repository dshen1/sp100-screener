import { useEffect, useRef } from "react";
import {
  createChart,
  CandlestickSeries,
  ColorType,
  HistogramSeries,
  LineSeries,
  LineStyle,
  type LogicalRange,
} from "lightweight-charts";
import type { Bars } from "../types";
import { computeSeries } from "../indicators";

const PERIODS = ["3mo", "6mo", "1y", "2y"];

const CHART_OPTIONS = {
  layout: {
    background: { type: ColorType.Solid, color: "#131722" },
    textColor: "#d1d4dc",
  },
  grid: {
    vertLines: { color: "#1e2330" },
    horzLines: { color: "#1e2330" },
  },
  rightPriceScale: { borderColor: "#2b2f3a" },
  timeScale: { borderColor: "#2b2f3a", timeVisible: true, secondsVisible: false },
  width: 0,
  height: 0,
};

interface Props {
  symbol: string;
  name: string;
  bars: Bars;
  period: string;
  onPeriodChange: (period: string) => void;
}

function toLineData(dates: string[], values: number[]) {
  const data = [];
  for (let i = 0; i < dates.length; i++) {
    if (Number.isFinite(values[i])) {
      data.push({ time: dates[i], value: values[i] });
    }
  }
  return data;
}

export function StockDetail({ symbol, name, bars, period, onPeriodChange }: Props) {
  const priceRef = useRef<HTMLDivElement>(null);
  const rsiRef = useRef<HTMLDivElement>(null);
  const macdRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!priceRef.current || !rsiRef.current || !macdRef.current) return;

    const series = computeSeries(bars);
    const dates = bars.dates;

    const candles = dates.map((d, i) => ({
      time: d,
      open: bars.openings[i],
      high: bars.highs[i],
      low: bars.lows[i],
      close: bars.closings[i],
    }));

    const priceChart = createChart(priceRef.current, {
      ...CHART_OPTIONS,
      height: 320,
    });
    const candleSeries = priceChart.addSeries(CandlestickSeries, {
      upColor: "#26a69a",
      downColor: "#ef5350",
      wickUpColor: "#26a69a",
      wickDownColor: "#ef5350",
      borderVisible: false,
    });
    candleSeries.setData(candles);

    const sma20 = priceChart.addSeries(LineSeries, {
      color: "#2962ff",
      lineWidth: 1,
      title: "SMA20",
    });
    sma20.setData(toLineData(dates, series.sma20));
    const sma50 = priceChart.addSeries(LineSeries, {
      color: "#ff9800",
      lineWidth: 1,
      title: "SMA50",
    });
    sma50.setData(toLineData(dates, series.sma50));
    const bbUpper = priceChart.addSeries(LineSeries, {
      color: "#787b86",
      lineWidth: 1,
      lineStyle: LineStyle.Dashed,
      title: "BB upper",
    });
    bbUpper.setData(toLineData(dates, series.bbUpper));
    const bbLower = priceChart.addSeries(LineSeries, {
      color: "#787b86",
      lineWidth: 1,
      lineStyle: LineStyle.Dashed,
      title: "BB lower",
    });
    bbLower.setData(toLineData(dates, series.bbLower));

    const rsiChart = createChart(rsiRef.current, {
      ...CHART_OPTIONS,
      height: 140,
      timeScale: { ...CHART_OPTIONS.timeScale, visible: false },
    });
    const rsiSeries = rsiChart.addSeries(LineSeries, {
      color: "#ab47bc",
      lineWidth: 2,
      title: "RSI(14)",
    });
    rsiSeries.setData(toLineData(dates, series.rsi));
    rsiSeries.createPriceLine({
      price: 70,
      color: "#ef5350",
      lineWidth: 1,
      lineStyle: LineStyle.Dashed,
      axisLabelVisible: true,
      title: "",
    });
    rsiSeries.createPriceLine({
      price: 30,
      color: "#26a69a",
      lineWidth: 1,
      lineStyle: LineStyle.Dashed,
      axisLabelVisible: true,
      title: "",
    });
    rsiChart.priceScale("right").applyOptions({ scaleMargins: { top: 0.1, bottom: 0.1 } });

    const macdChart = createChart(macdRef.current, {
      ...CHART_OPTIONS,
      height: 140,
      timeScale: { ...CHART_OPTIONS.timeScale, visible: false },
    });
    const histData = dates
      .map((d, i) => ({
        time: d,
        value: series.macdLine[i] - series.macdSignal[i],
        color: series.macdLine[i] >= series.macdSignal[i] ? "#26a69a" : "#ef5350",
      }))
      .filter((d) => Number.isFinite(d.value));
    const histSeries = macdChart.addSeries(HistogramSeries, {
      priceFormat: { type: "price", precision: 3, minMove: 0.001 },
    });
    histSeries.setData(histData);
    const macdLine = macdChart.addSeries(LineSeries, {
      color: "#2962ff",
      lineWidth: 1,
      title: "MACD",
    });
    macdLine.setData(toLineData(dates, series.macdLine));
    const signalLine = macdChart.addSeries(LineSeries, {
      color: "#ff9800",
      lineWidth: 1,
      title: "Signal",
    });
    signalLine.setData(toLineData(dates, series.macdSignal));

    const syncRange = (range: LogicalRange | null) => {
      if (!range) return;
      rsiChart.timeScale().setVisibleLogicalRange(range);
      macdChart.timeScale().setVisibleLogicalRange(range);
    };
    priceChart.timeScale().subscribeVisibleLogicalRangeChange(syncRange);

    const resize = () => {
      const width = priceRef.current?.clientWidth ?? 0;
      priceChart.applyOptions({ width });
      rsiChart.applyOptions({ width });
      macdChart.applyOptions({ width });
    };
    const observer = new ResizeObserver(resize);
    observer.observe(priceRef.current);
    resize();

    return () => {
      observer.disconnect();
      priceChart.remove();
      rsiChart.remove();
      macdChart.remove();
    };
  }, [bars]);

  return (
    <div className="detail">
      <div className="detail-header">
        <h2>
          {symbol} <span className="muted">{name}</span>
        </h2>
        <div className="chips">
          {PERIODS.map((p) => (
            <button
              key={p}
              className={period === p ? "chip active" : "chip"}
              onClick={() => onPeriodChange(p)}
            >
              {p}
            </button>
          ))}
        </div>
      </div>
      <div ref={priceRef} className="chart" />
      <h3 className="panel-title">RSI (14)</h3>
      <div ref={rsiRef} className="chart" />
      <h3 className="panel-title">MACD (12, 26, 9)</h3>
      <div ref={macdRef} className="chart" />
    </div>
  );
}
