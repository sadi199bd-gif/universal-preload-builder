# Universal Preload Builder — Web Analyzer

A static, browser-local Android boot image metadata and JSON profile analyzer.

## Features
- Select or drag-and-drop a boot image.
- Inspect file size and first bytes.
- Check for the standard `ANDROID!` boot magic.
- Perform a lightweight header-version heuristic.
- Validate a JSON profile and preview its top-level structure.
- Files remain in the browser; this site does not upload them.

## Deploy to Netlify
1. Create a GitHub repository.
2. Upload all files from this folder to the repository root.
3. In Netlify, choose **Add new site → Import an existing project**.
4. Connect the GitHub repository.
5. Build command: leave empty.
6. Publish directory: `.`

## Limitations
This is an analyzer UI, not a boot image unpacker or compiler. Header-version output is heuristic and must not be treated as definitive. It does not generate or execute exploit payloads, modify images, or grant root access.

## License
This frontend is provided as a separate interface starter. Review the upstream repository's AGPL-3.0 obligations before copying or integrating its code.
