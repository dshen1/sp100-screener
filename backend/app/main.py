"""FastAPI backend serving S&P 100 market data via yfinance."""

from __future__ import annotations

import threading
from datetime import datetime, timedelta
from typing import Any

import yfinance as yf
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from .constituents import get_constituents

app = FastAPI(title="SP100 Screener API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET"],
    allow_headers=["*"],
)

_HISTORY_CACHE: dict[tuple, tuple[datetime, dict[str, Any]]] = {}
_CACHE_LOCK = threading.Lock()
_HISTORY_TTL = timedelta(minutes=5)

VALID_PERIODS = {"1mo", "3mo", "6mo", "1y", "2y", "5y", "max"}
VALID_INTERVALS = {"1d", "1wk", "1mo"}


def _bars_for_frame(symbol: str, frame) -> dict[str, list]:
    frame = frame.dropna(how="all")
    return {
        "dates": [d.strftime("%Y-%m-%d") for d in frame.index],
        "openings": [round(float(v), 4) for v in frame["Open"]],
        "highs": [round(float(v), 4) for v in frame["High"]],
        "lows": [round(float(v), 4) for v in frame["Low"]],
        "closings": [round(float(v), 4) for v in frame["Close"]],
        "volumes": [int(v) for v in frame["Volume"]],
    }


def _download(symbols: list[str], period: str, interval: str) -> dict[str, Any]:
    yf_symbols = [s.replace(".", "-") for s in symbols]
    data = yf.download(
        yf_symbols,
        period=period,
        interval=interval,
        group_by="ticker",
        auto_adjust=True,
        progress=False,
        threads=True,
    )
    result: dict[str, Any] = {}
    for symbol, yf_symbol in zip(symbols, yf_symbols):
        frame = None
        if len(yf_symbols) > 1:
            try:
                frame = data[yf_symbol]
            except KeyError:
                frame = None
        else:
            frame = data
        if frame is None or frame.empty:
            result[symbol] = {"error": "no data"}
            continue
        result[symbol] = _bars_for_frame(symbol, frame)
    return result


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/constituents")
def constituents() -> list[dict[str, str]]:
    return get_constituents()


@app.get("/api/history")
def history(
    symbols: str = Query(..., description="Comma-separated ticker symbols"),
    period: str = Query("1y", description="1mo, 3mo, 6mo, 1y, 2y, 5y, max"),
    interval: str = Query("1d", description="1d, 1wk, 1mo"),
) -> dict[str, Any]:
    symbol_list = [s.strip().upper() for s in symbols.split(",") if s.strip()]
    if not symbol_list:
        raise HTTPException(status_code=400, detail="symbols parameter is empty")
    if len(symbol_list) > 120:
        raise HTTPException(status_code=400, detail="at most 120 symbols per request")
    if period not in VALID_PERIODS:
        raise HTTPException(status_code=400, detail=f"period must be one of {sorted(VALID_PERIODS)}")
    if interval not in VALID_INTERVALS:
        raise HTTPException(status_code=400, detail=f"interval must be one of {sorted(VALID_INTERVALS)}")

    key = (tuple(symbol_list), period, interval)
    now = datetime.now()
    with _CACHE_LOCK:
        cached = _HISTORY_CACHE.get(key)
        if cached is not None and now - cached[0] < _HISTORY_TTL:
            return cached[1]

    result = _download(symbol_list, period, interval)

    with _CACHE_LOCK:
        _HISTORY_CACHE[key] = (now, result)
    return result
