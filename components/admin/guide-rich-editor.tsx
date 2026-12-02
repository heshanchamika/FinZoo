"use client"

import React, { useState, useRef, useEffect } from "react"
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  Heading2,
  Heading3,
  Pilcrow,
  Quote,
  Minus,
  Smile,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Undo2,
  Redo2,
  RemoveFormatting,
  Eye,
  Edit3,
  Sparkles,
  Highlighter,
  ImagePlus,
  Upload,
  Loader2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { createClient } from "@/lib/supabase/client"
import type { GuideSection } from "@/lib/types"

const EMOJI_CATEGORIES = [
  {
    label: "Animals",
    emojis: ["🐾", "🐠", "🐟", "🐡", "🐕", "🐈", "🐇", "🐓", "🐦", "🦜", "🐢", "🐹", "🦎", "🐍", "🦆", "🦔"],
  },
  {
    label: "Care & Habitat",
    emojis: ["🏠", "🌿", "💧", "🌡️", "☀️", "🌙", "🛏️", "🧼", "🪴", "🪵", "🪨", "🌊", "❄️", "🔥"],
  },
  {
    label: "Food & Health",
    emojis: ["🍽️", "🥬", "🥕", "🌾", "🪱", "💊", "🩺", "🩹", "⚖️", "🧪", "🛡️", "💪"],
  },
  {
    label: "Highlights",
    emojis: ["💡", "📌", "⚠️", "✅", "❌", "⭐", "❤️", "✨", "🎯", "📝", "🔔", "👉"],
  },
]

const SECTION_EMOJIS = ["📌", "🏠", "🍽️", "🩺", "🐣", "🌿", "💧", "🌡️", "💡", "⚠️", "✨", "🧼", "🎯", "❤️"]

function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
}

async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ""))
    reader.onerror = () => reject(new Error("Failed to read image file"))
    reader.readAsDataURL(file)
  })
}

