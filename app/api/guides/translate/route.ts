import { google } from "@ai-sdk/google"
import { generateText } from "ai"
import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import type { GuideSection } from "@/lib/types"

export const maxDuration = 60

interface TranslateRequestBody {
  title: string
  summary?: string | null
  sections: GuideSection[]
}

function maskDataImageUrls(html: string, store: string[]): string {
  return html.replace(/src="(data:image\/[^"]+)"/gi, (_match, dataUrl: string) => {
    const idx = store.length
    store.push(dataUrl)
    return `src="__DATA_IMG_${idx}__"`
  })
}

function restoreDataImageUrls(html: string, store: string[]): string {
  return html.replace(/__DATA_IMG_(\d+)__/g, (_match, idxStr: string) => {
    const idx = Number(idxStr)
    return store[idx] ?? ""
  })
}

export async function POST(req: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_approved")
      .eq("id", user.id)
      .single()

    if (!profile || profile.role !== "admin" || !profile.is_approved) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const body = (await req.json()) as TranslateRequestBody
    if (!body?.title || !Array.isArray(body?.sections)) {
      return NextResponse.json(
        { error: "Invalid guide payload" },
        { status: 400 }
      )
    }

    const dataImages: string[] = []
    const maskedSections = body.sections.map((sec) => ({
      id: sec.id,
      emoji: sec.emoji,
      title: sec.title,
      content: maskDataImageUrls(sec.content || "", dataImages),
    }))

    const promptPayload = {
      title: body.title,
      summary: body.summary || "",
      sections: maskedSections,
    }

    const { text } = await generateText({
      model: google("gemini-2.5-flash"),
      system: `You are a professional English-to-Sinhala translator specializing in pet and animal care guides for FinZoo (a pet shop in Sri Lanka).
Translate the provided JSON guide into natural, clear, friendly Sinhala (සිංහල).

CRITICAL RULES:
1. Return ONLY valid JSON matching this exact shape:
   {
     "title_si": "...",
     "summary_si": "...",
     "sections_si": [
       { "id": "...", "emoji": "...", "title": "...", "content": "..." }
     ]
   }
2. Preserve each section's exact "id" and "emoji".
3. Inside "content", PRESERVE ALL HTML tags, class names, and attributes (<p>, <h2>, <h3>, <ul>, <ol>, <li>, <strong>, <em>, <u>, <blockquote>, <hr>, <figure ...>, <img ...>, <figcaption>) and all emojis untouched. Translate ONLY the human-readable text (including <figcaption> text if present).
4. Do NOT alter any src="..." URLs or __DATA_IMG_N__ tokens.
5. If "summary" is empty, return "summary_si": "".
6. Do NOT wrap the JSON in markdown code fences if possible, or ensure it is cleanly parseable JSON.`,
      prompt: JSON.stringify(promptPayload),
    })

    const cleaned = text
      .trim()
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")

    const parsed = JSON.parse(cleaned) as {
      title_si?: string
      summary_si?: string | null
      sections_si?: GuideSection[]
    }

    const restoredSections: GuideSection[] = (parsed.sections_si || []).map(
      (sec, idx) => ({
        id: sec.id || body.sections[idx]?.id || `section-${idx + 1}`,
        emoji: sec.emoji || body.sections[idx]?.emoji || "📌",
        title: sec.title || body.sections[idx]?.title || "",
        content: restoreDataImageUrls(sec.content || "", dataImages),
      })
    )

    return NextResponse.json({
      title_si: parsed.title_si || body.title,
      summary_si: parsed.summary_si ? parsed.summary_si : null,
      sections_si: restoredSections,
    })
  } catch (error: any) {
    console.error("Guide translation error:", error)
    return NextResponse.json(
      { error: error?.message || "Failed to translate guide to Sinhala" },
      { status: 500 }
    )
  }
}
