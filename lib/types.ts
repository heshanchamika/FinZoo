import { Database } from './database.types'

export type Pet = Database['public']['Tables']['pets']['Row']
export type PetInsert = Database['public']['Tables']['pets']['Insert']
export type PetUpdate = Database['public']['Tables']['pets']['Update']

export type Profile = Database['public']['Tables']['profiles']['Row']
export type ProfileInsert = Database['public']['Tables']['profiles']['Insert']
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update']

export interface GuideSection {
  id: string
  title: string
  emoji: string
  content: string
}

export interface Guide {
  id: string
  title: string
  animal_species: string
  emoji: string
  summary: string | null
  cover_image: string | null
  sections: GuideSection[]
  title_si: string | null
  summary_si: string | null
  sections_si: GuideSection[]
  is_published: boolean
  created_by: string | null
  created_at: string
  updated_at: string
}

export type GuideInput = Omit<Guide, 'id' | 'created_at' | 'updated_at' | 'created_by'>
