import { TrialBalanceItem, CostCategory } from './types'

// 売上に比例しやすい勘定科目（変動費に分類）
const VARIABLE_COST_KEYWORDS = [
  '仕入高',
  '関税',
  '仕入諸掛',
  'oem',
  '海外送料',
  '国内送料',
  '広告宣伝費',
  '支払手数料',
  '業務委託費用',
  '通関手数料',
]

type Section = 'revenue' | 'cogs' | 'sga' | 'other'

function classifyAccount(
  mainAccountName: string,
  section: Section
): CostCategory {
  if (section === 'revenue') return 'revenue'
  if (section === 'cogs') return 'variable'

  // 親科目名で判定（補助科目展開時も親の分類を継承）
  const lower = mainAccountName.toLowerCase()
  for (const kw of VARIABLE_COST_KEYWORDS) {
    if (lower.includes(kw.toLowerCase())) return 'variable'
  }
  return 'fixed'
}

function parseCsvLine(line: string): string[] {
  const result: string[] = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current)
      current = ''
    } else {
      current += ch
    }
  }
  result.push(current)
  return result
}

export interface MfMonthlyData {
  months: string[]         // 月のラベル（例: ["7月", "8月", ...]）
  monthlyItems: Map<string, TrialBalanceItem[]>  // 月名 → アイテム配列
  annualItems: TrialBalanceItem[]                 // 年間合計
}

interface RawRow {
  mainAccount: string
  subAccount: string
  monthlyAmounts: number[]   // 各月の金額
  totalAmount: number
  section: Section
}

export function parseMfCloudPL(csvText: string): MfMonthlyData {
  const lines = csvText.split('\n').filter((l) => l.trim() !== '')
  if (lines.length === 0) return { months: [], monthlyItems: new Map(), annualItems: [] }

  // ヘッダー行から月名を取得
  const headerCols = parseCsvLine(lines[0])
  // headerCols: ["", "勘定科目", "補助科目", "7月", "8月", ..., "決算整理", "合計"]
  const months: string[] = []
  const monthIndices: number[] = []
  for (let c = 3; c < headerCols.length; c++) {
    const label = headerCols[c]?.trim() || ''
    if (label === '決算整理' || label === '合計') continue
    if (label.match(/^\d+月$/)) {
      months.push(label)
      monthIndices.push(c)
    }
  }

  const totalColIndex = headerCols.length - 1  // 合計列

  const SECTION_MAP: Record<string, Section> = {
    '売上高': 'revenue',
    '売上原価': 'cogs',
    '販売費及び一般管理費': 'sga',
  }
  const OTHER_SECTIONS = [
    '営業外収益', '営業外費用', '特別利益', '特別損失',
    '当期純損益', '特別利益合計', '特別損失合計',
  ]

  let section: Section = 'other'
  let currentMainAccount = ''
  const rows: RawRow[] = []

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i])
    const sectionLabel = cols[0]?.trim() || ''
    const mainAccountCol = cols[1]?.trim() || ''
    const subAccount = cols[2]?.trim() || ''

    // セクションヘッダー検出（認識できるセクション名のみ）
    if (!mainAccountCol && !subAccount && sectionLabel) {
      if (SECTION_MAP[sectionLabel]) {
        section = SECTION_MAP[sectionLabel]
        currentMainAccount = ''
        continue
      } else if (OTHER_SECTIONS.includes(sectionLabel)) {
        section = 'other'
        currentMainAccount = ''
        continue
      }
      // 認識できないラベル（合計行等）はフォールスルー
    }

    if (section === 'other') continue

    // 売上原価は合計行のみ使用（期首/期末棚卸の在庫調整を含んだ正確な原価）
    if (section === 'cogs') {
      if (sectionLabel === '売上原価合計') {
        const monthlyAmounts = monthIndices.map((idx) => {
          const val = cols[idx]?.trim() || '0'
          return parseInt(val.replace(/,/g, ''), 10) || 0
        })
        const totalStr = cols[totalColIndex]?.trim() || '0'
        const totalAmount = parseInt(totalStr.replace(/,/g, ''), 10) || 0
        rows.push({
          mainAccount: '売上原価',
          subAccount: '',
          monthlyAmounts,
          totalAmount,
          section: 'cogs',
        })
      }
      continue
    }

    // 合計行・利益行はスキップ
    if (
      sectionLabel.includes('合計') ||
      sectionLabel.includes('利益') ||
      sectionLabel.includes('損益')
    ) {
      continue
    }

    if (mainAccountCol) {
      currentMainAccount = mainAccountCol
    }
    if (!currentMainAccount) continue

    // 「補助科目なし」→「その他」にリネーム
    const displaySub = subAccount === '補助科目なし' ? 'その他' : subAccount

    // 月次金額を取得
    const monthlyAmounts = monthIndices.map((idx) => {
      const val = cols[idx]?.trim() || '0'
      return parseInt(val.replace(/,/g, ''), 10) || 0
    })

    const totalStr = cols[totalColIndex]?.trim() || '0'
    const totalAmount = parseInt(totalStr.replace(/,/g, ''), 10) || 0

    const isSubRow = !mainAccountCol && (subAccount || displaySub)

    rows.push({
      mainAccount: currentMainAccount,
      subAccount: isSubRow ? displaySub : (mainAccountCol && subAccount ? displaySub : ''),
      monthlyAmounts,
      totalAmount,
      section,
    })
  }

  // メイン科目に補助科目がある場合は補助科目だけを使う（二重計上防止）
  const mainAccountsWithSubs = new Set<string>()
  for (const row of rows) {
    if (row.subAccount) {
      mainAccountsWithSubs.add(`${row.section}:${row.mainAccount}`)
    }
  }

  // 各月のアイテムと年間合計を生成
  function buildItems(rows: RawRow[], getAmount: (row: RawRow) => number): TrialBalanceItem[] {
    const items: TrialBalanceItem[] = []
    let counter = 0

    // 補助科目がある勘定科目は、補助科目行だけを使う（メイン行は合計用に自動生成）
    for (const row of rows) {
      const key = `${row.section}:${row.mainAccount}`
      if (!row.subAccount && mainAccountsWithSubs.has(key)) continue

      const amount = getAmount(row)
      if (amount === 0) continue

      const category = classifyAccount(row.mainAccount, row.section)

      const isContraRevenue =
        row.section === 'revenue' &&
        (row.mainAccount.includes('値引') || row.mainAccount.includes('返品'))
      const finalAmount = isContraRevenue ? -Math.abs(amount) : amount

      counter++
      items.push({
        id: `mf-${counter}`,
        accountName: row.subAccount || row.mainAccount,
        amount: finalAmount,
        category,
        parentAccount: row.subAccount ? row.mainAccount : undefined,
      })
    }
    return items
  }

  const monthlyItems = new Map<string, TrialBalanceItem[]>()
  for (let m = 0; m < months.length; m++) {
    const monthIdx = m
    monthlyItems.set(months[m], buildItems(rows, (row) => row.monthlyAmounts[monthIdx]))
  }

  const annualItems = buildItems(rows, (row) => row.totalAmount)

  return { months, monthlyItems, annualItems }
}
