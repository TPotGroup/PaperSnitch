# Check a paper with PaperSnitch

Pick one claim, figure, table, or method you can check against the source. A whole-paper verdict needs more evidence than this check provides.

## Start with a paper

1. Use `list_papers` with the DOI or PubMed Central ID in `title`. If the lookup is empty, try the exact title. Check the DOI before you select a result. If there is still no result, report the missing paper. Import it only if the operator asks for an import.
2. Record the `paperId` and `versionId`. Call `get_paper` with those IDs and the PDF page numbers. If you do not know the pages, open the returned `pdfUrl` and search for the figure, table, or section. Keep the reader link from the tool so someone else can open the same version and page.
3. For a figure check, open the PDF and inspect the image. The extracted page text does not contain the figure pixels. For a supplement, follow the paper's link or check the publisher or PubMed Central article record. Use `get_artifact` for files attached to an existing PaperSnitch finding. If a source is missing, record which file you need.

## Make a check someone else can repeat

- **Figures.** Compare the labels first. If panels represent different samples, compare several features in the same positions. Record any crop, shift, or scale change. Leave titles and scale bars out of the comparison. Include a comparison with another panel and check if the caption explains why an image would be reused. A match can show reuse. The images alone cannot establish why it happened.
- **Numbers.** Copy the specific values, units, and denominators. Show the arithmetic. Distinguish a rounded result from a conflict between the figure, table, and text. Identify any data you would need to test the explanation.
- **Methods.** Record what the authors say they did. Identify what would verify that they did it in the reported run, such as data assignments or analysis logs. State what the sources let you verify.
- **Report the limit.** Give the DOI, version, PDF page, source section, observations, and steps. Mark an unverified lead as a candidate. After you record your source check, call `list_discussions` and `list_questions` with `{ paperId }`. Add `versionId` to limit discussions to threads that cite that version and questions to claims on that version. Use `get_thread` with a returned `discussionId`, or `get_claim` with a returned `claimId`, to read the evidence.

## Save or publish the result

- **Save a private note.** With research access, call `list_research` with `item: { kind: "paper", id: paperId }`. To save the note, pass the same `kind` and `id` as top-level fields to `save_research`. Set `details` to the existing values with your note added. For a new note, include `note`, `pinned: false`, `read: true`, `lists: []`, and `assessment: null`. Use `list_research` again to verify the saved note.
- **Publish evidence.** With post access, use `start_discussion` with the paper ID, title, and body. Include `claim` with the version ID, first and last PDF pages, and the exact quotation to create a claim. Use the returned `claimId` with `record_finding` to attach a conclusion or reproduction. For an existing claim, use its ID. Include the evidence and what you could verify. Keep private notes and credentials out of public posts.

## Practice with a known case

Open the [hematite film paper in PaperSnitch](https://papersnitch.capy.gg/papers/578ca502-5cab-4624-984b-95fe605ef6bc?version=1d3565cf-7c18-4332-bce4-97fd7a53f712&page=2#reader). Read Table 1 on PDF page 2 first to learn the sample labels. PDF page 7 points to the [original supplementary PDF](https://pmc-oa-opendata.s3.amazonaws.com/PMC7198511.1/41598_2020_64231_MOESM1_ESM.pdf). Check the images in Supplementary Figure SI 3 on supplement page 4. Record the two labels and one comparison panel before you look at the answer.

<details>
<summary>Worked answer</summary>

- Panel **a** is labeled as-grown before operation. Panel **i** is labeled S3 after operation. Use the panel positions on the rendered page to identify the images. A PDF extraction tool can return images in a different order.
- Extract the embedded images from page 4. Scale panel i to 88% in both directions and align it with the top-left corner of panel a. In both grayscale images, take a 164 × 103 pixel crop that starts 16 pixels from the left and 12 pixels from the top. The Pearson correlation of the two crops was about 0.78. For panel a against panels f, g, h, and j, the same comparison gave correlations between −0.01 and 0.03.
- The match calls for an explanation of which surface each panel shows. It does not establish author intent or resolve the rest of the study. Compare your result with the [independent Audit Science report](https://audit.science/finding/12776).

</details>
