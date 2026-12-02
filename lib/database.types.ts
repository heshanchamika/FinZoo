export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      pets: {
        Row: {
          id: string
          species: string
          breed: string
          age: string
          price: number
          price_type: 'each' | 'pair'
          image: string | null
          images: string[]
          video: string | null
          videos: string[]
          description: string | null
          in_stock: boolean
          is_visible: boolean
          featured: boolean
          color_variants: Json
          created_at: string
          updated_at: string
          created_by: string | null
        }
        Insert: {
          id?: string
          species: string
          breed: string
          age: string
          price: number
          price_type?: 'each' | 'pair'
          image?: string | null
          images?: string[]
          video?: string | null
          videos?: string[]
          description?: string | null
          in_stock?: boolean
          is_visible?: boolean
          featured?: boolean
          color_variants?: Json
          created_at?: string
          updated_at?: string
          created_by?: string | null
        }
        Update: {
          id?: string
          species?: string
          breed?: string
          age?: string
          price?: number
          price_type?: 'each' | 'pair'
          image?: string | null
          images?: string[]
          video?: string | null
          videos?: string[]
          description?: string | null
          in_stock?: boolean
          is_visible?: boolean
          featured?: boolean
          color_variants?: Json
          created_at?: string
          updated_at?: string
          created_by?: string | null
        }
      }
      profiles: {
        Row: {
          id: string
          email: string
          name: string | null
          role: string
          is_approved: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          name?: string | null
          role?: string
          is_approved?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          name?: string | null
          role?: string
          is_approved?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      guides: {
        Row: {
          id: string
          title: string
          animal_species: string
          emoji: string
          summary: string | null
          cover_image: string | null
          sections: Json
          title_si: string | null
          summary_si: string | null
          sections_si: Json
          is_published: boolean
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          title: string
          animal_species: string
          emoji?: string
          summary?: string | null
          cover_image?: string | null
          sections?: Json
          title_si?: string | null
          summary_si?: string | null
          sections_si?: Json
          is_published?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          title?: string
          animal_species?: string
          emoji?: string
          summary?: string | null
          cover_image?: string | null
          sections?: Json
          title_si?: string | null
          summary_si?: string | null
          sections_si?: Json
          is_published?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}
