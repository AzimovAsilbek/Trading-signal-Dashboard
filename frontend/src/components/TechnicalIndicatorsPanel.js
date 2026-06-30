import React from "react";
import { TrendingUp, TrendingDown, BarChart3 } from "lucide-react";

const TechnicalIndicatorsPanel = ({ indicators }) => {
  const formatValue = (value, decimals = 2) => {
    if (value === null || value === undefined) return "--";
    return value.toFixed(decimals);
  };

  const getRSIColor = (rsi) => {
    if (rsi === null || rsi === undefined) return "text-slate-400";
    if (rsi < 30) return "text-[#00FF94]";
    if (rsi > 70) return "text-[#FF4D4D]";
    return "text-[#EAB308]";
  };

  const getMAACDColor = (macd, signal) => {
    if (macd === null || signal === null) return "text-slate-400";
    if (macd > signal) return "text-[#00FF94]";
    return "text-[#FF4D4D]";
  };

  const getEMAColor = (ema50, ema200) => {
    if (ema50 === null || ema200 === null) return "text-slate-400";
    if (ema50 > ema200) return "text-[#00FF94]";
    return "text-[#FF4D4D]";
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6" data-testid="indicators-panel">
      {/* RSI */}
      <div className="indicator-panel p-5 rounded-sm" data-testid="rsi-indicator">
        <div className="flex items-center gap-2 mb-3">
          <BarChart3 className="w-5 h-5 text-slate-400" />
          <h3 className="text-sm font-semibold text-slate-400">RSI (14)</h3>
        </div>
        <div className={`mono-data text-3xl font-bold ${getRSIColor(indicators.rsi)}`} data-testid="rsi-value">
          {formatValue(indicators.rsi)}
        </div>
        <div className="text-xs text-slate-500 mt-2">
          {indicators.rsi !== null && indicators.rsi !== undefined ? (
            indicators.rsi < 30 ? (
              <span className="text-[#00FF94]">● Oversold</span>
            ) : indicators.rsi > 70 ? (
              <span className="text-[#FF4D4D]">● Overbought</span>
            ) : (
              <span className="text-[#EAB308]">● Neutral</span>
            )
          ) : (
            "Calculating..."
          )}
        </div>
      </div>

      {/* MACD */}
      <div className="indicator-panel p-5 rounded-sm" data-testid="macd-indicator">
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp className="w-5 h-5 text-slate-400" />
          <h3 className="text-sm font-semibold text-slate-400">MACD</h3>
        </div>
        <div className="space-y-2">
          <div>
            <div className="text-xs text-slate-500">MACD Line</div>
            <div className={`mono-data text-xl font-bold ${getMAACDColor(indicators.macd, indicators.macd_signal)}`} data-testid="macd-value">
              {formatValue(indicators.macd, 4)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Signal Line</div>
            <div className="mono-data text-xl font-bold text-slate-300" data-testid="macd-signal-value">
              {formatValue(indicators.macd_signal, 4)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Histogram</div>
            <div className={`mono-data text-sm font-medium ${indicators.macd_histogram && indicators.macd_histogram > 0 ? 'text-[#00FF94]' : 'text-[#FF4D4D]'}`} data-testid="macd-histogram-value">
              {formatValue(indicators.macd_histogram, 4)}
            </div>
          </div>
        </div>
      </div>

      {/* EMAs */}
      <div className="indicator-panel p-5 rounded-sm" data-testid="ema-indicator">
        <div className="flex items-center gap-2 mb-3">
          <TrendingDown className="w-5 h-5 text-slate-400" />
          <h3 className="text-sm font-semibold text-slate-400">Moving Averages</h3>
        </div>
        <div className="space-y-3">
          <div>
            <div className="text-xs text-slate-500">EMA 50</div>
            <div className="mono-data text-xl font-bold text-[#3B82F6]" data-testid="ema-50-value">
              {formatValue(indicators.ema_50)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">EMA 200</div>
            <div className="mono-data text-xl font-bold text-[#EAB308]" data-testid="ema-200-value">
              {formatValue(indicators.ema_200)}
            </div>
          </div>
          <div className="text-xs text-slate-500 pt-2 border-t border-[#1E293B]">
            {indicators.ema_50 !== null && indicators.ema_200 !== null ? (
              indicators.ema_50 > indicators.ema_200 ? (
                <span className="text-[#00FF94]">● Golden Cross (Bullish)</span>
              ) : (
                <span className="text-[#FF4D4D]">● Death Cross (Bearish)</span>
              )
            ) : (
              "Calculating..."
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TechnicalIndicatorsPanel;
