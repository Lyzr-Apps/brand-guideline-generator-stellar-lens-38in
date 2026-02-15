'use client'

import React, { useState, useCallback, useRef } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { callAIAgent, uploadFiles } from '@/lib/aiAgent'
import type { AIAgentResponse } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'
import { copyToClipboard } from '@/lib/clipboard'
import { FiType, FiImage, FiUploadCloud, FiX, FiCheck, FiCopy, FiRefreshCw, FiPlus, FiLoader, FiMessageSquare, FiLayers, FiGrid, FiBookOpen, FiAlertCircle, FiChevronRight } from 'react-icons/fi'
import { HiOutlineColorSwatch, HiOutlineSparkles, HiOutlineShieldCheck, HiOutlinePhotograph, HiOutlineSpeakerphone } from 'react-icons/hi'

// -------------------------------------------------------------------
// Constants
// -------------------------------------------------------------------
const AGENT_ID = '6991b6b2ce5229bff9992db7'
const MAX_FILES = 5
const MAX_FILE_SIZE = 5 * 1024 * 1024
const ACCEPTED_TYPES = ['jpg', 'jpeg', 'png', 'webp']

// -------------------------------------------------------------------
// TypeScript Interfaces
// -------------------------------------------------------------------
interface SizeScaleItem {
  name: string
  size: string
  weight: string
  usage: string
}

interface MessagingPillar {
  pillar: string
  description: string
}

interface ApplicationItem {
  application: string
  description: string
  recommendations: string[]
}

interface ColorItem {
  name: string
  hex: string
  role: string
  usage: string
}

interface BrandGuidelines {
  brand_name_suggestion: string
  brand_summary: string
  logo_usage: {
    overview: string
    spacing_rules: string
    minimum_size: string
    dos: string[]
    donts: string[]
  }
  typography: {
    overview: string
    primary_font: string
    secondary_font: string
    heading_style: string
    body_style: string
    size_scale: SizeScaleItem[]
    guidelines: string[]
  }
  brand_voice: {
    overview: string
    tone_descriptors: string[]
    messaging_pillars: MessagingPillar[]
    example_phrases: string[]
    dos: string[]
    donts: string[]
  }
  visual_style: {
    overview: string
    imagery_direction: string
    patterns_textures: string
    photography_style: string
    iconography_style: string
    guidelines: string[]
  }
  applications: {
    overview: string
    items: ApplicationItem[]
  }
  color_palette: {
    overview: string
    colors: ColorItem[]
    usage_guidelines: string[]
  }
}

type SectionKey = 'logo' | 'typography' | 'voice' | 'visual' | 'applications' | 'palette'

interface NavItem {
  key: SectionKey
  label: string
  icon: React.ReactNode
}

// -------------------------------------------------------------------
// Navigation configuration
// -------------------------------------------------------------------
const NAV_ITEMS: NavItem[] = [
  { key: 'logo', label: 'Logo Usage', icon: <HiOutlineShieldCheck className="w-5 h-5" /> },
  { key: 'typography', label: 'Typography', icon: <FiType className="w-5 h-5" /> },
  { key: 'voice', label: 'Brand Voice', icon: <HiOutlineSpeakerphone className="w-5 h-5" /> },
  { key: 'visual', label: 'Visual Style', icon: <HiOutlinePhotograph className="w-5 h-5" /> },
  { key: 'applications', label: 'Applications', icon: <FiGrid className="w-5 h-5" /> },
  { key: 'palette', label: 'Color Palette', icon: <HiOutlineColorSwatch className="w-5 h-5" /> },
]

