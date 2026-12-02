"use client"

import React, { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from "react"
import { createClient } from "@/lib/supabase/client"
import { useAuth } from "./auth-context"
import type { Guide, GuideInput, GuideSection } from "./types"

interface GuidesContextType {
  guides: Guide[]
  loading: boolean
  tableMissing: boolean
  refreshGuides: () => Promise<void>
  addGuide: (guide: GuideInput) => Promise<Guide>
  updateGuide: (id: string, updates: Partial<GuideInput>) => Promise<Guide>
  deleteGuide: (id: string) => Promise<void>
  togglePublish: (id: string) => Promise<void>
  getGuideById: (id: string) => Guide | undefined
}

const GuidesContext = createContext<GuidesContextType | undefined>(undefined)

const LOCAL_STORAGE_KEY = "finzoo_guides_local"

function normalizeSections(raw: unknown): GuideSection[] {
  if (!Array.isArray(raw)) return []
  return raw.map((item, idx) => ({
    id: typeof item?.id === "string" ? item.id : `section-${idx + 1}`,
    title: typeof item?.title === "string" ? item.title : `Section ${idx + 1}`,
    emoji: typeof item?.emoji === "string" ? item.emoji : "📌",
    content: typeof item?.content === "string" ? item.content : "",
  }))
}

function normalizeGuide(row: any): Guide {
  return {
    id: row.id,
    title: row.title,
    animal_species: row.animal_species,
    emoji: row.emoji || "🐾",
    summary: row.summary ?? null,
    cover_image: row.cover_image ?? null,
    sections: normalizeSections(row.sections),
    title_si: row.title_si ?? null,
    summary_si: row.summary_si ?? null,
    sections_si: normalizeSections(row.sections_si),
    is_published: Boolean(row.is_published),
    created_by: row.created_by ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

function isMissingTableError(error: any): boolean {
  if (!error) return false
  const code = String(error.code || "")
  const msg = String(error.message || "").toLowerCase()
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    msg.includes("does not exist") ||
    msg.includes("could not find the table")
  )
}

function readLocalGuides(): Guide[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.map(normalizeGuide) : []
  } catch {
    return []
  }
}

function writeLocalGuides(guides: Guide[]) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(guides))
  } catch {
    // Ignore storage quota errors
  }
}

