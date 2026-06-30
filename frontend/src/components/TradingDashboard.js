import React, { useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TrendingUp, TrendingDown, Minus, Activity, Clock, RefreshCw } from "lucide-react";
import CandlestickChart from "@/components/CandlestickChart";
import SignalHistory from "@/components/SignalHistory";
import TechnicalIndicatorsPanel from "@/components/TechnicalIndicatorsPanel";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const MARKETS = [
  { value: "BTC/USD", label: "BTC/USD", name: "Bitcoin" },
  { value: "EUR/USD", label: "EUR/USD", name: "Euro" },
  { value: "XAU/USD", label: "XAU/USD", name: "Gold" },
];

const TIMEFRAMES = [
  { value: "5min", label: "5m" },
  { value: "15min", label: "15m" },
  { value: "30min", label: "30m" },
  { value: "1h", label: "1h" },
];

const TradingDashboard = () => {
  const [market, setMarket] = useState("BTC/USD");
  const [timeframe, setTimeframe] = useState("5min");
  const [marketData, setMarketData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastPrice, setLastPrice] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [countdown, setCountdown] = useState(60);
  const audioRef = useRef(null);
  const prevSignalRef = useRef(null);

  const fetchMarketData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await axios.get(`${API}/market-data`, {
        params: { symbol: market, timeframe: timeframe },
      });

      const data = response.data;
      
      // Check for price change and flash effect
      if (lastPrice !== null && data.signal.current_price !== lastPrice) {
        const priceElement = document.querySelector('[data-testid="current-price"]');
        if (priceElement) {
          if (data.signal.current_price > lastPrice) {
            priceElement.classList.add('flash-green');
          } else {
            priceElement.classList.add('flash-red');
          }
          setTimeout(() => {
            priceElement.classList.remove('flash-green', 'flash-red');
          }, 500);
        }
      }
      
      // Check for signal change and play sound
      if (prevSignalRef.current && prevSignalRef.current !== data.signal.signal && audioRef.current) {
        audioRef.current.play().catch(e => console.log('Audio play failed:', e));
      }
      
      prevSignalRef.current = data.signal.signal;
      setLastPrice(data.signal.current_price);
      setMarketData(data);
    } catch (err) {
      console.error("Error fetching market data:", err);
      setError(err.response?.data?.detail || "Failed to fetch market data");
    } finally {
      setLoading(false);
    }
  }, [market, timeframe, lastPrice]);

  useEffect(() => {
    fetchMarketData();
  }, [market, timeframe]);

  // Auto-refresh mechanism
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          fetchMarketData();
          return 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [autoRefresh, fetchMarketData]);

  const getSignalColor = (signal) => {
    switch (signal) {
      case "BUY":
        return "signal-buy";
      case "SELL":
        return "signal-sell";
      default:
        return "signal-wait";
    }
  };

  const getSignalIcon = (signal) => {
    switch (signal) {
      case "BUY":
        return <TrendingUp className="w-16 h-16" />;
      case "SELL":
        return <TrendingDown className="w-16 h-16" />;
      default:
        return <Minus className="w-16 h-16" />;
    }
  };

  const getSignalBgColor = (signal) => {
    switch (signal) {
      case "BUY":
        return "rgba(0, 255, 148, 0.1)";
      case "SELL":
        return "rgba(255, 77, 77, 0.1)";
      default:
        return "rgba(234, 179, 8, 0.1)";
    }
  };

  const getSignalBorderColor = (signal) => {
    switch (signal) {
      case "BUY":
        return "#00FF94";
      case "SELL":
        return "#FF4D4D";
      default:
        return "#EAB308";
    }
  };

  const formatLastUpdate = (timestamp) => {
    if (!timestamp) return "--";
    const date = new Date(timestamp);
    return date.toLocaleTimeString();
  };

  const selectedMarket = MARKETS.find((m) => m.value === market);

  return (
    <div className="min-h-screen p-4 md:p-6" style={{ backgroundColor: "#0B101A" }}>
      {/* Hidden audio element for notifications */}
      <audio ref={audioRef} src="data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBCqHzPLTgjMGHm7A7+OZSA0PVqzn77BdGAg+ltryxnMpBSh+yPDajzsIGGS57OihUBELTKXh8bllHAU2jdXuzn0vBSaByvHZiTYIF2m98OScTgwNU6jj8LdjHQU7k9jyzn0wBSh+yPDajzsIGGS57OihUBELTKXh8bllHAU2jdXuzn0vBSaByvHZiTYIF2m98OScTgwNU6jj8LdjHQU7k9jyzn0wBSh+yPDajzsIGGS57OihUBELTKXh8bllHAU2jdXuzn0vBSaByvHZiTYIF2m98OScTgwNU6jj8LdjHQU7k9jyzn0wBSh+yPDajzsIGGS57OihUBELTKXh8bllHAU2jdXuzn0vBSaByvHZiTYIF2m98OScTgwNU6jj8LdjHQU7k9jyzn0wBSh+yPDajzsIGGS57OihUBELTKXh8bllHAU2jdXuzn0vBSaByvHZiTYIF2m98OScTgwNU6jj8LdjHQU7k9jyzn0wBSh+yPDajzsIGGS57OihUBELTKXh8bllHAU2jdXuzn0vBSaByvHZiTYIF2m98OScTgwNU6jj8LdjHQU7k9jyzn0wBQ==" preload="auto" />

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-4xl font-black tracking-tight mb-2" style={{ fontFamily: "'Chivo', sans-serif" }}>
          Trading Signal Dashboard
        </h1>
        <p className="text-slate-400" style={{ fontFamily: "'IBM Plex Sans', sans-serif" }}>
          Real-time market analysis with technical indicators
        </p>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-4 mb-6 items-center">
        <div data-testid="market-selector">
          <label className="block text-sm text-slate-400 mb-2">Market</label>
          <Select value={market} onValueChange={setMarket}>
            <SelectTrigger className="w-[180px] bg-[#131823] border-[#1E293B]" data-testid="market-select-trigger">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-[#131823] border-[#1E293B]">
              {MARKETS.map((m) => (
                <SelectItem key={m.value} value={m.value} data-testid={`market-option-${m.value.replace('/', '-')}`}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div data-testid="timeframe-selector">
          <label className="block text-sm text-slate-400 mb-2">Timeframe</label>
          <Select value={timeframe} onValueChange={setTimeframe}>
            <SelectTrigger className="w-[120px] bg-[#131823] border-[#1E293B]" data-testid="timeframe-select-trigger">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-[#131823] border-[#1E293B]">
              {TIMEFRAMES.map((tf) => (
                <SelectItem key={tf.value} value={tf.value} data-testid={`timeframe-option-${tf.value}`}>
                  {tf.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-end gap-3">
          <button
            onClick={fetchMarketData}
            disabled={loading}
            className="px-4 py-2 bg-[#131823] border border-[#1E293B] rounded hover:border-[#3B82F6] transition-colors duration-100 disabled:opacity-50 flex items-center gap-2"
            data-testid="refresh-button"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`px-4 py-2 border rounded transition-colors duration-100 flex items-center gap-2 ${
              autoRefresh ? 'bg-[#00FF94] bg-opacity-10 border-[#00FF94] text-[#00FF94]' : 'bg-[#131823] border-[#1E293B]'
            }`}
            data-testid="auto-refresh-toggle"
          >
            <Activity className="w-4 h-4" />
            Auto-refresh {autoRefresh && `(${countdown}s)`}
          </button>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="mb-6 p-4 bg-red-500 bg-opacity-10 border border-red-500 rounded" data-testid="error-message">
          <p className="text-red-400">{error}</p>
        </div>
      )}

      {/* Main Content */}
      {marketData && (
        <div className="space-y-4 md:space-y-6">
          {/* Top Row: Signal & Price */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
            {/* Signal Display */}
            <div
              className="p-6 rounded-sm border"
              style={{
                backgroundColor: getSignalBgColor(marketData.signal.signal),
                borderColor: getSignalBorderColor(marketData.signal.signal),
              }}
              data-testid="signal-panel"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm text-slate-400 mb-1">SIGNAL</h2>
                  <div className="flex items-center gap-4">
                    <span
                      className={`text-6xl font-black ${getSignalColor(marketData.signal.signal)}`}
                      style={{ fontFamily: "'Chivo', sans-serif" }}
                      data-testid="signal-value"
                    >
                      {marketData.signal.signal}
                    </span>
                    <div className={getSignalColor(marketData.signal.signal)}>
                      {getSignalIcon(marketData.signal.signal)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="text-sm text-slate-400 mb-1">Confidence</div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full transition-all duration-500"
                        style={{
                          width: `${marketData.signal.confidence}%`,
                          backgroundColor: getSignalBorderColor(marketData.signal.signal),
                        }}
                        data-testid="confidence-bar"
                      ></div>
                    </div>
                    <span className="mono-data text-xl font-semibold" data-testid="confidence-value">
                      {marketData.signal.confidence}%
                    </span>
                  </div>
                </div>

                <div>
                  <div className="text-sm text-slate-400 mb-1">Analysis</div>
                  <p className="text-sm text-slate-300" data-testid="signal-analysis">{marketData.signal.analysis}</p>
                </div>
              </div>
            </div>

            {/* Price Display */}
            <div className="p-6 rounded-sm border bg-[#131823] border-[#1E293B]" data-testid="price-panel">
              <div className="space-y-4">
                <div>
                  <h2 className="text-sm text-slate-400 mb-2">CURRENT PRICE</h2>
                  <div className="mono-data text-5xl font-semibold" data-testid="current-price">
                    ${marketData.signal.current_price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="text-sm text-slate-400 mt-1">{selectedMarket?.name}</div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-[#1E293B]">
                  <div>
                    <div className="text-xs text-slate-400 mb-1">Timeframe</div>
                    <div className="mono-data text-lg font-medium" data-testid="timeframe-display">{timeframe}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400 mb-1 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Last Update
                    </div>
                    <div className="mono-data text-lg font-medium" data-testid="last-update">
                      {formatLastUpdate(marketData.signal.last_update)}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Technical Indicators Panel */}
          <TechnicalIndicatorsPanel indicators={marketData.signal.indicators} />

          {/* Candlestick Chart */}
          <div className="p-6 rounded-sm border bg-[#131823] border-[#1E293B]" data-testid="chart-container">
            <h2 className="text-xl font-bold mb-4" style={{ fontFamily: "'Chivo', sans-serif" }}>
              Price Chart with Indicators
            </h2>
            <CandlestickChart data={marketData.chart_data} />
          </div>

          {/* Signal History */}
          <SignalHistory market={market} />
        </div>
      )}

      {/* Loading State */}
      {loading && !marketData && (
        <div className="flex items-center justify-center h-64" data-testid="loading-spinner">
          <div className="text-center">
            <RefreshCw className="w-12 h-12 animate-spin mx-auto mb-4 text-[#3B82F6]" />
            <p className="text-slate-400">Loading market data...</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default TradingDashboard;
