'use client'

import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { TrialBalanceItem } from '../lib/types'
import { calculateBep } from '../lib/calculator'

function fmtAxis(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}K`
  return String(value)
}

interface Props {
  months: string[]
  monthlyItems: Map<string, TrialBalanceItem[]>
}

export default function MonthlyTrendChart({ months, monthlyItems }: Props) {
  const data = months.map((month) => {
    const items = monthlyItems.get(month) || []
    const result = calculateBep(items)
    return {
      month,
      revenue: result.totalRevenue,
      fixedCost: result.totalFixedCost,
      variableCost: result.totalVariableCost,
      bep: result.breakEvenSales > 0 ? Math.round(result.breakEvenSales) : 0,
      profit: result.currentProfit,
    }
  })

  const hasData = data.some((d) => d.revenue > 0)
  if (!hasData) return null

  return (
    <div className="bg-subtle border border-border p-6">
      <p className="font-heading text-[11px] font-bold tracking-[1.5px] uppercase text-accent">
        MONTHLY TREND
      </p>
      <p className="text-xs text-text-secondary mt-0.5 mb-6">月次推移</p>
      <ResponsiveContainer width="100%" height={380}>
        <ComposedChart data={data} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#EEEEEE" />
          <XAxis
            dataKey="month"
            fontSize={11}
            tick={{ fill: '#666666' }}
            axisLine={{ stroke: '#EEEEEE' }}
            tickLine={{ stroke: '#EEEEEE' }}
          />
          <YAxis
            tickFormatter={fmtAxis}
            fontSize={11}
            tick={{ fill: '#666666' }}
            axisLine={{ stroke: '#EEEEEE' }}
            tickLine={{ stroke: '#EEEEEE' }}
          />
          <Tooltip
            formatter={(value: unknown) => `¥${Number(value).toLocaleString('ja-JP')}`}
            contentStyle={{ border: '1px solid #EEEEEE', borderRadius: '4px', fontSize: '12px' }}
          />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
          <Bar dataKey="variableCost" name="変動費" stackId="cost" fill="#B8A9E8" barSize={28} radius={[0, 0, 0, 0]} />
          <Bar dataKey="fixedCost" name="固定費" stackId="cost" fill="#D4D4D4" barSize={28} radius={[2, 2, 0, 0]} />
          <Line
            type="monotone"
            dataKey="revenue"
            name="売上高"
            stroke="#5D3FD3"
            strokeWidth={2.5}
            dot={{ r: 3, fill: '#5D3FD3' }}
          />
          <Line
            type="monotone"
            dataKey="bep"
            name="損益分岐点"
            stroke="#000000"
            strokeWidth={1.5}
            strokeDasharray="6 3"
            dot={{ r: 2, fill: '#000000' }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
