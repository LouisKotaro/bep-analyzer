import { TrialBalanceItem, CostCategory, Segment } from './types'
import { MfMonthlyData } from './mfImporter'

const STORAGE_KEY = 'bep-analyzer-data'
const MF_DATA_KEY = 'bep-analyzer-mfdata'
const OVERRIDES_KEY = 'bep-analyzer-overrides'
const MONTH_KEY = 'bep-analyzer-month'
const SEGMENTS_KEY = 'bep-analyzer-segments'

export function saveItems(items: TrialBalanceItem[]): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
}

export function loadItems(): TrialBalanceItem[] | null {
  if (typeof window === 'undefined') return null
  const data = localStorage.getItem(STORAGE_KEY)
  if (!data) return null
  try {
    return JSON.parse(data) as TrialBalanceItem[]
  } catch {
    return null
  }
}

// MfMonthlyData の保存（MapをJSON化）
export function saveMfData(data: MfMonthlyData, selectedMonth: string): void {
  if (typeof window === 'undefined') return
  const serialized = {
    months: data.months,
    monthlyItems: Array.from(data.monthlyItems.entries()),
    annualItems: data.annualItems,
  }
  localStorage.setItem(MF_DATA_KEY, JSON.stringify(serialized))
  localStorage.setItem(MONTH_KEY, selectedMonth)
}

export function loadMfData(): { data: MfMonthlyData; selectedMonth: string } | null {
  if (typeof window === 'undefined') return null
  const raw = localStorage.getItem(MF_DATA_KEY)
  const month = localStorage.getItem(MONTH_KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw)
    const data: MfMonthlyData = {
      months: parsed.months,
      monthlyItems: new Map(parsed.monthlyItems),
      annualItems: parsed.annualItems,
    }
    return { data, selectedMonth: month || 'annual' }
  } catch {
    return null
  }
}

export function clearMfData(): void {
  if (typeof window === 'undefined') return
  localStorage.removeItem(MF_DATA_KEY)
  localStorage.removeItem(MONTH_KEY)
  localStorage.removeItem(OVERRIDES_KEY)
  localStorage.removeItem(SEGMENTS_KEY)
}

// セグメント設定の保存
export function saveSegments(segments: Segment[]): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(SEGMENTS_KEY, JSON.stringify(segments))
}

export function loadSegments(): Segment[] {
  if (typeof window === 'undefined') return []
  const raw = localStorage.getItem(SEGMENTS_KEY)
  if (!raw) return []
  try {
    return JSON.parse(raw) as Segment[]
  } catch {
    return []
  }
}

// 分類オーバーライドの保存
export function saveOverrides(overrides: Map<string, CostCategory>): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(OVERRIDES_KEY, JSON.stringify(Array.from(overrides.entries())))
}

export function loadOverrides(): Map<string, CostCategory> {
  if (typeof window === 'undefined') return new Map()
  const raw = localStorage.getItem(OVERRIDES_KEY)
  if (!raw) return new Map()
  try {
    return new Map(JSON.parse(raw))
  } catch {
    return new Map()
  }
}
