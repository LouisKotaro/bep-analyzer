'use client'

import { TrialBalanceItem } from '../lib/types'

function fmt(n: number): string {
  return n.toLocaleString('ja-JP')
}

interface GroupedCost {
  parentName: string | null
  items: TrialBalanceItem[]
  total: number
}

function groupItems(items: TrialBalanceItem[]): GroupedCost[] {
  const groups: GroupedCost[] = []
  const parentMap = new Map<string, TrialBalanceItem[]>()
  const standalones: TrialBalanceItem[] = []

  for (const item of items) {
    if (item.parentAccount) {
      const list = parentMap.get(item.parentAccount) || []
      list.push(item)
      parentMap.set(item.parentAccount, list)
    } else {
      standalones.push(item)
    }
  }

  const added = new Set<string>()
  for (const item of items) {
    if (item.parentAccount && !added.has(item.parentAccount)) {
      added.add(item.parentAccount)
      const children = parentMap.get(item.parentAccount) || []
      groups.push({
        parentName: item.parentAccount,
        items: children,
        total: children.reduce((s, c) => s + c.amount, 0),
      })
    } else if (!item.parentAccount) {
      groups.push({
        parentName: null,
        items: [item],
        total: item.amount,
      })
    }
  }

  return groups.sort((a, b) => b.total - a.total)
}

interface Props {
  items: TrialBalanceItem[]
}

export default function CostBreakdown({ items }: Props) {
  const fixedItems = items.filter((i) => i.category === 'fixed')
  const variableItems = items.filter((i) => i.category === 'variable')

  const fixedGroups = groupItems(fixedItems)
  const variableGroups = groupItems(variableItems)

  const fixedTotal = fixedItems.reduce((s, i) => s + i.amount, 0)
  const variableTotal = variableItems.reduce((s, i) => s + i.amount, 0)

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* 固定費 */}
      <div className="border border-border">
        <div className="bg-subtle px-6 py-4 border-b border-border flex items-center justify-between">
          <div>
            <p className="font-heading text-[11px] font-bold tracking-[1.5px] uppercase text-accent">
              FIXED COSTS
            </p>
            <p className="text-xs text-text-secondary mt-0.5">固定費 — 売上に関わらず発生する費用</p>
          </div>
          <p className="font-heading text-lg font-black text-black">&yen;{fmt(fixedTotal)}</p>
        </div>
        <CostList groups={fixedGroups} />
      </div>

      {/* 変動費 */}
      <div className="border border-border">
        <div className="bg-subtle px-6 py-4 border-b border-border flex items-center justify-between">
          <div>
            <p className="font-heading text-[11px] font-bold tracking-[1.5px] uppercase text-accent">
              VARIABLE COSTS
            </p>
            <p className="text-xs text-text-secondary mt-0.5">変動費 — 売上に比例して変動する費用</p>
          </div>
          <p className="font-heading text-lg font-black text-black">&yen;{fmt(variableTotal)}</p>
        </div>
        <CostList groups={variableGroups} />
      </div>
    </div>
  )
}

function CostList({ groups }: { groups: GroupedCost[] }) {
  if (groups.length === 0) {
    return <p className="px-6 py-6 text-sm text-text-secondary">該当する科目がありません</p>
  }

  return (
    <div className="divide-y divide-border">
      {groups.map((group, i) => {
        if (group.parentName) {
          return (
            <div key={`g-${i}`} className="px-6 py-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-black">{group.parentName}</span>
                <span className="font-heading text-sm font-bold text-black">&yen;{fmt(group.total)}</span>
              </div>
              <div className="mt-1.5 space-y-0.5">
                {group.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between pl-4 border-l-2 border-border">
                    <span className="text-xs text-text-secondary">{item.accountName}</span>
                    <span className="font-heading text-xs text-text-secondary">&yen;{fmt(item.amount)}</span>
                  </div>
                ))}
              </div>
            </div>
          )
        }

        const item = group.items[0]
        return (
          <div key={item.id} className="px-6 py-3 flex items-center justify-between">
            <span className="text-sm text-text-body">{item.accountName}</span>
            <span className="font-heading text-sm font-bold text-black">&yen;{fmt(item.amount)}</span>
          </div>
        )
      })}
    </div>
  )
}
