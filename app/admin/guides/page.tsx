"use client"

import { useEffect, useState, useMemo, useRef } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import {
  ArrowLeft,
  BookOpen,
  Plus,
  Search,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  Save,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Layers,
  Languages,
  RefreshCw,
  ImagePlus,
  Upload,
  X,
  Loader2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { useAuth } from "@/lib/auth-context"
import { useGuides } from "@/lib/guides-context"
import { GuideRichEditor, uploadGuideImage } from "@/components/admin/guide-rich-editor"
import type { Guide, GuideSection } from "@/lib/types"

const ANIMAL_SPECIES_OPTIONS = [
  "Fish",
  "Guppy",
  "Dog",
  "Cat",
  "Bird",
  "Rabbit",
  "Chicken",
  "Turtle",
  "Hamster",
  "Guinea Pig",
  "Parrot",
  "Snake",
  "Lizard",
  "Other",
]

const GUIDE_EMOJIS = [
  "🐾", "🐠", "🐟", "🐕", "🐈", "🐇", "🐓", "🐦", "🦜", "🐢", "🐹", "🦎", "🐍", "🦆", "📖", "🌿",
]

function createDefaultSections(): GuideSection[] {
  return [
    {
      id: `section-${Date.now()}`,
      title: "Overview & Getting Started",
      emoji: "📌",
      content: "<p>Write an introduction and key care highlights here...</p>",
    },
  ]
}

export default function AdminGuidesPage() {
  const { user, profile, isAuthenticated, isAdmin, logout, loading: authLoading } = useAuth()
  const {
    guides,
    loading: guidesLoading,
    tableMissing,
    addGuide,
    updateGuide,
    deleteGuide,
    togglePublish,
  } = useGuides()
  const router = useRouter()

  const [mode, setMode] = useState<"list" | "edit">("list")
  const [editingId, setEditingId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [speciesFilter, setSpeciesFilter] = useState<string>("all")

  // Form state
  const [title, setTitle] = useState("")
  const [animalSpecies, setAnimalSpecies] = useState("Fish")
  const [customSpecies, setCustomSpecies] = useState("")
  const [emoji, setEmoji] = useState("🐠")
  const [summary, setSummary] = useState("")
  const [coverImage, setCoverImage] = useState("")
  const [isUploadingCover, setIsUploadingCover] = useState(false)
  const [coverError, setCoverError] = useState<string | null>(null)
  const coverInputRef = useRef<HTMLInputElement>(null)
  const [isPublished, setIsPublished] = useState(true)
  const [sections, setSections] = useState<GuideSection[]>(createDefaultSections)
  const [editorLang, setEditorLang] = useState<"en" | "si">("en")
  const [titleSi, setTitleSi] = useState("")
  const [summarySi, setSummarySi] = useState("")
  const [sectionsSi, setSectionsSi] = useState<GuideSection[]>([])
  const [isTranslating, setIsTranslating] = useState(false)
  const [emojiPopoverOpen, setEmojiPopoverOpen] = useState(false)

  const [isSaving, setIsSaving] = useState(false)
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Guide | null>(null)
  const [logoutConfirm, setLogoutConfirm] = useState(false)

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/admin/login")
    }
    if (!authLoading && isAuthenticated && profile && !isAdmin) {
      router.push("/admin/login")
    }
  }, [isAuthenticated, isAdmin, profile, authLoading, router])

  const availableSpecies = useMemo(() => {
    const set = new Set<string>(guides.map((g) => g.animal_species))
    return Array.from(set).sort()
  }, [guides])

  const filteredGuides = useMemo(() => {
    return guides.filter((g) => {
      const q = searchQuery.toLowerCase()
      const matchesSearch =
        !q ||
        g.title.toLowerCase().includes(q) ||
        g.animal_species.toLowerCase().includes(q) ||
        (g.summary || "").toLowerCase().includes(q)
      const matchesSpecies = speciesFilter === "all" || g.animal_species === speciesFilter
      return matchesSearch && matchesSpecies
    })
  }, [guides, searchQuery, speciesFilter])

  const startNewGuide = () => {
    setEditingId(null)
    setTitle("")
    setAnimalSpecies("Fish")
    setCustomSpecies("")
    setEmoji("🐠")
    setSummary("")
    setCoverImage("")
    setCoverError(null)
    setIsPublished(true)
    setSections(createDefaultSections())
    setEditorLang("en")
    setTitleSi("")
    setSummarySi("")
    setSectionsSi([])
    setStatusMessage(null)
    setMode("edit")
  }

  const startEditGuide = (guide: Guide) => {
    setEditingId(guide.id)
    setTitle(guide.title)
    if (ANIMAL_SPECIES_OPTIONS.includes(guide.animal_species)) {
      setAnimalSpecies(guide.animal_species)
      setCustomSpecies("")
    } else {
      setAnimalSpecies("Other")
      setCustomSpecies(guide.animal_species)
    }
    setEmoji(guide.emoji || "🐾")
    setSummary(guide.summary || "")
    setCoverImage(guide.cover_image || "")
    setCoverError(null)
    setIsPublished(guide.is_published)
    setSections(
      guide.sections.length > 0 ? guide.sections : createDefaultSections()
    )
    setEditorLang("en")
    setTitleSi(guide.title_si || "")
    setSummarySi(guide.summary_si || "")
    setSectionsSi(guide.sections_si || [])
    setStatusMessage(null)
    setMode("edit")
  }

  const runSinhalaTranslation = async (targetGuideId?: string) => {
    setIsTranslating(true)
    try {
      const res = await fetch("/api/guides/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          summary: summary.trim() || null,
          sections,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data?.error || "Translation failed")
      }

      const translatedTitle = data.title_si || ""
      const translatedSummary = data.summary_si || ""
      const translatedSections: GuideSection[] = Array.isArray(data.sections_si)
        ? data.sections_si
        : []

      setTitleSi(translatedTitle)
      setSummarySi(translatedSummary)
      setSectionsSi(translatedSections)

      if (targetGuideId) {
        await updateGuide(targetGuideId, {
          title_si: translatedTitle || null,
          summary_si: translatedSummary || null,
          sections_si: translatedSections,
        })
      }

      return true
    } catch (err) {
      console.error("Sinhala translation error:", err)
      return false
    } finally {
      setIsTranslating(false)
    }
  }

  const handleSaveGuide = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatusMessage(null)

    const resolvedSpecies =
      animalSpecies === "Other" && customSpecies.trim()
        ? customSpecies.trim()
        : animalSpecies

    if (!title.trim()) {
      setStatusMessage({ type: "error", text: "Please enter a guide title." })
      return
    }
    if (!resolvedSpecies) {
      setStatusMessage({ type: "error", text: "Please select or enter an animal species." })
      return
    }

    setIsSaving(true)
    try {
      const payload = {
        title: title.trim(),
        animal_species: resolvedSpecies,
        emoji,
        summary: summary.trim() || null,
        cover_image: coverImage.trim() || null,
        sections,
        title_si: titleSi.trim() || null,
        summary_si: summarySi.trim() || null,
        sections_si: sectionsSi,
        is_published: isPublished,
      }

      let savedId = editingId
      if (editingId) {
        await updateGuide(editingId, payload)
      } else {
        const created = await addGuide(payload)
        savedId = created.id
        setEditingId(created.id)
      }

      // Auto-translate English guide to Sinhala and save to DB when saving English
      if (editorLang === "en" && savedId) {
        setStatusMessage({
          type: "success",
          text: "English guide saved! Auto-translating to Sinhala (සිංහල)...",
        })
        const ok = await runSinhalaTranslation(savedId)
        if (ok) {
          setStatusMessage({
            type: "success",
            text: "Guide saved & auto-translated to Sinhala (සිංහල)!",
          })
        } else {
          setStatusMessage({
            type: "success",
            text: "English guide saved. (Auto-translation to Sinhala could not complete — you can retry with 'Re-translate to සිංහල'.)",
          })
        }
      } else {
        setStatusMessage({
          type: "success",
          text: "Guide updated successfully!",
        })
      }
    } catch (err: any) {
      setStatusMessage({
        type: "error",
        text: err?.message || "Failed to save guide. Please try again.",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteGuide(deleteTarget.id)
      if (editingId === deleteTarget.id) {
        setMode("list")
        setEditingId(null)
      }
    } catch (err) {
      console.error("Error deleting guide:", err)
    } finally {
      setDeleteTarget(null)
    }
  }

  if (authLoading || (isAuthenticated && !profile)) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated || !isAdmin) {
    return null
  }

  const publishedCount = guides.filter((g) => g.is_published).length
  const draftCount = guides.length - publishedCount

  return (
    <div className="min-h-screen bg-background">
      {/* Admin Header */}
      <header className="sticky top-0 z-40 bg-card border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Link href="/admin/dashboard" className="flex items-center gap-2">
                <Image src="/logo.png" alt="FinZoo Logo" width={36} height={36} />
                <span className="text-xl font-bold hidden sm:inline">
                  <span style={{ color: "#196677" }}>Fin</span>
                  <span style={{ color: "#c9a97d" }}>Zoo</span>
                </span>
              </Link>
              <Badge variant="secondary" className="bg-primary/10 text-primary">
                Guide Book Editor
              </Badge>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <Link href="/guide-book" target="_blank">
                <Button size="sm" variant="outline" className="border-border">
                  <ExternalLink className="h-4 w-4 sm:mr-2" />
                  <span className="hidden sm:inline">View Public Guide Book</span>
                </Button>
              </Link>
              <Link href="/admin/dashboard">
                <Button size="sm" variant="outline" className="border-border">
                  <ArrowLeft className="h-4 w-4 sm:mr-2" />
                  <span className="hidden sm:inline">Dashboard</span>
                </Button>
              </Link>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setLogoutConfirm(true)}
                className="border-border hover:bg-destructive hover:text-destructive-foreground"
              >
                <LogOut className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Logout</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {tableMissing && (
          <div className="mb-6 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold text-foreground">
                Supabase `guides` table not detected yet — running in local browser mode
              </p>
              <p className="text-muted-foreground mt-1">
                You can write, format, and preview guides right now (saved in this browser). To sync guides across all visitors in Supabase, run{" "}
                <code className="px-1.5 py-0.5 rounded bg-muted text-xs">supabase/guides-schema.sql</code>{" "}
                in your Supabase SQL Editor.
              </p>
            </div>
          </div>
        )}

        {mode === "list" ? (
          <>
            {/* Top Header & Create Button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
              <div>
                <h1 className="text-3xl font-bold text-foreground flex items-center gap-2.5">
                  <BookOpen className="h-7 w-7 text-primary" />
                  Animal Guide Book
                </h1>
                <p className="text-muted-foreground mt-1">
                  Write, format, and publish care guides for every animal at FinZoo.
                </p>
              </div>
              <Button
                onClick={startNewGuide}
                className="bg-primary text-primary-foreground hover:bg-primary/90 shrink-0"
              >
                <Plus className="h-4 w-4 mr-2" />
                Write New Guide
              </Button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
              <div className="bg-card rounded-xl p-4 border border-border">
                <div className="text-2xl font-bold text-foreground">{guides.length}</div>
                <div className="text-sm text-muted-foreground">Total Guides</div>
              </div>
              <div className="bg-card rounded-xl p-4 border border-primary/20">
                <div className="text-2xl font-bold text-primary">{publishedCount}</div>
                <div className="text-sm text-muted-foreground">Published</div>
              </div>
              <div className="bg-card rounded-xl p-4 border border-border">
                <div className="text-2xl font-bold text-muted-foreground">{draftCount}</div>
                <div className="text-sm text-muted-foreground">Drafts</div>
              </div>
              <div className="bg-card rounded-xl p-4 border border-border">
                <div className="text-2xl font-bold text-foreground">{availableSpecies.length}</div>
                <div className="text-sm text-muted-foreground">Animal Types</div>
              </div>
            </div>

            {/* Search & Species Filter */}
            <div className="flex flex-col sm:flex-row gap-3 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search guides by title, animal, or summary..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={speciesFilter} onValueChange={setSpeciesFilter}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Filter by animal" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Animals</SelectItem>
                  {availableSpecies.map((sp) => (
                    <SelectItem key={sp} value={sp}>
                      {sp}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Guides Grid */}
            {guidesLoading ? (
              <div className="py-16 text-center text-muted-foreground">
                Loading guides...
              </div>
            ) : filteredGuides.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card/50 p-12 text-center">
                <BookOpen className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-foreground">
                  {guides.length === 0 ? "No guides written yet" : "No matching guides found"}
                </h3>
                <p className="text-sm text-muted-foreground mt-1 mb-6 max-w-md mx-auto">
                  {guides.length === 0
                    ? "Create your first animal care guide with rich sections, bullet points, bold highlights, and emojis."
                    : "Try adjusting your search or animal filter."}
                </p>
                {guides.length === 0 && (
                  <Button onClick={startNewGuide}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create First Guide
                  </Button>
                )}
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredGuides.map((guide) => (
                  <div
                    key={guide.id}
                    className="rounded-xl border border-border bg-card overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow"
                  >
                    {guide.cover_image && (
                      <div className="h-36 w-full overflow-hidden border-b border-border bg-muted">
                        <img
                          src={guide.cover_image}
                          alt={guide.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                          <span>{guide.emoji}</span>
                          <span>{guide.animal_species}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {guide.title_si && (
                            <Badge variant="outline" className="text-[11px] border-primary/30 text-primary">
                              සිංහල ✓
                            </Badge>
                          )}
                          <Badge
                            variant={guide.is_published ? "default" : "secondary"}
                            className="text-xs"
                          >
                            {guide.is_published ? "Published" : "Draft"}
                          </Badge>
                        </div>
                      </div>

                      <h3 className="text-lg font-bold text-foreground line-clamp-2">
                        {guide.title}
                      </h3>
                      {guide.summary && (
                        <p className="text-sm text-muted-foreground mt-1.5 line-clamp-2">
                          {guide.summary}
                        </p>
                      )}
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-3">
                        <Layers className="h-3.5 w-3.5" />
                        <span>
                          {guide.sections.length}{" "}
                          {guide.sections.length === 1 ? "section" : "sections"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t border-border">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        onClick={() => startEditGuide(guide)}
                      >
                        <Edit3 className="h-3.5 w-3.5 mr-1.5" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => togglePublish(guide.id)}
                        title={guide.is_published ? "Unpublish (move to Draft)" : "Publish"}
                      >
                        {guide.is_published ? (
                          <EyeOff className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <Eye className="h-4 w-4 text-primary" />
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => setDeleteTarget(guide)}
                        title="Delete guide"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          /* Create / Edit Guide View */
          <form onSubmit={handleSaveGuide} className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setMode("list")
                    setStatusMessage(null)
                  }}
                >
                  <ArrowLeft className="h-4 w-4 mr-1.5" />
                  All Guides
                </Button>
                <h1 className="text-2xl font-bold text-foreground">
                  {editingId ? "Edit Guide" : "Write New Guide"}
                </h1>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Switch
                    id="publish-switch"
                    checked={isPublished}
                    onCheckedChange={setIsPublished}
                  />
                  <Label htmlFor="publish-switch" className="text-sm font-medium cursor-pointer">
                    {isPublished ? "Published" : "Draft"}
                  </Label>
                </div>

                <Button type="submit" disabled={isSaving || isTranslating} className="min-w-[140px]">
                  <Save className="h-4 w-4 mr-2" />
                  {isSaving
                    ? "Saving..."
                    : isTranslating
                    ? "Translating..."
                    : editingId
                    ? "Update Guide"
                    : "Save Guide"}
                </Button>
              </div>
            </div>

            {/* Language Toggle Bar (English / සිංහල) */}
            <div className="rounded-xl border border-border bg-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Languages className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium text-foreground">Editing Language:</span>
                <div className="inline-flex rounded-lg border border-border p-0.5 bg-muted/40">
                  <button
                    type="button"
                    onClick={() => setEditorLang("en")}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                      editorLang === "en"
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorLang("si")}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                      editorLang === "si"
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    සිංහල (Sinhala)
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground hidden sm:inline">
                  Saving English auto-translates to Sinhala
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isTranslating || !title.trim()}
                  onClick={async () => {
                    const ok = await runSinhalaTranslation(editingId || undefined)
                    setStatusMessage(
                      ok
                        ? { type: "success", text: "Translated to Sinhala (සිංහල)!" }
                        : { type: "error", text: "Sinhala translation failed. Please check your AI API key." }
                    )
                  }}
                >
                  <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${isTranslating ? "animate-spin" : ""}`} />
                  {isTranslating ? "Translating..." : "Translate / Re-translate to සිංහල"}
                </Button>
              </div>
            </div>

            {statusMessage && (
              <div
                className={`rounded-xl border p-3.5 flex items-center gap-2.5 text-sm ${
                  statusMessage.type === "success"
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-destructive/30 bg-destructive/10 text-destructive"
                }`}
              >
                {statusMessage.type === "success" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                )}
                <span>{statusMessage.text}</span>
              </div>
            )}

            {/* Metadata Card */}
            <div className="rounded-xl border border-border bg-card p-5 grid gap-4 sm:grid-cols-12">
              <div className="sm:col-span-7 space-y-2">
                <Label htmlFor="guide-title">Guide Title *</Label>
                <div className="flex gap-2">
                  <Popover open={emojiPopoverOpen} onOpenChange={setEmojiPopoverOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        className="h-10 px-3 text-xl shrink-0"
                        title="Choose guide icon"
                      >
                        {emoji}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-64 p-2" align="start">
                      <div className="grid grid-cols-8 gap-1">
                        {GUIDE_EMOJIS.map((em) => (
                          <button
                            key={em}
                            type="button"
                            onClick={() => {
                              setEmoji(em)
                              setEmojiPopoverOpen(false)
                            }}
                            className="h-8 w-8 rounded hover:bg-accent flex items-center justify-center text-lg"
                          >
                            {em}
                          </button>
                        ))}
                      </div>
                    </PopoverContent>
                  </Popover>

                  <Input
                    id="guide-title"
                    value={editorLang === "en" ? title : titleSi}
                    onChange={(e) =>
                      editorLang === "en"
                        ? setTitle(e.target.value)
                        : setTitleSi(e.target.value)
                    }
                    placeholder={
                      editorLang === "en"
                        ? "e.g., Complete Guppy Fish Care & Tank Setup"
                        : "සිංහල මාතෘකාව (auto-generated on save, or type manually)"
                    }
                    required={editorLang === "en"}
                  />
                </div>
              </div>

              <div className="sm:col-span-5 space-y-2">
                <Label htmlFor="animal-species">Animal / Species *</Label>
                <div className="flex gap-2">
                  <Select value={animalSpecies} onValueChange={setAnimalSpecies}>
                    <SelectTrigger id="animal-species" className="w-full">
                      <SelectValue placeholder="Select animal" />
                    </SelectTrigger>
                    <SelectContent>
                      {ANIMAL_SPECIES_OPTIONS.map((sp) => (
                        <SelectItem key={sp} value={sp}>
                          {sp}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {animalSpecies === "Other" && (
                    <Input
                      value={customSpecies}
                      onChange={(e) => setCustomSpecies(e.target.value)}
                      placeholder="Animal name"
                      className="w-40"
                    />
                  )}
                </div>
              </div>

              <div className="sm:col-span-12 space-y-2">
                <Label htmlFor="guide-summary">
                  {editorLang === "en"
                    ? "Short Summary (shown on Guide Book cards)"
                    : "Short Summary — සිංහල (shown on Guide Book cards)"}
                </Label>
                <Input
                  id="guide-summary"
                  value={editorLang === "en" ? summary : summarySi}
                  onChange={(e) =>
                    editorLang === "en"
                      ? setSummary(e.target.value)
                      : setSummarySi(e.target.value)
                  }
                  placeholder={
                    editorLang === "en"
                      ? "A quick overview of what readers will learn in this guide..."
                      : "සිංහල සාරාංශය (auto-generated on save, or type manually)..."
                  }
                />
              </div>

              {/* Cover Picture */}
              <div className="sm:col-span-12 space-y-2 pt-2 border-t border-border">
                <Label className="flex items-center gap-1.5">
                  <ImagePlus className="h-4 w-4 text-primary" />
                  <span>Card Cover Picture (optional)</span>
                </Label>

                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    if (coverInputRef.current) coverInputRef.current.value = ""
                    if (!file) return
                    setCoverError(null)
                    setIsUploadingCover(true)
                    try {
                      const url = await uploadGuideImage(file)
                      setCoverImage(url)
                    } catch (err: any) {
                      setCoverError(err?.message || "Failed to upload cover image")
                    } finally {
                      setIsUploadingCover(false)
                    }
                  }}
                />

                <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isUploadingCover}
                    onClick={() => coverInputRef.current?.click()}
                    className="shrink-0"
                  >
                    {isUploadingCover ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4 mr-2" />
                        Upload Cover Image
                      </>
                    )}
                  </Button>

                  <Input
                    value={coverImage}
                    onChange={(e) => {
                      setCoverImage(e.target.value)
                      setCoverError(null)
                    }}
                    placeholder="Or paste cover image URL (https://...)"
                    className="flex-1"
                  />

                  {coverImage && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive shrink-0"
                      onClick={() => setCoverImage("")}
                    >
                      <X className="h-4 w-4 mr-1" />
                      Remove
                    </Button>
                  )}
                </div>

                {coverError && (
                  <p className="text-xs text-destructive">{coverError}</p>
                )}

                {coverImage && (
                  <div className="mt-2 relative w-full max-w-sm h-40 rounded-xl overflow-hidden border border-border bg-muted">
                    <img
                      src={coverImage}
                      alt="Guide cover preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Rich Text Multi-Section Editor */}
            {editorLang === "si" && sectionsSi.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center space-y-3">
                <Languages className="h-10 w-10 text-muted-foreground/50 mx-auto" />
                <p className="text-sm font-medium text-foreground">
                  No Sinhala translation generated yet
                </p>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                  Save the English guide or click &ldquo;Translate / Re-translate to සිංහල&rdquo; above to automatically translate all sections into Sinhala.
                </p>
              </div>
            ) : (
              <GuideRichEditor
                key={`editor-${editorLang}`}
                sections={editorLang === "en" ? sections : sectionsSi}
                onChange={editorLang === "en" ? setSections : setSectionsSi}
                guideTitle={editorLang === "en" ? title : titleSi || title}
                guideEmoji={emoji}
                animalSpecies={
                  animalSpecies === "Other" && customSpecies.trim()
                    ? customSpecies.trim()
                    : animalSpecies
                }
                guideSummary={editorLang === "en" ? summary : summarySi || summary}
                coverImage={coverImage || null}
              />
            )}
          </form>
        )}
      </main>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Guide</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &ldquo;{deleteTarget?.title}&rdquo;? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Logout Confirmation */}
      <AlertDialog open={logoutConfirm} onOpenChange={setLogoutConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Logout</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to log out of the admin panel?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={logout}>Logout</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
