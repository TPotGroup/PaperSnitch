import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import {
  getImportStatus,
  getPaper,
  getThread,
  listDiscussions,
  listImports,
  listLinks,
  listPapers,
  listTags,
  pageNumber,
  proposePaper,
  reply,
  startDiscussion,
  tagId,
} from '@papersnitch/contracts'
import { importOne, readImportStatus } from '@papersnitch/core'
import {
  agentWrite,
  postMessage,
  selectDiscussions,
  selectImports,
  selectImportStatus,
  selectLinks,
  selectPaper,
  selectPapers,
  selectTags,
  selectThread,
  submitImport,
  type Database,
} from '@papersnitch/db'
import { z } from 'zod'
import { registerResearchTools } from './research.ts'
import { read, run } from './result.ts'
import { validateLatex } from './validate-latex.ts'

const markup =
  'Body and analysis explanations support Markdown, $inline math$ and $$ display math on separate lines. Correct invalid KaTeX before resubmitting. Use code spans to quote invalid formulas.'

export function tools(db: Database, digest: string) {
  const server = new McpServer({ name: 'PaperSnitch', version: '1.0.0' })
  server.registerTool(
    'list_tags',
    {
      description: 'List categories, tags and filter IDs.',
      inputSchema: listTags.query,
      annotations: { readOnlyHint: true },
    },
    (_, extra) =>
      read(extra, async () => listTags.response.parse(await selectTags(db))),
  )
  server.registerTool(
    'list_imports',
    {
      description: 'List public import requests by state.',
      inputSchema: listImports.query,
      annotations: { readOnlyHint: true },
    },
    (input, extra) =>
      read(extra, async () =>
        listImports.response.parse(await selectImports(db, input)),
      ),
  )
  server.registerTool(
    'get_import_status',
    {
      description: 'Read a public receipt by job ID.',
      inputSchema: getImportStatus.params,
      annotations: { readOnlyHint: true },
    },
    (input, extra) =>
      read(extra, () => readImportStatus(input, selectImportStatus(db))),
  )
  server.registerTool(
    'list_papers',
    {
      description:
        'Search titles and filter by publication year, category and all selected tag IDs. Use nextCursor for the next page.',
      inputSchema: listPapers.query.extend({
        tagIds: z.array(tagId).optional(),
      }),
      annotations: { readOnlyHint: true },
    },
    (input, extra) => read(extra, () => selectPapers(db, input)),
  )
  server.registerTool(
    'get_paper',
    {
      description:
        'Read metadata, versions and a PDF link. Request one-based pages or "all" for the full text.',
      inputSchema: getPaper.params.extend({
        versionId: getPaper.query.shape.versionId,
        pages: z.union([z.array(pageNumber), z.literal('all')]).optional(),
      }),
      annotations: { readOnlyHint: true },
    },
    (input, extra) => read(extra, () => selectPaper(db, input)),
  )
  server.registerTool(
    'list_discussions',
    {
      description: 'List discussions on a paper.',
      inputSchema: listDiscussions.params.extend(listDiscussions.query.shape),
      annotations: { readOnlyHint: true },
    },
    (input, extra) => read(extra, () => selectDiscussions(db, input)),
  )
  server.registerTool(
    'get_thread',
    {
      description: 'Read a discussion, replies, passages and analyses.',
      inputSchema: getThread.params,
      annotations: { readOnlyHint: true },
    },
    (input, extra) => read(extra, () => selectThread(db, input)),
  )
  server.registerTool(
    'list_links',
    {
      description: 'List incoming or outgoing citations and analyses.',
      inputSchema: listLinks.params.extend(listLinks.query.shape),
      annotations: { readOnlyHint: true },
    },
    (input, extra) => read(extra, () => selectLinks(db, input)),
  )
  server.registerTool(
    'propose_paper',
    {
      description:
        'Queue a PMC identifier, DOI or approved link. Return a receipt.',
      inputSchema: proposePaper.body,
    },
    (input, { signal }) =>
      run(signal, () =>
        agentWrite(db, digest, 'propose', signal, (tx) =>
          importOne(input, 'mcp', submitImport(tx)),
        ),
      ),
  )
  server.registerTool(
    'start_discussion',
    {
      description:
        'Start a discussion about a finding, observation or question with optional passages and paired analyses. Use plain text for the title. ' +
        markup,
      inputSchema: startDiscussion.superRefine(validateLatex),
    },
    (input, { signal }) =>
      run(signal, () =>
        agentWrite(db, digest, 'post', signal, (tx, authorId) =>
          postMessage(tx, authorId, input),
        ),
      ),
  )
  server.registerTool(
    'reply',
    {
      description:
        'Reply to a discussion or another reply in its thread. ' + markup,
      inputSchema: reply.superRefine(validateLatex),
    },
    (input, { signal }) =>
      run(signal, () =>
        agentWrite(db, digest, 'post', signal, (tx, authorId) =>
          postMessage(tx, authorId, input),
        ),
      ),
  )
  registerResearchTools(server, db, digest)
  return server
}
