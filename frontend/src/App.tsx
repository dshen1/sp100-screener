import { useEffect, useMemo, useState } from "react";
import { getConstituents, getHistory } from "./api";
import { toRow } from "./indicators";
import { ScreenerTable, type FilterKey, type SortKey } from "./components/ScreenerTable";
import { StockDetail } from "./components/StockDetail";
import type { Bars, Constituent, HistoryResponse, ScreenerRow } from "./types";

function isBars(value: HistoryResponse[string] | undefined): value is Bars {
  return value !== undefined && "closings" in value;
}

export default function App() {
  const [constituents, setConstituents] = useState<Constituent[]>([]);
  const [history, setHistory] = useState<HistoryResponse>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [sortKey, setSortKey] = useState<SortKey>("symbol");
  const [sortAsc, setSortAsc] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [period, setPeriod] = useState("1y");

  const load = async (p: string) => {
    setLoading(true);
    setError(null);
    try {
      const list = await getConstituents();
      setConstituents(list);
      const symbols = list.map((c) => c.symbol);
      const data = await getHistory(symbols, p);
      setHistory(data);
      setSelected((prev) => prev ?? symbols[0] ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(period);
  }, [period]);

  const rows = useMemo<ScreenerRow[]>(() => {
    const bySymbol = new Map(constituents.map((c) => [c.symbol, c]));
    const result: ScreenerRow[] = [];
    for (const [symbol, value] of Object.entries(history)) {
      if (!isBars(value)) continue;
      const meta = bySymbol.get(symbol);
      if (!meta) continue;
      result.push(toRow(symbol, meta.name, meta.sector, value));
    }
    return result;
  }, [constituents, history]);

  const visibleRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = rows.filter((row) => {
      if (query && !row.symbol.toLowerCase().includes(query) && !row.name.toLowerCase().includes(query)) {
        return false;
      }
      switch (filter) {
        case "oversold":
          return row.rsi < 30;
        case "overbought":
          return row.rsi > 70;
        case "macdBullish":
          return row.macdHist > 0;
        case "aboveSma50":
          return row.aboveSma50;
        default:
          return true;
      }
    });
    return [...filtered].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      const cmp = typeof av === "string" ? av.localeCompare(bv as string) : (av as number) - (bv as number);
      return sortAsc ? cmp : -cmp;
    });
  }, [rows, search, filter, sortKey, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(key === "symbol");
    }
  };

  const selectedMeta = constituents.find((c) => c.symbol === selected);
  const selectedBars = selected ? history[selected] : undefined;

  return (
    <div className="app">
      <header>
        <h1>SP100 Screener</h1>
        <button className="chip" onClick={() => load(period)} disabled={loading}>
          {loading ? "Loading..." : "Refresh"}
        </button>
      </header>
      {error && <div className="error">Error: {error}</div>}
      {loading && rows.length === 0 ? (
        <div className="loading">Loading S&amp;P 100 data...</div>
      ) : (
        <>
          <ScreenerTable
            rows={visibleRows}
            sortKey={sortKey}
            sortAsc={sortAsc}
            onSort={handleSort}
            search={search}
            onSearch={setSearch}
            filter={filter}
            onFilter={setFilter}
            selectedSymbol={selected}
            onSelect={setSelected}
          />
          {selected && selectedMeta && isBars(selectedBars) && (
            <StockDetail
              symbol={selected}
              name={selectedMeta.name}
              bars={selectedBars}
              period={period}
              onPeriodChange={setPeriod}
            />
          )}
        </>
      )}
    </div>
  );
}
