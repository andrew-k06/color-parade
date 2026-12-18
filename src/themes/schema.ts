import { z } from 'zod'
import type { ThemeManifest } from '../types'

const hexColor = z.string().regex(/^#[0-9A-Fa-f]{6}$/)

export const pageSchema = z.object({
  id: z.string().min(1),
  file: z.string().min(1),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  orientation: z.enum(['landscape', 'portrait']),
  regionCount: z.number().int().positive(),
  alt: z.string().min(1),
  addedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
})

export const scheduleSchema = z
  .object({
    type: z.enum(['fixed', 'byYear']),
    start: z.string().regex(/^\d{2}-\d{2}$/).optional(),
    end: z.string().regex(/^\d{2}-\d{2}$/).optional(),
    windows: z
      .record(
        z.string().regex(/^\d{4}$/),
        z.object({
          start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
          end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        }),
      )
      .optional(),
  })
  .refine((s) => (s.type === 'fixed' ? !!s.start && !!s.end : !!s.windows), {
    message: 'fixed schedules need start/end; byYear needs windows',
  })

export const themeSchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string().min(1),
  kind: z.enum(['holiday', 'collection']),
  name: z.string().min(1),
  contentVersion: z.string().min(1),
  priority: z.number().int(),
  schedule: scheduleSchema.optional(),
  skin: z.object({
    accent: hexColor,
    accentText: hexColor,
    paper: hexColor,
    splashColor: hexColor,
    icon: z.string().min(1),
    tileBg: z.string().min(1),
  }),
  palette: z.array(hexColor).min(8).max(16),
  pages: z.array(pageSchema).min(1),
  stickers: z.array(z.object({ id: z.string(), file: z.string(), alt: z.string() })),
})

export const themeIndexSchema = z.object({ themes: z.array(z.string().min(1)) })

export function parseTheme(json: unknown): ThemeManifest {
  return themeSchema.parse(json) as ThemeManifest
}
