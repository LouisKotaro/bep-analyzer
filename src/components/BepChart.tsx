'use client'

import {
  LineChart,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
} from 'recharts'
import { BepResult, TrialBalanceItem, Segment } from '../lib/types'
import { generateChartData, calculateBep } from '../lib/calculator'

function fmtAxis(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}K`
  return String(value)
}

function fmtTooltip(value: unknown): string {
  return `¥${Number(value).toLocaleString('ja-JP')}`
}

const tooltipStyle = { border: '1px solid #EEEEEE', borderRadius: '4px', fontSize: '12px' }
const tickStyle = { fill: '#666666' }
const axisStyle = { stroke: '#EEEEEE' }

interface Props {
  result: BepResult
  months?: string[]
  monthlyItems?: Map<string, TrialBalanceItem[]>
  segments?: Segment[]
}

export default function BepChart({ result, months, monthlyItems, segments }: Props) {
  const hasMonthly = months && months.length > 0 && monthlyItems

  if (hasMonthly) {
    return <MonthlyBepChart months={months} monthlyItems={monthlyItems} segments={segments} />
  }

  return <TheoryBepChart result={result} />
}

function MonthlyBepChart({ months, monthlyItems, segments }: { months: string[]; monthlyItems: Map<string, TrialBalanceItem[]>; segments?: Segment[] }) {
  const data = months.map((month) => {
    const items = monthlyItems.get(month) || []
    const r = calculateBep(items, segments)
    return {
      month,
      revenue: r.totalRevenue,
      fixedCost: r.totalFixedCost,
      variableCost: r.totalVariableCost,
      bep: r.breakEvenSales > 0 ? Math.round(r.breakEvenSales) : 0,
      profit: r.currentProfit,
    }
  })

  const hasData = data.some((d) => d.revenue > 0)
  if (!hasData) {
    return (
      <div className="bg-subtle border border-border p-8 h-full flex items-center justify-center">
        <p className="text-text-secondary text-sm">データがありません</p>
      </div>
    )
  }

  return (
    <div className="bg-subtle border border-border p-6 h-full">
      <p className="font-heading text-[11px] font-bold tracking-[1.5px] uppercase text-accent">
        MONTHLY BREAK-EVEN
      </p>
      <p className="text-xs text-text-secondary mt-0.5 mb-6">月次損益分岐点</p>
      <ResponsiveContainer width="100%" height={340}>
        <ComposedChart data={data} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#EEEEEE" />
          <XAxis
            dataKey="month"
            fontSize={11}
            tick={tickStyle}
            axisLine={axisStyle}
            tickLine={axisStyle}
          />
          <YAxis
            tickFormatter={fmtAxis}
            fontSize={11}
            tick={tickStyle}
            axisLine={axisStyle}
            tickLine={axisStyle}
          />
          <Tooltip formatter={fmtTooltip} contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
          <Bar dataKey="variableCost" name="変動費" stackId="cost" fill="#B8A9E8" barSize={24} />
          <Bar dataKey="fixedCost" name="固定費" stackId="cost" fill="#D4D4D4" barSize={24} radius={[2, 2, 0, 0]} />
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

function TheoryBepChart({ result }: { result: BepResult }) {
  const data = generateChartData(result)

  if (result.totalRevenue === 0) {
    return (
      <div className="bg-subtle border border-border p-8 h-full flex items-center justify-center">
        <p className="text-text-secondary text-sm">
          売上高を入力するとグラフが表示されます
        </p>
      </div>
    )
  }

  return (
    <div className="bg-subtle border border-border p-6 h-full">
      <p className="font-heading text-[11px] font-bold tracking-[1.5px] uppercase text-accent">
        BREAK-EVEN CHART
      </p>
      <p className="text-xs text-text-secondary mt-0.5 mb-6">損益分岐点グラフ</p>
      <ResponsiveContainer width="100%" height={340}>
        <LineChart data={data} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#EEEEEE" />
          <XAxis
            dataKey="sales"
            tickFormatter={fmtAxis}
            fontSize={11}
            tick={tickStyle}
            axisLine={axisStyle}
            tickLine={axisStyle}
          />
          <YAxis
            tickFormatter={fmtAxis}
            fontSize={11}
            tick={tickStyle}
            axisLine={axisStyle}
            tickLine={axisStyle}
          />
          <Tooltip
            formatter={fmtTooltip}
            labelFormatter={(v) => `売上高: ¥${Number(v).toLocaleString('ja-JP')}`}
            contentStyle={tooltipStyle}
          />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
          <Line type="monotone" dataKey="revenue" name="売上高" stroke="#5D3FD3" strokeWidth={2.5} dot={false} />
          <Line type="monotone" dataKey="totalCost" name="総費用" stroke="#000000" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="fixedCost" name="固定費" stroke="#AAAAAA" strokeWidth={1} strokeDasharray="5 5" dot={false} />
          {result.breakEvenSales > 0 && (
            <ReferenceLine
              x={Math.round(result.breakEvenSales)}
              stroke="#5D3FD3"
              strokeDasharray="4 4"
              label={{ value: 'BEP', position: 'top', fill: '#5D3FD3', fontSize: 11, fontWeight: 700 }}
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
