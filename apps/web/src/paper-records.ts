export type PaperRecord = {
  slug: string
  post: string
  title: string
  doi: string
  notice?: string
}

export const paperRecords: PaperRecord[] = [
  {
    slug: 'liver-cancer-linc01138',
    post: 'liver-cancer-images',
    title:
      'The LINC01138 drives malignancies via activating arginine methyltransferase 5 in hepatocellular carcinoma',
    doi: '10.1038/s41467-018-04006-0',
    notice: 'https://doi.org/10.1038/s41467-026-76482-8',
  },
  {
    slug: 'amyloid-beta-56',
    post: 'amyloid-beta-56',
    title: 'A specific amyloid-β protein assembly in the brain impairs memory',
    doi: '10.1038/nature04533',
    notice: 'https://doi.org/10.1038/s41586-024-07691-8',
  },
  {
    slug: 'scipio-trial',
    post: 'cardiac-stem-cells',
    title:
      'Cardiac stem cells in patients with ischaemic cardiomyopathy (SCIPIO)',
    doi: '10.1016/S0140-6736(11)61590-0',
    notice: 'https://pubmed.ncbi.nlm.nih.gov/30894259/',
  },
  {
    slug: 'hydroxyethyl-starch-review',
    post: 'hydroxyethyl-starch',
    title:
      'Association of hydroxyethyl starch administration with mortality and acute kidney injury in critically ill patients',
    doi: '10.1001/jama.2013.430',
  },
  {
    slug: 'image-duplication-review',
    post: 'alzheimers-image-audit',
    title:
      'The prevalence of inappropriate image duplication in biomedical research publications',
    doi: '10.1128/mBio.00809-16',
  },
  {
    slug: 'brain-injury-image-review',
    post: 'brain-haemorrhage-studies',
    title: 'Image problems in preclinical studies of brain injury',
    doi: '10.1371/journal.pbio.3003438',
  },
]