export function GuidesProvider({ children }: { children: ReactNode }) {
  const [guides, setGuides] = useState<Guide[]>([])
  const [loading, setLoading] = useState(true)
  const [tableMissing, setTableMissing] = useState(false)
  const { isAdmin, loading: authLoading, user } = useAuth()
  const supabase = createClient()
  const fetchIdRef = useRef(0)

  const fetchGuides = useCallback(async () => {
    const currentFetchId = ++fetchIdRef.current

    try {
      setLoading(true)

      let query = supabase
        .from("guides")
        .select("*")
        .order("updated_at", { ascending: false })

      if (!isAdmin) {
        query = query.eq("is_published", true)
      }

      const { data, error } = await query

      if (error) {
        if (isMissingTableError(error)) {
          if (currentFetchId === fetchIdRef.current) {
            setTableMissing(true)
            const local = readLocalGuides()
            setGuides(isAdmin ? local : local.filter((g) => g.is_published))
          }
          return
        }
        throw error
      }

      if (currentFetchId === fetchIdRef.current) {
        setTableMissing(false)
        setGuides((data || []).map(normalizeGuide))
      }
    } catch (error) {
      console.error("Error fetching guides:", error)
    } finally {
      if (currentFetchId === fetchIdRef.current) {
        setLoading(false)
      }
    }
  }, [isAdmin, supabase])

  useEffect(() => {
    if (authLoading) return

    fetchGuides()

    const channel = supabase
      .channel("guides-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "guides" },
        () => {
          fetchGuides()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [isAdmin, authLoading, fetchGuides, supabase])

  const refreshGuides = async () => {
    await fetchGuides()
  }

  const addGuide = async (guideInput: GuideInput): Promise<Guide> => {
    if (tableMissing) {
      const now = new Date().toISOString()
      const newGuide: Guide = {
        ...guideInput,
        id: crypto.randomUUID(),
        created_by: user?.id ?? null,
        created_at: now,
        updated_at: now,
      }
      const next = [newGuide, ...readLocalGuides()]
      writeLocalGuides(next)
      setGuides(isAdmin ? next : next.filter((g) => g.is_published))
      return newGuide
    }

    const { data, error } = await supabase
      .from("guides")
      .insert({
        title: guideInput.title,
        animal_species: guideInput.animal_species,
        emoji: guideInput.emoji || "🐾",
        summary: guideInput.summary,
        cover_image: guideInput.cover_image,
        sections: guideInput.sections as any,
        title_si: guideInput.title_si ?? null,
        summary_si: guideInput.summary_si ?? null,
        sections_si: (guideInput.sections_si || []) as any,
        is_published: guideInput.is_published,
        created_by: user?.id ?? null,
      })
      .select()
      .single()

    if (error) throw error
    const normalized = normalizeGuide(data)
    setGuides((prev) => [normalized, ...prev])
    return normalized
  }

  const updateGuide = async (id: string, updates: Partial<GuideInput>): Promise<Guide> => {
    if (tableMissing) {
      const now = new Date().toISOString()
      const current = readLocalGuides()
      let updatedGuide: Guide | null = null
      const next = current.map((g) => {
        if (g.id !== id) return g
        updatedGuide = {
          ...g,
          ...updates,
          updated_at: now,
        }
        return updatedGuide
      })
      writeLocalGuides(next)
      setGuides(isAdmin ? next : next.filter((g) => g.is_published))
      if (!updatedGuide) throw new Error("Guide not found")
      return updatedGuide
    }

    const { data, error } = await supabase
      .from("guides")
      .update({
        ...(updates.title !== undefined ? { title: updates.title } : {}),
        ...(updates.animal_species !== undefined ? { animal_species: updates.animal_species } : {}),
        ...(updates.emoji !== undefined ? { emoji: updates.emoji } : {}),
        ...(updates.summary !== undefined ? { summary: updates.summary } : {}),
        ...(updates.cover_image !== undefined ? { cover_image: updates.cover_image } : {}),
        ...(updates.sections !== undefined ? { sections: updates.sections as any } : {}),
        ...(updates.title_si !== undefined ? { title_si: updates.title_si } : {}),
        ...(updates.summary_si !== undefined ? { summary_si: updates.summary_si } : {}),
        ...(updates.sections_si !== undefined ? { sections_si: updates.sections_si as any } : {}),
        ...(updates.is_published !== undefined ? { is_published: updates.is_published } : {}),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) throw error
    const normalized = normalizeGuide(data)
    setGuides((prev) => prev.map((g) => (g.id === id ? normalized : g)))
    return normalized
  }

  const deleteGuide = async (id: string) => {
    if (tableMissing) {
      const next = readLocalGuides().filter((g) => g.id !== id)
      writeLocalGuides(next)
      setGuides(isAdmin ? next : next.filter((g) => g.is_published))
      return
    }

    const { error } = await supabase.from("guides").delete().eq("id", id)
    if (error) throw error
    setGuides((prev) => prev.filter((g) => g.id !== id))
  }

  const togglePublish = async (id: string) => {
    const guide = guides.find((g) => g.id === id)
    if (!guide) return
    await updateGuide(id, { is_published: !guide.is_published })
  }

  const getGuideById = (id: string) => guides.find((g) => g.id === id)

  return (
    <GuidesContext.Provider
      value={{
        guides,
        loading,
        tableMissing,
        refreshGuides,
        addGuide,
        updateGuide,
        deleteGuide,
        togglePublish,
        getGuideById,
      }}
    >
      {children}
    </GuidesContext.Provider>
  )
}

export function useGuides() {
  const context = useContext(GuidesContext)
  if (!context) {
    throw new Error("useGuides must be used within a GuidesProvider")
  }
  return context
}
