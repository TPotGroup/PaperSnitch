---
name: check-a-paper
description: Check one scientific paper for errors in its numbers, tables, images and method, then try to disprove each finding. Use when someone asks to review, audit or verify a paper or a claim in it.
---

# Check a paper

You need the full text, every table and every figure at the largest size available. Get the supplementary data too if it is public. Say what you could not get.

## Look for the common problems

### Images

1. List every photo panel with its label. Compare each one with the others, within and across figures.
2. Test each pair as printed, turned by 90, 180 and 270 degrees, and mirrored. Then look for a partial overlap, a crop or a change of size.
3. Compare them again in grey with the brightness and contrast matched. A colour change or filter can hide a match.
4. Match three or more separate marks, such as cells, specks or scratches. One similar shape is not enough.
5. In blots, compare band shapes and background marks between lanes. Look for sharp breaks in the background.

### Numbers in the paper

1. Redo percentages, totals, differences, test statistics and p values. Parts of a whole should add up to it. A median lies between the minimum and the maximum.
2. For answers in whole numbers, multiply the mean by the number of answers. The result must round from a whole number.
3. Find each main number in the abstract, text, tables and figures. They should agree. Check that the text describes the direction and significance in the table.
4. Ask whether the test fits the design, whether the unit fits the claim, and whether doses, sample sizes and dates are possible.

### Raw data files

1. Look for blocks of values that repeat in different groups, or that differ by the same amount or the same factor.
2. Compare the digits after the decimal point between columns. Independent measurements should not share long endings.
3. Open the formulas. Look for `RAND()` or a formula where the paper reports a measurement.
4. Run `seeds.py` in this folder on columns of 12 or more measured values. It tests whether common random number seeds produce them. No match proves nothing. Skip data that the paper says is simulated or randomised.

## Try to disprove each finding

Read the caption and the methods again. Look for rounding, a shared control, a merged colour channel, a stated reuse, a stated simulation or a different subset. Redo the calculation another way. Drop the finding if an ordinary explanation fits.

Then look for a published correction, expression of concern or retraction. Do this last, so that it does not steer your review.

## Report

For each finding, give:

- the exact page, figure panel, table row or sentence
- a short quotation or the numbers, and the calculation
- the best ordinary explanation, and why it does or does not fit
- how it affects the result: **changes a main result**, **weakens a figure or table**, or **reporting slip**

Describe what is on the page. Do not say or suggest why it happened. An error does not establish misconduct.

Also say what you checked and found to be consistent, and what you could not check. A review with no findings is a useful result.

Show the report to the person who asked. Publish it, or contact an author or journal, only if they tell you to.

## Limits

This checks one paper. It cannot find an image reused from another paper, because that needs an index of images from many papers.
