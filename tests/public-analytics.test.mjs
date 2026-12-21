import assert from 'node:assert/strict'
import test from 'node:test'
import { getReportMonth } from '../scripts/public-analytics.mjs'

const releaseDate = Date.UTC(2026, 1, 8)

function january(activeUsers = '193', pageViews = '578') {
  return {
    dimensionHeaders: [{ name: 'yearMonth' }],
    metricHeaders: [{ name: 'activeUsers' }, { name: 'screenPageViews' }],
    metadata: { timeZone: 'UTC' },
    rowCount: 1,
    rows: [
      {
        dimensionValues: [{ value: '202601' }],
        metricValues: [{ value: activeUsers }, { value: pageViews }],
      },
    ],
  }
}

test('exports only the month and lower bounds of the two ranges', () => {
  const report = january()
  report.internalNote = 'Test data for visitor@example.com'
  assert.deepEqual(getReportMonth(report, releaseDate), {
    month: '2026-01',
    activeUsers: 100,
    pageViews: 500,
  })
})

test('withholds recent, small, sampled, and thresholded reports', () => {
  assert.equal(getReportMonth(january(), releaseDate - 1), null)
  assert.equal(getReportMonth(january('99', '1700'), releaseDate), null)
  assert.equal(getReportMonth(january('143', '99'), releaseDate), null)
  for (const qualityFlag of [
    { subjectToThresholding: true },
    { dataLossFromOtherRow: true },
    { samplingMetadatas: [{}] },
  ]) {
    const report = january()
    Object.assign(report.metadata, qualityFlag)
    assert.equal(getReportMonth(report, releaseDate), null)
  }
  assert.notEqual(getReportMonth(january('100'), releaseDate), null)
})

test('rejects breakdowns, invalid months, and non-numeric metrics', () => {
  const report = january()
  report.dimensionHeaders.push({ name: 'city' })
  assert.throws(() => getReportMonth(report, releaseDate), /Invalid report/)
  assert.throws(
    () => getReportMonth(january('visitor@example.com'), releaseDate),
    /Invalid metric/,
  )
  const malformed = january()
  malformed.rows[0].dimensionValues[0].value = '202613'
  assert.throws(() => getReportMonth(malformed, releaseDate), /Invalid report/)
})
