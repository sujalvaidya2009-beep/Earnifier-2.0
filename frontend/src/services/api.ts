import i18n from '../i18n'
import type {
  FarmerLocation,
  LocationCreateInput,
  Profile,
  ProfileUpdateInput,
  SupportedLanguage,
} from '../types/auth'
import { isSupabaseConfigured, supabase } from './supabase'

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.DEV ? 'http://localhost:8000' : '')
).replace(/\/+$/, '')

const SAFE_PUBLIC_SUPPLIER_COLS =
  'id, business_name, description, categories, state, district, is_approved, created_at'

const FALLBACK_HTTP_STATUSES = new Set([0, 404, 405, 501])

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function shouldUseDirectSupabaseDirectly(): boolean {
  return !import.meta.env.DEV && !API_BASE_URL && isSupabaseConfigured && supabase !== null
}

function shouldFallbackToSupabase(err: unknown): boolean {
  return (
    isSupabaseConfigured &&
    supabase !== null &&
    err instanceof ApiError &&
    FALLBACK_HTTP_STATUSES.has(err.status)
  )
}

async function withSupabaseFallback<T>(
  apiCall: () => Promise<T>,
  supabaseCall: () => Promise<T>,
): Promise<T> {
  if (shouldUseDirectSupabaseDirectly()) {
    return supabaseCall()
  }
  try {
    return await apiCall()
  } catch (err) {
    if (shouldFallbackToSupabase(err)) {
      return supabaseCall()
    }
    throw err
  }
}

function requireDirectSupabaseClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new ApiError('Database connection is not configured yet.', 503)
  }
  return supabase
}

async function requireDirectUser(client: NonNullable<typeof supabase>) {
  const { data, error } = await client.auth.getUser()
  if (error || !data.user) {
    throw new ApiError('Please sign in to continue.', 401)
  }
  return data.user
}

async function requireDirectAdmin(client: NonNullable<typeof supabase>) {
  const user = await requireDirectUser(client)
  const { data: row, error } = await client
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()

  if (error || !row || (row as { role?: string }).role !== 'admin') {
    throw new ApiError('Admin access is required for this action.', 403)
  }
  return user
}

function sanitizeSearchTerm(value: string): string {
  return value.trim().replace(/[%_]/g, '')
}

