export type CostCategory = 'fixed' | 'variable' | 'revenue'

export interface TrialBalanceItem {
  id: string
  accountName: string
  amount: number
  category: CostCategory
  parentAccount?: string  // 補助科目の場合、親科目名
  segmentId?: string      // 売上科目のセグメント割当
}

export interface Segment {
  id: string
  name: string              // "IF事業", "ブランド事業" 等
  variableCostRatio: number // 0.20 = 20%
}

export interface BepResult {
  totalRevenue: number
  totalFixedCost: number
  totalVariableCost: number
  variableCostRatio: number
  contributionRatio: number
  breakEvenSales: number
  currentProfit: number
  safetyMargin: number
}