// -------------------------------------------------------------------
// Sample Guidelines Data
// -------------------------------------------------------------------
const SAMPLE_GUIDELINES: BrandGuidelines = {
  brand_name_suggestion: 'Verdant Studio',
  brand_summary: 'Verdant Studio is a modern creative agency that blends nature-inspired aesthetics with cutting-edge technology. Our brand embodies growth, innovation, and sustainable design practices. We serve environmentally-conscious startups and tech companies seeking fresh, purposeful visual identities.',
  logo_usage: {
    overview: 'The Verdant Studio logo represents our commitment to organic growth and creative excellence. It should always be displayed with clarity and respect for its design integrity.',
    spacing_rules: 'Maintain a clear space equal to the height of the "V" character around all sides of the logo. No other elements should encroach on this protected area.',
    minimum_size: 'The logo should never appear smaller than 32px in height for digital applications or 12mm for print.',
    dos: [
      'Use the logo on high-contrast backgrounds for maximum visibility',
      'Maintain the original aspect ratio when scaling the logo',
      'Use the provided SVG or high-resolution PNG files only',
      'Apply the monochrome version on busy or photographic backgrounds',
    ],
    donts: [
      'Stretch or distort the logo proportions in any way',
      'Add drop shadows, bevels, or other effects to the logo',
      'Place the logo on low-contrast or clashing backgrounds',
      'Rotate, flip, or skew the logo orientation',
      'Alter the logo colors outside the approved palette',
    ],
  },
  typography: {
    overview: 'Our typography system uses a modern sans-serif for headings and a highly readable body font to create clear visual hierarchy across all touchpoints.',
    primary_font: 'Inter',
    secondary_font: 'Source Serif Pro',
    heading_style: 'Bold weight, tight letter-spacing (-0.02em), uppercase for H1',
    body_style: 'Regular weight, 1.6 line-height, comfortable reading size',
    size_scale: [
      { name: 'Display', size: '48px', weight: '700', usage: 'Hero sections and landing pages' },
      { name: 'H1', size: '36px', weight: '700', usage: 'Page titles and primary headings' },
      { name: 'H2', size: '28px', weight: '600', usage: 'Section headings' },
      { name: 'H3', size: '22px', weight: '600', usage: 'Sub-section headings' },
      { name: 'Body', size: '16px', weight: '400', usage: 'Paragraph text and general content' },
      { name: 'Caption', size: '13px', weight: '400', usage: 'Labels, captions, and metadata' },
    ],
    guidelines: [
      'Use sentence case for body text and headings (except H1 which can be uppercase)',
      'Maintain consistent line-height ratios across all text sizes',
      'Limit line length to 65-75 characters for optimal readability',
      'Use font weight variations rather than italic for emphasis',
    ],
  },
  brand_voice: {
    overview: 'Verdant Studio communicates with confidence, warmth, and a forward-thinking perspective. We inspire without overwhelming, educate without condescending.',
    tone_descriptors: ['Confident', 'Warm', 'Forward-thinking', 'Approachable', 'Inspiring'],
    messaging_pillars: [
      { pillar: 'Innovation', description: 'We push boundaries and embrace new possibilities in design and technology.' },
      { pillar: 'Sustainability', description: 'Every decision considers long-term impact and responsible growth.' },
      { pillar: 'Collaboration', description: 'We believe the best work emerges from diverse perspectives and open dialogue.' },
    ],
    example_phrases: [
      'Grow your vision with intention.',
      'Design that flourishes.',
      'Where creativity meets sustainability.',
      'Building tomorrow, rooted in today.',
    ],
    dos: [
      'Use active voice and direct language',
      'Address the audience as "you" to create connection',
      'Lead with benefits, not features',
      'Incorporate nature and growth metaphors naturally',
    ],
    donts: [
      'Use jargon or overly technical language without explanation',
      'Sound preachy or moralistic about sustainability',
      'Make absolute claims without evidence',
      'Use aggressive or fear-based messaging',
    ],
  },
  visual_style: {
    overview: 'Our visual identity merges organic forms with clean, modern layouts. The style should feel alive and dynamic while maintaining professional clarity.',
    imagery_direction: 'Use images that feature natural elements combined with human creativity -- gardens meeting architecture, organic textures in digital spaces, hands crafting and building.',
    patterns_textures: 'Incorporate subtle leaf vein patterns, gradient mesh backgrounds inspired by natural formations, and gentle organic textures that add depth without competing with content.',
    photography_style: 'Bright, naturally lit photography with warm color grading. Prefer candid moments over staged shots. Include elements of nature in workplace and lifestyle imagery.',
    iconography_style: 'Line-based icons with rounded corners and 2px stroke weight. Use organic curves rather than strict geometric shapes. Icons should feel hand-crafted but precise.',
    guidelines: [
      'Balance whitespace generously to let content breathe',
      'Use asymmetric layouts for visual interest',
      'Layer translucent gradients for depth',
      'Apply rounded corners (8px-16px) to all card elements',
      'Use animation sparingly and with natural easing curves',
    ],
  },
  applications: {
    overview: 'Brand applications should maintain consistency across all touchpoints, from digital interfaces to physical materials.',
    items: [
      {
        application: 'Website',
        description: 'Primary digital presence showcasing portfolio and services.',
        recommendations: ['Full-width hero with video background', 'Card-based portfolio grid', 'Sticky navigation with logo', 'Dark/light mode toggle'],
      },
      {
        application: 'Social Media',
        description: 'Visual content for Instagram, LinkedIn, and Twitter.',
        recommendations: ['Use brand color overlays on imagery', 'Consistent avatar across platforms', 'Template system for quotes and tips', 'Story templates with brand framing'],
      },
      {
        application: 'Business Cards',
        description: 'Premium physical touchpoint for networking.',
        recommendations: ['Soft-touch matte finish', 'Logo centered on front, details on back', 'Use secondary color for accent stripe', 'Rounded corners to match digital brand'],
      },
      {
        application: 'Presentation Decks',
        description: 'Client-facing proposals and internal reports.',
        recommendations: ['Title slide with full-bleed imagery', 'Data slides with brand chart colors', 'Minimal text per slide, use speaker notes', 'Closing slide with clear CTA'],
      },
    ],
  },
  color_palette: {
    overview: 'The Verdant Studio palette draws from nature, combining deep forest tones with bright accent greens and warm neutrals for a sophisticated yet vibrant identity.',
    colors: [
      { name: 'Forest', hex: '#1B4332', role: 'Primary', usage: 'Backgrounds, headers, primary elements' },
      { name: 'Leaf', hex: '#40916C', role: 'Secondary', usage: 'Buttons, links, active states' },
      { name: 'Mint', hex: '#95D5B2', role: 'Accent', usage: 'Highlights, badges, success states' },
      { name: 'Cream', hex: '#F5F0E8', role: 'Background', usage: 'Light backgrounds, cards, surfaces' },
      { name: 'Charcoal', hex: '#2D3436', role: 'Text', usage: 'Body text, headings on light backgrounds' },
      { name: 'Coral', hex: '#E07A5F', role: 'Alert', usage: 'Warnings, CTAs, attention-drawing elements' },
    ],
    usage_guidelines: [
      'Primary color should dominate at 60% of visual weight',
      'Secondary color for 30% of visual elements',
      'Accent color reserved for 10% -- highlights and calls to action',
      'Always maintain WCAG AA contrast ratios for text',
      'Use the Coral sparingly to draw attention to key actions',
    ],
  },
}

const SAMPLE_THEME_TEXT = 'A modern creative agency that blends nature-inspired aesthetics with cutting-edge technology. We target environmentally-conscious startups and tech companies. The feel should be fresh, innovative, and grounded in sustainability.'

