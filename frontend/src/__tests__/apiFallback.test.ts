import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockState = vi.hoisted(() => ({
  selectCols: '' as string,
  eqArgs: [] as [string, unknown][],
  ilikeArgs: [] as [string, string][],
  getUser: vi.fn(),
  maybeSingle: vi.fn(),
  single: vi.fn(),
  insertPayload: null as Record<string, unknown> | null,
  fromTable: '' as string,
  queryResult: { data: [] as unknown[], error: null as null | { message: string } },
}))

vi.mock('../services/supabase', () => {
  const makeBuilder = () => {
    const builder = {
      select(cols: string) {
        mockState.selectCols = cols
        return builder
      },
      eq(col: string, val: unknown) {
        mockState.eqArgs.push([col, val])
        return builder
      },
      ilike(col: string, val: string) {
        mockState.ilikeArgs.push([col, val])
        return builder
      },
      order() {
        return builder
      },
      limit() {
        return Promise.resolve(mockState.queryResult)
      },
      maybeSingle() {
        return mockState.maybeSingle()
      },
      insert(payload: Record<string, unknown>) {
        mockState.insertPayload = payload
        return {
          select() {
            return {
              single: () => mockState.single(),
            }
          },
        }
      },
      update(payload: Record<string, unknown>) {
        mockState.insertPayload = payload
        return {
          eq() {
            return {
              select() {
                return {
                  maybeSingle: () => mockState.maybeSingle(),
                }
              },
            }
          },
        }
      },
    }
    return builder
  }

  return {
    isSupabaseConfigured: true,
    supabase: {
      auth: { getUser: mockState.getUser },
      from(table: string) {
        mockState.fromTable = table
        return makeBuilder()
      },
    },
  }
})

import {
  buildLocalProduceDraft,
  checkAdminAccess,
  createProduceListing,
  fetchSuppliers,
  updateMyProfile,
} from '../services/api'

describe('Direct Supabase wiring & fallback helpers', () => {
  beforeEach(() => {
    mockState.selectCols = ''
    mockState.eqArgs = []
    mockState.ilikeArgs = []
    mockState.insertPayload = null
    mockState.fromTable = ''
    mockState.queryResult = { data: [], error: null }
    mockState.getUser.mockReset()
    mockState.maybeSingle.mockReset()
    mockState.single.mockReset()
    vi.restoreAllMocks()
  })

  it('builds localized EN/HI/MR produce drafts requiring farmer approval', () => {
    const en = buildLocalProduceDraft({
      crop_name: 'Onion',
      quantity: 20,
      unit: 'quintal',
      asking_price_inr: 1850,
      district: 'Nashik',
      state: 'Maharashtra',
      harvest_date: '2026-12-30',
      language: 'en',
    })
    expect(en.requires_farmer_approval).toBe(true)
    expect(en.draft_description).toContain('Fresh Onion from Nashik, Maharashtra')
    expect(en.draft_description).toContain('Cash on Delivery (COD) only.')
    expect(en.draft_description).toContain('2026-12-30')

    const hi = buildLocalProduceDraft({
      crop_name: 'प्याज',
      quantity: 10,
      unit: 'quintal',
      asking_price_inr: 1800,
      district: 'नाशिक',
      state: 'महाराष्ट्र',
      language: 'hi',
    })
    expect(hi.draft_description).toContain('कैश ऑन डिलीवरी (COD)')

    const mr = buildLocalProduceDraft({
      crop_name: 'कांदा',
      quantity: 10,
      unit: 'quintal',
      asking_price_inr: 1800,
      district: 'नाशिक',
      state: 'महाराष्ट्र',
      language: 'mr',
    })
    expect(mr.draft_description).toContain('कॅश ऑन डिलिव्हरी (COD)')
  })

  it('falls back to safe public supplier columns when backend returns 404', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ detail: 'Not found' }), { status: 404 }),
    )
    mockState.queryResult = {
      data: [{ id: 'sup-1', business_name: 'Kisan Agro', district: 'Pune', state: 'Maharashtra' }],
      error: null,
    }

    const res = await fetchSuppliers({ search: 'Kisan', district: 'Pune' })
    expect(res.contact_protected).toBe(true)
    expect(res.supabase_configured).toBe(true)
    expect(res.items).toHaveLength(1)
    expect(mockState.fromTable).toBe('suppliers')
    expect(mockState.selectCols).not.toContain('contact_phone')
    expect(mockState.selectCols).not.toContain('contact_email')
    expect(mockState.eqArgs).toContainEqual(['is_approved', true])
  })

  it('never passes role or is_approved in direct profile updates', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('Failed to fetch'))
    mockState.getUser.mockResolvedValueOnce({
      data: { user: { id: 'u-1', email: 'farmer@example.com' } },
      error: null,
    })
    mockState.maybeSingle.mockResolvedValueOnce({
      data: { id: 'u-1', full_name: 'Asha', role: 'farmer', preferred_language: 'en' },
      error: null,
    })

    const maliciousPayload = {
      full_name: 'Asha',
      role: 'admin',
      is_approved: true,
    } as unknown as Parameters<typeof updateMyProfile>[1]

    const updated = await updateMyProfile('tok', maliciousPayload)
    expect(updated.email).toBe('farmer@example.com')
    expect(mockState.insertPayload).toEqual({ full_name: 'Asha' })
    expect(mockState.insertPayload).not.toHaveProperty('role')
    expect(mockState.insertPayload).not.toHaveProperty('is_approved')
  })

  it('blocks produce publish without farmer_approved and blocks non-admin direct access', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ detail: 'Not found' }), { status: 404 }),
    )
    await expect(
      createProduceListing('tok', {
        crop_name: 'Wheat',
        quantity: 5,
        unit: 'quintal',
        asking_price_inr: 2400,
        state: 'MP',
        district: 'Indore',
        description: 'Clean wheat',
        ai_draft_used: false,
        farmer_approved: false,
      }),
    ).rejects.toMatchObject({ status: 400 })

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ detail: 'Not found' }), { status: 404 }),
    )
    mockState.getUser.mockResolvedValueOnce({
      data: { user: { id: 'u-2', email: 'farmer@example.com' } },
      error: null,
    })
    mockState.maybeSingle.mockResolvedValueOnce({
      data: { role: 'farmer' },
      error: null,
    })
    await expect(checkAdminAccess('tok')).rejects.toMatchObject({ status: 403 })
  })
})
