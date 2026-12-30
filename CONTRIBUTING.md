# Contributing to SiapUnggah

Issues and pull requests are welcome in Indonesian or English.

## Report a problem

Coba ulangi masalah menggunakan gambar buatan. Sertakan perangkat, versi browser, langkah yang kamu lakukan, hasil yang diharapkan, dan hasil yang muncul. Hindari mengirim KTP, ijazah, foto pribadi, atau tautan yang memuat identitas.

For a compression problem, include the input dimensions, file format, requested KB limit and actual output bytes. For a PDF problem, include page order and the PDF viewer used. Use a generated image or blank page to reproduce it.

## Make a change

1. Fork the repository and create a branch for one specific change.
2. Edit the source files at the repository root. Run `node build.mjs` to regenerate `dist/index.html`. Keep the offline build self-contained.
3. Install the test tools with `npm ci` and run `npm test` with Chrome installed. Include a regression test if you fix a bug.
4. Open a pull request explaining the user problem, how you reproduced it and the results. Mention devices actually tested and distinguish emulation from hardware.

Please keep file processing local. Review any changes to link contents, outgoing requests, metadata handling and file retention. Include license notices for new assets.

## Manual device checks

- On a small phone, select a synthetic image from the gallery. Move the crop with touch, save the JPG, then open it in the gallery and inspect the framing.
- On desktop, reach each tool using Tab and Enter. Close the guide with Escape and verify that focus returns to the opener.
- Reorder two different photos, generate a PDF and check both pages in an external viewer.
- On two devices, open a shared checklist and check that only the rule definitions travel. Verify an oversize file and an incorrect format.
- Open the downloaded HTML without a connection and repeat the photo workflow.

## Review and release

Reproduce incoming bugs, document the affected browsers in the issue and link the fix. Before a release, check the generated HTML against a clean build, run browser tests and record any remaining device gaps in the release notes.
