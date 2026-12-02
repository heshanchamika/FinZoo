"use client"

import { useState, useMemo, useEffect } from "react"
import Link from "next/link"
import { BookOpen, Search, Layers, ArrowRight, PenSquare, Calendar, Languages } from "lucide-react"
import { Header } from "@/components/landing/header"
import { Footer } from "@/components/landing/footer"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useGuides } from "@/lib/guides-context"
import { useAuth } from "@/lib/auth-context"
import { useLoader } from "@/lib/loader-context"

const LANG_STORAGE_KEY = "finzoo_guide_lang"

export default function GuideBookPage() {
  const { guides, loading } = useGuides()
  const { isAdmin } = useAuth()
  const { startLoading } = useLoader()

  const [searchQuery, setSearchQuery] = useState("")
  const [selectedSpecies, setSelectedSpecies] = useState<string>("All")
  const [lang, setLang] = useState<"en" | "si">("en")

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY)
      if (saved === "si" || saved === "en") {
        setLang(saved)
      }
    } catch {
      // Ignore storage errors
    }
  }, [])

  const handleLangChange = (nextLang: "en" | "si") => {
    setLang(nextLang)
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang)
    } catch {
      // Ignore storage errors
    }
  }

  const publishedGuides = useMemo(
    () => guides.filter((g) => g.is_published),
    [guides]
  )

  const speciesTabs = useMemo(() => {
    const counts = new Map<string, number>()
    publishedGuides.forEach((g) => {
      counts.set(g.animal_species, (counts.get(g.animal_species) || 0) + 1)
    })
    return ["All", ...Array.from(counts.keys()).sort()]
  }, [publishedGuides])

  const filteredGuides = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return publishedGuides.filter((g) => {
      const matchesSpecies =
        selectedSpecies === "All" || g.animal_species === selectedSpecies
      const matchesSearch =
        !q ||
        g.title.toLowerCase().includes(q) ||
        (g.title_si || "").toLowerCase().includes(q) ||
        g.animal_species.toLowerCase().includes(q) ||
        (g.summary || "").toLowerCase().includes(q) ||
        (g.summary_si || "").toLowerCase().includes(q) ||
        g.sections.some(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            s.content.toLowerCase().includes(q)
        )
      return matchesSpecies && matchesSearch
    })
  }, [publishedGuides, selectedSpecies, searchQuery])

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header variant="white" />

      <main className="flex-1 pt-24 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        {/* Hero / Header */}
        <div className="text-center space-y-4 mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium">
            <BookOpen className="h-4 w-4" />
            <span>FinZoo Care Library</span>
          </div>
          <h1 className="text-4xl font-bold tracking-tight lg:text-5xl">
            {lang === "si" ? (
              <>
                සත්ව <span className="text-primary">මාර්ගෝපදේශ පොත</span>
              </>
            ) : (
              <>
                Animal <span className="text-primary">Guide Book</span>
              </>
            )}
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
            {lang === "si"
              ? "ඔබේ සුරතල් සතුන් සතුටින් හා සෞඛ්‍ය සම්පන්නව රැකබලා ගැනීමට FinZoo විශේෂඥයින් විසින් සකසන ලද උපදෙස් මාලාව."
              : "Step-by-step care, feeding, and habitat guides written by our FinZoo specialists to help your companions thrive."}
          </p>

          {/* Language Toggle + Admin Shortcut */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card p-1 shadow-sm">
              <Languages className="h-4 w-4 text-primary ml-2.5 mr-1" />
              <button
                type="button"
                onClick={() => handleLangChange("en")}
                className={`px-3.5 py-1 rounded-full text-xs sm:text-sm font-semibold transition-all ${
                  lang === "en"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => handleLangChange("si")}
                className={`px-3.5 py-1 rounded-full text-xs sm:text-sm font-semibold transition-all ${
                  lang === "si"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                සිංහල
              </button>
            </div>

            {isAdmin && (
              <Button asChild variant="outline" size="sm" className="rounded-full">
                <Link href="/admin/guides" onClick={() => startLoading()}>
                  <PenSquare className="h-4 w-4 mr-2" />
                  Manage &amp; Write Guides
                </Link>
              </Button>
            )}
          </div>
        </div>

        {/* Search & Species Filter Pills */}
        <div className="space-y-4 mb-10">
          <div className="relative max-w-xl mx-auto">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder={
                lang === "si"
                  ? "සතුන් හෝ මාර්ගෝපදේශ සොයන්න..."
                  : "Search guides by animal, topic, or keyword..."
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-11 bg-card"
            />
          </div>

          {speciesTabs.length > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {speciesTabs.map((sp) => {
                const active = selectedSpecies === sp
                return (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSelectedSpecies(sp)}
                    className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                      active
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "bg-card border border-border text-muted-foreground hover:text-foreground hover:border-primary/40"
                    }`}
                  >
                    {sp}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Guides Grid */}
        {loading ? (
          <div className="py-20 text-center text-muted-foreground">
            Loading guides...
          </div>
        ) : filteredGuides.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card/50 p-12 text-center max-w-xl mx-auto">
            <BookOpen className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-foreground">
              {publishedGuides.length === 0
                ? "No guides published yet"
                : "No guides match your search"}
            </h2>
            <p className="text-muted-foreground mt-2 text-sm">
              {publishedGuides.length === 0
                ? "Our team is preparing detailed animal care guides. Check back soon!"
                : "Try clearing your search or selecting another animal category."}
            </p>
            {selectedSpecies !== "All" || searchQuery ? (
              <Button
                variant="outline"
                size="sm"
                className="mt-5"
                onClick={() => {
                  setSelectedSpecies("All")
                  setSearchQuery("")
                }}
              >
                Reset Filters
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredGuides.map((guide) => {
              const useSi = lang === "si" && Boolean(guide.title_si)
              const displayTitle = useSi ? guide.title_si! : guide.title
              const displaySummary = useSi
                ? guide.summary_si || guide.summary
                : guide.summary
              const displaySections =
                useSi && guide.sections_si.length > 0
                  ? guide.sections_si
                  : guide.sections

              return (
                <Link
                  key={guide.id}
                  href={`/guide-book/${guide.id}`}
                  onClick={() => startLoading()}
                  className="group rounded-2xl border border-border bg-card overflow-hidden flex flex-col justify-between hover:border-primary/50 hover:shadow-lg transition-all duration-200"
                >
                  <div>
                    {guide.cover_image && (
                      <div className="h-44 w-full overflow-hidden border-b border-border bg-muted">
                        <img
                          src={guide.cover_image}
                          alt={displayTitle}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                    )}
                    <div className="p-6 pb-0">
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <Badge
                        variant="secondary"
                        className="bg-primary/10 text-primary hover:bg-primary/15 px-3 py-1 text-xs font-semibold"
                      >
                        <span className="mr-1.5 text-sm">{guide.emoji}</span>
                        {guide.animal_species}
                      </Badge>
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Layers className="h-3.5 w-3.5" />
                        {displaySections.length}{" "}
                        {displaySections.length === 1 ? "section" : "sections"}
                      </span>
                    </div>

                    <h2 className="text-xl font-bold text-card-foreground group-hover:text-primary transition-colors line-clamp-2">
                      {displayTitle}
                    </h2>

                    {displaySummary ? (
                      <p className="text-sm text-muted-foreground mt-2 line-clamp-3">
                        {displaySummary}
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground mt-2">
                        Explore complete care instructions and tips for {guide.animal_species}.
                      </p>
                    )}

                    {displaySections.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-4">
                        {displaySections.slice(0, 3).map((sec) => (
                          <span
                            key={sec.id}
                            className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md bg-muted text-muted-foreground"
                          >
                            <span>{sec.emoji}</span>
                            <span className="max-w-[110px] truncate">{sec.title}</span>
                          </span>
                        ))}
                        {displaySections.length > 3 && (
                          <span className="text-[11px] px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
                            +{displaySections.length - 3} more
                          </span>
                        )}
                      </div>
                    )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between px-6 py-4 mt-5 border-t border-border text-sm">
                    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5" />
                      {new Date(guide.updated_at).toLocaleDateString()}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-primary group-hover:translate-x-0.5 transition-transform">
                      {lang === "si" ? "කියවන්න" : "Read Guide"}
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}