export async function uploadGuideImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select an image file (JPG, PNG, GIF, WebP)")
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Image must be less than 5MB")
  }

  try {
    const supabase = createClient()
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg"
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`
    const filePath = `guides/${fileName}`

    const { error } = await supabase.storage
      .from("pet-images")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
      })

    if (error) throw error

    const {
      data: { publicUrl },
    } = supabase.storage.from("pet-images").getPublicUrl(filePath)

    return publicUrl
  } catch {
    // Fallback to embedded data URL if storage bucket is unavailable in local mode
    return fileToDataUrl(file)
  }
}

interface GuideRichEditorProps {
  sections: GuideSection[]
  onChange: (sections: GuideSection[]) => void
  guideTitle?: string
  guideEmoji?: string
  animalSpecies?: string
  guideSummary?: string
  coverImage?: string | null
}

export function GuideRichEditor({
  sections,
  onChange,
  guideTitle,
  guideEmoji,
  animalSpecies,
  guideSummary,
  coverImage,
}: GuideRichEditorProps) {
  const [activeSectionId, setActiveSectionId] = useState<string>(sections[0]?.id || "")
  const [previewMode, setPreviewMode] = useState(false)
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [sectionEmojiOpen, setSectionEmojiOpen] = useState(false)
  const [imageOpen, setImageOpen] = useState(false)
  const [imageUrl, setImageUrl] = useState("")
  const [imageCaption, setImageCaption] = useState("")
  const [imageSize, setImageSize] = useState<"full" | "medium" | "compact">("medium")
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const [imageError, setImageError] = useState<string | null>(null)
  const [hasSelectedImage, setHasSelectedImage] = useState(false)
  const [selectedImageSize, setSelectedImageSize] = useState<"compact" | "medium" | "full">("medium")
  const imageFileInputRef = useRef<HTMLInputElement>(null)
  const selectedFigureRef = useRef<HTMLElement | null>(null)
  const editorRef = useRef<HTMLDivElement>(null)
  const savedSelectionRef = useRef<Range | null>(null)

  const activeIndex = sections.findIndex((s) => s.id === activeSectionId)
  const activeSection = activeIndex >= 0 ? sections[activeIndex] : sections[0]

  // Keep activeSectionId valid if sections change externally
  useEffect(() => {
    if (sections.length > 0 && !sections.some((s) => s.id === activeSectionId)) {
      setActiveSectionId(sections[0].id)
    }
  }, [sections, activeSectionId])

  // Sync editor DOM only when switching sections or exiting preview
  useEffect(() => {
    selectedFigureRef.current = null
    setHasSelectedImage(false)
    if (!previewMode && editorRef.current && activeSection) {
      if (editorRef.current.innerHTML !== activeSection.content) {
        editorRef.current.innerHTML = activeSection.content || ""
      }
    }
  }, [activeSection?.id, previewMode])

  const saveSelection = () => {
    const sel = window.getSelection()
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0)
      if (editorRef.current && editorRef.current.contains(range.commonAncestorContainer)) {
        savedSelectionRef.current = range.cloneRange()
      }
    }
  }

  const restoreSelection = () => {
    const sel = window.getSelection()
    if (sel && savedSelectionRef.current) {
      sel.removeAllRanges()
      sel.addRange(savedSelectionRef.current)
    }
  }

  const syncContent = () => {
    if (!editorRef.current || !activeSection) return
    const html = editorRef.current.innerHTML.replace(/\sdata-selected="true"/g, "")
    onChange(
      sections.map((s) => (s.id === activeSection.id ? { ...s, content: html } : s))
    )
  }

  const execCmd = (command: string, value?: string) => {
    editorRef.current?.focus()
    restoreSelection()
    document.execCommand(command, false, value)
    saveSelection()
    syncContent()
  }

  const insertEmoji = (emoji: string) => {
    editorRef.current?.focus()
    restoreSelection()
    const inserted = document.execCommand("insertText", false, emoji)
    if (!inserted && editorRef.current) {
      editorRef.current.innerHTML += emoji
    }
    saveSelection()
    syncContent()
    setEmojiOpen(false)
  }

  const insertCallout = () => {
    editorRef.current?.focus()
    restoreSelection()
    const html = `<blockquote><strong>💡 Tip:</strong> Write an important care note here...</blockquote><p><br></p>`
    document.execCommand("insertHTML", false, html)
    saveSelection()
    syncContent()
  }

  const insertDivider = () => {
    editorRef.current?.focus()
    restoreSelection()
    document.execCommand("insertHTML", false, `<hr><p><br></p>`)
    saveSelection()
    syncContent()
  }

  const insertImageAtCursor = (
    src: string,
    captionText = "",
    size: "full" | "medium" | "compact" = "medium"
  ) => {
    const safeSrc = escapeHtmlAttr(src.trim())
    if (!safeSrc) return
    const safeCaption = escapeHtmlAttr(captionText.trim())
    const captionHtml = safeCaption ? `<figcaption>${safeCaption}</figcaption>` : ""
    const html = `<figure class="guide-image-figure guide-img-${size}"><img src="${safeSrc}" alt="${safeCaption || "Guide illustration"}" />${captionHtml}</figure><p><br></p>`

    editorRef.current?.focus()
    restoreSelection()
    const inserted = document.execCommand("insertHTML", false, html)
    if (!inserted && editorRef.current) {
      editorRef.current.innerHTML += html
    }
    saveSelection()
    syncContent()
  }

  const handleImageFileSelected = async (file: File) => {
    setImageError(null)
    setIsUploadingImage(true)
    try {
      const uploadedUrl = await uploadGuideImage(file)
      setImageUrl(uploadedUrl)
    } catch (err: any) {
      setImageError(err?.message || "Failed to upload image")
    } finally {
      setIsUploadingImage(false)
    }
  }

  const handleInsertImageSubmit = () => {
    if (!imageUrl.trim()) {
      setImageError("Please upload an image or paste an image URL.")
      return
    }
    insertImageAtCursor(imageUrl, imageCaption, imageSize)
    setImageUrl("")
    setImageCaption("")
    setImageError(null)
    setImageOpen(false)
  }

  const handleEditorPaste = async (e: React.ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.items
    if (!items) return
    for (const item of Array.from(items)) {
      if (item.type.startsWith("image/")) {
        e.preventDefault()
        const file = item.getAsFile()
        if (!file) return
        try {
          saveSelection()
          const url = await uploadGuideImage(file)
          insertImageAtCursor(url, "", "medium")
        } catch {
          // Ignore failed paste upload
        }
        return
      }
    }
  }

  const handleEditorDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    const files = e.dataTransfer?.files
    if (!files || files.length === 0) return
    const imageFile = Array.from(files).find((f) => f.type.startsWith("image/"))
    if (!imageFile) return
    e.preventDefault()
    try {
      saveSelection()
      const url = await uploadGuideImage(imageFile)
      insertImageAtCursor(url, "", "medium")
    } catch {
      // Ignore failed drop upload
    }
  }

  const clearSelectedImage = () => {
    if (selectedFigureRef.current) {
      selectedFigureRef.current.removeAttribute("data-selected")
    }
    selectedFigureRef.current = null
    setHasSelectedImage(false)
  }

  const handleEditorClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement
    const figure = target.closest("figure.guide-image-figure") as HTMLElement | null
    const img = target.tagName === "IMG" ? (target as HTMLElement) : null
    const el = figure || img

    if (el && editorRef.current?.contains(el)) {
      if (selectedFigureRef.current && selectedFigureRef.current !== el) {
        selectedFigureRef.current.removeAttribute("data-selected")
      }
      selectedFigureRef.current = el
      el.setAttribute("data-selected", "true")
      if (el.classList.contains("guide-img-compact")) setSelectedImageSize("compact")
      else if (el.classList.contains("guide-img-full")) setSelectedImageSize("full")
      else setSelectedImageSize("medium")
      setHasSelectedImage(true)
    } else {
      clearSelectedImage()
    }
  }

  const handleRemoveSelectedImage = () => {
    if (selectedFigureRef.current) {
      selectedFigureRef.current.remove()
      selectedFigureRef.current = null
      setHasSelectedImage(false)
      syncContent()
      editorRef.current?.focus()
    }
  }

  const handleResizeSelectedImage = (size: "compact" | "medium" | "full") => {
    const el = selectedFigureRef.current
    if (!el) return
    el.classList.remove("guide-img-compact", "guide-img-medium", "guide-img-full")
    el.classList.add(`guide-img-${size}`)
    setSelectedImageSize(size)
    syncContent()
  }

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (hasSelectedImage && (e.key === "Backspace" || e.key === "Delete")) {
      e.preventDefault()
      handleRemoveSelectedImage()
    }
  }

  const toggleHighlight = () => {
    editorRef.current?.focus()
    restoreSelection()

    const sel = window.getSelection()
    const range = sel && sel.rangeCount > 0 ? sel.getRangeAt(0) : null

    const hasInlineBg = (el: HTMLElement | null): HTMLElement | null => {
      let curr: HTMLElement | null = el
      while (curr && curr !== editorRef.current) {
        const bg = curr.style?.backgroundColor
        if (bg && bg !== "transparent" && bg !== "inherit" && bg !== "rgba(0, 0, 0, 0)") {
          return curr
        }
        if (curr.tagName === "MARK") return curr
        curr = curr.parentElement
      }
      return null
    }

    const startEl = range
      ? range.startContainer.nodeType === Node.TEXT_NODE
        ? range.startContainer.parentElement
        : (range.startContainer as HTMLElement)
      : null

    const bgAncestor = hasInlineBg(startEl)
    const cmdVal = (document.queryCommandValue("hiliteColor") || "").toLowerCase()
    const isYellowCmd =
      cmdVal.includes("254, 240, 138") || cmdVal === "#fef08a"

    if (bgAncestor || isYellowCmd) {
      document.execCommand("hiliteColor", false, "transparent")
      if (bgAncestor && range && range.toString().trim() === bgAncestor.textContent?.trim()) {
        bgAncestor.style.backgroundColor = ""
      }
      // Clean up any leftover transparent/empty highlight spans
      if (editorRef.current) {
        const spans = editorRef.current.querySelectorAll("span, mark")
        spans.forEach((node) => {
          const el = node as HTMLElement
          const bg = el.style.backgroundColor
          if (bg === "transparent" || bg === "inherit" || bg === "rgba(0, 0, 0, 0)") {
            el.style.backgroundColor = ""
          }
          if (
            (el.tagName === "SPAN" || el.tagName === "MARK") &&
            !el.getAttribute("style") &&
            el.attributes.length === 0
          ) {
            const parent = el.parentNode
            if (parent) {
              while (el.firstChild) parent.insertBefore(el.firstChild, el)
              parent.removeChild(el)
            }
          }
        })
      }
    } else {
      document.execCommand("hiliteColor", false, "#fef08a")
    }

    saveSelection()
    syncContent()
  }

  const handleAddSection = () => {
    const newId = `section-${Date.now()}`
    const newSection: GuideSection = {
      id: newId,
      title: `New Section ${sections.length + 1}`,
      emoji: "📌",
      content: "",
    }
    onChange([...sections, newSection])
    setActiveSectionId(newId)
    setPreviewMode(false)
  }

  const handleAddCareTemplate = () => {
    const templateSections: GuideSection[] = [
      {
        id: `section-${Date.now()}-1`,
        title: "Habitat & Setup",
        emoji: "🏠",
        content: "<p>Describe the ideal living space, temperature, and environment.</p><ul><li>Space requirements</li><li>Temperature &amp; lighting</li></ul>",
      },
      {
        id: `section-${Date.now()}-2`,
        title: "Diet & Feeding",
        emoji: "🍽️",
        content: "<p>Outline daily feeding schedule, recommended food, and fresh water needs.</p><ul><li>Main diet</li><li>Safe treats &amp; foods to avoid</li></ul>",
      },
      {
        id: `section-${Date.now()}-3`,
        title: "Health & Grooming",
        emoji: "🩺",
        content: "<p>Share signs of a healthy companion and routine hygiene steps.</p>",
      },
      {
        id: `section-${Date.now()}-4`,
        title: "Pro Care Tips",
        emoji: "💡",
        content: "<blockquote><strong>💡 Tip:</strong> Always observe behavior daily for early signs of stress or illness.</blockquote>",
      },
    ]
    onChange(templateSections)
    setActiveSectionId(templateSections[0].id)
    setPreviewMode(false)
  }

  const handleDeleteSection = (id: string) => {
    if (sections.length <= 1) return
    const idx = sections.findIndex((s) => s.id === id)
    const next = sections.filter((s) => s.id !== id)
    onChange(next)
    if (activeSectionId === id) {
      const nextActive = next[Math.max(0, idx - 1)] || next[0]
      setActiveSectionId(nextActive.id)
    }
  }

  const handleMoveSection = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= sections.length) return
    const next = [...sections]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    onChange(next)
  }

  const updateActiveSectionMeta = (updates: Partial<GuideSection>) => {
    if (!activeSection) return
    onChange(
      sections.map((s) => (s.id === activeSection.id ? { ...s, ...updates } : s))
    )
  }

  return (
    <div className="border border-border rounded-xl bg-card overflow-hidden shadow-sm">
      {/* Top Bar: Sections Management + Preview Toggle */}
      <div className="border-b border-border bg-muted/40 p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mr-1">
            Sections ({sections.length})
          </span>
          {sections.map((sec, idx) => {
            const isActive = sec.id === activeSection?.id && !previewMode
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => {
                  setPreviewMode(false)
                  setActiveSectionId(sec.id)
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-background border border-border text-foreground hover:bg-accent/50"
                }`}
              >
                <span>{sec.emoji}</span>
                <span className="max-w-[140px] truncate">{sec.title || `Section ${idx + 1}`}</span>
              </button>
            )
          })}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddSection}
            className="h-8 border-dashed"
          >
            <Plus className="h-3.5 w-3.5 mr-1" />
            Add Section
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleAddCareTemplate}
            className="h-8 text-xs text-muted-foreground hover:text-foreground"
            title="Replace sections with a 4-part animal care template"
          >
            <Sparkles className="h-3.5 w-3.5 mr-1 text-primary" />
            Care Template
          </Button>
        </div>

        <Button
          type="button"
          variant={previewMode ? "default" : "outline"}
          size="sm"
          onClick={() => setPreviewMode((prev) => !prev)}
          className="h-8"
        >
          {previewMode ? (
            <>
              <Edit3 className="h-3.5 w-3.5 mr-1.5" />
              Back to Editor
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5 mr-1.5" />
              Preview Guide
            </>
          )}
        </Button>
      </div>

      {previewMode ? (
        /* Live Customer Preview */
        <div className="p-6 sm:p-8 bg-background max-h-[650px] overflow-y-auto space-y-6">
          <div className="border-b border-border pb-5">
            {coverImage && (
              <div className="mb-4 overflow-hidden rounded-xl border border-border">
                <img
                  src={coverImage}
                  alt={guideTitle || "Guide cover"}
                  className="w-full h-52 object-cover"
                />
              </div>
            )}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-3">
              <span>{guideEmoji || "🐾"}</span>
              <span>{animalSpecies || "Animal"} Care Guide</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
              {guideTitle || "Untitled Guide"}
            </h2>
            {guideSummary && (
              <p className="text-muted-foreground mt-2">{guideSummary}</p>
            )}
          </div>

          <div className="space-y-6">
            {sections.map((sec, idx) => (
              <section
                key={sec.id}
                className="rounded-xl border border-border bg-card p-5 sm:p-6"
              >
                <h3 className="text-lg font-bold text-foreground flex items-center gap-2 mb-3 pb-2 border-b border-border">
                  <span>{sec.emoji}</span>
                  <span>{sec.title || `Section ${idx + 1}`}</span>
                </h3>
                <div
                  className="guide-prose text-sm sm:text-base"
                  dangerouslySetInnerHTML={{
                    __html: sec.content || "<p class='text-muted-foreground italic'>No content in this section yet.</p>",
                  }}
                />
              </section>
            ))}
          </div>
        </div>
      ) : activeSection ? (
        <div>
          {/* Active Section Header Controls (Rename, Emoji, Reorder, Delete) */}
          <div className="border-b border-border bg-card px-4 py-3 flex flex-wrap items-center gap-3">
            <Popover open={sectionEmojiOpen} onOpenChange={setSectionEmojiOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 px-2.5 text-base"
                  title="Change section emoji"
                >
                  {activeSection.emoji}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-60 p-2" align="start">
                <p className="text-xs font-medium text-muted-foreground mb-2 px-1">
                  Section Icon
                </p>
                <div className="grid grid-cols-7 gap-1">
                  {SECTION_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => {
                        updateActiveSectionMeta({ emoji: em })
                        setSectionEmojiOpen(false)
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
              value={activeSection.title}
              onChange={(e) => updateActiveSectionMeta({ title: e.target.value })}
              placeholder="Section title (e.g., Habitat & Tank Setup)"
              className="flex-1 min-w-[200px] h-9 font-medium"
            />

            <div className="flex items-center gap-1 ml-auto">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                disabled={activeIndex <= 0}
                onClick={() => handleMoveSection(activeIndex, -1)}
                title="Move section left/up"
              >
                <ArrowUp className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                disabled={activeIndex >= sections.length - 1}
                onClick={() => handleMoveSection(activeIndex, 1)}
                title="Move section right/down"
              >
                <ArrowDown className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                disabled={sections.length <= 1}
                onClick={() => handleDeleteSection(activeSection.id)}
                title="Delete this section"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Rich Text Formatting Toolbar */}
          <div className="border-b border-border bg-muted/20 px-3 py-2 flex flex-wrap items-center gap-1">
            {/* Text Style */}
            <ToolbarButton onClick={() => execCmd("bold")} title="Bold (Ctrl+B)">
              <Bold className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton onClick={() => execCmd("italic")} title="Italic (Ctrl+I)">
              <Italic className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton onClick={() => execCmd("underline")} title="Underline (Ctrl+U)">
              <Underline className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton onClick={() => execCmd("strikeThrough")} title="Strikethrough">
              <Strikethrough className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton onClick={toggleHighlight} title="Highlight Text">
              <Highlighter className="h-4 w-4" />
            </ToolbarButton>

            <ToolbarDivider />

            {/* Headings / Blocks */}
            <ToolbarButton onClick={() => execCmd("formatBlock", "H2")} title="Heading 2">
              <Heading2 className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton onClick={() => execCmd("formatBlock", "H3")} title="Heading 3">
              <Heading3 className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton onClick={() => execCmd("formatBlock", "P")} title="Normal Paragraph">
              <Pilcrow className="h-4 w-4" />
            </ToolbarButton>

            <ToolbarDivider />

            {/* Lists & Callouts */}
            <ToolbarButton onClick={() => execCmd("insertUnorderedList")} title="Bullet List">
              <List className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton onClick={() => execCmd("insertOrderedList")} title="Numbered List">
              <ListOrdered className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton onClick={insertCallout} title="Insert Tip / Callout Box">
              <Quote className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton onClick={insertDivider} title="Insert Divider Line">
              <Minus className="h-4 w-4" />
            </ToolbarButton>

            <ToolbarDivider />

            {/* Emoji Picker */}
            <Popover open={emojiOpen} onOpenChange={setEmojiOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onMouseDown={(e) => {
                    e.preventDefault()
                    saveSelection()
                  }}
                  className="h-8 px-2 gap-1 text-xs font-medium"
                  title="Insert Emoji"
                >
                  <Smile className="h-4 w-4" />
                  <span className="hidden sm:inline">Emoji</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-72 p-3" align="start">
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {EMOJI_CATEGORIES.map((cat) => (
                    <div key={cat.label}>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                        {cat.label}
                      </p>
                      <div className="grid grid-cols-8 gap-1">
                        {cat.emojis.map((em) => (
                          <button
                            key={em}
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => insertEmoji(em)}
                            className="h-7 w-7 rounded hover:bg-accent flex items-center justify-center text-base transition-transform hover:scale-110"
                          >
                            {em}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </PopoverContent>
            </Popover>

            <ToolbarDivider />

            {/* Insert Image */}
            <Popover open={imageOpen} onOpenChange={setImageOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onMouseDown={(e) => {
                    e.preventDefault()
                    saveSelection()
                  }}
                  className="h-8 px-2 gap-1 text-xs font-medium"
                  title="Attach Image at Cursor"
                >
                  <ImagePlus className="h-4 w-4" />
                  <span className="hidden sm:inline">Image</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80 p-4 space-y-3" align="start">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground">Attach Image</p>
                  <p className="text-xs text-muted-foreground">
                    Upload a photo or paste a URL to insert at your cursor.
                  </p>
                </div>

                <input
                  ref={imageFileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) handleImageFileSelected(file)
                    if (imageFileInputRef.current) imageFileInputRef.current.value = ""
                  }}
                />

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full"
                  disabled={isUploadingImage}
                  onClick={() => imageFileInputRef.current?.click()}
                >
                  {isUploadingImage ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Upload Image File
                    </>
                  )}
                </Button>

                <div className="space-y-1.5">
                  <Label htmlFor="guide-image-url" className="text-xs">
                    Or Image URL
                  </Label>
                  <Input
                    id="guide-image-url"
                    value={imageUrl}
                    onChange={(e) => {
                      setImageUrl(e.target.value)
                      setImageError(null)
                    }}
                    placeholder="https://example.com/photo.jpg"
                    className="h-8 text-xs"
                  />
                </div>

                {imageUrl && (
                  <div className="rounded-lg border border-border overflow-hidden bg-muted/30 p-1">
                    <img
                      src={imageUrl}
                      alt="Preview"
                      className="max-h-28 w-full object-contain rounded"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="guide-image-caption" className="text-xs">
                    Caption (optional)
                  </Label>
                  <Input
                    id="guide-image-caption"
                    value={imageCaption}
                    onChange={(e) => setImageCaption(e.target.value)}
                    placeholder="e.g., Ideal 20L planted guppy tank"
                    className="h-8 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">Display Size</Label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["compact", "medium", "full"] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setImageSize(sz)}
                        className={`px-2 py-1 rounded text-xs font-medium capitalize border transition-colors ${
                          imageSize === sz
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-background border-border text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                {imageError && (
                  <p className="text-xs text-destructive">{imageError}</p>
                )}

                <Button
                  type="button"
                  size="sm"
                  className="w-full"
                  disabled={isUploadingImage || !imageUrl.trim()}
                  onClick={handleInsertImageSubmit}
                >
                  Insert Image
                </Button>
              </PopoverContent>
            </Popover>

            <ToolbarDivider />

            {/* History & Clear */}
            <ToolbarButton onClick={() => execCmd("undo")} title="Undo">
              <Undo2 className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton onClick={() => execCmd("redo")} title="Redo">
              <Redo2 className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton onClick={() => execCmd("removeFormat")} title="Clear Formatting">
              <RemoveFormatting className="h-4 w-4" />
            </ToolbarButton>
          </div>

          {/* Selected Image Action Bar */}
          {hasSelectedImage && (
            <div className="border-b border-primary/30 bg-primary/5 px-4 py-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-primary">Selected Image:</span>
                <div className="flex items-center gap-1">
                  {(["compact", "medium", "full"] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handleResizeSelectedImage(sz)}
                      className={`px-2 py-0.5 rounded text-xs font-medium capitalize border transition-colors ${
                        selectedImageSize === sz
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background border-border text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="h-7 px-2.5 text-xs"
                onMouseDown={(e) => e.preventDefault()}
                onClick={handleRemoveSelectedImage}
              >
                <Trash2 className="h-3.5 w-3.5 mr-1" />
                Remove Image
              </Button>
            </div>
          )}

          {/* ContentEditable Writing Area */}
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            onInput={syncContent}
            onClick={handleEditorClick}
            onKeyDown={handleEditorKeyDown}
            onMouseUp={saveSelection}
            onKeyUp={saveSelection}
            onPaste={handleEditorPaste}
            onDrop={handleEditorDrop}
            onBlur={() => {
              saveSelection()
              syncContent()
            }}
            data-placeholder="Start typing your animal care guide here... Use the toolbar above for headings, bold, bullets, tips, emojis, and images (or paste/drop an image directly)!"
            className="guide-prose min-h-[340px] max-h-[520px] overflow-y-auto p-5 sm:p-6 bg-background focus:outline-none text-sm sm:text-base"
          />
        </div>
      ) : null}
    </div>
  )
}

function ToolbarButton({
  onClick,
  title,
  children,
}: {
  onClick: () => void
  title: string
  children: React.ReactNode
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="h-8 w-8 text-muted-foreground hover:text-foreground"
      onMouseDown={(e) => {
        e.preventDefault()
        onClick()
      }}
      title={title}
    >
      {children}
    </Button>
  )
}

function ToolbarDivider() {
  return <div className="h-5 w-px bg-border mx-1" />
}