// -------------------------------------------------------------------
// Markdown Renderer
// -------------------------------------------------------------------
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// -------------------------------------------------------------------
// Do's / Don'ts Component
// -------------------------------------------------------------------
function DosDontsCards({ dos, donts }: { dos: string[]; donts: string[] }) {
  const safeD = Array.isArray(dos) ? dos : []
  const safeDn = Array.isArray(donts) ? donts : []
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Card className="border-green-900/40 bg-green-950/20">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold text-green-400 flex items-center gap-2">
            <FiCheck className="w-4 h-4" /> Do
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <ul className="space-y-2">
            {safeD.map((item, i) => (
              <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                <span className="text-green-500 mt-0.5 flex-shrink-0">+</span>
                <span>{item}</span>
              </li>
            ))}
            {safeD.length === 0 && (
              <li className="text-sm text-muted-foreground/50 italic">No items listed</li>
            )}
          </ul>
        </CardContent>
      </Card>
      <Card className="border-red-900/40 bg-red-950/20">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold text-red-400 flex items-center gap-2">
            <FiX className="w-4 h-4" /> Don&apos;t
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <ul className="space-y-2">
            {safeDn.map((item, i) => (
              <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                <span className="text-red-500 mt-0.5 flex-shrink-0">-</span>
                <span>{item}</span>
              </li>
            ))}
            {safeDn.length === 0 && (
              <li className="text-sm text-muted-foreground/50 italic">No items listed</li>
            )}
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}

