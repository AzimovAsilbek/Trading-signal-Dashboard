import React from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const CandlestickChart = ({ data }) => {
  if (!data || data.length === 0) {
    return (
      <div className="h-[400px] flex items-center justify-center text-slate-400">
        No chart data available
      </div>
    );
  }

  // Prepare data for recharts
  const sortedData = [...data]
    .sort((a, b) => new Date(a.time) - new Date(b.time))
    .map((d) => ({
      time: new Date(d.time).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      close: d.close,
      ema_50: d.ema_50,
      ema_200: d.ema_200,
      high: d.high,
      low: d.low,
    }));

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#131823] border border-[#1E293B] p-3 rounded">
          <p className="text-slate-300 text-sm font-semibold mb-2">{payload[0].payload.time}</p>
          {payload.map((entry, index) => (
            <p key={index} className="text-xs" style={{ color: entry.color }}>
              {entry.name}: ${entry.value?.toFixed(2)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div>
      <div style={{ height: "400px" }} data-testid="candlestick-chart">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={sortedData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
            <XAxis
              dataKey="time"
              stroke="#94A3B8"
              style={{ fontSize: "11px" }}
              interval="preserveStartEnd"
            />
            <YAxis
              stroke="#94A3B8"
              style={{ fontSize: "11px" }}
              tickFormatter={(value) => `$${value.toLocaleString()}`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend
              wrapperStyle={{ fontSize: "12px", color: "#94A3B8" }}
              iconType="line"
            />
            <Line
              type="monotone"
              dataKey="close"
              stroke="#F8FAFC"
              strokeWidth={2}
              dot={false}
              name="Close Price"
            />
            <Line
              type="monotone"
              dataKey="ema_50"
              stroke="#3B82F6"
              strokeWidth={2}
              dot={false}
              name="EMA 50"
            />
            <Line
              type="monotone"
              dataKey="ema_200"
              stroke="#EAB308"
              strokeWidth={2}
              dot={false}
              name="EMA 200"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="flex gap-6 mt-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-0.5 bg-[#3B82F6]"></div>
          <span className="text-slate-400">EMA 50</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-0.5 bg-[#EAB308]"></div>
          <span className="text-slate-400">EMA 200</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-0.5 bg-[#F8FAFC]"></div>
          <span className="text-slate-400">Close Price</span>
        </div>
      </div>
    </div>
  );
};

export default CandlestickChart;
