import type { BillResult } from './types'

// A made-up example so people can try the app without uploading their own bill.
// The numbers are invented for illustration and are not from a real bill.
export const SAMPLE_BILL: BillResult = {
  isElectricityBill: true,
  company: 'MEPCO (sample)',
  consumerName: 'Sample Consumer',
  referenceNo: '00 00000 0000000 U',
  billMonth: 'Oct 2026',
  dueDate: '24 Oct 2026',
  tariff: 'A-1a (Residential)',
  sanctionedLoad: '3 kW',
  previousReading: 18452,
  presentReading: 18688,
  unitsConsumed: 236,
  totalPayable: 16150,
  payableAfterDueDate: 17306,
  summary:
    'You used 236 units this month and need to pay Rs 16,150 by 24 Oct. About 72% of the bill is the electricity itself; the rest is taxes and a fuel price adjustment. You are 36 units above the 200-unit mark, which usually means a higher rate.',
  charges: [
    {
      name: 'Cost of Electricity (energy charges)',
      amount: 11560,
      category: 'energy',
      explanation: 'The price of the 236 units you used, worked out from your tariff slab.',
      flag: 'none',
    },
    {
      name: 'F.P.A / Fuel Price Adjustment',
      amount: 1180,
      category: 'adjustment',
      explanation:
        'An extra charge (or sometimes a refund) when fuel for power plants cost more or less than expected in an earlier month. It is set by the regulator, not by your usage habits.',
      flag: 'check',
    },
    {
      name: 'F.C Surcharge (Financing Cost Surcharge)',
      amount: 755,
      category: 'adjustment',
      explanation: 'A per-unit surcharge the government adds to pay off the power sector\'s debt. It grows with the units you use.',
      flag: 'none',
    },
    {
      name: 'Electricity Duty',
      amount: 175,
      category: 'tax',
      explanation: 'A small provincial tax on electricity.',
      flag: 'none',
    },
    {
      name: 'G.S.T (General Sales Tax)',
      amount: 2480,
      category: 'tax',
      explanation: 'Sales tax charged on the electricity and some adjustments.',
      flag: 'none',
    },
  ],
  history: [
    { month: 'Oct 25', units: 188, bill: 11240 },
    { month: 'May 26', units: 210, bill: 14020 },
    { month: 'Jun 26', units: 290, bill: 20310 },
    { month: 'Jul 26', units: 334, bill: 23880 },
    { month: 'Aug 26', units: 318, bill: 22650 },
    { month: 'Sep 26', units: 262, bill: 18110 },
    { month: 'Oct 26', units: 236, bill: 16150 },
  ],
  alerts: [
    {
      title: 'Above 200 units',
      detail:
        'You used 236 units. Homes that stay under 200 units for six months in a row are usually "protected" and pay a much lower rate. Going over 200 even once can remove that for the next months.',
      severity: 'warning',
    },
    {
      title: 'Higher than last October',
      detail: 'Last October you used 188 units. This month is 48 units (26%) more for the same season.',
      severity: 'info',
    },
    {
      title: 'Pay before the due date',
      detail: 'After 24 Oct the bill becomes Rs 17,306, which is Rs 1,156 more because of the late payment surcharge.',
      severity: 'info',
    },
  ],
  tips: [
    'You need to cut about 37 units (≈1.2 units a day) to get under 200 next month.',
    'A 1.5-ton non-inverter AC uses about 1.5 units an hour. Setting it to 26°C and using a timer can save 30–40 units a month.',
    'Replace any old tube lights or bulbs with LED; each one saves 2–3 units a month.',
    'Unplug the water dispenser and iron when not in use; they draw power even on standby.',
  ],
  readabilityNote: null,
}
