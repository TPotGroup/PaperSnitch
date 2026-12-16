import { z } from 'zod'
import { pageNumber, versionId } from './paper.ts'

export const passageFields = {
  versionId,
  firstPage: pageNumber,
  lastPage: pageNumber,
}

export const orderedPages = ({
  firstPage,
  lastPage,
}: {
  firstPage: number
  lastPage: number
}) => firstPage <= lastPage

export const passageRange = z.strictObject(passageFields).refine(orderedPages)
export const explanation = z.string().trim().min(1)
