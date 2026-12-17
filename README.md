# Universal Preload Builder — Web Analyzer

A static, browser-local Android boot image metadata and JSON profile analyzer.

## Features
- Select or drag-and-drop a boot image.
- Inspect file size and Android `ANDROID!` boot magic.
- Identify common legacy header page-size/version fields and recognize the modern v3/v4 family heuristically.
- Look for the ARM64 Linux Image signature and Linux version banner in a bounded kernel prefix.
- Validate a JSON profile and preview its top-level structure.
- Files remain in the browser; this site does not upload them.

## Deploy to Netlify
1. Upload the files in this folder to the root of your GitHub repository, replacing the previous `app.js` and `README.md`.
2. Commit the changes to `main`.
3. Netlify should automatically redeploy on the next push.

## Limitations
This is a read-only metadata analyzer, not a boot image unpacker or compiler. Header-family detection is heuristic. Architecture and kernel version may remain unknown if the kernel is compressed, wrapped, or outside the inspected prefix. Results are not proof of device compatibility. It does not generate or execute exploit payloads, modify images, or grant root access.

## License
This frontend is a separate interface starter. Review the upstream repository's AGPL-3.0 obligations before copying or integrating upstream code.
