'use client'

import { TrialBalanceItem, Segment } from '../lib/types'

function fmt(n: number): string {
  return n.toLocaleString('ja-JP')
}

interface Props {
  segments: Segment[]
  items: TrialBalanceItem[]
  onSegmentsChange: (segments: Segment[]) => void
  onItemSegmentChange: (itemId: string, segmentId: string | undefined) => void
}

export default function SegmentEditor({ segments, items, onSegmentsChange, onItemSegmentChange }: Props) {
  const revenueItems = items.filter((i) => i.category === 'revenue')
  const totalRevenue = revenueItems.reduce((s, i) => s + i.amount, 0)

  // 親科目でグループ化
  const revenueGroups: { label: string; items: TrialBalanceItem[]; total: number }[] = []
  const parentMap = new Map<string, TrialBalanceItem[]>()

  for (const item of revenueItems) {
    if (item.parentAccount) {
      const list = parentMap.get(item.parentAccount) || []
      list.push(item)
      parentMap.set(item.parentAccount, list)
    }
  }

  const addedParents = new Set<string>()
  for (const item of revenueItems) {
    if (item.parentAccount && !addedParents.has(item.parentAccount)) {
      addedParents.add(item.parentAccount)
      const children = parentMap.get(item.parentAccount) || []
      revenueGroups.push({
        label: item.parentAccount,
        items: children,
        total: children.reduce((s, c) => s + c.amount, 0),
      })
    } else if (!item.parentAccount) {
      revenueGroups.push({
        label: item.accountName,
        items: [item],
        total: item.amount,
      })
    }
  }

  function addSegment() {
    onSegmentsChange([
      ...segments,
      { id: crypto.randomUUID(), name: '', variableCostRatio: 0 },
    ])
  }

  function removeSegment(id: string) {
    onSegmentsChange(segments.filter((s) => s.id !== id))
  }

  function updateSegment(id: string, field: keyof Segment, value: string | number) {
    onSegmentsChange(segments.map((s) => s.id === id ? { ...s, [field]: value } : s))
  }

  // セグメントごとの売上集計
  const segmentMap = new Map(segments.map((s) => [s.id, s]))
  const segmentRevenues = new Map<string, number>()
  let assignedRevenue = 0
  let weightedSum = 0

  for (const item of revenueItems) {
    if (item.segmentId) {
      const seg = segmentMap.get(item.segmentId)
      if (seg) {
        segmentRevenues.set(item.segmentId, (segmentRevenues.get(item.segmentId) || 0) + item.amount)
        weightedSum += item.amount * seg.variableCostRatio
        assignedRevenue += item.amount
      }
    }
  }

  const weightedRatio = assignedRevenue > 0 ? weightedSum / assignedRevenue : null

  return (
    <div className="border border-border">
      <div className="bg-subtle px-6 py-5 border-b border-border">
        <div className="flex items-start justify-between">
          <div>
            <p className="font-heading text-[11px] font-bold tracking-[1.5px] uppercase text-accent">
              SEGMENT ANALYSIS
            </p>
            <p className="text-xs text-text-secondary mt-0.5">事業セグメント別の変動費率でBEPを計算</p>
          </div>
          <button
            type="button"
            onClick={addSegment}
            className="px-3 py-1.5 text-xs font-medium text-accent border border-accent rounded hover:bg-accent hover:text-white transition-all cursor-pointer shrink-0"
          >
            + セグメント追加
          </button>
        </div>
        {segments.length === 0 && (
          <div className="mt-4 bg-white border border-border rounded p-4 text-sm text-text-body leading-relaxed">
            <p>事業ごとに変動費率が異なる場合、セグメントを定義するとより正確なBEPを算出できます。</p>
            <p className="text-text-secondary text-xs mt-2">
              例: IF事業（変動費率20%）、ブランド事業（4%）、ZOZO（35%）→ 売上構成に応じた加重平均で計算
            </p>
          </div>
        )}
      </div>

      {segments.length > 0 && (
        <>
          {/* Step 1: セグメント定義 */}
          <div className="px-6 py-5 border-b border-border">
            <p className="text-[11px] font-bold tracking-[1px] uppercase text-text-secondary mb-3">
              STEP 1 — セグメントと変動費率を定義
            </p>
            <div className="space-y-2">
              {segments.map((seg) => {
                const segRev = segmentRevenues.get(seg.id) || 0
                const share = totalRevenue > 0 ? ((segRev / totalRevenue) * 100).toFixed(1) : '—'
                return (
                  <div key={seg.id} className="flex items-center gap-3 bg-subtle rounded p-3">
                    <input
                      type="text"
                      value={seg.name}
                      onChange={(e) => updateSegment(seg.id, 'name', e.target.value)}
                      placeholder="例: IF事業"
                      className="flex-1 px-3 py-2 border border-border rounded text-sm text-text-body bg-white focus:outline-none focus:ring-1 focus:ring-accent"
                    />
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[11px] text-text-secondary">変動費率</span>
                      <input
                        type="number"
                        value={seg.variableCostRatio * 100 || ''}
                        onChange={(e) => updateSegment(seg.id, 'variableCostRatio', Number(e.target.value) / 100)}
                        placeholder="0"
                        className="w-16 px-2 py-2 border border-border rounded text-sm text-right font-heading font-bold bg-white focus:outline-none focus:ring-1 focus:ring-accent"
                      />
                      <span className="text-sm font-heading font-bold">%</span>
                    </div>
                    <div className="text-[11px] text-text-secondary w-24 text-right shrink-0">
                      売上構成 {share}%
                    </div>
                    <button
                      type="button"
                      onClick={() => removeSegment(seg.id)}
                      className="text-text-secondary hover:text-red-600 transition-colors cursor-pointer shrink-0 text-lg"
                    >
                      &times;
                    </button>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Step 2: 売上科目の割当 */}
          <div className="px-6 py-5 border-b border-border">
            <p className="text-[11px] font-bold tracking-[1px] uppercase text-text-secondary mb-3">
              STEP 2 — 売上科目をセグメントに割り当て
            </p>
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left text-[11px] font-bold tracking-[0.5px] uppercase text-text-secondary pb-2">売上科目</th>
                  <th className="text-right text-[11px] font-bold tracking-[0.5px] uppercase text-text-secondary pb-2 w-36">金額</th>
                  <th className="text-right text-[11px] font-bold tracking-[0.5px] uppercase text-text-secondary pb-2 w-40">セグメント</th>
                </tr>
              </thead>
              <tbody>
                {revenueGroups.map((group) => {
                  const segIds = new Set(group.items.map((i) => i.segmentId || ''))
                  const commonSegId = segIds.size === 1 ? (group.items[0]?.segmentId || '') : ''

                  return (
                    <tr key={group.label} className="border-b border-border/50">
                      <td className="py-2.5 text-sm text-text-body">{group.label}</td>
                      <td className="py-2.5 text-right font-heading text-sm font-medium text-black">
                        &yen;{fmt(group.total)}
                      </td>
                      <td className="py-2.5 text-right">
                        <select
                          value={commonSegId}
                          onChange={(e) => {
                            const segId = e.target.value || undefined
                            for (const item of group.items) {
                              onItemSegmentChange(item.id, segId)
                            }
                          }}
                          className={`w-full px-2 py-1.5 border border-border rounded text-sm focus:outline-none focus:ring-1 focus:ring-accent ${
                            commonSegId ? 'text-text-body' : 'text-text-secondary'
                          }`}
                        >
                          <option value="">未割当</option>
                          {segments.map((s) => (
                            <option key={s.id} value={s.id}>{s.name || '(名称未設定)'}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* 結果サマリー */}
          <div className="px-6 py-4 bg-subtle">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold tracking-[1px] uppercase text-text-secondary">RESULT</p>
                <p className="text-sm text-text-body mt-0.5">加重平均変動費率</p>
              </div>
              <span className="font-heading text-2xl font-black text-accent">
                {weightedRatio !== null ? `${(weightedRatio * 100).toFixed(1)}%` : '—'}
              </span>
            </div>
            {assignedRevenue > 0 && assignedRevenue < totalRevenue && (
              <p className="text-[11px] text-text-secondary mt-2">
                未割当売上 &yen;{fmt(totalRevenue - assignedRevenue)} にはCSV実績の変動費率を適用
              </p>
            )}
            {assignedRevenue === 0 && segments.length > 0 && (
              <p className="text-[11px] text-text-secondary mt-2">
                売上科目をセグメントに割り当てると、加重平均変動費率が計算されます
              </p>
            )}
          </div>
        </>
      )}
    </div>
  )
}
