import i18n from '../i18n'
import type {
  FarmerLocation,
  LocationCreateInput,
  Profile,
  ProfileUpdateInput,
  SupportedLanguage,
} from '../types/auth'

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.DEV ? 'http://localhost:8000' : '')
).replace(/\/+$/, '')

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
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

// --- Profile & Locations ---
export function fetchMyProfile(accessToken: string) {
  return apiRequest<Profile>('/api/me', { method: 'GET' }, accessToken)
}

export function updateMyProfile(accessToken: string, payload: ProfileUpdateInput) {
  return apiRequest<Profile>(
    '/api/me',
    { method: 'PATCH', body: JSON.stringify(payload) },
    accessToken,
  )
}

export function fetchMyLocations(accessToken: string) {
  return apiRequest<FarmerLocation[]>('/api/me/locations', { method: 'GET' }, accessToken)
}

export function createMyLocation(accessToken: string, payload: LocationCreateInput) {
  return apiRequest<FarmerLocation>(
    '/api/me/locations',
    { method: 'POST', body: JSON.stringify(payload) },
    accessToken,
  )
}

export function deleteMyLocation(accessToken: string, locationId: string) {
  return apiRequest<void>(
    `/api/me/locations/${encodeURIComponent(locationId)}`,
    { method: 'DELETE' },
    accessToken,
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

export function fetchCropPredictions(accessToken: string) {
  return apiRequest<Record<string, unknown>[]>('/api/crop/predictions', {}, accessToken)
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

export function fetchDiseaseScans(accessToken: string) {
  return apiRequest<Record<string, unknown>[]>('/api/disease/scans', {}, accessToken)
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

export function fetchDashboardSummary(accessToken: string) {
  return apiRequest<DashboardSummary>('/api/dashboard/summary', {}, accessToken)
}

// --- Marketplace & Suppliers ---
export function fetchProducts(params: { search?: string; category?: string; sort?: string }) {
  const qs = new URLSearchParams()
  if (params.search) qs.set('search', params.search)
  if (params.category) qs.set('category', params.category)
  if (params.sort) qs.set('sort', params.sort)
  return apiRequest<{ items: Record<string, unknown>[]; supabase_configured: boolean }>(
    `/api/products?${qs.toString()}`,
  )
}

export function fetchProduce(params: { crop?: string; district?: string }) {
  const qs = new URLSearchParams()
  if (params.crop) qs.set('crop', params.crop)
  if (params.district) qs.set('district', params.district)
  return apiRequest<{ items: Record<string, unknown>[]; supabase_configured: boolean }>(
    `/api/produce?${qs.toString()}`,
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
}) {
  return apiRequest<{ draft_description: string; requires_farmer_approval: boolean }>(
    '/api/produce/draft-description',
    { method: 'POST', body: JSON.stringify(payload) },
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
) {
  return apiRequest<Record<string, unknown>>(
    '/api/produce',
    { method: 'POST', body: JSON.stringify(payload) },
    accessToken,
  )
}

export function fetchSuppliers(params: { search?: string; district?: string }) {
  const qs = new URLSearchParams()
  if (params.search) qs.set('search', params.search)
  if (params.district) qs.set('district', params.district)
  return apiRequest<{
    items: Record<string, unknown>[]
    contact_protected: boolean
    supabase_configured: boolean
  }>(`/api/suppliers?${qs.toString()}`)
}

export function fetchSupplierContact(accessToken: string, supplierId: string) {
  return apiRequest<Record<string, unknown>>(
    `/api/suppliers/${encodeURIComponent(supplierId)}/contact`,
    {},
    accessToken,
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
) {
  return apiRequest<Record<string, unknown>>(
    '/api/suppliers/register',
    { method: 'POST', body: JSON.stringify(payload) },
    accessToken,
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
) {
  return apiRequest<{ order_id: string; payment_method: string; status: string }>(
    '/api/orders/input-cod',
    { method: 'POST', body: JSON.stringify(payload) },
    accessToken,
  )
}

export function fetchMyOrders(accessToken: string) {
  return apiRequest<Record<string, unknown>[]>('/api/orders', {}, accessToken)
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

export function fetchMarketInsights() {
  return apiRequest<{
    source: string
    data_ready: boolean
    last_updated: string | null
    series: Record<string, unknown>[]
    message: string
  }>('/api/market/insights')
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
export function checkAdminAccess(accessToken: string) {
  return apiRequest<{ status: string; message: string; admin_user_id: string }>(
    '/api/admin/ping',
    { method: 'GET' },
    accessToken,
  )
}

export function adminListSuppliers(accessToken: string) {
  return apiRequest<Record<string, unknown>[]>('/api/admin/suppliers', {}, accessToken)
}

export function adminSetSupplierApproval(
  accessToken: string,
  supplierId: string,
  is_approved: boolean,
) {
  return apiRequest<Record<string, unknown>>(
    `/api/admin/suppliers/${encodeURIComponent(supplierId)}/approval`,
    { method: 'PATCH', body: JSON.stringify({ is_approved }) },
    accessToken,
  )
}

export function adminListOrders(accessToken: string) {
  return apiRequest<Record<string, unknown>[]>('/api/admin/orders', {}, accessToken)
}
