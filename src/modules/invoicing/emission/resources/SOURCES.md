# Embedded PDF resources

- `Lato-Regular.ttf` — subset of Lato Regular from the Google Fonts repository
  (`ofl/lato/Lato-Regular.ttf`), licensed under the SIL Open Font License 1.1.
  Subset to Latin-1, Turkish and the euro sign so the PDF carries a real font
  program without shipping the whole typeface. The base64 embedded by the
  emitter is generated from this file (`../font-data.ts`).
- `sRGB2014.icc` — the sRGB2014 ICC profile published by the International
  Color Consortium, mirrored at
  `https://raw.githubusercontent.com/CreunaFI/color-space-fixer/master/icc/sRGB2014.icc`.
  Embedded verbatim as the PDF output intent (`../icc-data.ts`).

These are real binary resources, not hand-built markers. They do not by
themselves establish PDF/A-3 conformance: see ADR 0008 and
`VALIDATION_BLOCKERS`.
