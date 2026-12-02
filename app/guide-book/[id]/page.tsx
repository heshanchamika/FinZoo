"use client"

import { useState, useEffect } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, BookOpen, Calendar, Layers, PenSquare, Languages } from "lucide-react"
import { Header } from "@/components/landing/header"
import { Footer } from "@/components/landing/footer"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useGuides } from "@/lib/guides-context"
import { useAuth } from "@/lib/auth-context"
import { useLoader } from "@/lib/loader-context"

const LANG_STORAGE_KEY = "finzoo_guide_lang"

export default function GuideDetailPage() {
  const params = useParams<{ id: string }>()
  const { getGuideById, loading } = useGuides()
  const { isAdmin } = useAuth()
  const { startLoading } = useLoader()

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

  const guide = params?.id ? getGuideById(params.id) : undefined

  const hasSinhala = Boolean(guide?.title_si && guide?.sections_si?.length)
  const useSinhala = lang === "si" && hasSinhala

  const displayTitle = guide ? (useSinhala ? guide.title_si! : guide.title) : ""
  const displaySummary = guide
    ? useSinhala
      ? guide.summary_si || guide.summary
      : guide.summary
    : null
  const displaySections = guide
    ? useSinhala
      ? guide.sections_si
      : guide.sections
    : []

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(`guide-section-${sectionId}`)
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 96
      window.scrollTo({ top, behavior: "smooth" })
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header variant="white" />

      <main className="flex-1 pt-24 pb-16 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto w-full">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <Button asChild variant="ghost" size="sm" className="-ml-2">
            <Link href="/guide-book" onClick={() => startLoading()}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              {lang === "si" ? "ආපසු මාර්ගෝපදේශ වෙත" : "Back to Guide Book"}
            </Link>
          </Button>

          <div className="flex items-center gap-3">
            {/* English / සිංහල Toggle */}
            <div className="inline-flex items-center gap-1 rounded-full border border-border bg-card p-1 shadow-sm">
              <Languages className="h-3.5 w-3.5 text-primary ml-2 mr-0.5" />
              <button
                type="button"
                onClick={() => handleLangChange("en")}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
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
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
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
                  Edit in Admin
                </Link>
              </Button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="py-20 text-center text-muted-foreground">
            Loading guide...
          </div>
        ) : !guide ? (
          <div className="rounded-2xl border border-dashed border-border bg-card/50 p-12 text-center">
            <BookOpen className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-foreground">Guide not found</h1>
            <p className="text-muted-foreground mt-2 text-sm">
              This guide may have been removed or is not currently published.
            </p>
            <Button asChild className="mt-6">
              <Link href="/guide-book">Browse All Guides</Link>
            </Button>
          </div>
        ) : (
          <article className="space-y-8">
            {lang === "si" && !hasSinhala && (
              <div className="rounded-xl border border-border bg-muted/40 px-4 py-2.5 text-xs text-muted-foreground">
                Sinhala translation is not available for this guide yet — showing English version.
              </div>
            )}

            {/* Guide Header */}
            <header className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
              {guide.cover_image && (
                <div className="w-full h-56 sm:h-72 overflow-hidden border-b border-border bg-muted">
                  <img
                    src={guide.cover_image}
                    alt={displayTitle}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <Badge className="bg-primary/10 text-primary hover:bg-primary/15 px-3 py-1 text-sm font-semibold border-0">
                  <span className="mr-1.5">{guide.emoji}</span>
                  {guide.animal_species} Care Guide
                </Badge>
                {!guide.is_published && (
                  <Badge variant="secondary">Draft Preview</Badge>
                )}
              </div>

              <h1 className="text-3xl sm:text-4xl font-bold text-foreground tracking-tight">
                {displayTitle}
              </h1>

              {displaySummary && (
                <p className="text-muted-foreground text-base sm:text-lg mt-3 leading-relaxed">
                  {displaySummary}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-5 mt-5 pt-5 border-t border-border text-xs sm:text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Layers className="h-4 w-4 text-primary" />
                  {displaySections.length}{" "}
                  {displaySections.length === 1 ? "Section" : "Sections"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-primary" />
                  Updated {new Date(guide.updated_at).toLocaleDateString()}
                </span>
              </div>

              {/* Section Jump Navigation */}
              {displaySections.length > 1 && (
                <div className="mt-6 pt-5 border-t border-border">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
                    {useSinhala ? "කොටස් වෙත යන්න" : "Jump to Section"}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {displaySections.map((sec, idx) => (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => scrollToSection(sec.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-muted/70 hover:bg-primary/10 hover:text-primary text-sm font-medium transition-colors"
                      >
                        <span>{sec.emoji}</span>
                        <span>{sec.title || `Section ${idx + 1}`}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              </div>
            </header>

            {/* Guide Sections */}
            <div className="space-y-6">
              {displaySections.map((sec, idx) => (
                <section
                  key={sec.id}
                  id={`guide-section-${sec.id}`}
                  className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm"
                >
                  <h2 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2.5 pb-4 mb-5 border-b border-border">
                    <span className="text-2xl">{sec.emoji}</span>
                    <span>{sec.title || `Section ${idx + 1}`}</span>
                  </h2>
                  <div
                    className="guide-prose text-sm sm:text-base"
                    dangerouslySetInnerHTML={{ __html: sec.content }}
                  />
                </section>
              ))}
            </div>
          </article>
        )}
      </main>

      <Footer />
    </div>
  )
}
