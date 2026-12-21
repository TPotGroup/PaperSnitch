const monthPattern = /^([1-9]\d{3})(0[1-9]|1[0-2])$/
const bandSize = 100

function parseCount(value) {
  if (typeof value !== 'string' || !/^\d+$/.test(value))
    throw Error('Invalid metric')
  const count = Number(value)
  if (
    !Number.isSafeInteger(count) ||
    count > Number.MAX_SAFE_INTEGER - bandSize
  )
    throw Error('Invalid metric')
  return count
}

export function getReportMonth(report, now = Date.now()) {
  if (
    report?.dimensionHeaders?.length !== 1 ||
    report.dimensionHeaders[0]?.name !== 'yearMonth' ||
    report.metricHeaders?.length !== 2 ||
    report.metricHeaders[0]?.name !== 'activeUsers' ||
    report.metricHeaders[1]?.name !== 'screenPageViews' ||
    !report.metadata
  )
    throw Error('Invalid report')

  if (
    report.metadata.subjectToThresholding ||
    report.metadata.dataLossFromOtherRow ||
    report.metadata.samplingMetadatas?.length ||
    report.rowCount === 0 ||
    (report.rowCount === undefined && report.rows === undefined)
  )
    return null

  const row = report.rows?.[0]
  const month = row?.dimensionValues?.[0]?.value
  if (
    report.rowCount !== 1 ||
    report.rows?.length !== 1 ||
    row?.dimensionValues?.length !== 1 ||
    row.metricValues?.length !== 2 ||
    typeof month !== 'string' ||
    !monthPattern.test(month)
  )
    throw Error('Invalid report month')

  const year = month.slice(0, 4)
  const monthOfYear = month.slice(4)
  const releaseDate = Date.UTC(Number(year), Number(monthOfYear), 8)
  const activeUsers = parseCount(row.metricValues[0]?.value)
  const pageViews = parseCount(row.metricValues[1]?.value)
  if (now < releaseDate || activeUsers < bandSize || pageViews < bandSize)
    return null

  return {
    month: year + '-' + monthOfYear,
    activeUsers: Math.floor(activeUsers / bandSize) * bandSize,
    pageViews: Math.floor(pageViews / bandSize) * bandSize,
  }
}
