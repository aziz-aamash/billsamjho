export type Lang = 'en' | 'ur' | 'roman'

export type Category = 'energy' | 'adjustment' | 'tax' | 'fixed' | 'arrears' | 'credit' | 'other'

export interface Charge {
  name: string
  amount: number
  category: Category
  explanation: string
  flag: 'none' | 'check'
}

export interface HistoryRow {
  month: string
  units?: number | null
  bill?: number | null
}

export interface Alert {
  title: string
  detail: string
  severity: 'info' | 'warning' | 'critical'
}

export interface BillResult {
  isElectricityBill: boolean
  company?: string | null
  consumerName?: string | null
  referenceNo?: string | null
  billMonth?: string | null
  dueDate?: string | null
  tariff?: string | null
  sanctionedLoad?: string | null
  previousReading?: number | null
  presentReading?: number | null
  unitsConsumed?: number | null
  totalPayable?: number | null
  payableAfterDueDate?: number | null
  summary: string
  charges: Charge[]
  history: HistoryRow[]
  alerts: Alert[]
  tips: string[]
  readabilityNote?: string | null
}
