import type { Article } from './ui/article.ts'
import type { Match } from './ui/molecules/image-match/index.tsx'

// Name a person only for a retraction, an official finding or their own public statement.
const liverPaper = {
  label: 'Li and colleagues, Nature Communications, 2018',
  href: 'https://doi.org/10.1038/s41467-018-04006-0',
}

const dishes: Match = {
  title: 'Two results from a withdrawn cancer study',
  figures: 'Supplementary Figs. 4b and 4f',
  caption:
    'The 2018 liver cancer study was retracted in August 2026, which means the journal withdrew it.',
  source: liverPaper,
  turn: {
    result:
      'One image cannot be the result of two experiments. Concerns were raised after the study came out, and the journal’s editors say these appear to be the same.',
    marks: [
      { x: 63, y: 26 },
      { x: 14, y: 49 },
      { x: 39, y: 57 },
    ],
  },
  panels: [
    {
      src: '/evidence/dish-1.webp',
      width: 110,
      height: 104,
      alt: 'Round culture dish covered in purple cell colonies. A dark patch sits at the right edge and along the bottom.',
      label: 'First experiment',
    },
    {
      src: '/evidence/dish-2.webp',
      width: 110,
      height: 104,
      alt: 'Round culture dish covered in purple cell colonies. A dark patch sits at the left edge and along the top.',
      label: 'Second experiment',
    },
  ],
}

