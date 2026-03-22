import { readItems } from '@directus/sdk'
import { getDirectusServerClient } from '../../server/utils/directus'
import type { Situations } from '../../app/types/directus'

function toList(v: string | string[] | undefined): string[] | null {
  if (!v) return null
  const source = Array.isArray(v) ? v : [v]
  const arr = source
    .flatMap(part => part.split(','))
    .map(s => s.trim())
    .filter(Boolean)
  return arr.length ? arr : null
}

function toNumberList(v: string | string[] | undefined): number[] | null {
  const arr = toList(v)
  if (!arr) return null
  const nums = arr.map(x => Number(x)).filter(n => Number.isFinite(n))
  return nums.length ? nums : null
}

function toBool(v: string | string[] | undefined): boolean | null {
  if (v == null) return null
  const raw = Array.isArray(v) ? v[0] : v
  const s = raw.trim().toLowerCase()
  if (['1', 'true', 'yes', 'y'].includes(s)) return true
  if (['0', 'false', 'no', 'n'].includes(s)) return false
  return null
}

export default defineEventHandler(async (event) => {
  const directus = getDirectusServerClient()
  const q = getQuery(event)

  // ✅ Pagination
  // Directus: limit = -1 => "all items"
  const q1 = (v: unknown): string | undefined => {
    if (typeof v === 'string') return v
    if (Array.isArray(v)) return typeof v[0] === 'string' ? v[0] : undefined
    return undefined
  }

  const rawLimit = q1(q.limit)

  const limit
    = rawLimit === '-1'
      ? -1
      : typeof rawLimit === 'string'
        ? Math.max(1, Math.min(500, Number(rawLimit)))
        : 50

  const page
    = limit === -1
      ? 1
      : typeof q1(q.page) === 'string'
        ? Math.max(1, Number(q1(q.page)))
        : 1

  const offset = limit === -1 ? 0 : (page - 1) * limit

  const sort = q1(q.sort) || '-exploitability_cost'

  const spot = toList(q.spot as string | string[] | undefined)
  const hand = toList(q.hand as string | string[] | undefined)
  const dominant_action = toList(q.dominant_action as string | string[] | undefined)
  const stack_depth = toNumberList(q.stack_depth as string | string[] | undefined)
  const is_mixed = toBool(q.is_mixed as string | string[] | undefined)

  const filter: any = {}
  if (spot) filter.spot = { _in: spot }
  if (hand) filter.hand = { _in: hand }
  if (dominant_action) filter.dominant_action = { _in: dominant_action }
  if (stack_depth) filter.stack_depth = { _in: stack_depth }
  if (is_mixed !== null) filter.is_mixed = { _eq: is_mixed }

  const items = await directus.request(
    readItems('situations', {
      filter,
      sort: [sort],
      limit,
      offset,
      fields: [
        'id',
        'spot',
        'stack_depth',
        'position',
        'hand',
        'board',
        'available_actions',
        'solver_strategy',
        'solver_evs',
        'dominant_action',
        'is_mixed',
        'ev_gap',
        'ev_absolute',
        'range_weight',
        'exploitability_cost',
        'source_title'
      ]
    })
  )

  return items as Situations[]
})
