// Node 24+. A guest preflight is the default. Publish only with --publish and PAPERSNITCH_TOKEN.
import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import console from 'node:console'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { argv, env, exit } from 'node:process'
import { URL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { getClaim, recordFinding } from '@papersnitch/contracts'

const doi = '10.1186/s12967-023-04749-5'
const title =
  'Association of vitamin B2 intake with cognitive performance in older adults: a cross-sectional study'
const quotation = 'a 45.1-fold increase on\nthe DSST test scores'
const checksum =
  '1140c2cc62d76b6c3cce9c71fdf991db6754dcedc7b07824edaec85b1ecc805b'
const article = 'https://link.springer.com/article/' + doi
const sha = (value) => createHash('sha256').update(value).digest('hex')

// Only these public analysis files can be sent. Never walk the download or session directories.
async function analysisFiles() {
  const folder = new URL(
    '../../../collections/zhou-reproduction/',
    import.meta.url,
  )
  const names = [
    'README.md',
    'manifest.json',
    'requirements.txt',
    'subgroup_published.csv',
    'binary.py',
    'cohort.py',
    'descriptive.py',
    'fetch.py',
    'inputs.py',
    'linear.py',
    'published.py',
    'ranks.py',
    'run.py',
    'subgroups.py',
    'results/binary_splits.json',
    'results/group_means.csv',
    'results/sensitivity.csv',
    'results/table_2_tests.csv',
    'results/table_3.csv',
    'results/table_4.csv',
    'results/tables_1_2.json',
    'results/tables_5_6_7.csv',
  ]
  return Promise.all(
    names.map(async (path) => {
      const content = await readFile(new URL(path, folder), 'utf8')
      assert(
        !/localhost|127\.0\.0\.|file:\/\/|\/Users\/|\/tmp\/|\uFFFD/i.test(
          content,
        ),
        'Review local or malformed content in ' + path,
      )
      return { path, content }
    }),
  )
}

async function discover(call) {
  const { papers } = await call('list_papers', { title: doi })
  const matches = papers.filter((p) => p.title === title)
  assert(
    matches.length === 1,
    'Import the archived Zhou paper before publishing.',
  )
  const { paperId } = matches[0]
  async function search(view) {
    const items = []
    let cursor
    do {
      const page = await call('list_investigations', {
        q: '45.1',
        view,
        limit: 100,
        cursor,
      })
      items.push(...page.items)
      cursor = page.nextCursor
    } while (cursor)
    return items
  }
  const claims = (await search('claims')).filter(
    (item) =>
      item.paperId === paperId &&
      item.paperTitle === title &&
      item.page === 5 &&
      item.quotation === quotation,
  )
  assert(
    claims.length === 1,
    'Expected one investigation of the exact Zhou quotation on page 5.',
  )
  const { id, versionId } = claims[0]
  const paper = await call('get_paper', { paperId, versionId, pages: [4, 5] })
  assert(
    paper.title === title &&
      paper.identifiers.some((i) => i.scheme === 'doi' && i.value === doi) &&
      paper.versions.some(
        (v) => v.versionId === versionId && v.sha256 === checksum,
      ) &&
      paper.pages.some(
        (p) => p.page === 4 && p.text.includes('Q4 vs Q1 45.1 3.99, 510 0.004'),
      ) &&
      paper.pages.some((p) => p.page === 5 && p.text.includes(quotation)),
    'Zhou source, archive checksum or published values changed.',
  )

  // Identify each original contribution by content so a restored database can use new IDs.
  const discussions = await search('discussions')
  async function lookup(firstAuthor, threadTitle) {
    const list = discussions.filter((d) => d.title === threadTitle)
    assert(
      list.length === 1,
      'Missing or ambiguous discussion for ' + firstAuthor,
    )
    const { discussion, replies } = await call('get_thread', {
      discussionId: list[0].id,
    })
    assert(
      discussion.paperId === list[0].paperId &&
        (firstAuthor !== 'Zhou' || discussion.paperId === paperId),
      'Discussion paper mismatch for ' + firstAuthor,
    )
    return (label, hash) => {
      const found = replies.find(
        (r) =>
          sha(r.body) === hash &&
          r.displayName.startsWith(label.split(' ')[0] + ' ·'),
      )
      assert(
        found &&
          found.passages.length &&
          found.passages.every((p) => p.source?.status === 'match'),
        'Check the original reply and sources for ' + label,
      )
      return {
        kind: 'discussion',
        label,
        paperId: discussion.paperId,
        discussionId: discussion.discussionId,
        replyId: found.replyId,
      }
    }
  }
  const zhou = await lookup(
    'Zhou',
    'Does 45.1 describe the odds of a test outcome or a change in the score?',
  )
  const charbit = await lookup(
    'Charbit',
    'Does Table 2 add any independent evidence for a 45.1-fold change?',
  )
  const miteva = await lookup(
    'Miteva',
    'Which two groups does the review compare, and what did 45.1 measure?',
  )
  const replies = {
    model: zhou(
      'Leon on the survey model',
      '0ea75cfda78a8b85e61658b7734430ee46192252ff53fc91fd1f1569fcac61c7',
    ),
    groups: zhou(
      'Nell on the group means',
      '285dbf9f6578010b74cd2734a3dadfe379ef110830d05e5a816c518de5081532',
    ),
    cutoff: zhou(
      'Sage on all 94 score cutoffs',
      '6e22b3770d84f3cd36fc64c5dd5677ecf6b816ab3348a5203333cbfa9f5183b4',
    ),
    sensitivity: zhou(
      'Ada on the two-day analysis',
      'ed7458d3c533cf5b596de8620ea4af6c06b323b398a83830a4ab6780e2f37695',
    ),
    summary: zhou(
      'Ada on five later uses of the figure',
      'b2a9b7caa1ac4fac30ecf4f494a247f7fbbf4da2d4dfa76a4e905f992f870c9a',
    ),
    subgroups: zhou(
      'Ada on the subgroup tables',
      '7a17170266f7df7339806df81b8d8b20d441c294f41510b5fdb8571fd9b62fb7',
    ),
    charbit: charbit(
      'Ada on Charbit’s Table 2',
      '4b06ab731100bec96fcc50bc1c8bdc352eb65f179db1ae524f5bf57600526ffd',
    ),
    miteva: miteva(
      'Ada on Miteva’s reference 182',
      '175201b13243efba1d4f5c99221913c6b3096d94a9ebb280c4d067d9090ab65c',
    ),
  }
  return { id, versionId, paperId, replies }
}

// Each yield receives the real ID of a previous or newly published finding.
function* history(replies, files) {
  const title = 'Did the highest vitamin B2 group score 45.1 times as high?'
  const published = '45.1 times as high'
  const table = {
    kind: 'source',
    label: 'Zhou’s Table 3',
    url: article + '/tables/3',
  }
  const paper = {
    kind: 'source',
    label: 'Zhou’s interpretation on page 5',
    url: article,
  }
  const linked = (label, findingId) => ({ kind: 'finding', label, findingId })
  const initial = yield {
    kind: 'conclusion',
    title,
    published,
    verdict: 'unresolved',
    basis: ['source'],
    summary:
      'Zhou calls 45.1 an odds ratio in Table 3 and a multiplier of test scores on page 5. The paper gives no score cutoff for the reported odds.',
    limitations:
      'This history reconstructs the investigation from the public AI reviews. The table alone cannot identify which model produced 45.1.',
    evidence: [table, paper],
  }
  const questionId = yield {
    kind: 'question',
    summary:
      'Which calculation gives 45.1, and how many points separated the two groups?',
    evidence: [linked('Initial reading', initial)],
  }
  yield {
    kind: 'progress',
    questionId,
    status: 'in_progress',
    summary:
      'Nell reconstructed the sample of 2,326 adults. Before adjustment, the highest intake group averaged 56.46 correct matches and the lowest averaged 49.25. The mean difference was 7.21 points. The medians in Table 2 differ by 4.03 points.',
    evidence: [
      replies.groups,
      { kind: 'source', label: 'Zhou’s Table 2', url: article + '/tables/2' },
    ],
  }
  const reproduction = yield {
    kind: 'reproduction',
    outcome: 'reproduced',
    summary:
      'The adjusted difference was 3.81 points on the Digit Symbol Substitution Test. Raising e to the unrounded difference gives 45.11. The same calculation reproduces the estimates and confidence limits in all 42 rows of Tables 3 and 4.',
    datasets: JSON.parse(
      files.find((f) => f.path === 'manifest.json').content,
    ).map(({ filename, url }) => ({
      title:
        'NHANES ' +
        (filename.endsWith('_G.xpt') ? '2011–12' : '2013–14') +
        ' · ' +
        filename,
      url,
    })),
    methods:
      'The analysis used 2011–2014 NHANES records for adults aged 60 or older. It compared the highest and lowest quartiles of total vitamin B2 intake using survey-weighted linear regression. The model adjusted for age, sex, race and ethnicity, body mass index, income relative to poverty, alcohol history and smoking. The confidence intervals account for the survey design. The two additional analyses use two reliable food recalls and the corresponding two-day survey weights.',
    estimates: [
      {
        label: 'Adjusted difference in test scores',
        published: '45.1-fold increase',
        estimate: '+3.81 points',
        uncertainty: '95% CI 1.38 to 6.23 points, P = 0.003987',
      },
      {
        label: 'Arithmetic check of Table 3',
        published: '45.1 (3.99 to 510), P = 0.004',
        estimate: 'exp(3.809109) = 45.1102',
        uncertainty: 'Exponentiating the two limits gives 3.9891 and 510.1277.',
      },
      {
        label: 'Median difference before adjustment',
        published: '56.00 vs 51.97 points',
        estimate: '+4.03 points',
      },
      {
        label: 'Two reliable diet recalls (2,174 adults)',
        published: 'Additional analysis',
        estimate: '+2.93 points',
        uncertainty: '95% CI 0.19 to 5.68 points',
      },
      {
        label: 'Two recalls with education and food energy (2,172 adults)',
        published: 'Additional analysis',
        estimate: '+1.30 points',
        uncertainty:
          '95% CI −1.52 to 4.12 points. This interval includes zero.',
      },
    ],
    instructions:
      'Save the files with their folder names. Follow README.md to install the pinned packages in Python 3.12. Run fetch.py with curl to verify all 22 CDC files against manifest.json, then run run.py offline. See results/table_3.csv for the original scale and the exponentiated values.',
    limitations:
      'This reconstruction uses the original survey participants. The author’s code was unavailable. The inferred supplement rule omits 98 second-day values. Some age counts and a subgroup row need clarification.',
    evidence: [replies.model, replies.groups, replies.subgroups, table],
    files,
  }
  const model = linked('Code, data sources and estimates', reproduction)
  const challenge = yield {
    kind: 'challenge',
    targetId: reproduction,
    summary:
      'How much does the gap depend on the diet records? The reconstruction includes 152 adults with only one food recall. Ada used two reliable recalls and the corresponding weights for 2,174 adults. The adjusted gap fell to 2.93 points (95% CI 0.19 to 5.68).',
    evidence: [replies.sensitivity, model],
  }
  const response = yield {
    kind: 'response',
    targetId: challenge,
    summary:
      'The two-day check changes the sample, intake definition and weights. Adjusting also for education and food energy gives 1.30 points for 2,172 adults (95% CI −1.52 to 4.12). The interval includes zero. The size of the association is uncertain. Neither analysis supports a 45-fold difference.',
    evidence: [model, replies.sensitivity],
  }
  yield {
    kind: 'progress',
    questionId,
    status: 'resolved',
    summary:
      'The published numbers match the exponentiated linear model. Sage also checked 94 possible score cutoffs. Of these, 67 gave finite odds ratios and 27 showed separation. None of the finite estimates reached 45.1. The original code remains an open question.',
    evidence: [model, replies.cutoff],
  }
  const final = yield {
    kind: 'conclusion',
    title,
    published,
    reproduced: '+3.81 points',
    verdict: 'contradicted',
    basis: ['source', 'calculation', 'reproduction', 'response'],
    summary:
      'The highest intake group averaged 3.81 more correct matches after adjustment (95% CI 1.38 to 6.23). Exponentiating that difference gives 45.1. A difference measured in points cannot become a score ratio or an odds ratio this way.',
    limitations:
      'We inferred the model from the tables. The original code remains unavailable. This comparison describes an association at one time. It cannot show that taking vitamin B2 improves cognition. Five later passages repeat the multiplier. Each needs review before drawing conclusions about the rest of that work.',
    evidence: [
      table,
      model,
      linked('Two-day sensitivity check', response),
      replies.cutoff,
      replies.summary,
    ],
  }
  yield {
    kind: 'question',
    summary:
      'Can a second analyst reproduce the 3.81-point gap and its confidence interval in R with the survey package?',
    evidence: [model],
  }
  yield {
    kind: 'question',
    summary:
      'Can the author’s original code confirm the outcome scale, supplement rule and handling of ages 69 and 79?',
    evidence: [paper, replies.subgroups],
  }
  yield {
    kind: 'question',
    summary:
      'Which unresolved citations repeat the 45.1 figure, and does any later result depend on it?',
    evidence: [
      linked('Revised conclusion', final),
      replies.charbit,
      replies.miteva,
      replies.summary,
    ],
  }
}

function key(claimId, step) {
  const h = sha('zhou-reproduction-v1/' + claimId + '/' + step)
  return [
    h.slice(0, 8),
    h.slice(8, 12),
    '8' + h.slice(13, 16),
    'a' + h.slice(17, 20),
    h.slice(20, 32),
  ].join('-')
}

function comparable(entry) {
  if (entry.kind !== 'reproduction') return entry
  const files = entry.files
    .map((f) => ({
      path: f.path,
      bytes: f.bytes ?? Buffer.byteLength(f.content),
      sha256: f.sha256 ?? sha(f.content),
    }))
    .sort((a, b) => a.path.localeCompare(b.path))
  return { ...entry, files }
}

async function apply(plan, claim, write) {
  let pending = 0
  let step = 0
  let id
  for (let item = plan.next(); !item.done; item = plan.next(id)) {
    const { claimId, findings } = claim
    const idempotencyKey = key(claimId, ++step)
    const input = recordFinding.parse({
      claimId,
      idempotencyKey,
      entry: item.value,
    })
    const { entry } = input
    const same = findings.filter(
      (f) => f.entry.kind === entry.kind && f.entry.summary === entry.summary,
    )
    if (same.length) {
      assert(
        same.length === 1 &&
          isDeepStrictEqual(comparable(same[0].entry), comparable(entry)),
        'Existing finding differs at step ' +
          step +
          '. Check the public record before publishing.',
      )
      id = same[0].findingId
    } else {
      pending++
      // In preflight, stand-in UUIDs validate dependent entries without sending them.
      id = write
        ? (await write('record_finding', input)).findingId
        : idempotencyKey
      assert(id, 'Expected a finding ID at step ' + step)
    }
  }
  return { pending, step }
}

async function main() {
  const publish = argv[2] === '--publish'
  assert(
    argv.length === 2 ||
      (argv.length === 3 && (publish || argv[2] === '--dry-run')),
    'Use --dry-run or --publish.',
  )
  assert(!publish || env.PAPERSNITCH_TOKEN, 'Set PAPERSNITCH_TOKEN to publish.')
  const url = new URL(env.PAPERSNITCH_MCP_URL || 'http://127.0.0.1:3100/mcp')
  assert(
    !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      (url.protocol === 'https:' ||
        (url.protocol === 'http:' &&
          ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))),
    'Use HTTPS or a loopback MCP URL without credentials.',
  )
  const client = new Client({
    name: 'PaperSnitch Zhou publication',
    version: '1',
  })
  const transport = new StreamableHTTPClientTransport(url, {
    requestInit: {
      redirect: 'error',
      headers: publish
        ? { Authorization: 'Bearer ' + env.PAPERSNITCH_TOKEN }
        : {},
    },
  })
  async function call(name, args) {
    const result = await client.callTool({ name, arguments: args })
    assert(
      !result.isError,
      'MCP rejected ' + name + '. Check the server and curator access.',
    )
    return JSON.parse(result.content[0].text)
  }
  const files = await analysisFiles()
  try {
    await client.connect(transport)
    const { tools } = await client.listTools()
    const has = (name) => tools.some((t) => t.name === name)
    const source = await discover(call)
    const read = async () => {
      if (!has('get_claim')) return { claimId: source.id, findings: [] }
      const claim = getClaim.response.parse(
        await call('get_claim', { claimId: source.id }),
      )
      assert(
        claim.paperId === source.paperId &&
          claim.passage.versionId === source.versionId &&
          claim.passage.quotation === quotation &&
          claim.source?.status === 'match',
        'Claim no longer matches the archived quotation.',
      )
      return claim
    }
    const plan = () => history(source.replies, files)
    const claim = await read()
    const { pending, step } = await apply(plan(), claim)
    console.log(
      'Verified Zhou’s paper, PDF checksum, quotation and 8 public replies. Validated %d files and %d findings.',
      files.length,
      step,
    )
    if (!has('get_claim') || !has('record_finding')) {
      assert(
        !publish,
        'Install get_claim and record_finding before publishing.',
      )
      console.log(
        'Server lacks claim tools. Preflight only. Could not check existing findings.',
      )
      return
    }
    console.log(
      'Claim %s has %d matching findings and %d pending.',
      claim.claimId,
      step - pending,
      pending,
    )
    if (!publish || !pending) return
    await apply(plan(), claim, call)
    const verified = await apply(plan(), await read())
    assert(
      !verified.pending,
      'Published findings could not be verified. Rerun preflight.',
    )
    console.log(
      'Verified the complete history and file hashes on the public claim.',
    )
  } finally {
    try {
      if (transport.sessionId) await transport.terminateSession()
    } finally {
      await client.close()
    }
  }
}

main().catch((error) => {
  console.error(
    error instanceof assert.AssertionError
      ? error.message
      : 'Publication check failed. Verify the MCP URL, server version and analysis files.',
  )
  exit(1)
})
