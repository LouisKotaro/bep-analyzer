import { TrialBalanceItem } from '../lib/types'

let counter = 0
function id(): string {
  return `default-${++counter}`
}

export function getDefaultAccounts(): TrialBalanceItem[] {
  counter = 0
  return [
    { id: id(), accountName: '売上高', amount: 10000000, category: 'revenue' },
    { id: id(), accountName: '家賃', amount: 500000, category: 'fixed' },
    { id: id(), accountName: '人件費', amount: 2000000, category: 'fixed' },
    { id: id(), accountName: '保険料', amount: 100000, category: 'fixed' },
    { id: id(), accountName: '減価償却費', amount: 300000, category: 'fixed' },
    { id: id(), accountName: '通信費', amount: 50000, category: 'fixed' },
    { id: id(), accountName: '仕入高', amount: 4000000, category: 'variable' },
    { id: id(), accountName: '外注費', amount: 1000000, category: 'variable' },
    { id: id(), accountName: '販売手数料', amount: 500000, category: 'variable' },
    { id: id(), accountName: '運送費', amount: 300000, category: 'variable' },
  ]
}
