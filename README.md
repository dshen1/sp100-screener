# SP100 Screener

A screener dashboard for the S&P 100 constituents. Market data comes from
[yfinance](https://github.com/ranaroussi/yfinance) through a small FastAPI
backend; all technical indicators are computed in the browser with
[indicatorts](https://github.com/dshen1/indicatorts).

## Stack

- **Backend:** Python, FastAPI, yfinance (`backend/`)
- **Frontend:** React + TypeScript + Vite, `indicatorts` for indicators, `lightweight-charts` for charts (`frontend/`)

## Indicators

Computed per constituent with indicatorts:

- **Trend:** SMA(20), SMA(50), EMA(12)
- **Momentum:** RSI(14), MACD(12, 26, 9), Stochastic(14, 3)
- **Volatility:** Bollinger Bands(20), ATR(14)

The screener table shows close, 1-day change, RSI, MACD histogram, SMA50,
Bollinger Band position, ATR% and volume, with sorting, search and quick
filters (RSI < 30, RSI > 70, MACD bullish, above SMA50). Clicking a row opens
a detail view with a candlestick chart (SMA/Bollinger overlays) plus RSI and
MACD panels.

## Run

Backend:

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 — the Vite dev server proxies `/api` to the backend
on port 8000. To point the frontend at a deployed backend instead, set
`VITE_API_URL` at build time.

## API

- `GET /api/health` — health check
- `GET /api/constituents` — S&P 100 constituents (symbol, name, sector); read from Wikipedia with a static fallback
- `GET /api/history?symbols=AAPL,MSFT&period=1y&interval=1d` — OHLCV bars per symbol; `period` in `1mo, 3mo, 6mo, 1y, 2y, 5y, max`
