import { TrialBalanceItem, BepResult, Segment } from './types'

export function calculateBep(items: TrialBalanceItem[], segments?: Segment[]): BepResult {
  const revenueItems = items.filter((i) => i.category === 'revenue')
  const totalRevenue = revenueItems.reduce((sum, i) => sum + i.amount, 0)

  const totalFixedCost = items
    .filter((i) => i.category === 'fixed')
    .reduce((sum, i) => sum + i.amount, 0)

  const totalVariableCost = items
    .filter((i) => i.category === 'variable')
    .reduce((sum, i) => sum + i.amount, 0)

  // セグメント別変動費率の加重平均を計算
  let variableCostRatio: number

  if (segments && segments.length > 0 && totalRevenue > 0) {
    const segmentMap = new Map(segments.map((s) => [s.id, s]))

    let weightedSum = 0
    let assignedRevenue = 0

    for (const item of revenueItems) {
      if (item.segmentId) {
        const seg = segmentMap.get(item.segmentId)
        if (seg) {
          weightedSum += item.amount * seg.variableCostRatio
          assignedRevenue += item.amount
        }
      }
    }

    // セグメント未割当の売上はCSVの変動費実績から比率を算出
    const unassignedRevenue = totalRevenue - assignedRevenue
    if (unassignedRevenue > 0 && assignedRevenue > 0) {
      // 割当済み分の加重平均 + 未割当分はCSV実績ベース
      const fallbackRatio = totalRevenue > 0 ? totalVariableCost / totalRevenue : 0
      weightedSum += unassignedRevenue * fallbackRatio
    } else if (unassignedRevenue > 0 && assignedRevenue === 0) {
      // 全部未割当 → 従来通り
      variableCostRatio = totalRevenue > 0 ? totalVariableCost / totalRevenue : 0
    }

    if (assignedRevenue > 0) {
      variableCostRatio = weightedSum / totalRevenue
    } else {
      variableCostRatio = totalRevenue > 0 ? totalVariableCost / totalRevenue : 0
    }
  } else {
    variableCostRatio = totalRevenue > 0 ? totalVariableCost / totalRevenue : 0
  }

  const contributionRatio = 1 - variableCostRatio
  const breakEvenSales =
    contributionRatio > 0 ? totalFixedCost / contributionRatio : 0
  const currentProfit = totalRevenue - totalFixedCost - totalVariableCost
  const safetyMargin =
    totalRevenue > 0
      ? ((totalRevenue - breakEvenSales) / totalRevenue) * 100
      : 0

  return {
    totalRevenue,
    totalFixedCost,
    totalVariableCost,
    variableCostRatio,
    contributionRatio,
    breakEvenSales,
    currentProfit,
    safetyMargin,
  }
}

export interface ChartDataPoint {
  sales: number
  revenue: number
  totalCost: number
  fixedCost: number
}

export function generateChartData(result: BepResult): ChartDataPoint[] {
  const maxSales = Math.max(result.totalRevenue, result.breakEvenSales) * 1.5
  const step = maxSales / 20

  const points: ChartDataPoint[] = []
  for (let sales = 0; sales <= maxSales; sales += step) {
    points.push({
      sales: Math.round(sales),
      revenue: Math.round(sales),
      totalCost: Math.round(
        result.totalFixedCost + sales * result.variableCostRatio
      ),
      fixedCost: result.totalFixedCost,
    })
  }
  return points
}
