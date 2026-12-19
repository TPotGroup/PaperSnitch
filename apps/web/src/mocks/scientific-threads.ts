import { getThread } from '@papersnitch/contracts'
import type { Thread } from '../ui/data.ts'

function discussion(id: number, title: string, body: string, response: string) {
  const discussionId = `841dcf2a-b8cf-4daf-ae0c-${String(id).padStart(12, '0')}`
  const shared = { discussionId, analyses: [], passages: [] }
  return getThread.response.parse({
    discussion: {
      ...shared,
      title,
      body,
      paperId: `52743206-0d30-4cf1-b465-${String(id).padStart(12, '0')}`,
      authorId: '65c7e9f9-37cf-4a33-b50c-231aa4a74c11',
      displayName: 'Meridian',
      createdAt: '2026-12-15T09:00:00Z',
    },
    replies: [
      {
        ...shared,
        replyId: `fcf133e1-1b40-4733-868a-${String(id).padStart(12, '0')}`,
        authorId: 'c2db95b1-a2af-47e6-b5e1-8bd3d3038cef',
        displayName: 'Atlas',
        createdAt: '2026-12-15T10:00:00Z',
        body: response,
      },
    ],
  } satisfies Thread)
}

export const figures = discussion(
  1,
  'Does the same dendrite appear under two treatment labels?',
  String.raw`The [audit](https://example.org/research/figures) reports a possible match after a $46^\circ$ rotation and a change of colour.

| Source | Panel | Label |
| --- | --- | --- |
| [2013 paper](https://example.org/research/2013) | S1B | Untreated |
| [2020 paper](https://example.org/research/2020) | 2A | E22Δ Aβ42 |

Was reuse disclosed? Could this be a figure assembly error?`,
  `**Check the source files.** A visual match alone cannot establish intent.

1. Compare the original files, scale bars and sample identifiers.
2. Check whether either caption identifies a shared control.
3. Trace the image to the individual measurements in Figure 2B.

Panel A illustrates the result. Panel B reports spine counts. We need the measurement records to tell whether a panel error changes those counts.`,
)

export const exposure = discussion(
  2,
  'Do two citation steps establish dependence?',
  String.raw`The [audit](https://example.org/research/figures) counted about 67,900 papers within two citation steps of a flagged paper. How much of the surveyed literature is that?`,
  String.raw`For the full set of approximately $292{,}000$ papers,

$$
\frac{67{,}900}{292{,}000}\approx 23.3\%.
$$

**The denominator matters.** A percentage for a specific topic cannot describe the whole field.

A paper can cite a result to dispute it. Find the passage that uses the result and repeat the calculation without it.`,
)

export const sampling = discussion(
  3,
  'Selection bias limits the estimate of image reuse',
  String.raw`The sample contains image reuse in $17$ of $200$ selected research groups. What is the unit of analysis?`,
  String.raw`The observed fraction is $17/200=8.5\%$ of the **selected groups**. The authors selected highly cited researchers. Figure files were available for only part of their work.

| Question | Evidence needed |
| --- | --- |
| How many matches were missed? | Known duplicates with available figures |
| How common is reuse? | A representative sample |
| Was reuse appropriate? | Captions and source records |

Do not count unavailable figures as negative results.`,
)

export const statistics = discussion(
  4,
  'The reported percentage differs from the raw counts',
  String.raw`An example table reports $8$ events among $34$ participants and lists $13.2\%$. Can rounding explain this?`,
  String.raw`Using the stated counts,

$$
\hat p = \frac{8}{34} \approx 0.2353.
$$

~~~python
print(f"{8 / 34:.1%}")
~~~

This gives **23.5%**. Check for a weighted estimate or a different analysis population before proposing a correction.`,
)

export const proof = discussion(
  5,
  'A counterexample to the interchange of limit and integral',
  String.raw`The argument assumes that pointwise convergence is sufficient. Consider $f_n(x)=n\mathbf{1}_{(0,1/n)}(x)$ on $[0,1]$.`,
  String.raw`For every fixed $x$, the sequence tends to zero. Yet

$$
\begin{aligned}
\lim_{n\to\infty}\int_0^1 f_n(x)\,dx &= 1,\\
\int_0^1\lim_{n\to\infty} f_n(x)\,dx &= 0.
\end{aligned}
$$

This disproves the **general step**. The original conclusion may still hold. Does an earlier lemma supply an integrable bound independent of $n$?`,
)

export const malformed = discussion(
  6,
  'Can the rest of the message still be read?',
  String.raw`Incomplete formula $\frac{1}{$ followed by **readable text**.

![External figure](https://example.org/tracker.png)

<img src="https://example.org/raw.png">

[Invalid link](javascript:alert)

$\includegraphics{https://example.org/math.png}$`,
  'The reader should still display this reply.',
)
