'use client'

import { BepResult } from '../lib/types'

function fmt(n: number): string {
  return n.toLocaleString('ja-JP')
}

interface Props {
  result: BepResult
}

export default function CostSummary({ result }: Props) {
  const totalCost = result.totalFixedCost + result.totalVariableCost
  const fixedRatio = totalCost > 0 ? (result.totalFixedCost / totalCost) * 100 : 0
  const variableRatio = totalCost > 0 ? (result.totalVariableCost / totalCost) * 100 : 0

  const rows = [
    {
      label: '売上高',
      labelEn: 'REVENUE',
      value: result.totalRevenue,
      color: '#5D3FD3',
    },
    {
      label: '固定費合計',
      labelEn: 'FIXED COST',
      value: result.totalFixedCost,
      color: '#000000',
      ratio: fixedRatio,
    },
    {
      label: '変動費合計',
      labelEn: 'VARIABLE COST',
      value: result.totalVariableCost,
      color: '#000000',
      ratio: variableRatio,
    },
  ]

  return (
    <div className="bg-subtle border border-border h-full flex flex-col">
      <div className="px-6 pt-6 pb-4 border-b border-border">
        <p className="font-heading text-[11px] font-bold tracking-[1.5px] uppercase text-accent">
          COST STRUCTURE
        </p>
        <p className="text-xs text-text-secondary mt-0.5">費用構造</p>
      </div>
      <div className="px-6 py-5 space-y-5 flex-1">
        {rows.map((row) => (
          <div key={row.labelEn}>
            <div className="flex justify-between items-baseline">
              <span className="text-sm text-text-body">{row.label}</span>
              <span className="font-heading text-lg font-black" style={{ color: row.color }}>
                &yen;{fmt(row.value)}
              </span>
            </div>
            {row.ratio !== undefined && (
              <div className="mt-1.5 h-1 bg-border rounded-full overflow-hidden">
                <div
                  className="h-full bg-accent rounded-full transition-all"
                  style={{ width: `${row.ratio}%` }}
                />
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="px-6 py-4 border-t border-border">
        <div className="flex justify-between items-baseline">
          <span className="text-sm font-medium text-text-body">利益</span>
          <span className={`font-heading text-xl font-black ${
            result.currentProfit >= 0 ? 'text-accent' : 'text-red-600'
          }`}>
            &yen;{fmt(result.currentProfit)}
          </span>
        </div>
      </div>
    </div>
  )
}
