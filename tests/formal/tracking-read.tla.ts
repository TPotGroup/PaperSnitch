// tracking.ts and stored-list.ts: a question follows a saved import.
let savedImport = false
let savedRequest = false
let phase = 0
let retained = false

export function followImport() {
  if (phase !== 0) return
  savedImport = true
  phase = 1
}
export function readForQuestion(readThrows: boolean, invalid: boolean) {
  if (phase !== 1) return
  if (readThrows || invalid) {
    phase = 3
    return
  }
  retained = savedImport
  phase = 2
}
export function writeQuestion(writeThrows: boolean) {
  if (phase !== 2) return
  phase = 3
  if (writeThrows) return
  savedImport = retained
  savedRequest = true
}
export function keepPrevious() {
  return !savedRequest || savedImport
}
export function keepImportOnFailure() {
  return phase === 0 || savedImport
}
