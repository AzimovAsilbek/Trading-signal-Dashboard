import React, { useState, useEffect } from "react";
import axios from "axios";
import { History, TrendingUp, TrendingDown, Minus } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const SignalHistory = ({ market }) => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchHistory();
  }, [market]);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/signal-history`, {
        params: { symbol: market, limit: 20 },
      });
      setHistory(response.data);
    } catch (error) {
      console.error("Error fetching signal history:", error);
    } finally {
      setLoading(false);
    }
  };

  const getSignalColor = (signal) => {
    switch (signal) {
      case "BUY":
        return "text-[#00FF94]";
      case "SELL":
        return "text-[#FF4D4D]";
      default:
        return "text-[#EAB308]";
    }
  };

  const getSignalBg = (signal) => {
    switch (signal) {
      case "BUY":
        return "bg-[#00FF94] bg-opacity-10";
      case "SELL":
        return "bg-[#FF4D4D] bg-opacity-10";
      default:
        return "bg-[#EAB308] bg-opacity-10";
    }
  };

  const getSignalIcon = (signal) => {
    switch (signal) {
      case "BUY":
        return <TrendingUp className="w-4 h-4" />;
      case "SELL":
        return <TrendingDown className="w-4 h-4" />;
      default:
        return <Minus className="w-4 h-4" />;
    }
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleString();
  };

  return (
    <div className="p-6 rounded-sm border bg-[#131823] border-[#1E293B]" data-testid="signal-history">
      <div className="flex items-center gap-2 mb-4">
        <History className="w-5 h-5 text-slate-400" />
        <h2 className="text-xl font-bold" style={{ fontFamily: "'Chivo', sans-serif" }}>
          Signal History
        </h2>
      </div>

      {loading ? (
        <div className="text-center py-8 text-slate-400" data-testid="history-loading">
          Loading history...
        </div>
      ) : history.length === 0 ? (
        <div className="text-center py-8 text-slate-400" data-testid="history-empty">
          No signal history available
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#1E293B]">
                <th className="text-left py-3 px-4 text-xs font-semibold text-slate-400">Time</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-slate-400">Market</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-slate-400">Timeframe</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-slate-400">Signal</th>
                <th className="text-right py-3 px-4 text-xs font-semibold text-slate-400">Confidence</th>
                <th className="text-right py-3 px-4 text-xs font-semibold text-slate-400">Price</th>
              </tr>
            </thead>
            <tbody>
              {history.map((item, index) => (
                <tr key={index} className="border-b border-[#1E293B] hover:bg-[#1C2433] transition-colors duration-100" data-testid={`history-row-${index}`}>
                  <td className="py-3 px-4 text-sm text-slate-300 mono-data">
                    {formatTimestamp(item.timestamp)}
                  </td>
                  <td className="py-3 px-4 text-sm text-slate-300 mono-data">{item.symbol}</td>
                  <td className="py-3 px-4 text-sm text-slate-300 mono-data">{item.timeframe}</td>
                  <td className="py-3 px-4">
                    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-semibold ${getSignalColor(item.signal)} ${getSignalBg(item.signal)}`} data-testid={`history-signal-${index}`}>
                      {getSignalIcon(item.signal)}
                      {item.signal}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right text-sm text-slate-300 mono-data" data-testid={`history-confidence-${index}`}>
                    {item.confidence.toFixed(1)}%
                  </td>
                  <td className="py-3 px-4 text-right text-sm text-slate-300 mono-data" data-testid={`history-price-${index}`}>
                    ${item.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default SignalHistory;
