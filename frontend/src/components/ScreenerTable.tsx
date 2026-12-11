import type { ScreenerRow } from "../types";

export type SortKey =
  | "symbol"
  | "close"
  | "changePct"
  | "rsi"
  | "macdHist"
  | "sma50"
  | "bbPosition"
  | "atrPct"
  | "volume";

export type FilterKey = "all" | "oversold" | "overbought" | "macdBullish" | "aboveSma50";

const COLUMNS: { key: SortKey; label: string; numeric: boolean }[] = [
  { key: "symbol", label: "Symbol", numeric: false },
  { key: "close", label: "Close", numeric: true },
  { key: "changePct", label: "1D %", numeric: true },
  { key: "rsi", label: "RSI(14)", numeric: true },
  { key: "macdHist", label: "MACD Hist", numeric: true },
  { key: "sma50", label: "SMA50", numeric: true },
  { key: "bbPosition", label: "BB %", numeric: true },
  { key: "atrPct", label: "ATR %", numeric: true },
  { key: "volume", label: "Volume", numeric: true },
];

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "oversold", label: "RSI < 30" },
  { key: "overbought", label: "RSI > 70" },
  { key: "macdBullish", label: "MACD bullish" },
  { key: "aboveSma50", label: "Above SMA50" },
];

function formatNumber(value: number, digits = 2): string {
  return Number.isFinite(value) ? value.toFixed(digits) : "-";
}

interface Props {
  rows: ScreenerRow[];
  sortKey: SortKey;
  sortAsc: boolean;
  onSort: (key: SortKey) => void;
  search: string;
  onSearch: (value: string) => void;
  filter: FilterKey;
  onFilter: (value: FilterKey) => void;
  selectedSymbol: string | null;
  onSelect: (symbol: string) => void;
}

export function ScreenerTable({
  rows,
  sortKey,
  sortAsc,
  onSort,
  search,
  onSearch,
  filter,
  onFilter,
  selectedSymbol,
  onSelect,
}: Props) {
  return (
    <div className="screener">
      <div className="toolbar">
        <input
          className="search"
          placeholder="Search symbol or name..."
          value={search}
          onChange={(e) => onSearch(e.target.value)}
        />
        <div className="chips">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              className={filter === f.key ? "chip active" : "chip"}
              onClick={() => onFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>
      <table>
        <thead>
          <tr>
            {COLUMNS.map((col) => (
              <th
                key={col.key}
                className={col.numeric ? "num" : ""}
                onClick={() => onSort(col.key)}
              >
                {col.label}
                {sortKey === col.key ? (sortAsc ? " ▲" : " ▼") : ""}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.symbol}
              className={row.symbol === selectedSymbol ? "selected" : ""}
              onClick={() => onSelect(row.symbol)}
            >
              <td className="symbol">{row.symbol}</td>
              <td className="num">{formatNumber(row.close)}</td>
              <td className={"num " + (row.changePct >= 0 ? "up" : "down")}>
                {Number.isFinite(row.changePct) ? `${row.changePct >= 0 ? "+" : ""}${row.changePct.toFixed(2)}%` : "-"}
              </td>
              <td className={"num " + (row.rsi < 30 ? "down" : row.rsi > 70 ? "up" : "")}>
                {formatNumber(row.rsi)}
              </td>
              <td className={"num " + (row.macdHist >= 0 ? "up" : "down")}>
                {formatNumber(row.macdHist, 3)}
              </td>
              <td className="num">{formatNumber(row.sma50)}</td>
              <td className={"num " + (Number.isFinite(row.bbPosition) ? (row.bbPosition > 1 ? "up" : row.bbPosition < 0 ? "down" : "") : "")}>
                {Number.isFinite(row.bbPosition) ? `${(row.bbPosition * 100).toFixed(0)}%` : "-"}
              </td>
              <td className="num">{formatNumber(row.atrPct)}</td>
              <td className="num">{row.volume.toLocaleString()}</td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={COLUMNS.length} className="empty">
                No stocks match the current filters.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
