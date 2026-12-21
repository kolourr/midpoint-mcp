import { describe, expect, it } from 'vitest'
import { isPlausibleGradingRow, rankByExpectedNet } from '../src/tools/best-cards-to-grade.js'
import type { SeoCardRow } from '../src/lib/prices.js'

const row = (id: string, raw: number | null, psa9: number | null, psa10: number | null, trust: number | null = 1, rawTrust: number | null = 1): SeoCardRow =>
  ({ catalog_card_id: id, game: 'pokemon', source: 'scrydex', product_type: 'card', name: id, number: null, set_slug: null, set_name: null, set_year: null, player_name: null,
    raw_market: raw, psa10, psa9, psa8: null, cgc10: null, bgs10: null, sgc10: null, tag10: null, best_graded: psa10, gem_premium: raw && psa10 ? psa10 / raw : null, trust_score: trust, raw_trust_score: rawTrust,
    raw_prev30: null, psa10_prev30: null, pct_change_30d: null, captured_on: null, price_points: 5, is_priced: true }) as SeoCardRow

describe('isPlausibleGradingRow', () => {
  it('requires raw, PSA 9 and PSA 10 and drops poisoned ladders', () => {
    expect(isPlausibleGradingRow(row('charizard', 2146, 10000, 414330))).toBe(true)
    expect(isPlausibleGradingRow(row('kyogre', 148, 300, 999999))).toBe(false)
    expect(isPlausibleGradingRow(row('pikachu', 650, 300, 239371))).toBe(false)
    expect(isPlausibleGradingRow(row('no-psa9', 50, null, 4000))).toBe(false)
    expect(isPlausibleGradingRow(row('penny', 2, 20, 300))).toBe(false)
    expect(isPlausibleGradingRow(row('cousy', 496, 353800, 424560))).toBe(false)
    expect(isPlausibleGradingRow(row('lebron', 6716, 422400, 506880))).toBe(true)
  })

  it('needs a PSA 10 that the card\'s other prices back up', () => {
    // Hitmontop (Call of Legends): PSA 9 $549, PSA 10 $31,729 from one sale.
    expect(isPlausibleGradingRow(row('hitmontop', 10.02, 548.57, 31729.24, 37.82, 91.8))).toBe(false)
    // The grades agree but the raw price is far too low for them.
    expect(isPlausibleGradingRow(row('bad-raw', 49.99, 2000, 4000, 0.4, 100.11))).toBe(false)
    expect(isPlausibleGradingRow(row('at-the-line', 50, 400, 1500, 3, 3))).toBe(true)
    expect(isPlausibleGradingRow(row('unchecked', 50, 400, 1500, null, null))).toBe(false)
  })
})

describe('rankByExpectedNet', () => {
  it('ranks by money, not ratio, and drops negative expectations', () => {
    const rows = [
      row('thin', 6, 40, 3000),      // 475× premium, PSA 9 within 100× raw, EV = 1520-6-25 = 1489
      row('umbreon', 2368, 2337, 3882), // EV = 3109.5-2368-25 = 716.5
      row('charizard', 2146, 10000, 414330), // EV ≈ 210k
      row('loser', 100, 60, 130)     // EV = 95-100-25 < 0
    ]
    const ranked = rankByExpectedNet(rows, 25, 10)
    expect(ranked.map((r) => r.row.catalog_card_id)).toEqual(['charizard', 'thin', 'umbreon'])
    expect(ranked[2]?.expectedNet).toBeCloseTo(716.5)
  })
})
