# SiapUnggah

**Prepare photos and documents for Indonesian online forms, even offline.** SiapUnggah runs in the browser on phones and laptops. A single HTML file includes the app, icons and font. The four tools work without an account or a file processing server.

[Open SiapUnggah](https://siapunggah.partedparsnip32.chatgpt.site/) · [Bahasa Indonesia](#bahasa-indonesia) · [Download offline HTML](https://github.com/syascroft/siapunggah/raw/refs/heads/main/dist/index.html) · [Contribute](CONTRIBUTING.md)

![SiapUnggah on desktop, with four tools and a local photo picker](docs/desktop.png)

## Why a checklist?

Imagine a scholarship application that asks for a JPG portrait under 500 KB and a PDF transcript under 2 MB. The organizer shares a single link with these requirements. Each applicant can open the checklist, select their own files, and see which ones need work before submitting through the original application portal.

The checklist lives in the URL fragment. It contains the requirement labels, formats and limits. Selected files, filenames and check results stay on the device. Use generic labels because anyone who receives the link can read them.

| Tool | What you can do | Limits |
| --- | --- | --- |
| Kompres Foto | Set a maximum size in KB and download a JPG | Output up to 4096 px on the longest edge. Very small limits can reduce resolution. |
| Potong Foto | Choose a ratio, zoom and reposition by touch, mouse or keyboard | Ratios describe proportions. Check print dimensions separately. |
| Foto ke PDF | Reorder photos and export an A4 PDF with one image per page | Up to 12 photos. The PDF contains images without OCR. |
| Cek Berkas | Check file type and size against a shareable list | Up to 10 rules. The browser reports the file type. The check cannot confirm authenticity or acceptance by a portal. |

The photo tools accept JPG, PNG and WebP up to 20 MB and 50 megapixels each. One KB means 1,000 bytes. For sensitive documents, review the downloaded file and keep the original. A JPEG already within the limits may be returned unchanged, including metadata.

## Bahasa Indonesia

**SiapUnggah membantu kamu menyiapkan berkas sebelum mengisi formulir online.** [Buka aplikasinya](https://siapunggah.partedparsnip32.chatgpt.site/) atau unduh [satu berkas HTML](dist/index.html) dari GitHub dan buka dengan browser modern untuk bekerja secara offline.

Contoh berikut memakai batas ukuran ilustratif. Ikuti angka yang tertulis di formulir tujuan.

1. Buka **Potong Foto** untuk pasfoto. Pilih rasio 3 × 4, atur posisi wajah, lalu masukkan batas 500 KB dan unduh hasil JPG.
2. Buka **Foto ke PDF**. Pilih foto tiap halaman, periksa urutannya, lalu tekan **Buat PDF**.
3. Di **Cek Berkas**, isi format dan batas ukuran masing-masing dokumen. Pilih berkas hasil unduhan untuk memeriksanya.
4. Untuk membagikan syarat ke pendaftar lain, buka versi web dan pilih **Bagikan Syarat**. Gunakan nama umum seperti “Ijazah”. Penerima memilih berkasnya sendiri.

<details>
<summary>Lihat tampilan HP · Mobile screenshots</summary>

<img src="docs/mobile.png" width="300" alt="Pemilihan foto di layar HP"> <img src="docs/checklist.png" width="300" alt="Pemeriksaan contoh berkas JPG dan PDF di layar HP">

</details>

## Run and verify

Open [dist/index.html](dist/index.html) directly in a browser. To rebuild it from source, use Node.js 22 or newer.

```sh
node build.mjs
git diff --exit-code -- dist/index.html
```

The build uses Node's standard library. To host a copy, serve the contents of `dist/` over HTTPS. Checklist links need a web address accessible to the recipient. Local file processing works offline.

### Browser tests

With Google Chrome installed, run the following from the repository root. Playwright is only needed for tests.

```sh
npm ci
npm test
```

The suite exercises compression, crop, PDF assembly, file checks and shared links at 1366, 390 and 320 CSS pixels. It also reloads the standalone export, checks page overflow and uses keyboard controls. Mobile widths are simulated in Chromium. See [testing notes](CONTRIBUTING.md) for device checks.

## Where to contribute

- [media.js](media.js) handles canvas rendering, JPEG encoding and PDF objects.
- [app.js](app.js) manages selection, previews, crop controls, ordering and downloads.
- [check.js](check.js) validates checklist links and evaluates files against each rule.
- [page.html](page.html) and [style.css](style.css) define the interface. [build.mjs](build.mjs) embeds the source and licenses into the offline file.

Reports from physical phones are especially helpful. Please include the browser version and a reproducible example made with synthetic data. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## License

SiapUnggah is available under the [MIT License](LICENSE). [Figtree](OFL.txt) is licensed under SIL OFL 1.1. [Lucide icons](LUCIDE.txt) retain their original license notices.
