'use client'

import { useState, useMemo } from 'react'
import { TrialBalanceItem, CostCategory } from '../lib/types'

const categoryLabels: Record<CostCategory, string> = {
  revenue: '売上高',
  fixed: '固定費',
  variable: '変動費',
}

interface GroupedAccount {
  name: string
  children: TrialBalanceItem[]
  total: number
}

interface Props {
  items: TrialBalanceItem[]
  onChange: (items: TrialBalanceItem[]) => void
}

export default function TrialBalanceForm({ items, onChange }: Props) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  const groups = useMemo(() => {
    const result: (GroupedAccount | TrialBalanceItem)[] = []
    const groupMap = new Map<string, TrialBalanceItem[]>()

    for (const item of items) {
      if (item.parentAccount) {
        const children = groupMap.get(item.parentAccount) || []
        children.push(item)
        groupMap.set(item.parentAccount, children)
      }
    }

    const addedGroups = new Set<string>()
    for (const item of items) {
      const groupName = item.parentAccount
      if (groupName && !addedGroups.has(groupName)) {
        addedGroups.add(groupName)
        const children = groupMap.get(groupName) || []
        result.push({
          name: groupName,
          children,
          total: children.reduce((s, c) => s + c.amount, 0),
        })
      } else if (!groupName) {
        result.push(item)
      }
    }
    return result
  }, [items])

  function toggleGroup(name: string) {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })
  }

  function updateItem(id: string, field: keyof TrialBalanceItem, value: string | number) {
    onChange(items.map((item) => item.id === id ? { ...item, [field]: value } : item))
  }

  function updateGroupCategory(groupName: string, category: CostCategory) {
    onChange(items.map((item) => item.parentAccount === groupName ? { ...item, category } : item))
  }

  function addRow() {
    onChange([...items, { id: crypto.randomUUID(), accountName: '', amount: 0, category: 'fixed' }])
  }

  function removeRow(id: string) {
    onChange(items.filter((item) => item.id !== id))
  }

  function fmt(n: number): string {
    return n.toLocaleString('ja-JP')
  }

  function isGroup(entry: GroupedAccount | TrialBalanceItem): entry is GroupedAccount {
    return 'children' in entry
  }

  return (
    <div className="border border-border overflow-hidden">
      <div className="px-6 py-5 border-b border-border flex items-center justify-between bg-subtle">
        <div>
          <p className="font-heading text-[11px] font-bold tracking-[1.5px] uppercase text-accent">
            TRIAL BALANCE
          </p>
          <p className="text-xs text-text-secondary mt-0.5">試算表入力</p>
        </div>
        <button
          type="button"
          onClick={addRow}
          className="px-4 py-2 text-xs font-medium text-accent border border-accent rounded hover:bg-accent hover:text-white transition-all cursor-pointer"
        >
          + 行を追加
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border text-left">
              <th className="px-6 py-3 text-[11px] font-bold tracking-[1px] uppercase text-text-secondary">勘定科目</th>
              <th className="px-6 py-3 text-[11px] font-bold tracking-[1px] uppercase text-text-secondary text-right">金額（円）</th>
              <th className="px-6 py-3 text-[11px] font-bold tracking-[1px] uppercase text-text-secondary">分類</th>
              <th className="px-6 py-3 w-12"></th>
            </tr>
          </thead>
          <tbody>
            {groups.map((entry) => {
              if (isGroup(entry)) {
                const group = entry
                const isOpen = expanded.has(group.name)
                const categories = new Set(group.children.map((c) => c.category))
                const groupCategory: CostCategory | 'mixed' =
                  categories.size === 1 ? (group.children[0]?.category || 'fixed') : 'mixed'

                return (
                  <GroupRows
                    key={`group-${group.name}`}
                    group={group}
                    isOpen={isOpen}
                    groupCategory={groupCategory}
                    onToggle={() => toggleGroup(group.name)}
                    onUpdateItem={updateItem}
                    onUpdateGroupCategory={updateGroupCategory}
                    onRemoveRow={removeRow}
                    fmt={fmt}
                  />
                )
              }

              const item = entry
              return (
                <tr key={item.id} className="border-b border-border hover:bg-subtle transition-colors">
                  <td className="px-6 py-3">
                    <input
                      type="text"
                      value={item.accountName}
                      onChange={(e) => updateItem(item.id, 'accountName', e.target.value)}
                      className="w-full px-3 py-2 border border-border rounded text-sm text-text-body focus:outline-none focus:ring-1 focus:ring-accent"
                      placeholder="勘定科目名"
                    />
                  </td>
                  <td className="px-6 py-3">
                    <input
                      type="number"
                      value={item.amount || ''}
                      onChange={(e) => updateItem(item.id, 'amount', Number(e.target.value))}
                      className="w-full px-3 py-2 border border-border rounded text-sm text-right font-heading font-medium text-text-body focus:outline-none focus:ring-1 focus:ring-accent"
                      placeholder="0"
                    />
                  </td>
                  <td className="px-6 py-3">
                    <select
                      value={item.category}
                      onChange={(e) => updateItem(item.id, 'category', e.target.value)}
                      className="w-full px-3 py-2 border border-border rounded text-sm text-text-body focus:outline-none focus:ring-1 focus:ring-accent"
                    >
                      {(Object.keys(categoryLabels) as CostCategory[]).map((cat) => (
                        <option key={cat} value={cat}>{categoryLabels[cat]}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-6 py-3">
                    <button
                      type="button"
                      onClick={() => removeRow(item.id)}
                      className="text-text-secondary hover:text-red-600 transition-colors cursor-pointer"
                      title="削除"
                    >
                      &times;
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {items.length === 0 && (
        <p className="px-6 py-10 text-center text-text-secondary text-sm">
          「+ 行を追加」ボタンで勘定科目を追加してください
        </p>
      )}
    </div>
  )
}

function GroupRows({
  group,
  isOpen,
  groupCategory,
  onToggle,
  onUpdateItem,
  onUpdateGroupCategory,
  onRemoveRow,
  fmt,
}: {
  group: GroupedAccount
  isOpen: boolean
  groupCategory: CostCategory | 'mixed'
  onToggle: () => void
  onUpdateItem: (id: string, field: keyof TrialBalanceItem, value: string | number) => void
  onUpdateGroupCategory: (groupName: string, category: CostCategory) => void
  onRemoveRow: (id: string) => void
  fmt: (n: number) => string
}) {
  return (
    <>
      <tr
        className="border-b border-border bg-subtle hover:bg-border/30 transition-colors cursor-pointer"
        onClick={onToggle}
      >
        <td className="px-6 py-3">
          <div className="flex items-center gap-2">
            <span className="text-text-secondary text-[10px] w-3">
              {isOpen ? '▼' : '▶'}
            </span>
            <span className="text-sm font-medium text-black">{group.name}</span>
            <span className="text-[10px] text-text-secondary">({group.children.length})</span>
          </div>
        </td>
        <td className="px-6 py-3 text-right">
          <span className="font-heading text-sm font-bold text-black">
            {fmt(group.total)}
          </span>
        </td>
        <td className="px-6 py-3" onClick={(e) => e.stopPropagation()}>
          <select
            value={groupCategory === 'mixed' ? '' : groupCategory}
            onChange={(e) => onUpdateGroupCategory(group.name, e.target.value as CostCategory)}
            className={`w-full px-3 py-2 border border-border rounded text-sm focus:outline-none focus:ring-1 focus:ring-accent ${
              groupCategory === 'mixed' ? 'text-accent' : 'text-text-body'
            }`}
          >
            {groupCategory === 'mixed' && (
              <option value="" disabled>混在（個別設定中）</option>
            )}
            {(Object.keys(categoryLabels) as CostCategory[]).map((cat) => (
              <option key={cat} value={cat}>{categoryLabels[cat]}（一括変更）</option>
            ))}
          </select>
        </td>
        <td className="px-6 py-3"></td>
      </tr>

      {isOpen && group.children.map((item) => (
        <tr key={item.id} className="border-b border-border/50 hover:bg-subtle/50 transition-colors">
          <td className="px-6 py-2">
            <div className="pl-5 border-l-2 border-border ml-1">
              <input
                type="text"
                value={item.accountName}
                onChange={(e) => onUpdateItem(item.id, 'accountName', e.target.value)}
                className="w-full px-3 py-1.5 border border-border rounded text-sm text-text-secondary focus:outline-none focus:ring-1 focus:ring-accent"
              />
            </div>
          </td>
          <td className="px-6 py-2">
            <input
              type="number"
              value={item.amount || ''}
              onChange={(e) => onUpdateItem(item.id, 'amount', Number(e.target.value))}
              className="w-full px-3 py-1.5 border border-border rounded text-sm text-right font-heading text-text-secondary focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </td>
          <td className="px-6 py-2">
            <select
              value={item.category}
              onChange={(e) => onUpdateItem(item.id, 'category', e.target.value)}
              className="w-full px-3 py-1.5 border border-border rounded text-sm text-text-secondary focus:outline-none focus:ring-1 focus:ring-accent"
            >
              {(Object.keys(categoryLabels) as CostCategory[]).map((cat) => (
                <option key={cat} value={cat}>{categoryLabels[cat]}</option>
              ))}
            </select>
          </td>
          <td className="px-6 py-2">
            <button
              type="button"
              onClick={() => onRemoveRow(item.id)}
              className="text-text-secondary hover:text-red-600 transition-colors cursor-pointer"
              title="削除"
            >
              &times;
            </button>
          </td>
        </tr>
      ))}
    </>
  )
}