export function buildLocalProduceDraft(payload: {
  crop_name: string
  quantity: number
  unit: string
  asking_price_inr: number
  district: string
  state: string
  harvest_date?: string
  language: SupportedLanguage
}): { draft_description: string; requires_farmer_approval: boolean } {
  const harvestText = payload.harvest_date ? ` Harvest date: ${payload.harvest_date}.` : ''
  let draft_description: string
  if (payload.language === 'hi') {
    draft_description =
      `${payload.district}, ${payload.state} से ताज़ा ${payload.crop_name} उपलब्ध है। ` +
      `मात्रा: ${payload.quantity} ${payload.unit}, अपेक्षित मूल्य: ₹${payload.asking_price_inr.toFixed(0)} प्रति ${payload.unit}।` +
      (payload.harvest_date ? ` कटाई तिथि: ${payload.harvest_date}।` : '') +
      ' केवल कैश ऑन डिलीवरी (COD)।'
  } else if (payload.language === 'mr') {
    draft_description =
      `${payload.district}, ${payload.state} येथील ताजे ${payload.crop_name} उपलब्ध आहे. ` +
      `प्रमाण: ${payload.quantity} ${payload.unit}, अपेक्षित किंमत: ₹${payload.asking_price_inr.toFixed(0)} प्रति ${payload.unit}.` +
      (payload.harvest_date ? ` काढणी तारीख: ${payload.harvest_date}.` : '') +
      ' फक्त कॅश ऑन डिलिव्हरी (COD).'
  } else {
    draft_description =
      `Fresh ${payload.crop_name} from ${payload.district}, ${payload.state}. ` +
      `Available quantity: ${payload.quantity} ${payload.unit} at ₹${payload.asking_price_inr.toFixed(0)} per ${payload.unit}.` +
      `${harvestText} Payment method: Cash on Delivery (COD) only.`
  }
  return { draft_description, requires_farmer_approval: true }
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  accessToken?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers)
  const isFormData = options.body instanceof FormData
  if (!headers.has('Content-Type') && options.body && !isFormData) {
    headers.set('Content-Type', 'application/json')
  }
  if (!headers.has('Accept-Language') && i18n.language) {
    headers.set('Accept-Language', i18n.language)
  }
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`)
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    })
  } catch {
    throw new ApiError(
      'Unable to reach the server. Please check your connection and make sure the backend is running.',
      0,
    )
  }

  if (response.status === 204) {
    return undefined as T
  }

  const data = (await response.json().catch(() => null)) as
    | { detail?: string }
    | null

  if (!response.ok) {
    throw new ApiError(
      data?.detail ?? `Request failed with status ${response.status}.`,
      response.status,
    )
  }

  return data as T
}

export function fetchHealth() {
  return apiRequest<{
    status: string
    app: string
    environment: string
    supabase_configured: boolean
  }>('/api/health')
}

export function fetchModelsStatus() {
  return apiRequest<
    Record<string, { ready: boolean; model_type: string; dataset_needed: string }>
  >('/api/models/status')
}

// --- Profile & Locations (direct RLS-protected Supabase fallback for Vercel) ---
export function fetchMyProfile(accessToken: string): Promise<Profile> {
  return withSupabaseFallback(
    () => apiRequest<Profile>('/api/me', { method: 'GET' }, accessToken),
    async () => {
      const client = requireDirectSupabaseClient()
      const user = await requireDirectUser(client)
      const { data: row, error } = await client
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle()

      if (error) throw new ApiError(error.message, 502)
      if (!row) throw new ApiError('Profile not found yet.', 404)
      return { ...(row as Profile), email: user.email ?? null }
    },
  )
}

export function updateMyProfile(accessToken: string, payload: ProfileUpdateInput): Promise<Profile> {
  return withSupabaseFallback(
    () =>
      apiRequest<Profile>(
        '/api/me',
        { method: 'PATCH', body: JSON.stringify(payload) },
        accessToken,
      ),
    async () => {
      const client = requireDirectSupabaseClient()
      const user = await requireDirectUser(client)
      // Strict allowlist: never send role, is_approved, or id from the client
      const updates: Record<string, string | null> = {}
      if (payload.full_name !== undefined) updates.full_name = payload.full_name
      if (payload.phone !== undefined) updates.phone = payload.phone
      if (payload.preferred_language !== undefined) {
        updates.preferred_language = payload.preferred_language
      }
      if (payload.state !== undefined) updates.state = payload.state
      if (payload.district !== undefined) updates.district = payload.district
      if (payload.village !== undefined) updates.village = payload.village

      if (Object.keys(updates).length === 0) {
        throw new ApiError('No profile fields were provided to update.', 400)
      }

      const { data: row, error } = await client
        .from('profiles')
        .update(updates)
        .eq('id', user.id)
        .select('*')
        .maybeSingle()

      if (error) throw new ApiError(error.message, 400)
      if (!row) throw new ApiError('Profile not found.', 404)
      return { ...(row as Profile), email: user.email ?? null }
    },
  )
}

export function fetchMyLocations(accessToken: string): Promise<FarmerLocation[]> {
  return withSupabaseFallback(
    () => apiRequest<FarmerLocation[]>('/api/me/locations', { method: 'GET' }, accessToken),
    async () => {
      const client = requireDirectSupabaseClient()
      const user = await requireDirectUser(client)
      const { data, error } = await client
        .from('farmer_locations')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (error) throw new ApiError(error.message, 502)
      return (data ?? []) as FarmerLocation[]
    },
  )
}

export function createMyLocation(
  accessToken: string,
  payload: LocationCreateInput,
): Promise<FarmerLocation> {
  return withSupabaseFallback(
    () =>
      apiRequest<FarmerLocation>(
        '/api/me/locations',
        { method: 'POST', body: JSON.stringify(payload) },
        accessToken,
      ),
    async () => {
      const client = requireDirectSupabaseClient()
      const user = await requireDirectUser(client)
      const { data, error } = await client
        .from('farmer_locations')
        .insert({
          user_id: user.id,
          label: payload.label,
          state: payload.state,
          district: payload.district,
          village: payload.village ?? null,
          pincode: payload.pincode ?? null,
          is_primary: Boolean(payload.is_primary),
        })
        .select('*')
        .single()

      if (error) throw new ApiError(error.message, 400)
      return data as FarmerLocation
    },
  )
}

export function deleteMyLocation(accessToken: string, locationId: string): Promise<void> {
  return withSupabaseFallback(
    () =>
      apiRequest<void>(
        `/api/me/locations/${encodeURIComponent(locationId)}`,
        { method: 'DELETE' },
        accessToken,
      ),
    async () => {
      const client = requireDirectSupabaseClient()
      const user = await requireDirectUser(client)
      const { data, error } = await client
        .from('farmer_locations')
        .delete()
        .eq('id', locationId)
        .eq('user_id', user.id)
        .select('id')

      if (error) throw new ApiError(error.message, 400)
      if (!data || data.length === 0) {
        throw new ApiError('Location not found or not owned by you.', 404)
      }
    },
  )
}

// --- AI Tools ---
export interface CropPredictPayload {
  N: number
  P: number
  K: number
  temperature: number
  humidity: number
  ph: number
  rainfall: number
}

export interface CropPredictResponse {
  model_version: string
  top_crops: { crop: string; score: number; explanation: string }[]
  disclaimer: string
  saved: boolean
  prediction_id: string | null
}

export function predictCrop(accessToken: string, payload: CropPredictPayload) {
  return apiRequest<CropPredictResponse>(
    '/api/crop/predict',
    { method: 'POST', body: JSON.stringify(payload) },
    accessToken,
  )
}

export function fetchCropPredictions(accessToken: string): Promise<Record<string, unknown>[]> {
  return withSupabaseFallback(
    () => apiRequest<Record<string, unknown>[]>('/api/crop/predictions', {}, accessToken),
    async () => {
      const client = requireDirectSupabaseClient()
      const user = await requireDirectUser(client)
      const { data, error } = await client
        .from('crop_predictions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50)

      if (error) throw new ApiError(error.message, 502)
      return (data ?? []) as Record<string, unknown>[]
    },
  )
}

export interface DiseaseScanResponse {
  status: string
  predicted_label: string | null
  confidence: number | null
  sharpness_score: number
  plant_color_ratio: number
  message: string
  rejection_warning: string
  saved: boolean
}

export function scanDiseaseLeaf(accessToken: string, file: File) {
  const form = new FormData()
  form.append('file', file)
  return apiRequest<DiseaseScanResponse>(
    '/api/disease/scan',
    { method: 'POST', body: form },
    accessToken,
  )
}

export function fetchDiseaseScans(accessToken: string): Promise<Record<string, unknown>[]> {
  return withSupabaseFallback(
    () => apiRequest<Record<string, unknown>[]>('/api/disease/scans', {}, accessToken),
    async () => {
      const client = requireDirectSupabaseClient()
      const user = await requireDirectUser(client)
      const { data, error } = await client
        .from('disease_scans')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50)

      if (error) throw new ApiError(error.message, 502)
      return (data ?? []) as Record<string, unknown>[]
    },
  )
}

export function predictPrice(
  accessToken: string,
  payload: { crop: string; market: string; forecast_date: string; recent_prices: number[] },
) {
  return apiRequest<{
    status: string
    crop: string
    market: string
    forecast_date: string
    baseline_last_known_price: number
    predicted_price: number | null
    beats_baseline_mae?: boolean
    price_range_seen?: [number, number]
    note: string
  }>('/api/price/predict', { method: 'POST', body: JSON.stringify(payload) }, accessToken)
}

export function predictFertilizer(accessToken: string, inputs: Record<string, string | number>) {
  return apiRequest<{
    recommended_category: string
    model_version: string
    reason: string
    disclaimer: string
  }>('/api/fertilizer/predict', { method: 'POST', body: JSON.stringify({ inputs }) }, accessToken)
}

// --- Dashboard ---
export interface DashboardSummary {
  profile: Profile
  locations: FarmerLocation[]
  crop_predictions: Record<string, unknown>[]
  disease_scans: Record<string, unknown>[]
  orders: Record<string, unknown>[]
  produce_listings: Record<string, unknown>[]
}

async function safeDirectList<T>(
  queryPromise: PromiseLike<{ data: unknown[] | null; error: unknown }>,
): Promise<T[]> {
  try {
    const { data, error } = await queryPromise
    if (error) return []
    return (data ?? []) as T[]
  } catch {
    return []
  }
}

export function fetchDashboardSummary(accessToken: string): Promise<DashboardSummary> {
  return withSupabaseFallback(
    () => apiRequest<DashboardSummary>('/api/dashboard/summary', {}, accessToken),
    async () => {
      const client = requireDirectSupabaseClient()
      const user = await requireDirectUser(client)
      const uid = user.id

      const [profileRes, locations, cropPredictions, diseaseScans, orders, produceListings] =
        await Promise.all([
          client.from('profiles').select('*').eq('id', uid).maybeSingle(),
          safeDirectList<FarmerLocation>(
            client
              .from('farmer_locations')
              .select('*')
              .eq('user_id', uid)
              .order('created_at', { ascending: false })
              .limit(10),
          ),
          safeDirectList<Record<string, unknown>>(
            client
              .from('crop_predictions')
              .select('*')
              .eq('user_id', uid)
              .order('created_at', { ascending: false })
              .limit(5),
          ),
          safeDirectList<Record<string, unknown>>(
            client
              .from('disease_scans')
              .select('*')
              .eq('user_id', uid)
              .order('created_at', { ascending: false })
              .limit(5),
          ),
          safeDirectList<Record<string, unknown>>(
            client
              .from('orders')
              .select('*')
              .eq('buyer_id', uid)
              .order('created_at', { ascending: false })
              .limit(5),
          ),
          safeDirectList<Record<string, unknown>>(
            client
              .from('produce_listings')
              .select('*')
              .eq('farmer_id', uid)
              .order('created_at', { ascending: false })
              .limit(5),
          ),
        ])

      if (profileRes.error) throw new ApiError(profileRes.error.message, 502)
      if (!profileRes.data) throw new ApiError('Profile not found yet.', 404)

      return {
        profile: { ...(profileRes.data as Profile), email: user.email ?? null },
        locations,
        crop_predictions: cropPredictions,
        disease_scans: diseaseScans,
        orders,
        produce_listings: produceListings,
      }
    },
  )
}

// --- Marketplace & Suppliers ---
export function fetchProducts(params: {
  search?: string
  category?: string
  sort?: string
}): Promise<{ items: Record<string, unknown>[]; supabase_configured: boolean }> {
  const qs = new URLSearchParams()
  if (params.search) qs.set('search', params.search)
  if (params.category) qs.set('category', params.category)
  if (params.sort) qs.set('sort', params.sort)

  return withSupabaseFallback(
    () =>
      apiRequest<{ items: Record<string, unknown>[]; supabase_configured: boolean }>(
        `/api/products?${qs.toString()}`,
      ),
    async () => {
      if (!isSupabaseConfigured || !supabase) {
        return { items: [], supabase_configured: false }
      }
      // Only select public-safe supplier columns so anon never triggers a 42501 grant error
      let query = supabase
        .from('products')
        .select(
          'id, supplier_id, name, category, description, price_inr, unit, stock_qty, image_url, is_active, is_demo, created_at, updated_at, suppliers(business_name, state, district, is_approved)',
        )
        .eq('is_active', true)

      if (params.category) {
        query = query.eq('category', params.category)
      }
      const cleanSearch = sanitizeSearchTerm(params.search ?? '')
      if (cleanSearch) {
        query = query.ilike('name', `%${cleanSearch}%`)
      }
      if (params.sort === 'price_asc') {
        query = query.order('price_inr', { ascending: true })
      } else if (params.sort === 'price_desc') {
        query = query.order('price_inr', { ascending: false })
      } else {
        query = query.order('created_at', { ascending: false })
      }

      const { data, error } = await query.limit(50)
      if (error) throw new ApiError(error.message, 502)
      return {
        items: (data ?? []) as Record<string, unknown>[],
        supabase_configured: true,
      }
    },
  )
}

export function fetchProduce(params: {
  crop?: string
  district?: string
}): Promise<{ items: Record<string, unknown>[]; supabase_configured: boolean }> {
  const qs = new URLSearchParams()
  if (params.crop) qs.set('crop', params.crop)
  if (params.district) qs.set('district', params.district)

  return withSupabaseFallback(
    () =>
      apiRequest<{ items: Record<string, unknown>[]; supabase_configured: boolean }>(
        `/api/produce?${qs.toString()}`,
      ),
    async () => {
      if (!isSupabaseConfigured || !supabase) {
        return { items: [], supabase_configured: false }
      }
      let query = supabase.from('produce_listings').select('*').eq('status', 'active')

      const cleanCrop = sanitizeSearchTerm(params.crop ?? '')
      if (cleanCrop) {
        query = query.ilike('crop_name', `%${cleanCrop}%`)
      }
      const cleanDistrict = sanitizeSearchTerm(params.district ?? '')
      if (cleanDistrict) {
        query = query.ilike('district', `%${cleanDistrict}%`)
      }

      const { data, error } = await query.order('created_at', { ascending: false }).limit(50)
      if (error) throw new ApiError(error.message, 502)
      return {
        items: (data ?? []) as Record<string, unknown>[],
        supabase_configured: true,
      }
    },
  )
}

export function draftProduceDescription(payload: {
  crop_name: string
  quantity: number
  unit: string
  asking_price_inr: number
  district: string
  state: string
  harvest_date?: string
  language: SupportedLanguage
}): Promise<{ draft_description: string; requires_farmer_approval: boolean }> {
  return withSupabaseFallback(
    () =>
      apiRequest<{ draft_description: string; requires_farmer_approval: boolean }>(
        '/api/produce/draft-description',
        { method: 'POST', body: JSON.stringify(payload) },
      ),
    () => Promise.resolve(buildLocalProduceDraft(payload)),
  )
}

export function createProduceListing(
  accessToken: string,
  payload: {
    crop_name: string
    quantity: number
    unit: string
    asking_price_inr: number
    state: string
    district: string
    harvest_date?: string
    description: string
    ai_draft_used: boolean
    farmer_approved: boolean
  },
): Promise<Record<string, unknown>> {
  return withSupabaseFallback(
    () =>
      apiRequest<Record<string, unknown>>(
        '/api/produce',
        { method: 'POST', body: JSON.stringify(payload) },
        accessToken,
      ),
    async () => {
      if (!payload.farmer_approved) {
        throw new ApiError(
          'Please review and confirm approval before publishing your listing.',
          400,
        )
      }
      const client = requireDirectSupabaseClient()
      const user = await requireDirectUser(client)
      const { data, error } = await client
        .from('produce_listings')
        .insert({
          farmer_id: user.id,
          crop_name: payload.crop_name.trim(),
          quantity: payload.quantity,
          unit: payload.unit,
          asking_price_inr: payload.asking_price_inr,
          state: payload.state.trim(),
          district: payload.district.trim(),
          harvest_date: payload.harvest_date || null,
          description: payload.description.trim(),
          ai_draft_used: Boolean(payload.ai_draft_used),
          status: 'active',
        })
        .select('*')
        .single()

      if (error) throw new ApiError(error.message, 400)
      return data as Record<string, unknown>
    },
  )
}

export function fetchSuppliers(params: {
  search?: string
  district?: string
}): Promise<{
  items: Record<string, unknown>[]
  contact_protected: boolean
  supabase_configured: boolean
}> {
  const qs = new URLSearchParams()
  if (params.search) qs.set('search', params.search)
  if (params.district) qs.set('district', params.district)

  return withSupabaseFallback(
    () =>
      apiRequest<{
        items: Record<string, unknown>[]
        contact_protected: boolean
        supabase_configured: boolean
      }>(`/api/suppliers?${qs.toString()}`),
    async () => {
      if (!isSupabaseConfigured || !supabase) {
        return { items: [], contact_protected: true, supabase_configured: false }
      }
      // Strictly omit contact_phone & contact_email from public listing queries
      let query = supabase
        .from('suppliers')
        .select(SAFE_PUBLIC_SUPPLIER_COLS)
        .eq('is_approved', true)

      const cleanDistrict = sanitizeSearchTerm(params.district ?? '')
      if (cleanDistrict) {
        query = query.ilike('district', `%${cleanDistrict}%`)
      }
      const cleanSearch = sanitizeSearchTerm(params.search ?? '')
      if (cleanSearch) {
        query = query.ilike('business_name', `%${cleanSearch}%`)
      }

      const { data, error } = await query.limit(50)
      if (error) throw new ApiError(error.message, 502)
      return {
        items: (data ?? []) as unknown as Record<string, unknown>[],
        contact_protected: true,
        supabase_configured: true,
      }
    },
  )
}

export function fetchSupplierContact(
  accessToken: string,
  supplierId: string,
): Promise<Record<string, unknown>> {
  return withSupabaseFallback(
    () =>
      apiRequest<Record<string, unknown>>(
        `/api/suppliers/${encodeURIComponent(supplierId)}/contact`,
        {},
        accessToken,
      ),
    async () => {
      const client = requireDirectSupabaseClient()
      await requireDirectUser(client)
      const { data, error } = await client
        .from('suppliers')
        .select('id, business_name, contact_phone, contact_email, address, district, state')
        .eq('id', supplierId)
        .eq('is_approved', true)
        .maybeSingle()

      if (error) throw new ApiError(error.message, 403)
      if (!data) throw new ApiError('Supplier not found.', 404)
      return data as Record<string, unknown>
    },
  )
}

export function registerSupplier(
  accessToken: string,
  payload: {
    business_name: string
    description: string
    categories: string[]
    state: string
    district: string
    address?: string
    contact_phone?: string
    contact_email?: string
  },
): Promise<Record<string, unknown>> {
  return withSupabaseFallback(
    () =>
      apiRequest<Record<string, unknown>>(
        '/api/suppliers/register',
        { method: 'POST', body: JSON.stringify(payload) },
        accessToken,
      ),
    async () => {
      const client = requireDirectSupabaseClient()
      const user = await requireDirectUser(client)
      const { data, error } = await client
        .from('suppliers')
        .insert({
          owner_id: user.id,
          business_name: payload.business_name.trim(),
          description: payload.description.trim(),
          categories: payload.categories,
          state: payload.state.trim(),
          district: payload.district.trim(),
          address: payload.address?.trim() || null,
          contact_phone: payload.contact_phone?.trim() || null,
          contact_email: payload.contact_email?.trim() || null,
          is_approved: false,
        })
        .select(SAFE_PUBLIC_SUPPLIER_COLS)
        .single()

      if (error) throw new ApiError(error.message, 400)
      return data as unknown as Record<string, unknown>
    },
  )
}

export function placeInputOrderCod(
  accessToken: string,
  payload: {
    product_id: string
    quantity: number
    delivery_name: string
    delivery_phone: string
    delivery_address: string
    notes?: string
  },
): Promise<{ order_id: string; payment_method: string; status: string }> {
  return withSupabaseFallback(
    () =>
      apiRequest<{ order_id: string; payment_method: string; status: string }>(
        '/api/orders/input-cod',
        { method: 'POST', body: JSON.stringify(payload) },
        accessToken,
      ),
    async () => {
      const client = requireDirectSupabaseClient()
      await requireDirectUser(client)
      const { data, error } = await client.rpc('place_input_order_cod', {
        p_product_id: payload.product_id,
        p_quantity: payload.quantity,
        p_delivery_name: payload.delivery_name,
        p_delivery_phone: payload.delivery_phone,
        p_delivery_address: payload.delivery_address,
        p_notes: payload.notes ?? null,
      })

      if (error) throw new ApiError(error.message, 400)
      return {
        order_id: String(data),
        payment_method: 'cod',
        status: 'placed',
      }
    },
  )
}

export function fetchMyOrders(accessToken: string): Promise<Record<string, unknown>[]> {
  return withSupabaseFallback(
    () => apiRequest<Record<string, unknown>[]>('/api/orders', {}, accessToken),
    async () => {
      const client = requireDirectSupabaseClient()
      const user = await requireDirectUser(client)
      const { data, error } = await client
        .from('orders')
        .select('*')
        .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
        .order('created_at', { ascending: false })
        .limit(50)

      if (error) throw new ApiError(error.message, 502)
      return (data ?? []) as Record<string, unknown>[]
    },
  )
}

// --- Weather, Market Insights & Chat ---
export interface WeatherResponse {
  source: string
  terms_note: string
  latitude: number
  longitude: number
  current: {
    time?: string
    temperature_2m?: number
    relative_humidity_2m?: number
    precipitation?: number
    wind_speed_10m?: number
  }
  daily: {
    time?: string[]
    temperature_2m_max?: number[]
    temperature_2m_min?: number[]
    precipitation_sum?: number[]
    precipitation_probability_max?: number[]
  }
}

export function fetchWeather(lat: number, lon: number) {
  return apiRequest<WeatherResponse>(`/api/weather?lat=${lat}&lon=${lon}`)
}

export interface MarketPriceQuote {
  state: string
  district: string
  market: string
  commodity: string
  variety: string
  grade: string
  arrival_date: string
  min_price: number
  max_price: number
  modal_price: number
  outlier?: boolean
}

export interface MarketComparisonBar {
  label: string
  market: string
  district: string
  state: string
  commodity: string
  min_price: number
  modal_price: number
  max_price: number
}

export interface MarketInsightsResponse {
  source: string
  data_ready: boolean
  snapshot_only?: boolean
  last_updated: string | null
  stats?: {
    total_rows: number
    states_count: number
    districts_count: number
    markets_count: number
    commodities_count: number
    filtered_count: number
    outliers_flagged: number
  } | null
  filters?: {
    states: string[]
    commodities: string[]
  }
  comparison?: MarketComparisonBar[]
  series: MarketPriceQuote[]
  message: string
}

export interface MarketInsightsParams {
  state?: string
  commodity?: string
  search?: string
  sort?: 'modal_desc' | 'modal_asc' | 'market'
  hide_outliers?: boolean
  limit?: number
}

export function fetchMarketInsights(params: MarketInsightsParams = {}) {
  const qs = new URLSearchParams()
  if (params.state) qs.set('state', params.state)
  if (params.commodity) qs.set('commodity', params.commodity)
  if (params.search) qs.set('search', params.search)
  if (params.sort) qs.set('sort', params.sort)
  if (params.hide_outliers === false) qs.set('hide_outliers', '0')
  if (params.limit) qs.set('limit', String(params.limit))
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return apiRequest<MarketInsightsResponse>(`/api/market/insights${suffix}`)
}

export function sendChatMessage(message: string, language: SupportedLanguage) {
  return apiRequest<{
    reply: string
    language: SupportedLanguage
    provider_configured: boolean
    created_at: string
  }>('/api/chat', {
    method: 'POST',
    body: JSON.stringify({ message, language }),
  })
}

// --- Admin ---
export function checkAdminAccess(
  accessToken: string,
): Promise<{ status: string; message: string; admin_user_id: string }> {
  return withSupabaseFallback(
    () =>
      apiRequest<{ status: string; message: string; admin_user_id: string }>(
        '/api/admin/ping',
        { method: 'GET' },
        accessToken,
      ),
    async () => {
      const client = requireDirectSupabaseClient()
      const user = await requireDirectAdmin(client)
      return {
        status: 'ok',
        message: 'Admin access verified.',
        admin_user_id: user.id,
      }
    },
  )
}

export function adminListSuppliers(accessToken: string): Promise<Record<string, unknown>[]> {
  return withSupabaseFallback(
    () => apiRequest<Record<string, unknown>[]>('/api/admin/suppliers', {}, accessToken),
    async () => {
      const client = requireDirectSupabaseClient()
      await requireDirectAdmin(client)
      const { data, error } = await client
        .from('suppliers')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100)

      if (error) throw new ApiError(error.message, 502)
      return (data ?? []) as Record<string, unknown>[]
    },
  )
}

export function adminSetSupplierApproval(
  accessToken: string,
  supplierId: string,
  is_approved: boolean,
): Promise<Record<string, unknown>> {
  return withSupabaseFallback(
    () =>
      apiRequest<Record<string, unknown>>(
        `/api/admin/suppliers/${encodeURIComponent(supplierId)}/approval`,
        { method: 'PATCH', body: JSON.stringify({ is_approved }) },
        accessToken,
      ),
    async () => {
      const client = requireDirectSupabaseClient()
      await requireDirectAdmin(client)
      const { data, error } = await client
        .from('suppliers')
        .update({ is_approved })
        .eq('id', supplierId)
        .select('*')
        .maybeSingle()

      if (error) throw new ApiError(error.message, 400)
      if (!data) throw new ApiError('Supplier not found.', 404)
      return data as Record<string, unknown>
    },
  )
}

export function adminListOrders(accessToken: string): Promise<Record<string, unknown>[]> {
  return withSupabaseFallback(
    () => apiRequest<Record<string, unknown>[]>('/api/admin/orders', {}, accessToken),
    async () => {
      const client = requireDirectSupabaseClient()
      await requireDirectAdmin(client)
      const { data, error } = await client
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100)

      if (error) throw new ApiError(error.message, 502)
      return (data ?? []) as Record<string, unknown>[]
    },
  )
}
