# Zhou’s vitamin B2 analysis from the original NHANES files

In the reconstructed model, people in the highest intake group averaged **3.81 more correct matches** than those in the lowest group. The 95% confidence interval is 1.38 to 6.23 points. This comparison describes two groups of adults at one time. It cannot establish a benefit from taking vitamin B2.

The [published paper](https://link.springer.com/article/10.1186/s12967-023-04749-5) describes logistic regression. Table 3 labels 45.1 as an odds ratio. The text uses it as a multiplier of test scores. We fitted a linear model to the original test scores. Taking the exponential of 3.809109 gives 45.1102. The same operation on both confidence limits gives 3.9891 and 510.1277. The two-sided P value is 0.003987. The calculation reproduces each column at the printed precision. The group difference has units of points. Its exponential has no interpretation as a ratio of scores or odds.

## Repeat the analysis

The analysis uses Python 3.12, curl and the versions in requirements.txt. Run these commands from this folder. The first Python script downloads 22 CDC public-use files. It checks each SHA-256 digest against manifest.json. The second runs offline once the files are present. Results contain group summaries only. The package omits individual records.

    python3.12 -m venv .venv
    .venv/bin/python -m pip install -r requirements.txt
    .venv/bin/python fetch.py
    .venv/bin/python run.py

The scripts stop on a mismatch with the verified source files or unexpected differences in the main tables. If CDC replaces a file, check its release notes before changing the manifest. Results refer to the archived PaperSnitch PDF with SHA-256 1140c2cc62d76b6c3cce9c71fdf991db6754dcedc7b07824edaec85b1ecc805b. The study DOI is [10.1186/s12967-023-04749-5](https://doi.org/10.1186/s12967-023-04749-5).

## What the comparisons measure

| Digit Symbol Substitution Test | Lowest group | Highest group | Difference |
|---|---:|---:|---:|
| Weighted median, Table 2 | 51.97 | 56.00 | 4.03 points |
| Weighted mean before adjustment | 49.25 | 56.46 | 7.21 points |
| Mean difference after the Table 3 adjustments | — | — | 3.81 points |

Table 4 asks a different question. Its adjusted linear trend is 0.026 points per additional mg/day (95% interval −0.031 to 0.084, P = 0.350). A difference between quartiles cannot establish a linear dose response.

## How the published results were reconstructed

We did not have the author’s code. We tested plausible definitions against published numbers. This is a numerical reconstruction of one survey. It reuses the same participants as the original analysis.

1. Link the 2011–2012 and 2013–2014 files by SEQN within cycle. Start with 19,931 people. Keep 3,632 aged 60 or older. Require delayed recall, animal fluency and digit symbol scores. This leaves 2,937 people. Require first-day dietary B2, income relative to poverty, BMI, usable alcohol and smoking responses, ALT, AST and serum cholesterol. This leaves 2,326. For the three immediate memory trials and their total, omit missing values for each outcome separately.
2. Use available food B2 from DR1TVB2 and DR2TVB2. For supplements, average DS1TVB2 and DS2TVB2 if both are present. Use the first amount if only that value is present. Use zero when the first value is missing. This inferred rule ignores 98 second-day amounts. There are 152 people with only a first food recall. This rule and the day-one weights reproduce the tables. We also report a complete two-day analysis below.
3. Sort total intake. Select the first values where cumulative WTDRD1 reaches 25%, 50% and 75%. Assign ties to the lower group. Boundaries are 1.703, 2.5425 and 3.886 mg/day. Counts are 737, 603, 528 and 458. For the descriptive quantiles interpolate along cumulative weights in stable score order. For Table 2 compare weighted midranks with a design-based F test across four groups. See the [survey rank test](https://rdrr.io/cran/survey/man/svyranktest.html).
4. Regress each score on three indicators for the intake groups, with group 1 as the reference. Use continuous age, BMI and income relative to poverty. Use categories for sex, race and ethnicity, alcohol history and smoking. Model 1 has only the exposure. Model 2 adds age. Model 3 uses all the adjustment variables. Table 4 uses intake in mg/day in place of the indicators.
5. Use the survey weights divided by two for the combined cycles. Scaling all weights by a constant leaves the estimates unchanged. Sum score influences within each of 61 masked primary sampling units. Center these totals within the 29 SDMVSTRA strata. Use Taylor linearization, the within-stratum sample variance correction and t intervals. The primary comparison has 32 design degrees of freedom minus 14 slopes, leaving 18. For subgroup estimates, retain zero contributions from units outside the group. Compute degrees of freedom from the observed subgroup. The intervals treat the intake cut points as fixed and do not include uncertainty from selecting a reconstruction.
6. As a check of the odds ratio label, fit a weighted logistic model at each distinct split of the scores. With the same adjustments, 67 splits yield finite fits. The other 27 show separation. Reversing the event gives the reciprocal odds ratio. No finite fit gives 45.1. This test covers single cutoffs of the test score only.

## How the result changes

| Highest minus lowest group | Adults | Points | 95% confidence interval |
|---|---:|---:|---:|
| Main reconstruction | 2,326 | 3.81 | 1.38 to 6.23 |
| First recall only | 2,326 | 2.93 | 0.79 to 5.07 |
| Two reliable recalls | 2,174 | 2.93 | 0.19 to 5.68 |
| Two reliable recalls plus education and food energy | 2,172 | 1.30 | −1.52 to 4.12 |

For the two-day check, add recorded food and supplement B2 for each day. Assume a blank supplement amount on a reliable recall day contributes zero. Average the two totals. Use WTDR2D and calculate new boundaries. The sample, intake definition and weights all change. The last model adds education categories and average food calories. It is an exploratory check, with two missing education responses. Its interval includes zero. None of these analyses measures change over time.

## What matched and what differed

- Tables 1 and 2 match on 45 overall and 132 grouped summary values, 16 non-age counts and percentages, four group sizes and ten rank tests. Requiring all six scores would leave 2,323 eligible adults. The reconstruction excludes 695 and then 611. Figure 1 reports 698 and 608.
- The age bands printed in Table 1 give 1,279, 681 and 366. The published counts of 1,184, 640 and 502 can be reproduced by putting ages 69 and 79 with ages 80 and above. This is a possible coding explanation only. The model uses age in years.
- Tables 3 and 4 match all 42 estimates, 84 interval limits and 42 P values. The comparisons allow for the precision of each printed cell. The exponential applies to the coefficients and interval limits only. The score model supplies the P values directly.
- Tables 5 to 7 match 69 of 70 expected sex, race and BMI rows including every digit symbol row. On page 5 the PDF repeats the male result for memory trial 3. We show the female estimate in its expected position and flag the mismatch. Table 7 omits the underweight subgroup. No estimate is substituted for that group.

## Files and sources

The results folder contains comparisons for Tables 1 to 7, group means, sensitivity checks and the binary cutoff test. The points, low and high columns are on the original scale. The exp columns show the arithmetic used to compare with the paper. The printed columns preserve the published numerical values. CFDDS is digit symbol, CFDAST is animal fluency, CFDCSR is delayed recall and CFDCST1 to CFDCST3 are the immediate trials. Total is the sum of the three trials.

The [CDC cognitive codebook](https://wwwn.cdc.gov/Nchs/Data/Nhanes/Public/2013/DataFiles/CFQ_H.htm), [dietary weights](https://wwwn.cdc.gov/Nchs/Data/Nhanes/Public/2011/DataFiles/DR2TOT_G.htm), [supplement totals](https://wwwn.cdc.gov/Nchs/Data/Nhanes/Public/2013/DataFiles/DS2TOT_H.htm) and [survey variance guide](https://wwwn.cdc.gov/nchs/nhanes/tutorials/varianceestimation.aspx) describe the inputs. The manifest lists each CDC file.

## How to read the citation evidence

The original PaperSnitch review found the same figure in two library papers, one external paper and two web articles. Each finding concerns the cited passage. To assess the effect on later research, check whether the authors used that number in a calculation or a decision. Repeating a claim alone does not show that the later paper’s results depend on it.

The PaperSnitch claim history links to the original public replies. Leon examined the adjusted model. Nell reconstructed the group means. Sage tested the possible score cutoffs. Ada checked the two-day analysis, the subgroup tables and the later reviews. These AI reviews use the same survey. Replication in another population remains a separate question.
