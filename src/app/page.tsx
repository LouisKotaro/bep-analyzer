'use client'

import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { TrialBalanceItem, CostCategory, Segment } from '../lib/types'
import { calculateBep } from '../lib/calculator'
import { saveItems, loadItems, saveMfData, loadMfData, clearMfData, saveOverrides, loadOverrides, saveSegments, loadSegments } from '../lib/storage'
import { getDefaultAccounts } from '../data/defaultAccounts'
import { MfMonthlyData } from '../lib/mfImporter'
import { encodeItems, decodeItems } from '../lib/sharing'
import TrialBalanceForm from '../components/TrialBalanceForm'
import CostSummary from '../components/CostSummary'
import BepChart from '../components/BepChart'
import ResultCards from '../components/ResultCards'
import CsvImport from '../components/CsvImport'
import CostBreakdown from '../components/CostBreakdown'
import SegmentEditor from '../components/SegmentEditor'

export default function Home() {
  const [items, setItems] = useState<TrialBalanceItem[]>([])
  const [loaded, setLoaded] = useState(false)
  const [selectedMonth, setSelectedMonth] = useState<string>('annual')
  const mfDataRef = useRef<MfMonthlyData | null>(null)
  const [months, setMonths] = useState<string[]>([])
  const [shareUrl, setShareUrl] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [segments, setSegments] = useState<Segment[]>([])

  const categoryOverridesRef = useRef<Map<string, CostCategory>>(new Map())

  useEffect(() => {
    const hash = window.location.hash.slice(1)
    if (hash) {
      const decoded = decodeItems(hash)
      if (decoded && decoded.length > 0) {
        setItems(decoded)
        setLoaded(true)
        return
      }
    }

    const mfSaved = loadMfData()
    if (mfSaved) {
      const overrides = loadOverrides()
      categoryOverridesRef.current = overrides
      mfDataRef.current = mfSaved.data
      setMonths(mfSaved.data.months)
      setSelectedMonth(mfSaved.selectedMonth)

      if (mfSaved.selectedMonth === 'annual') {
        setItems(mfSaved.data.annualItems)
      } else {
        const monthItems = mfSaved.data.monthlyItems.get(mfSaved.selectedMonth)
        setItems(monthItems || mfSaved.data.annualItems)
      }
    } else {
      const savedItems = loadItems()
      setItems(savedItems ?? getDefaultAccounts())
    }

    setSegments(loadSegments())
    setLoaded(true)
  }, [])

  useEffect(() => {
    if (loaded) saveItems(items)
  }, [items, loaded])

  // セグメント情報を含めてBEP計算
  const result = useMemo(
    () => calculateBep(items, segments.length > 0 ? segments : undefined),
    [items, segments]
  )

  function applyCategoryOverrides(targetItems: TrialBalanceItem[]): TrialBalanceItem[] {
    const overrides = categoryOverridesRef.current
    if (overrides.size === 0) return targetItems
    return targetItems.map((item) => {
      const key = item.parentAccount ? `${item.parentAccount}::${item.accountName}` : item.accountName
      const override = overrides.get(key)
      if (override && item.category !== 'revenue') {
        return { ...item, category: override }
      }
      return item
    })
  }

  const handleItemsChange = useCallback((newItems: TrialBalanceItem[]) => {
    const data = mfDataRef.current
    if (data) {
      for (const newItem of newItems) {
        if (newItem.category === 'revenue') continue
        const key = newItem.parentAccount
          ? `${newItem.parentAccount}::${newItem.accountName}`
          : newItem.accountName
        const oldItem = items.find((i) => i.id === newItem.id)
        if (oldItem && oldItem.category !== newItem.category) {
          categoryOverridesRef.current.set(key, newItem.category)
        }
      }

      for (const month of data.months) {
        const monthItems = data.monthlyItems.get(month)
        if (monthItems) {
          data.monthlyItems.set(month, applyCategoryOverrides(monthItems))
        }
      }
      data.annualItems = applyCategoryOverrides(data.annualItems)

      saveMfData(data, selectedMonth)
      saveOverrides(categoryOverridesRef.current)
    }

    setItems(newItems)
    setShareUrl(null)

    setSaved(true)
    setTimeout(() => setSaved(false), 1500)
  }, [items, selectedMonth])

  function handleSegmentsChange(newSegments: Segment[]) {
    setSegments(newSegments)
    saveSegments(newSegments)
  }

  function handleItemSegmentChange(itemId: string, segmentId: string | undefined) {
    const newItems = items.map((item) =>
      item.id === itemId ? { ...item, segmentId } : item
    )
    setItems(newItems)
    saveItems(newItems)

    // 全月データにもsegmentId反映
    const data = mfDataRef.current
    if (data) {
      const changedItem = newItems.find((i) => i.id === itemId)
      if (changedItem) {
        const matchKey = changedItem.parentAccount
          ? `${changedItem.parentAccount}::${changedItem.accountName}`
          : changedItem.accountName

        for (const month of data.months) {
          const monthItems = data.monthlyItems.get(month)
          if (monthItems) {
            data.monthlyItems.set(month, monthItems.map((mi) => {
              const miKey = mi.parentAccount ? `${mi.parentAccount}::${mi.accountName}` : mi.accountName
              return miKey === matchKey ? { ...mi, segmentId } : mi
            }))
          }
        }
        data.annualItems = data.annualItems.map((mi) => {
          const miKey = mi.parentAccount ? `${mi.parentAccount}::${mi.accountName}` : mi.accountName
          return miKey === matchKey ? { ...mi, segmentId } : mi
        })
        saveMfData(data, selectedMonth)
      }
    }
  }

  function handleImport(data: MfMonthlyData) {
    categoryOverridesRef.current = new Map()
    mfDataRef.current = data
    setMonths(data.months)
    const firstMonthWithData = data.months.find((m) => {
      const monthItems = data.monthlyItems.get(m)
      if (!monthItems) return false
      return monthItems.some((item) => item.category === 'revenue' && item.amount > 0)
    })
    let month = 'annual'
    if (firstMonthWithData) {
      month = firstMonthWithData
      setSelectedMonth(month)
      const monthItems = data.monthlyItems.get(firstMonthWithData)
      if (monthItems) setItems(monthItems)
    } else {
      setSelectedMonth('annual')
      setItems(data.annualItems)
    }

    saveMfData(data, month)
    saveOverrides(categoryOverridesRef.current)

    setShareUrl(null)
  }

  function handleMonthChange(month: string) {
    const data = mfDataRef.current
    if (!data) return
    setSelectedMonth(month)
    if (month === 'annual') {
      setItems(applyCategoryOverrides(data.annualItems))
    } else {
      const monthItems = data.monthlyItems.get(month)
      if (monthItems) setItems(applyCategoryOverrides(monthItems))
    }

    saveMfData(data, month)
    setShareUrl(null)
  }

  function handleReset() {
    categoryOverridesRef.current = new Map()
    mfDataRef.current = null
    setMonths([])
    setSelectedMonth('annual')
    setItems(getDefaultAccounts())
    setSegments([])
    setShareUrl(null)
    clearMfData()
    window.history.replaceState(null, '', window.location.pathname)
  }

  function handleShare() {
    const hash = encodeItems(items)
    const url = `${window.location.origin}${window.location.pathname}#${hash}`
    navigator.clipboard.writeText(url).then(() => {
      setShareUrl(url)
      window.history.replaceState(null, '', `#${hash}`)
    })
  }

  if (!loaded) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-text-secondary text-sm">読み込み中...</p>
      </div>
    )
  }

  return (
    <main className="min-h-screen bg-white">
      <header className="border-b border-border">
        <div className="max-w-[1200px] mx-auto px-[60px] py-8 flex items-end justify-between">
          <div>
            <p className="font-heading text-[14px] font-bold tracking-[2px] uppercase text-accent">
              BEP ANALYZER
            </p>
            <h1 className="text-[32px] font-bold tracking-tight text-black mt-1">
              損益分岐点分析
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <CsvImport onImport={handleImport} />
            <button
              type="button"
              onClick={handleShare}
              className="px-5 py-2.5 text-sm font-medium text-accent border border-accent rounded hover:bg-accent hover:text-white transition-all cursor-pointer"
            >
              共有URL
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-5 py-2.5 text-sm text-text-secondary border border-border rounded hover:bg-subtle transition-all cursor-pointer"
            >
              リセット
            </button>
          </div>
        </div>
        {shareUrl && (
          <div className="max-w-[1200px] mx-auto px-[60px] pb-6">
            <div className="bg-subtle border-l-4 border-accent px-5 py-3 space-y-1.5">
              <span className="text-accent font-heading text-xs font-bold uppercase tracking-[1px]">URL COPIED</span>
              <input
                type="text"
                readOnly
                value={shareUrl}
                onFocus={(e) => e.target.select()}
                className="w-full bg-white border border-border rounded px-3 py-2 text-text-body text-xs select-all focus:outline-none focus:ring-1 focus:ring-accent"
              />
            </div>
          </div>
        )}
      </header>

      <div className="max-w-[1200px] mx-auto px-[60px] py-10 space-y-10">
        {months.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-heading text-xs font-bold tracking-[1px] uppercase text-accent mr-2">
              PERIOD
            </span>
            {['annual', ...months].map((month) => (
              <div
                key={month}
                role="button"
                tabIndex={0}
                onClick={() => handleMonthChange(month)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleMonthChange(month) }}
                className={`px-4 py-1.5 text-sm font-medium rounded cursor-pointer select-none transition-all ${
                  selectedMonth === month
                    ? 'bg-accent text-white'
                    : 'bg-subtle text-text-secondary hover:bg-border'
                }`}
              >
                {month === 'annual' ? '年間合計' : month}
              </div>
            ))}
          </div>
        )}

        <div className="bg-subtle border border-border p-6">
          <p className="font-heading text-[11px] font-bold tracking-[1.5px] uppercase text-accent">
            FORMULA
          </p>
          <p className="text-xs text-text-secondary mt-0.5 mb-4">損益分岐点とは</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-3 text-sm text-text-body">
            <div>
              <p>売上高がいくらあれば固定費+変動費をちょうど賄えるか（利益ゼロ）の金額。この売上を超えれば黒字、下回れば赤字。</p>
            </div>
            <div className="space-y-1.5">
              <p><span className="font-heading font-bold text-black">変動費率</span> = 変動費 / 売上高</p>
              <p><span className="font-heading font-bold text-black">限界利益率</span> = 1 - 変動費率</p>
              <p><span className="font-heading font-bold text-black">BEP売上高</span> = 固定費 / 限界利益率</p>
              <p><span className="font-heading font-bold text-black">安全余裕率</span> = (売上高 - BEP) / 売上高 x 100</p>
            </div>
          </div>
        </div>

        <ResultCards result={result} />

        {/* セグメント設定 */}
        <SegmentEditor
          segments={segments}
          items={items}
          onSegmentsChange={handleSegmentsChange}
          onItemSegmentChange={handleItemSegmentChange}
        />

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          <div className="lg:col-span-3">
            <BepChart
              result={result}
              months={mfDataRef.current ? months : undefined}
              monthlyItems={mfDataRef.current?.monthlyItems}
              segments={segments.length > 0 ? segments : undefined}
            />
          </div>
          <div className="lg:col-span-2">
            <CostSummary result={result} />
          </div>
        </div>

        <CostBreakdown items={items} />

        <TrialBalanceForm items={items} onChange={handleItemsChange} />
      </div>

      <div
        className={`fixed bottom-6 right-6 bg-black text-white px-5 py-3 rounded text-sm font-medium transition-all ${
          saved ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'
        }`}
      >
        分類を保存しました（全月に反映）
      </div>
    </main>
  )
}
