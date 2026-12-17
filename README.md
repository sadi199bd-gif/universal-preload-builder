# Universal Preload Builder — Web Analyzer v3

Static, browser-local Android boot image metadata analyzer.

## Added
- Export `analysis-profile.json` from detected metadata.
- Basic boot magic and header-family inspection.
- Heuristic ARM64 Image signature and Linux version string checks.
- Optional JSON validation.

## Deploy
Replace the files in the root of your GitHub repository with the contents of this folder and commit to `main`. Netlify should redeploy automatically.

## Important limitation
`analysis-profile.json` is an informational report generated from metadata. It is **not** a device-specific build profile and is not guaranteed to match any third-party tool's schema. Detection can fail when kernel data is compressed, wrapped, or outside the inspected range. This tool does not create or run exploit payloads or modify boot images.
