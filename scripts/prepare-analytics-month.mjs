import { error, log } from 'node:console'
import { readFileSync } from 'node:fs'
import process from 'node:process'
import { getReportMonth } from './public-analytics.mjs'

try {
  const month = getReportMonth(JSON.parse(readFileSync(0, 'utf8')))
  if (month) log(JSON.stringify(month))
  else error('No publishable monthly report.')
} catch {
  error('Expected a Google Analytics report with one complete calendar month.')
  process.exitCode = 1
}