// -------------------------------------------------------------------
// Guidelines List Component
// -------------------------------------------------------------------
function GuidelinesList({ items, icon }: { items: string[]; icon?: React.ReactNode }) {
  const safe = Array.isArray(items) ? items : []
  if (safe.length === 0) return null
  return (
    <Card className="border-border">
      <CardHeader className="pb-2 pt-4 px-4">
        <CardTitle className="text-sm font-medium text-foreground">Guidelines</CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-4">
        <ul className="space-y-2">
          {safe.map((g, i) => (
            <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
              <span className="text-primary mt-0.5 flex-shrink-0">
                {icon ?? <FiBookOpen className="w-3.5 h-3.5" />}
              </span>
              <span>{g}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

// -------------------------------------------------------------------
// Section: Logo Usage
// -------------------------------------------------------------------
function LogoSection({ data }: { data: BrandGuidelines['logo_usage'] | undefined }) {
  if (!data) return <p className="text-muted-foreground text-sm">No logo usage data available.</p>
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-foreground mb-2">Overview</h3>
        <div className="text-sm text-muted-foreground leading-relaxed">
          {renderMarkdown(data?.overview ?? '')}
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="border-border">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm font-medium text-foreground">Spacing Rules</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <p className="text-sm text-muted-foreground">{data?.spacing_rules ?? 'N/A'}</p>
          </CardContent>
        </Card>
        <Card className="border-border">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm font-medium text-foreground">Minimum Size</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <p className="text-sm text-muted-foreground">{data?.minimum_size ?? 'N/A'}</p>
          </CardContent>
        </Card>
      </div>
      <DosDontsCards dos={data?.dos ?? []} donts={data?.donts ?? []} />
    </div>
  )
}

// -------------------------------------------------------------------
// Section: Typography
// -------------------------------------------------------------------
function TypographySection({ data }: { data: BrandGuidelines['typography'] | undefined }) {
  if (!data) return <p className="text-muted-foreground text-sm">No typography data available.</p>
  const sizeScale = Array.isArray(data?.size_scale) ? data.size_scale : []
  const guidelines = Array.isArray(data?.guidelines) ? data.guidelines : []
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-foreground mb-2">Overview</h3>
        <div className="text-sm text-muted-foreground leading-relaxed">
          {renderMarkdown(data?.overview ?? '')}
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="border-border">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm font-medium text-foreground">Primary Font</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <p className="text-xl font-sans font-bold text-foreground">{data?.primary_font ?? 'N/A'}</p>
            <p className="text-xs text-muted-foreground mt-1">Heading: {data?.heading_style ?? 'N/A'}</p>
          </CardContent>
        </Card>
        <Card className="border-border">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm font-medium text-foreground">Secondary Font</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <p className="text-xl font-serif text-foreground">{data?.secondary_font ?? 'N/A'}</p>
            <p className="text-xs text-muted-foreground mt-1">Body: {data?.body_style ?? 'N/A'}</p>
          </CardContent>
        </Card>
      </div>
      {sizeScale.length > 0 && (
        <Card className="border-border">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm font-medium text-foreground">Type Scale</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2 pr-4 text-muted-foreground font-medium">Name</th>
                    <th className="text-left py-2 pr-4 text-muted-foreground font-medium">Size</th>
                    <th className="text-left py-2 pr-4 text-muted-foreground font-medium">Weight</th>
                    <th className="text-left py-2 text-muted-foreground font-medium">Usage</th>
                  </tr>
                </thead>
                <tbody>
                  {sizeScale.map((item, i) => (
                    <tr key={i} className="border-b border-border/50 last:border-b-0">
                      <td className="py-2.5 pr-4 font-medium text-foreground">{item?.name ?? ''}</td>
                      <td className="py-2.5 pr-4 text-muted-foreground font-mono text-xs">{item?.size ?? ''}</td>
                      <td className="py-2.5 pr-4 text-muted-foreground">{item?.weight ?? ''}</td>
                      <td className="py-2.5 text-muted-foreground">{item?.usage ?? ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
      <GuidelinesList items={guidelines} />
    </div>
  )
}

// -------------------------------------------------------------------
// Section: Brand Voice
// -------------------------------------------------------------------
function VoiceSection({ data }: { data: BrandGuidelines['brand_voice'] | undefined }) {
  if (!data) return <p className="text-muted-foreground text-sm">No brand voice data available.</p>
  const tones = Array.isArray(data?.tone_descriptors) ? data.tone_descriptors : []
  const pillars = Array.isArray(data?.messaging_pillars) ? data.messaging_pillars : []
  const phrases = Array.isArray(data?.example_phrases) ? data.example_phrases : []
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-foreground mb-2">Overview</h3>
        <div className="text-sm text-muted-foreground leading-relaxed">
          {renderMarkdown(data?.overview ?? '')}
        </div>
      </div>
      {tones.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-foreground mb-3">Tone Descriptors</h4>
          <div className="flex flex-wrap gap-2">
            {tones.map((t, i) => (
              <Badge key={i} variant="secondary" className="text-xs">{t}</Badge>
            ))}
          </div>
        </div>
      )}
      {pillars.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-foreground mb-3">Messaging Pillars</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {pillars.map((p, i) => (
              <Card key={i} className="border-border">
                <CardContent className="p-4">
                  <p className="font-semibold text-sm text-foreground mb-1">{p?.pillar ?? ''}</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{p?.description ?? ''}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
      {phrases.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-foreground mb-3">Example Phrases</h4>
          <div className="space-y-2">
            {phrases.map((ph, i) => (
              <div key={i} className="border-l-2 border-primary/40 pl-4 py-1.5">
                <p className="text-sm text-muted-foreground italic">&quot;{ph}&quot;</p>
              </div>
            ))}
          </div>
        </div>
      )}
      <DosDontsCards dos={data?.dos ?? []} donts={data?.donts ?? []} />
    </div>
  )
}

// -------------------------------------------------------------------
// Section: Visual Style
// -------------------------------------------------------------------
function VisualSection({ data }: { data: BrandGuidelines['visual_style'] | undefined }) {
  if (!data) return <p className="text-muted-foreground text-sm">No visual style data available.</p>
  const guidelines = Array.isArray(data?.guidelines) ? data.guidelines : []
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-foreground mb-2">Overview</h3>
        <div className="text-sm text-muted-foreground leading-relaxed">
          {renderMarkdown(data?.overview ?? '')}
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="border-border">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm font-medium text-foreground flex items-center gap-2">
              <FiImage className="w-4 h-4 text-muted-foreground" /> Imagery Direction
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <p className="text-sm text-muted-foreground leading-relaxed">{data?.imagery_direction ?? 'N/A'}</p>
          </CardContent>
        </Card>
        <Card className="border-border">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm font-medium text-foreground flex items-center gap-2">
              <FiLayers className="w-4 h-4 text-muted-foreground" /> Patterns & Textures
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <p className="text-sm text-muted-foreground leading-relaxed">{data?.patterns_textures ?? 'N/A'}</p>
          </CardContent>
        </Card>
        <Card className="border-border">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm font-medium text-foreground flex items-center gap-2">
              <HiOutlinePhotograph className="w-4 h-4 text-muted-foreground" /> Photography Style
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <p className="text-sm text-muted-foreground leading-relaxed">{data?.photography_style ?? 'N/A'}</p>
          </CardContent>
        </Card>
        <Card className="border-border">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm font-medium text-foreground flex items-center gap-2">
              <FiGrid className="w-4 h-4 text-muted-foreground" /> Iconography
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <p className="text-sm text-muted-foreground leading-relaxed">{data?.iconography_style ?? 'N/A'}</p>
          </CardContent>
        </Card>
      </div>
      <GuidelinesList items={guidelines} />
    </div>
  )
}

// -------------------------------------------------------------------
// Section: Applications
// -------------------------------------------------------------------
function ApplicationsSection({ data }: { data: BrandGuidelines['applications'] | undefined }) {
  if (!data) return <p className="text-muted-foreground text-sm">No applications data available.</p>
  const items = Array.isArray(data?.items) ? data.items : []
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-foreground mb-2">Overview</h3>
        <div className="text-sm text-muted-foreground leading-relaxed">
          {renderMarkdown(data?.overview ?? '')}
        </div>
      </div>
      {items.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item, i) => {
            const recs = Array.isArray(item?.recommendations) ? item.recommendations : []
            return (
              <Card key={i} className="border-border">
                <CardHeader className="pb-2 pt-4 px-4">
                  <CardTitle className="text-sm font-semibold text-foreground">{item?.application ?? 'Application'}</CardTitle>
                  <CardDescription className="text-xs">{item?.description ?? ''}</CardDescription>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  {recs.length > 0 && (
                    <ul className="space-y-1.5">
                      {recs.map((r, j) => (
                        <li key={j} className="text-xs text-muted-foreground flex items-start gap-2">
                          <FiCheck className="w-3 h-3 text-green-500 mt-0.5 flex-shrink-0" />
                          <span>{r}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground/50 italic">No application items listed.</p>
      )}
    </div>
  )
}

// -------------------------------------------------------------------
// Section: Color Palette
// -------------------------------------------------------------------
function ColorPaletteSection({
  data,
  paletteImageUrl,
  copiedHex,
  onCopyHex,
}: {
  data: BrandGuidelines['color_palette'] | undefined
  paletteImageUrl: string
  copiedHex: string | null
  onCopyHex: (hex: string) => void
}) {
  if (!data) return <p className="text-muted-foreground text-sm">No color palette data available.</p>
  const colors = Array.isArray(data?.colors) ? data.colors : []
  const usageGuidelines = Array.isArray(data?.usage_guidelines) ? data.usage_guidelines : []
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-foreground mb-2">Overview</h3>
        <div className="text-sm text-muted-foreground leading-relaxed">
          {renderMarkdown(data?.overview ?? '')}
        </div>
      </div>
      {colors.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-foreground mb-3">Color Swatches</h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {colors.map((color, i) => {
              const hex = color?.hex ?? '#888888'
              const isCopied = copiedHex === hex
              return (
                <div key={i} className="flex flex-col items-center gap-2">
                  <button
                    onClick={() => onCopyHex(hex)}
                    className="w-20 h-20 border border-border transition-all duration-200 hover:scale-105 hover:shadow-lg relative group"
                    style={{ backgroundColor: hex }}
                    title={`Click to copy ${hex}`}
                  >
                    <span className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/30">
                      {isCopied ? (
                        <FiCheck className="w-5 h-5 text-white" />
                      ) : (
                        <FiCopy className="w-4 h-4 text-white" />
                      )}
                    </span>
                  </button>
                  <div className="text-center">
                    <p className="text-xs font-medium text-foreground">{color?.name ?? ''}</p>
                    <p className="text-xs text-muted-foreground font-mono">{hex}</p>
                    <Badge variant="outline" className="text-[10px] mt-1">{color?.role ?? ''}</Badge>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
      {colors.length > 0 && (
        <Card className="border-border">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm font-medium text-foreground">Color Details</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="space-y-3">
              {colors.map((color, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="w-6 h-6 border border-border flex-shrink-0 mt-0.5" style={{ backgroundColor: color?.hex ?? '#888' }} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-foreground">{color?.name ?? ''}</span>
                      <span className="text-xs text-muted-foreground font-mono">{color?.hex ?? ''}</span>
                      <Badge variant="secondary" className="text-[10px]">{color?.role ?? ''}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{color?.usage ?? ''}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 p-0 flex-shrink-0"
                    onClick={() => onCopyHex(color?.hex ?? '')}
                    title="Copy hex code"
                  >
                    {copiedHex === (color?.hex ?? '') ? (
                      <FiCheck className="w-3 h-3 text-green-500" />
                    ) : (
                      <FiCopy className="w-3 h-3 text-muted-foreground" />
                    )}
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
      {paletteImageUrl && (
        <Card className="border-border">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm font-medium text-foreground">Generated Palette Visualization</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <img
              src={paletteImageUrl}
              alt="Color palette visualization"
              className="w-full max-w-2xl border border-border"
            />
          </CardContent>
        </Card>
      )}
      {usageGuidelines.length > 0 && (
        <GuidelinesList
          items={usageGuidelines}
          icon={<HiOutlineColorSwatch className="w-3.5 h-3.5" />}
        />
      )}
    </div>
  )
}

// -------------------------------------------------------------------
// Loading Skeleton
// -------------------------------------------------------------------
function LoadingSkeleton() {
  return (
    <div className="flex h-screen bg-background">
      <div className="w-56 border-r border-border bg-card p-4 space-y-3 flex-shrink-0">
        <div className="h-6 w-32 bg-muted animate-pulse mb-6" />
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-10 bg-muted animate-pulse" />
        ))}
        <div className="flex-1" />
        <div className="pt-4 space-y-2">
          <div className="h-8 bg-muted animate-pulse" />
          <div className="h-8 bg-muted animate-pulse" />
        </div>
      </div>
      <div className="flex-1 p-8 space-y-6 overflow-hidden">
        <div className="h-8 w-72 bg-muted animate-pulse" />
        <div className="h-4 w-full max-w-lg bg-muted animate-pulse" />
        <div className="h-4 w-3/4 bg-muted animate-pulse" />
        <Separator className="my-4" />
        <div className="h-6 w-48 bg-muted animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-32 bg-muted animate-pulse" />
          <div className="h-32 bg-muted animate-pulse" />
        </div>
        <div className="h-48 bg-muted animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-40 bg-muted animate-pulse" />
          <div className="h-40 bg-muted animate-pulse" />
        </div>
        <div className="flex items-center justify-center gap-3 pt-8">
          <FiLoader className="w-5 h-5 text-muted-foreground animate-spin" />
          <p className="text-sm text-muted-foreground">Generating your brand guidelines...</p>
        </div>
      </div>
    </div>
  )
}

// -------------------------------------------------------------------
// Main Page Component
// -------------------------------------------------------------------
export default function Page() {
  const [appState, setAppState] = useState<'input' | 'results'>('input')
  const [themeText, setThemeText] = useState('')
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([])
  const [previewUrls, setPreviewUrls] = useState<string[]>([])
  const [guidelines, setGuidelines] = useState<BrandGuidelines | null>(null)
  const [paletteImageUrl, setPaletteImageUrl] = useState('')
  const [activeSection, setActiveSection] = useState<SectionKey>('logo')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copiedHex, setCopiedHex] = useState<string | null>(null)
  const [showSample, setShowSample] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // -------------------------------------------------------------------
  // File handling callbacks
  // -------------------------------------------------------------------
  const handleFilesSelected = useCallback((files: FileList | File[]) => {
    const fileArray = Array.from(files)
    const validFiles = fileArray.filter((f) => {
      const ext = f.name.toLowerCase().split('.').pop() ?? ''
      return ACCEPTED_TYPES.includes(ext) && f.size <= MAX_FILE_SIZE
    })
    if (validFiles.length === 0) return
    setUploadedFiles((prev) => {
      const combined = [...prev, ...validFiles].slice(0, MAX_FILES)
      return combined
    })
    const urls = validFiles.map((f) => URL.createObjectURL(f))
    setPreviewUrls((prev) => [...prev, ...urls].slice(0, MAX_FILES))
  }, [])

  const removeFile = useCallback((index: number) => {
    setUploadedFiles((prev) => prev.filter((_, i) => i !== index))
    setPreviewUrls((prev) => {
      const removed = prev[index]
      if (removed) URL.revokeObjectURL(removed)
      return prev.filter((_, i) => i !== index)
    })
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      if (e.dataTransfer.files) {
        handleFilesSelected(e.dataTransfer.files)
      }
    },
    [handleFilesSelected]
  )

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  // -------------------------------------------------------------------
  // Generate brand guidelines
  // -------------------------------------------------------------------
  const handleGenerate = useCallback(async () => {
    if (!themeText.trim()) return
    setLoading(true)
    setError(null)
    setActiveAgentId(AGENT_ID)

    try {
      let assetIds: string[] = []
      if (uploadedFiles.length > 0) {
        const uploadResult = await uploadFiles(uploadedFiles)
        if (uploadResult.success && Array.isArray(uploadResult.asset_ids)) {
          assetIds = uploadResult.asset_ids
        }
      }

      const result: AIAgentResponse = await callAIAgent(
        themeText,
        AGENT_ID,
        assetIds.length > 0 ? { assets: assetIds } : undefined
      )

      if (result.success) {
        const rawResult = result?.response?.result
        let parsedData: BrandGuidelines | null = null

        // Try to parse if it is a string or needs unwrapping
        if (typeof rawResult === 'string') {
          const parsed = parseLLMJson(rawResult)
          if (parsed && typeof parsed === 'object' && !parsed.error) {
            parsedData = parsed as BrandGuidelines
          }
        } else if (rawResult && typeof rawResult === 'object') {
          // Check if it is already the correct shape or needs JSON parsing of nested fields
          const maybeGuidelines = rawResult as Record<string, unknown>
          if (maybeGuidelines.brand_name_suggestion || maybeGuidelines.brand_summary || maybeGuidelines.color_palette) {
            parsedData = rawResult as BrandGuidelines
          } else {
            // Attempt to extract via parseLLMJson
            const parsed = parseLLMJson(rawResult)
            if (parsed && typeof parsed === 'object' && !parsed.error) {
              parsedData = parsed as BrandGuidelines
            } else {
              parsedData = rawResult as BrandGuidelines
            }
          }
        }

        if (parsedData) {
          setGuidelines(parsedData)
        } else {
          setError('Unable to parse the agent response. Please try again.')
          setLoading(false)
          setActiveAgentId(null)
          return
        }

        // Extract artifact image from module_outputs at top level
        const artifactFiles = result?.module_outputs?.artifact_files
        if (Array.isArray(artifactFiles) && artifactFiles.length > 0) {
          setPaletteImageUrl(artifactFiles[0]?.file_url ?? '')
        }

        setAppState('results')
        setActiveSection('logo')
      } else {
        setError(result?.error ?? result?.response?.message ?? 'Failed to generate brand guidelines. Please try again.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [themeText, uploadedFiles])

  // -------------------------------------------------------------------
  // Utility callbacks
  // -------------------------------------------------------------------
  const handleCopyHex = useCallback(async (hex: string) => {
    if (!hex) return
    const success = await copyToClipboard(hex)
    if (success) {
      setCopiedHex(hex)
      setTimeout(() => setCopiedHex(null), 2000)
    }
  }, [])

  const handleNewProject = useCallback(() => {
    setAppState('input')
    setThemeText('')
    setUploadedFiles([])
    setPreviewUrls((prev) => {
      prev.forEach((u) => URL.revokeObjectURL(u))
      return []
    })
    setGuidelines(null)
    setPaletteImageUrl('')
    setError(null)
    setShowSample(false)
    setCopiedHex(null)
  }, [])

  const handleRegenerate = useCallback(() => {
    setAppState('input')
    setGuidelines(null)
    setPaletteImageUrl('')
    setError(null)
    setCopiedHex(null)
  }, [])

  // -------------------------------------------------------------------
  // Render: Loading State
  // -------------------------------------------------------------------
  if (loading) {
    return <LoadingSkeleton />
  }

  // -------------------------------------------------------------------
  // Render: Results Screen
  // -------------------------------------------------------------------
  if (appState === 'results' && guidelines) {
    return (
      <div className="flex h-screen bg-background overflow-hidden">
        {/* Left Navigation Rail */}
        <div className="w-56 flex-shrink-0 border-r border-border bg-card flex flex-col">
          <div className="p-4 border-b border-border">
            <div className="flex items-center gap-2">
              <HiOutlineSparkles className="w-5 h-5 text-primary" />
              <h1 className="text-sm font-bold text-foreground tracking-tight">Brand Guidelines</h1>
            </div>
            <p className="text-xs text-muted-foreground mt-1 truncate" title={guidelines?.brand_name_suggestion ?? 'Your Brand'}>
              {guidelines?.brand_name_suggestion ?? 'Your Brand'}
            </p>
          </div>
          <ScrollArea className="flex-1">
            <nav className="p-2 space-y-1">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.key}
                  onClick={() => setActiveSection(item.key)}
                  className={cn(
                    'w-full flex items-center gap-3 px-3 py-2.5 text-sm transition-colors text-left',
                    activeSection === item.key
                      ? 'bg-accent text-accent-foreground font-medium'
                      : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
                  )}
                >
                  {item.icon}
                  <span className="flex-1">{item.label}</span>
                  {activeSection === item.key && (
                    <FiChevronRight className="w-3.5 h-3.5 flex-shrink-0" />
                  )}
                </button>
              ))}
            </nav>
          </ScrollArea>
          <div className="p-3 border-t border-border space-y-2">
            <Button variant="outline" size="sm" className="w-full text-xs" onClick={handleRegenerate}>
              <FiRefreshCw className="w-3.5 h-3.5 mr-1.5" /> Regenerate
            </Button>
            <Button variant="ghost" size="sm" className="w-full text-xs" onClick={handleNewProject}>
              <FiPlus className="w-3.5 h-3.5 mr-1.5" /> New Project
            </Button>
          </div>
        </div>

        {/* Main Content Area */}
        <ScrollArea className="flex-1">
          <div className="p-6 md:p-8 max-w-4xl">
            {/* Brand Summary Header */}
            <div className="mb-8">
              <div className="flex items-center gap-3 mb-3">
                <h2 className="text-2xl font-bold text-foreground">
                  {guidelines?.brand_name_suggestion ?? 'Brand Guidelines'}
                </h2>
                <Badge variant="secondary" className="text-xs">Generated</Badge>
              </div>
              <div className="text-sm text-muted-foreground leading-relaxed">
                {renderMarkdown(guidelines?.brand_summary ?? '')}
              </div>
            </div>
            <Separator className="mb-6" />

            {/* Active Section Title */}
            <div className="mb-6">
              <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                {NAV_ITEMS.find((n) => n.key === activeSection)?.icon}
                {NAV_ITEMS.find((n) => n.key === activeSection)?.label}
              </h3>
            </div>

            {/* Section Content */}
            {activeSection === 'logo' && <LogoSection data={guidelines?.logo_usage} />}
            {activeSection === 'typography' && <TypographySection data={guidelines?.typography} />}
            {activeSection === 'voice' && <VoiceSection data={guidelines?.brand_voice} />}
            {activeSection === 'visual' && <VisualSection data={guidelines?.visual_style} />}
            {activeSection === 'applications' && <ApplicationsSection data={guidelines?.applications} />}
            {activeSection === 'palette' && (
              <ColorPaletteSection
                data={guidelines?.color_palette}
                paletteImageUrl={paletteImageUrl}
                copiedHex={copiedHex}
                onCopyHex={handleCopyHex}
              />
            )}

            {/* Agent Info Footer */}
            <div className="mt-12 pt-6 border-t border-border">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <div className="w-2 h-2 bg-green-500 rounded-full flex-shrink-0" />
                <span>Powered by Brand Guidelines Agent</span>
                <span className="text-muted-foreground/40">|</span>
                <span className="font-mono text-[10px]">{AGENT_ID}</span>
              </div>
            </div>
          </div>
        </ScrollArea>
      </div>
    )
  }

  // -------------------------------------------------------------------
  // Render: Input Screen
  // -------------------------------------------------------------------
  const displayData = showSample ? SAMPLE_GUIDELINES : null

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <HiOutlineSparkles className="w-6 h-6 text-primary" />
            <h1 className="text-lg font-bold text-foreground tracking-tight">Brand Guidelines Generator</h1>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">
              Sample Data
            </Label>
            <Switch id="sample-toggle" checked={showSample} onCheckedChange={setShowSample} />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center px-6 py-8">
        <div className="w-full max-w-2xl space-y-6">
          {/* Instruction Text */}
          <div className="text-center space-y-1">
            <h2 className="text-xl font-semibold text-foreground">Create Your Brand Identity</h2>
            <p className="text-sm text-muted-foreground">
              Describe your brand vision below and upload optional reference images to generate comprehensive guidelines.
            </p>
          </div>

          {/* Theme Input Card */}
          <Card className="border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <FiMessageSquare className="w-4 h-4 text-primary" />
                Brand Theme Description
              </CardTitle>
              <CardDescription className="text-xs">
                Describe your brand personality, industry, target audience, and desired feel.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Textarea
                  value={showSample ? SAMPLE_THEME_TEXT : themeText}
                  onChange={(e) => setThemeText(e.target.value)}
                  placeholder="e.g., A sustainable fashion brand targeting millennials. We want to feel premium but approachable, with earthy tones and clean typography..."
                  className="min-h-[120px] text-sm bg-background border-border resize-none"
                  disabled={showSample}
                />
                <div className="flex justify-end">
                  <span className="text-xs text-muted-foreground">
                    {showSample ? SAMPLE_THEME_TEXT.length : themeText.length} characters
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Reference Images Card */}
          <Card className="border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <FiImage className="w-4 h-4 text-primary" />
                Reference Images
                <Badge variant="secondary" className="text-[10px] font-normal">Optional</Badge>
              </CardTitle>
              <CardDescription className="text-xs">
                Upload up to {MAX_FILES} reference images (JPG, PNG, WebP, max 5MB each)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  'border-2 border-dashed transition-colors p-6 flex flex-col items-center justify-center gap-3 cursor-pointer',
                  isDragging
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-muted-foreground/40'
                )}
              >
                <FiUploadCloud className="w-8 h-8 text-muted-foreground" />
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">Drop images here or click to browse</p>
                  <p className="text-xs text-muted-foreground/60 mt-1">JPG, PNG, WebP -- max 5MB each</p>
                </div>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files) handleFilesSelected(e.target.files)
                  e.target.value = ''
                }}
              />
              {previewUrls.length > 0 && (
                <div className="mt-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-muted-foreground">
                      {previewUrls.length} / {MAX_FILES} images
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-3">
                    {previewUrls.map((url, i) => (
                      <div key={i} className="relative group aspect-square">
                        <img
                          src={url}
                          alt={`Reference ${i + 1}`}
                          className="w-full h-full object-cover border border-border"
                        />
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            removeFile(i)
                          }}
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-destructive text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <FiX className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Error Display */}
          {error && (
            <Card className="border-red-900/40 bg-red-950/20">
              <CardContent className="p-4 flex items-start gap-3">
                <FiAlertCircle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-sm text-red-400">{error}</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 flex-shrink-0 text-red-400 hover:text-red-300"
                  onClick={() => setError(null)}
                >
                  <FiX className="w-3.5 h-3.5" />
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Generate Button */}
          <Button
            onClick={handleGenerate}
            disabled={showSample || !themeText.trim()}
            className="w-full h-11 text-sm font-medium"
            size="lg"
          >
            <HiOutlineSparkles className="w-4 h-4 mr-2" />
            Generate Brand Guidelines
          </Button>

          {/* Sample Data Preview */}
          {showSample && displayData && (
            <div className="space-y-4">
              <Separator />
              <div className="text-center">
                <Badge variant="outline" className="text-xs">Sample Preview</Badge>
              </div>
              <Card className="border-border">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{displayData.brand_name_suggestion}</CardTitle>
                  <CardDescription className="text-xs leading-relaxed">
                    {displayData.brand_summary}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="palette" className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                      <TabsTrigger value="palette" className="text-xs">Colors</TabsTrigger>
                      <TabsTrigger value="typo" className="text-xs">Typography</TabsTrigger>
                      <TabsTrigger value="voice" className="text-xs">Voice</TabsTrigger>
                    </TabsList>
                    <TabsContent value="palette" className="mt-4">
                      <div className="flex flex-wrap gap-3">
                        {Array.isArray(displayData?.color_palette?.colors) &&
                          displayData.color_palette.colors.map((c, i) => (
                            <div key={i} className="flex items-center gap-2">
                              <div
                                className="w-8 h-8 border border-border flex-shrink-0"
                                style={{ backgroundColor: c?.hex ?? '#888' }}
                              />
                              <div>
                                <p className="text-xs font-medium text-foreground">{c?.name ?? ''}</p>
                                <p className="text-[10px] text-muted-foreground font-mono">{c?.hex ?? ''}</p>
                              </div>
                            </div>
                          ))}
                      </div>
                      {Array.isArray(displayData?.color_palette?.usage_guidelines) &&
                        displayData.color_palette.usage_guidelines.length > 0 && (
                          <div className="mt-3 pt-3 border-t border-border">
                            <p className="text-xs text-muted-foreground/60 mb-1.5">Usage Guidelines:</p>
                            <ul className="space-y-1">
                              {displayData.color_palette.usage_guidelines.slice(0, 3).map((g, i) => (
                                <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                                  <span className="text-muted-foreground/40 mt-px">-</span>
                                  <span>{g}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                    </TabsContent>
                    <TabsContent value="typo" className="mt-4 space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs text-muted-foreground/60 mb-1">Primary Font</p>
                          <p className="text-sm font-bold text-foreground">{displayData?.typography?.primary_font ?? ''}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">{displayData?.typography?.heading_style ?? ''}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground/60 mb-1">Secondary Font</p>
                          <p className="text-sm font-serif text-foreground">{displayData?.typography?.secondary_font ?? ''}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">{displayData?.typography?.body_style ?? ''}</p>
                        </div>
                      </div>
                      {Array.isArray(displayData?.typography?.size_scale) && (
                        <div className="space-y-1.5 pt-2 border-t border-border">
                          {displayData.typography.size_scale.slice(0, 4).map((s, i) => (
                            <div key={i} className="flex items-center gap-3 text-xs text-muted-foreground">
                              <Badge variant="secondary" className="text-[10px] w-16 justify-center">{s?.name ?? ''}</Badge>
                              <span className="font-mono">{s?.size ?? ''}</span>
                              <span className="text-muted-foreground/40">|</span>
                              <span>{s?.weight ?? ''}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </TabsContent>
                    <TabsContent value="voice" className="mt-4 space-y-3">
                      <div className="flex flex-wrap gap-1.5">
                        {Array.isArray(displayData?.brand_voice?.tone_descriptors) &&
                          displayData.brand_voice.tone_descriptors.map((t, i) => (
                            <Badge key={i} variant="secondary" className="text-xs">{t}</Badge>
                          ))}
                      </div>
                      {Array.isArray(displayData?.brand_voice?.messaging_pillars) &&
                        displayData.brand_voice.messaging_pillars.length > 0 && (
                          <div className="space-y-2 pt-2 border-t border-border">
                            <p className="text-xs text-muted-foreground/60">Messaging Pillars:</p>
                            {displayData.brand_voice.messaging_pillars.map((p, i) => (
                              <div key={i} className="text-xs">
                                <span className="font-medium text-foreground">{p?.pillar ?? ''}</span>
                                <span className="text-muted-foreground"> -- {p?.description ?? ''}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      {Array.isArray(displayData?.brand_voice?.example_phrases) &&
                        displayData.brand_voice.example_phrases.length > 0 && (
                          <div className="space-y-1.5 pt-2 border-t border-border">
                            {displayData.brand_voice.example_phrases.slice(0, 3).map((p, i) => (
                              <p key={i} className="text-xs text-muted-foreground italic border-l-2 border-primary/30 pl-3">
                                &quot;{p}&quot;
                              </p>
                            ))}
                          </div>
                        )}
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Agent Info Footer */}
          <Card className="border-border">
            <CardContent className="p-3 flex items-center gap-3">
              <div
                className={cn(
                  'w-2 h-2 rounded-full flex-shrink-0',
                  activeAgentId ? 'bg-blue-400 animate-pulse' : 'bg-green-500'
                )}
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">Brand Guidelines Agent</span>
                  <span className="mx-1.5 text-muted-foreground/40">|</span>
                  Generates comprehensive brand guidelines from theme descriptions and reference images
                </p>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground/50 flex-shrink-0 hidden sm:inline">
                {AGENT_ID.slice(0, 8)}...
              </span>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
