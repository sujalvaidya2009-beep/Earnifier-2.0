export type UserRole = 'farmer' | 'buyer' | 'supplier' | 'admin'
export type PublicRole = 'farmer' | 'buyer' | 'supplier'
export type SupportedLanguage = 'en' | 'hi' | 'mr'

export interface Profile {
  id: string
  email: string | null
  full_name: string
  phone: string | null
  role: UserRole
  preferred_language: SupportedLanguage
  state: string | null
  district: string | null
  village: string | null
  is_approved: boolean
  created_at?: string | null
  updated_at?: string | null
}

export interface ProfileUpdateInput {
  full_name?: string
  phone?: string | null
  preferred_language?: SupportedLanguage
  state?: string | null
  district?: string | null
  village?: string | null
}

export interface FarmerLocation {
  id: string
  user_id: string
  label: string
  state: string
  district: string
  village: string | null
  pincode: string | null
  latitude: number | null
  longitude: number | null
  is_primary: boolean
  created_at?: string | null
  updated_at?: string | null
}

export interface LocationCreateInput {
  label: string
  state: string
  district: string
  village?: string | null
  pincode?: string | null
  is_primary?: boolean
}