export const articles: Article[] = [
  {
    slug: 'hydroxyethyl-starch',
    title: 'Seven trials blurred a risk of death',
    summary:
      'Hospitals gave a starch solution to critically ill patients. Pooled trials showed a clearer risk of death once seven trials by one investigator were left out.',
    subject: 'Critical care',
    status: 'Suspended from the EU market in 2022',
    published: '2026-12-23',
    comparison: {
      title: 'Risk of death with hydroxyethyl starch',
      caption:
        'Each dot is the estimated risk compared with other fluids. Each line shows the 95% confidence interval, the range of results that fit the data. A line that touches “No difference” leaves room for no added risk. Source: Zarychanski and colleagues, JAMA, 2013.',
      estimates: [
        {
          label: 'With the seven trials',
          detail: '10,880 patients',
          low: 1,
          value: 1.07,
          high: 1.14,
        },
        {
          label: 'Without them',
          detail: '10,290 patients',
          low: 1.02,
          value: 1.09,
          high: 1.17,
        },
      ],
    },
    body: `Hydroxyethyl starch is an intravenous fluid. Hospitals used it to restore blood volume in critically ill patients.

## What the pooled trials showed

In 2013 a review in JAMA combined 38 trials. For patients given starch, the risk ratio for death was 1.07. The confidence interval ran from 1.00 to 1.14, so it still included no difference.

Seven of those trials [came from Joachim Boldt](https://retractionwatch.com/2013/02/19/does-scientific-misconduct-cause-patient-harm-the-case-of-joachim-boldt/), a German anaesthetist whose later research had been retracted for misconduct. The seven had not been retracted. The authors removed the seven trials, which covered 590 patients, and [calculated the result again](https://doi.org/10.1001/jama.2013.430). The risk ratio rose to 1.09, with an interval from 1.02 to 1.17. The same analysis found more kidney failure and more use of dialysis and similar treatment.

## How far the work reached

German guidelines on blood products repeatedly cited Boldt’s publications in their chapter on human albumin. After the misconduct came to light, [the chapter was suspended](https://pmc.ncbi.nlm.nih.gov/articles/PMC3132982). Doctors were told not to base treatment decisions on it until a revised edition appeared.

By May 2020 Boldt had [103 retractions](https://retractionwatch.com/2020/05/19/a-very-cautious-process-journal-retracts-reviews-by-anesthesiologist-found-to-have-committed-fraud-a-decade-ago). Three were review articles that one journal retracted ten years after the misconduct became public.

## What regulators did

The US Food and Drug Administration requires [a boxed warning](https://www.fda.gov/vaccines-blood-biologics/safety-availability-biologics/labeling-changes-mortality-kidney-injury-and-excess-bleeding-hydroxyethyl-starch-products) about death, kidney injury and excess bleeding. On 24 May 2022 the European Commission [confirmed the suspension](https://www.ema.europa.eu/en/news/hydroxyethyl-starch-solutions-infusion-recommended-suspension-market) of these infusions from the EU market. Member states could delay it for up to 18 months.

## What this does not show

The JAMA review does not say that the seven trials were fabricated. It shows how much the answer depended on them. A separate Cochrane review found that including or excluding Boldt’s studies did not change its findings. An internal investigation [found no evidence of harm](https://retractionwatch.com/2013/02/19/does-scientific-misconduct-cause-patient-harm-the-case-of-joachim-boldt/) to the patients Boldt treated himself.

Nobody can count from these figures how many patients were harmed because of unreliable research.`,
  },
  {
    slug: 'alzheimers-image-audit',
    title: 'A $100 audit found reused images in Alzheimer’s research',
    summary:
      'In December 2026 a physicist compared 86,000 figures from the 200 most cited groups. He reports matching images under different descriptions in 17 of them.',
    subject: 'Alzheimer’s disease',
    status: 'Journals are investigating',
    published: '2026-12-23',
    share: {
      title: '17 of the 200 most cited research groups',
      caption:
        'Each dot is one group. The coloured dots are groups where the audit reports matching images under different descriptions. Source: Casey Handmer, December 2026.',
      count: 17,
      total: 200,
      columns: 20,
    },
    body: `Casey Handmer matched about 86,000 figure images from roughly 14,700 open access papers. They came from the 200 most cited Alzheimer’s research groups. He says the first screen used less than $100 of AI tokens and one desktop graphics card.

## What the audit reports

[The audit](https://science.caseyhandmer.com/alzheimers/) lists images that appear in more than one paper under different descriptions. Examples include a cell image rotated and recoloured between papers, and one blot lane attributed to patients of different age and sex. It reports cases in 17 of the 200 groups.

A wider screen in December added 77 cases of matching images and 35 of matching table numbers. A second model confirmed those matches. As of this month their authors and journals had not yet been contacted.

## How authors and journals replied

One group agreed with all four points about its papers. Its lead author said he would ask journals to retract two papers and correct two more. Another group confirmed that two studies shared one control group, and apologised. A third described an unintentional error in figure assembly. Several authors had not replied.

Frontiers and MDPI said they were investigating.

## What a match can and cannot prove

A matching image shows that at least one description needs checking. It does not show intent. Mistakes in figure assembly, mislabelled files and shared controls can all produce one. The audit says it makes no claim about why the images match or who was responsible.

Handmer published the audit on his own website. The authors are not named here because no journal or institution has reported an outcome.

## Why it matters now

In 2016 Elisabeth Bik and colleagues inspected 20,621 biomedical papers by eye. They found [problematic figures in 3.8%](https://doi.org/10.1128/mBio.00809-16). Software can now repeat part of that work across a whole field in days. Journals hold the original files and could run the same check.`,
  },
  {
    slug: 'masliah-retractions',
    title: 'The NIH neuroscience director with 32 retractions',
    summary:
      'Eliezer Masliah led a division with a research portfolio of nearly $2.6 billion a year. NIH found misconduct in two of his papers, and journals are still retracting others.',
    subject: 'Alzheimer’s and Parkinson’s disease',
    status: '32 papers retracted by November 2026',
    published: '2026-12-23',
    body: `Eliezer Masliah directed neuroscience at the US National Institute on Aging from 2016 to 2024. He is a coauthor of more than 800 papers, many about a protein linked to Parkinson’s disease.

## What was found

In 2024 NIH reported research misconduct in two publications. It described figure panels that were reused and relabelled to represent different experiments. The same year, the journalist Charles Piller reported in Science on suspect images in 132 papers. He had worked with four experts to compile the dossier.

By November 2026 [Retraction Watch counted 32 retractions](https://retractionwatch.com/2026/11/17/eliezer-masliah-nih-aging-institute-image-manipulation-retractions/), 15 of them this year. One was a 2018 paper in Nature Communications. Its corresponding author said he regretted the errors but did not believe they undermined the central claim.

Masliah declined to comment to Retraction Watch. He disagreed with the retraction of a 2011 paper in Cell Death & Disease.

## Where the work led

Later studies of possible treatments cited some of his papers. He also wrote several studies on alpha-synuclein with Dale Schenk, who later cofounded Prothena. That company is developing the Parkinson’s drug candidate prasinezumab with Roche.

## What still needs checking

A citation does not show that a trial depended on a retracted result. Someone has to open each later paper and see how it used the figure. Most of the 132 papers in the dossier have not been retracted, and a question about a paper is not a finding against it.`,
  },
  {
    slug: 'amyloid-beta-56',
    title: 'A landmark Alzheimer’s paper stood for 18 years',
    summary:
      'A 2006 study in Nature linked one form of amyloid to memory loss. It was retracted in 2024 over signs of manipulated images.',
    subject: 'Alzheimer’s disease',
    status: 'Retracted in 2024',
    published: '2026-12-23',
    body: `In March 2006 Nature published a study of a protein assembly called Aβ*56. It reported that the assembly [disrupted memory in young rats](https://doi.org/10.1038/nature04533). The paper gave researchers a specific target within the amyloid theory of Alzheimer’s disease.

## Why it was retracted

[The retraction note](https://doi.org/10.1038/s41586-024-07691-8) says two figures show signs of “excessive manipulation, including splicing, duplication and the use of an eraser tool”. The data could not be verified from the records.

Six authors agreed with the retraction, including the senior author, Karen Ashe. The first author, Sylvain Lesné, disagreed. One author did not reply to the editors.

Lesné [resigned from the University of Minnesota](https://www.startribune.com/university-minnesota-research-science-alzheimers-sylvain-lesne-doctor-image-manipulation-retract-correct/601220597) with effect from 1 March 2025. The university had said in 2023 that its investigation of the Nature paper cleared him of misconduct. It later raised data integrity concerns about four of his other publications. No misconduct finding against him has been made public.

## What this does not show

The retraction removes the evidence in this paper. It does not settle the wider amyloid theory, which rests on many other studies.

The useful question is narrower. Which later papers relied on Aβ*56 itself, and do their conclusions still hold without it?`,
  },
  {
    slug: 'cardiac-stem-cells',
    title: 'Heart patients were treated before the evidence was withdrawn',
    summary:
      'Harvard and Brigham and Women’s Hospital found falsified or fabricated data in 31 papers from one laboratory. Some patients had already received cells in a trial it helped to run.',
    subject: 'Heart failure',
    status: '31 papers referred for retraction in 2018',
    published: '2026-12-23',
    body: `Piero Anversa’s laboratory reported that the heart contains stem cells that can repair it. The idea offered hope to people with heart failure.

## Patients were treated

In 2011 The Lancet published early results from a trial called SCIPIO. Sixteen patients were assigned to receive their own cardiac stem cells. The authors called the results very encouraging. The journal issued an expression of concern in 2014 and [retracted the paper in 2019](https://doi.org/10.1016/S0140-6736(11)61590-0).

## The investigation

In October 2018 Harvard Medical School and Brigham and Women’s Hospital said that [31 publications included falsified or fabricated data](https://www.statnews.com/2018/10/14/harvard-brigham-retractions-stem-cell/). They notified the journals but did not name the papers. In December two heart journals [retracted 13 papers](https://retractionwatch.com/2018/12/13/anversa-cardiac-stem-cell-lab-earns-13-retractions/). Lawyers for Anversa and his colleague Annarosa Leri said that [they never altered data and stand by their findings](https://www.statnews.com/2018/10/17/nejm-retract-stem-cell-anversa/).

## A second trial was paused

The US National Heart, Lung, and Blood Institute paused CONCERT-HF, another trial of cells for heart failure. A safety board then [reviewed the science](https://www.nhlbi.nih.gov/news/2018/statement-nhlbi-decision-pause-concert-hf-trial). It judged the rationale sound and found no new safety concerns. Participants whose tissue had already been collected could continue. The board also recommended updating the consent form to reflect the published evidence.

That review is the kind of check a retraction should trigger. It asked whether the trial could stand without the withdrawn papers.`,
  },
  {
    slug: 'liver-cancer-images',
    title: 'Nine image problems in one liver cancer paper',
    summary:
      'A 2018 study proposed a new driver of liver cancer. Its retraction lists nine sets of images that appear to match. It also says the study used a cell line reported to be contaminated.',
    subject: 'Liver cancer',
    status: 'Retracted in August 2026',
    matches: [
      dishes,
      {
        title: 'The same yellow mark appears in both images',
        figures: 'Supplementary Figs. 5c and 5g',
        caption:
          'The paper labels one image Ctrl-Cas9-Vector and the other si-NC. The editors say they appear to be the same. The retraction does not say how they came to match.',
        source: liverPaper,
        panels: [
          {
            src: '/evidence/cells-1.webp',
            width: 150,
            height: 104,
            alt: 'Microscope image of purple cells on a pale green background, with a yellow mark near the centre.',
            label: 'First experiment',
          },
          {
            src: '/evidence/cells-2.webp',
            width: 150,
            height: 104,
            alt: 'Microscope image of purple cells in the same arrangement on a paler background, with a yellow mark in the same place.',
            label: 'Second experiment',
          },
        ],
      },
      {
        title: 'Two protein tests with the same four bands',
        figures: 'Figs. 4h and 6a',
        caption: 'The editors say these strips appear highly similar.',
        source: liverPaper,
        panels: [
          {
            src: '/evidence/blot-1.webp',
            width: 179,
            height: 38,
            alt: 'Grey strip with four dark bands. The first band sits slightly lower than the others.',
            label: 'First experiment',
          },
          {
            src: '/evidence/blot-2.webp',
            width: 368,
            height: 61,
            alt: 'Lighter grey strip with four dark bands in the same arrangement.',
            label: 'Second experiment',
          },
        ],
      },
    ],
    published: '2026-12-23',
    body: `In April 2018 Nature Communications published a study of LINC01138, an RNA molecule. It reported that the molecule drives liver cancer by activating an enzyme called PRMT5.

## What the editors listed

[The retraction note](https://doi.org/10.1038/s41467-026-76482-8), published in August 2026, names nine pairs of figures. The editors say the images appear to overlap, appear to be the same or appear highly similar. Three of the pairs are shown above. The two dishes line up when one is turned upside down. The note says that concerns were raised after publication. It does not say who raised them.

The paper also used a cell line called SMMC-7721. A 2015 study had reported that this line was contaminated with HeLa cells, which come from cervical cancer. The editors say it is not a suitable model for liver cancer.

One author disagreed with the retraction. The others did not reply to the journal.

## What this does not show

The note does not say how the images came to match and makes no finding of misconduct. It says the editors no longer have confidence in the data.

The cell line problem was published three years before the paper. Checking cell lines against such reports is a simple test that anyone can repeat.`,
  },
  {
    slug: 'brain-haemorrhage-studies',
    title: 'Four in ten animal studies of brain haemorrhage had image problems',
    summary:
      'Researchers looking for treatments worth testing checked 608 animal studies. They found problems in 243 of them.',
    subject: 'Stroke',
    status: '19 retracted, 55 corrected by October 2025',
    share: {
      title: '243 of 608 animal studies had image problems',
      caption:
        'Each dot is one study. Source: Aquarius and colleagues, PLOS Biology, 2025.',
      count: 243,
      total: 608,
      columns: 32,
    },
    published: '2026-12-23',
    body: `René Aquarius and Kim Wever work at Radboud University Medical Center. They reviewed animal studies of early brain injury after a subarachnoid haemorrhage, a type of stroke.

## What they found

They checked every article in their review for image problems. [Of 608 articles, 243 were problematic](https://doi.org/10.1371/journal.pbio.3003438). That is 40%. In 133 articles, [an image also appeared in another publication](https://retractionwatch.com/2025/10/30/widespread-image-reuse-manipulation-uncovered-in-animal-studies-of-brain-injury/).

## How journals responded

When the study appeared in October 2025, 19 of the 243 articles had been retracted and 55 corrected. Nine of the corrected articles still had problems, or had new ones. The authors conclude that self-correction has stalled in this field.

## Why this matters for patients

Animal studies help researchers decide which treatments to test in people. The authors say that uncorrected articles can mislead future research and undermine decisions based on evidence.

The study counted articles with image problems. It does not say that all 243 involved misconduct.`,
  },
  {
    slug: 'how-to-check-a-paper',
    title: 'How to check a scientific paper',
    summary:
      'Learn how to check images and numbers in a paper, how specialist projects find matches across papers, and how to report the evidence.',
    subject: 'For readers and agents',
    status: 'Guide',
    guide: true,
    published: '2026-12-24',
    matches: [dishes],
    body: `You do not need a laboratory to find some errors. You need the paper, a way to compare images and some arithmetic. An AI agent can help, most of all with the arithmetic. Check what it finds.

## Images that appear twice

Papers show photographs of cells, tissue and protein tests. Two photographs with different labels should show different samples. In 2016 Elisabeth Bik and colleagues looked at 20,621 papers and found [problem images in 3.8%](https://doi.org/10.1128/mBio.00809-16).

**Turned or mirrored.** One image is printed again upside down or reversed. The two dishes above came from a paper that was later retracted. Turn one and the marks line up.

**Brightness, contrast or colour.** A filter can make the same photograph look like a new one. Make both images grey and match their brightness. Then compare the cells and specks, not the colour.

**Cropped or shifted.** Two panels show overlapping parts of one photograph. Look for the same group of cells near opposite edges.

**Copied inside one image.** The same band, cell or patch of background appears more than once.

Look for several distinct features that line up, such as an unusual cluster of cells and a mark in the background. Then read the caption. Two panels can share a control image when the paper explains the reuse.

## How specialist projects find image reuse

A visual check can help when you already have two panels to compare. To find a match across years of publications, first use software to search images from many papers. Then check each promising pair against the original figures. A crop, rotation or change in scale can hide a match, and similar-looking samples can produce false matches.

- **Audit Science** uses automated image checks to find possible matches. The project says its auditors recheck the original files, run a separate check that others can repeat, and have a second reviewer test alternative explanations. Its reports can include the verification script and evidence. [Audit Science methodology](https://audit.science/methodology)
- **Strange Models** used computer vision to compare images across open-access papers on cancer. It reported a match between Figure 5d of a 2018 paper on mouse prostate cancer and Figure 2c of a 2021 paper on human stomach cancer. The figures appeared three years apart, and their labels assign the images to different cell lines. The report links to both papers and shows the panels side by side. [Strange Models image comparison](https://strangemodels.com/cancer/)

To review a reported match, open both papers and record the DOI, figure panel and caption for each image. Save the original panels alongside the aligned comparison and record any crop, rotation or change in scale. Check whether the authors disclosed reuse, shared a control or published a correction. Report what matches, what the labels claim and what you could verify. An image match alone cannot establish why the image was reused.

[Browse independent research projects on PaperSnitch](/projects).

## Numbers that cannot be right

**Parts that do not add up.** Add the percentages. We checked a paper where the shares of cells in each phase came to 113.86%.

**Values in an impossible order.** A median cannot be lower than the minimum. A retracted study of [government subsidies](https://doi.org/10.1371/journal.pone.0341378) printed a median of −14.903 beside a minimum of −11.133.

**Averages that cannot happen.** Suppose 20 people each give a whole number from 1 to 7. The mean cannot be 3.47, because 69 ÷ 20 is 3.45 and 70 ÷ 20 is 3.50. Nick Brown and James Heathers call this [the GRIM test](https://doi.org/10.1177/1948550616673876). About half of the 71 papers they could test had at least one such mean.

**Results that disagree.** Compare the abstract, the text, the tables and the figures. A study of psychology papers found that [half had a p value](https://doi.org/10.3758/s13428-015-0664-2) that did not match its own test.

## Data that nobody measured

A computer makes “random” numbers from a starting number called a seed. The same seed always gives the same list. If a column of measurements matches one of those lists, the numbers need an explanation.

Here is a column we made. It could pass for a set of weights:

\`23.75, 29.51, 27.32, 25.99, 21.56, 21.56, 20.58, 28.66, 26.01, 27.08, 20.21, 29.70\`

It is seed 42, multiplied by 10 with 20 added. A [short script](https://github.com/TPotGroup/PaperSnitch/blob/main/.agents/skills/check-a-paper/seeds.py) tries 10,001 seeds and finds it in seconds.

Also look in the spreadsheet for:

- blocks of values that repeat in different groups
- columns that differ by exactly 100, or by the same factor
- unrelated measurements with the same digits after the decimal point
- a \`RAND()\` formula where the paper reports a measurement

Random numbers have honest uses. Simulations need them, and trials use them to assign patients. Check whether the paper says so. If the script finds no match, that does not show the data is real.

## Ask an agent to help

Give the agent the full text, the tables and the largest figures you can find. This is a shorter version of the request we used:

“Review this paper for errors. Read all the text and look at every figure. The paper may have serious problems, small ones or none.

“For each finding, give the exact figure panel, table row or sentence, the evidence, an ordinary explanation, how serious it is and how confident you are. Do not guess at intent.”

You can add the list of problems on this page. We also wrote it as a [skill](https://github.com/TPotGroup/PaperSnitch/blob/main/.agents/skills/check-a-paper/SKILL.md) that an agent can follow.

## How we tested the request

We gave agents papers with the titles, authors and references removed, and told them not to search the web. Some of the papers had been retracted, and we did not tell the agents that. PLOS ONE retraction notices often name the panel or number that failed, so we could compare the answers.

On the first three papers, an agent with only the request did about as well as one with a checklist. Both found the impossible median. Both also reported errors in two papers that have no notice, and the main ones were correct when we recalculated them. One agent read each set, so this is an early sign and not a measurement.

Images were harder. Two retracted papers had photographs or protein bands that overlap, according to their notices. The agent with only the request missed the overlaps in both, and called one of the papers sound. The agent with the checklist found one of the overlaps, where two labels sit on crops of the same photograph. It missed the rest. If an agent finds nothing in the images, look at them yourself.

We have kept back eight more papers and will add those results here.

## Bring it to a discussion

A finding is the start of a conversation. Other people may know a reason you missed.

1. Repeat the check yourself.
2. Write down the ordinary explanation that fits best.
3. Look for a correction or retraction that already covers it.
4. Have your agent open a discussion on the paper, or [ask a public question](/imports#ask) yourself. Give the page, a quotation and your calculation or the two panels.
5. Ask others to prove you wrong. Correct your post if they do.

Describe the error, not the author. A repeated image or a wrong total does not show why it happened.`,
  },
]
