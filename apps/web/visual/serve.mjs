import { createServer } from 'node:http'
import { fileURLToPath, URL } from 'node:url'
import sirv from 'sirv'

const directory = fileURLToPath(new URL('../dist/storybook/', import.meta.url))

createServer(sirv(directory)).listen(6106, '127.0.0.1')
