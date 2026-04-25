"use client";

import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function SavingsChart({ data }: { data: Array<{ date: string; carbonSavedKg: number }> }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data}>
        <XAxis dataKey="date" stroke="#666" tick={{ fontSize: 11 }} />
        <YAxis stroke="#666" tick={{ fontSize: 11 }} />
        <Tooltip
          contentStyle={{ background: "#111", border: "1px solid #222", color: "#f0f0f0" }}
          labelStyle={{ color: "#22c55e" }}
        />
        <Line type="monotone" dataKey="carbonSavedKg" stroke="#22c55e" strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
