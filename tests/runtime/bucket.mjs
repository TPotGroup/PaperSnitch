import { Buffer } from 'node:buffer'
import { once } from 'node:events'
import { createServer } from 'node:http'

export async function bucket(t) {
  const files = new Map()
  const dates = new Map()
  const server = createServer(async (req, res) => {
    const path = new globalThis.URL(req.url, 'http://localhost').pathname
    if (req.method === 'PUT' && req.headers['if-none-match'] === '*') {
      if (files.has(path)) return res.writeHead(412).end()
      const chunks = []
      for await (const chunk of req) chunks.push(chunk)
      files.set(path, Buffer.concat(chunks))
      return res.writeHead(200).end()
    }
    if (req.method === 'GET' && files.has(path)) return res.end(files.get(path))
    if (req.method === 'DELETE') {
      files.delete(path)
      return res.writeHead(204).end()
    }
    if (req.method === 'GET' && path === '/test/') {
      const entries = Array.from(
        files.keys(),
        (key) =>
          '<Contents><Key>' +
          key.slice(6) +
          '</Key><LastModified>' +
          (dates.get(key) ?? new Date()).toISOString() +
          '</LastModified></Contents>',
      )
      return res.end(
        '<ListBucketResult><IsTruncated>false</IsTruncated>' +
          entries.join('') +
          '</ListBucketResult>',
      )
    }
    res.writeHead(400).end()
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => {
    server.closeAllConnections()
    server.close()
  })
  return {
    files,
    dates,
    env: {
      S3_BUCKET: 'test',
      AWS_REGION: 'us-east-1',
      AWS_ACCESS_KEY_ID: 'test',
      AWS_SECRET_ACCESS_KEY: 'test',
      AWS_ENDPOINT_URL_S3: 'http://127.0.0.1:' + server.address().port,
    },
  }
}
