import { TrialBalanceItem, CostCategory } from './types'

// データを圧縮してURLハッシュに変換
// フォーマット: カテゴリ1文字 + 親有無 + 科目名 + 金額 をパイプ区切り
const CAT_MAP: Record<CostCategory, string> = { fixed: 'f', variable: 'v', revenue: 'r' }
const CAT_REVERSE: Record<string, CostCategory> = { f: 'fixed', v: 'variable', r: 'revenue' }

export function encodeItems(items: TrialBalanceItem[]): string {
  const rows = items.map((item) => {
    const cat = CAT_MAP[item.category]
    const parent = item.parentAccount || ''
    return `${cat}\t${item.accountName}\t${item.amount}\t${parent}`
  })
  const json = rows.join('\n')
  return btoa(unescape(encodeURIComponent(json)))
}

export function decodeItems(hash: string): TrialBalanceItem[] | null {
  try {
    const json = decodeURIComponent(escape(atob(hash)))
    const rows = json.split('\n')
    return rows.map((row, i) => {
      const [cat, name, amount, parent] = row.split('\t')
      return {
        id: `shared-${i + 1}`,
        accountName: name,
        amount: parseInt(amount, 10),
        category: CAT_REVERSE[cat] || 'fixed',
        parentAccount: parent || undefined,
      }
    })
  } catch {
    return null
  }
}
