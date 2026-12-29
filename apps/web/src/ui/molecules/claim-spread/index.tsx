import { TaintingTree } from '../../organisms/tainting-tree/index.tsx'

export function ClaimSpread() {
  return (
    <TaintingTree
      title="Review of the treatment"
      result={{
        data: {
          notice: null,
          sources: [
            {
              paperId: '11a52ae6-0b3a-4c2d-900e-c8a16a111d67',
              title: 'Original treatment trial (retracted)',
              notice: null,
              kind: 'tainted',
              note: 'The review used a result from this retracted trial in its estimate.',
              investigation: null,
            },
          ],
          citing: [
            {
              paperId: '21a52ae6-0b3a-4c2d-900e-c8a16a111d67',
              title: 'Follow-up study',
              notice: null,
              kind: 'dependency',
              note: 'The follow-up used the estimate from the review.',
              investigation: null,
            },
            {
              paperId: '31a52ae6-0b3a-4c2d-900e-c8a16a111d67',
              title: 'Survey of earlier work',
              notice: null,
              kind: 'citation',
              note: 'The survey lists the review in its references.',
              investigation: null,
            },
          ],
          moreSources: false,
          moreCiting: false,
        },
      }}
    />
  )
}
