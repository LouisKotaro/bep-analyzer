'use client'

import { BepResult } from '../lib/types'

function fmt(n: number): string {
  return n.toLocaleString('ja-JP')
}

interface Props {
  result: BepResult
}

export default function ResultCards({ result }: Props) {
  const cards = [
    {
      label: 'BREAK-EVEN SALES',
      title: '損益分岐点売上高',
      value: `¥${fmt(Math.round(result.breakEvenSales))}`,
      sub: '売上がこの金額を超えると黒字',
    },
    {
      label: 'CONTRIBUTION RATIO',
      title: '限界利益率',
      value: `${(result.contributionRatio * 100).toFixed(1)}%`,
      sub: `変動費率: ${(result.variableCostRatio * 100).toFixed(1)}%`,
    },
    {
      label: 'SAFETY MARGIN',
      title: '安全余裕率',
      value: `${result.safetyMargin.toFixed(1)}%`,
      sub: result.safetyMargin > 0 ? 'BEPからの余裕あり' : 'BEP未達',
      negative: result.safetyMargin < 0,
    },
    {
      label: 'CURRENT PROFIT',
      title: '現在の利益',
      value: `¥${fmt(Math.round(result.currentProfit))}`,
      sub: result.currentProfit >= 0 ? '黒字' : '赤字',
      negative: result.currentProfit < 0,
    },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-0 border border-border">
      {cards.map((card, i) => (
        <div
          key={card.label}
          className={`bg-subtle px-6 py-6 border-l-4 border-l-accent ${
            i < cards.length - 1 ? 'lg:border-r lg:border-r-border' : ''
          }`}
        >
          <p className="font-heading text-[11px] font-bold tracking-[1.5px] uppercase text-accent">
            {card.label}
          </p>
          <p className="text-xs text-text-secondary mt-0.5 mb-3">{card.title}</p>
          <p className={`font-heading text-[28px] font-black tracking-tight ${
            card.negative ? 'text-red-600' : 'text-black'
          }`}>
            {card.value}
          </p>
          <p className="text-[11px] text-text-secondary mt-1">{card.sub}</p>
        </div>
      ))}
    </div>
  )
}
