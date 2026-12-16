import { z } from 'zod'

export const messageBody = z.string().trim().min(1)
export const questionTitle = z.string().trim().min(1)
export const replyId = z.uuid()
export const questionId = z.uuid()
