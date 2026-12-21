# Public traffic overview

The `/analytics` page can show two Google Analytics 4 metrics in ranges of
100 for each published calendar month. It has no live data link to Google.
Keep the page empty until the GA4 setup passes the privacy review below and
a review confirms that the proposed figures cannot reasonably identify
anyone.

## Prepare a monthly report

1. In the private GA4 property, use the Data API
   [`runReport` method](https://developers.google.com/analytics/devguides/reporting/data/v1/basics).
   Request one complete calendar month in the property time zone. Use only
   the `yearMonth` dimension and the `activeUsers` and `screenPageViews`
   metrics, in that order. Limit the request to the PaperSnitch web stream.
   Keep credentials and the API response outside the repository.
2. From the repository root, run
   `node scripts/prepare-analytics-month.mjs < /path/to/private-report.json`.
   It prints only the month and the lower bounds of the two ranges. It
   withholds data if either count is below 100 or if GA4 flags the report as
   sampled, thresholded, or grouped into an “other” row. A month is eligible
   from the eighth day of the next month in UTC. No output means there is no
   figure to publish.
3. Before publication, review the ranges against other data already
   available to readers. Check for information that could identify a person
   or reveal their activity. Publish each eligible month once. Keep overlapping
   totals, revisions, and breakdowns private, since comparisons can reveal
   small groups. Add only the reviewed output to the `months` list in
   [the route](../../../routes/analytics.tsx).

Never publish GA4 access, screenshots with individual activity, raw exports,
browser or account identifiers, full URLs, search terms, IP addresses,
referrers, locations, or visitor timelines. The public page has no controls
for filtering or drilling into these fields.

## Privacy review

The minimum count and ranges reduce disclosure risk. They do not establish
anonymity on their own. Review each release for identification, linkage, and
inference under [GDPR Recital 26](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/)
and [CNIL anonymisation guidance](https://www.cnil.fr/fr/node/698).

This page only displays approved aggregates. The separate GA4 collection
still requires a documented lawful basis, an accurate privacy notice,
consent before optional Analytics storage, a way to withdraw consent,
appropriate retention, Google’s processing terms and any required transfer
safeguards, and a process for data rights requests. Review these controls
before treating the GA4 setup as compliant.

## License

The [MIT license](LICENSE) covers this directory and these dashboard files
only.

- [Dashboard route](../../../routes/analytics.tsx)
- [Report preparation command](../../../../../../scripts/prepare-analytics-month.mjs)
- [Report preparation rules](../../../../../../scripts/public-analytics.mjs)
- [Report preparation tests](../../../../../../tests/public-analytics.test.mjs)
- [Empty dashboard screenshot](../../../../visual/snapshots/templates-analytics--empty.png)
- [Example dashboard screenshot with fictional figures](../../../../visual/snapshots/templates-analytics--monthly-reports.png)
