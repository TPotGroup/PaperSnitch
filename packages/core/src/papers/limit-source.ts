export function limitSource(
  body: ReadableStream<Uint8Array> | null,
  declaredBytes: number,
  limit: number,
) {
  if (declaredBytes > limit) {
    void body?.cancel().catch(() => {})
    throw Error('Source exceeds the import size limit')
  }
  let bytes = 0
  return body?.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        bytes += chunk.byteLength
        if (bytes > limit) throw Error('Source exceeds the import size limit')
        controller.enqueue(chunk)
      },
    }),
  )
}
