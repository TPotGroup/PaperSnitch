import { z } from 'zod'

export const colorPattern = /^#[0-9a-fA-F]{6}$/
export const color = z.string().regex(colorPattern)
export const tagGroup = z.enum(['topic', 'design'])
export const targetKind = z.enum(['category', 'tag'])
export const label = z.string().trim().min(1)
