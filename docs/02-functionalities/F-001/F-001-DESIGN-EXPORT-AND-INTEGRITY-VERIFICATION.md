# F-001 — Screen Design Export and Integrity Verification

**Prepared:** 20-Dec-2026  
**Scope:** RT-UI-01–RT-UI-04 and WF-UI-01–WF-UI-10  
**Status:** Artifacts generated; design review and requirement acceptance pending.

## 1. Package contents

Fourteen screen-specific SVG sources are committed under `wireframes/screens/`. Each source contains desktop (1440px), tablet (900px) and mobile (390px) artboards. Fourteen corresponding PNG and fourteen PDF exports were generated and assembled into the user-delivered archive `EPER-F001-14-Screen-Responsive-Design-Package.zip`.

- SVG: editable vector source and screen design export.
- PNG: 2880 × 1220 pixels per screen.
- PDF: vector rendering per screen.
- Manifest: source Git blob SHA and PNG/PDF SHA-256 checksums.
- Contact sheet: visual index of all 14 screen packages.

The archive is delivered in the current conversation. The PNG/PDF binaries are not committed to this Git branch; the repository manifest records this distinction. The SVG source files and screen-state specification are committed.

## 2. Integrity and export inventory

| Screen | Source Git blob SHA | PNG SHA-256 | PDF SHA-256 |
|---|---|---|---|
| RT-UI-01 | ca6090657895f21ee054af5b953a69f2be467297 | e3950b044ca62a365c65458adf5a447080c1f234ad62db535b0ddcd9bfac2c5f | b13b2cff01af0b3c4f8aa1010f5fe5036a39b5cde990f9db02be9c176cbcd28d |
| RT-UI-02 | 53b0246277f15ab6064392af255b78427d2285ba | c5bc45db5109d131d4ea0570fbf32f1b8490ec08ffee4d8ac6470f0dfebd4c22 | 9924b977a2efb5e3dc2fc862a2917b3e3acae21492fb4c630814e1433d69eeb3 |
| RT-UI-03 | aca06eb537774d30c227d535b753163242fa9acd | 6e479f7d98d33afacf2b546d36f710e044aae0bee3f1c0a133cca6bdead7886a | fcb6ea78a2525624c93788acc5cfe3624f7cfd16b8d63e291fc813550a1918f8 |
| RT-UI-04 | 183139f405bc71905f1dde294c1c4b5eb214d396 | a3a02ed92c5a6cebe59b3a7a46fa72dce37b8248838871b4737e8cab2d8e5a20 | 1ad0ebc170b1a6b09561563e40b68d0fff0a983f7e82d570b1417ac308edcadd |
| WF-UI-01 | 5b72c848d6246dc5082d2545bf3e4674d1db1cd9 | 9766bc904377f97e700855fddd954795a0ddf5e3559aeef5d3d8b1a5c8e57fac | 2546e1bed9be3e59f11817b825116c8ddde16eeaadcd161809fcbddbb2b0e608 |
| WF-UI-02 | ebdb18678314440d2705f773bfad011e91470559 | 43af5d76c985c6759707c3bc17c3e2bb18f6657f1ffa9872e373d4aab0469c3b | b93f8d8dea72557a0f76b864f5d2de1e590bc2de74f3c90b42b4ea71c176411a |
| WF-UI-03 | ef2e9dc27785fac8613bf13fcbda34da31234a22 | 2c2368bf9cf606beb32b7720e921eb06f68c3cd601fe2cf399356be216e11df2 | 6cdada4d94af092418d023444912807d4faeb4ce3b4f78eae48c264a51027a76 |
| WF-UI-04 | 4a30292e2165837a15274cf5f6d8810eb82cb5c8 | d91df506248af2c01c13acb92c11d0e9dc0e2db23ac5ac6f7f30d69cf83d5a6b | 01e74d7bf944f93931378bcacfda4d8915536af2f734febc690bf9deac3e3260 |
| WF-UI-05 | 571300ba56a1bab6fd60f0f70c8b6dd62a8a9f23 | c66c167eb311e9fbc0ced80c7ed2c16a2678f7f80480bd6848e769d7d96eb640 | 1b5c7ab86a00fae150bf70069f7daa2c2e0adc28bcbde823c7adde44966420cc |
| WF-UI-06 | 3ac5f749cc97c338fbcd7b9bfb70bdec8e8869e9 | c4a5fa8d9f801d532925ff74dc4da5e08951a885b48eb9aa49442335a33b2349 | 0160d839c63b1a1cd65a12bf6374a12e1e74f535844daaf5f69c4d5ddcfaf01d |
| WF-UI-07 | e16ac1e502d8caa9eee44068f1b8436a669a13e6 | 2f24f2fb5a3f2c440c647bb9430b8240edf19589bc34c51471e869bcfb3a9eb9 | 348aaccd4d88cb6838da4626d378bef3823cf14956aa5f0aff2ed43510c14fdd |
| WF-UI-08 | 49d78ba536153b8bb74b6c244a0be942d16e4b5c | 278ef75851ef807f6810b129f2ce6221f8d630a84dea5c181c61f0b5516f91fc | 67bcd52ddfec34f37e7cbc9889c6a7f3cb485c343d1038aa3d726fdc89a3d6f2 |
| WF-UI-09 | bd915f0f3689ffb13544413f24ef422e76d279cb | dbdff7d0c0f65f4b746f950742fe957bbf6b04fa0935b6d0d6677b2e03778ffa | bea007c4830fc68de125caf76407dea0866eaa258b26cc7b8321c8651c5a9ad7 |
| WF-UI-10 | 02165f527d19bf85e9ad771f41fc23a1843dd61c | db519ce36003a0491e9cc0b84811ea1ee38bb2af2e6cc8eac19b26f192739dee | 2ddf92426d6d2ff29cb1fa0a55886f4a497ce67f359b14ee782567e86d347337 |

## 3. Review boundary

Export generation and digest recording verify file creation and integrity, not design quality. All 14 screen rows remain NOT REVIEWED. Exact requirement-to-screen binding remains pending. The desktop/tablet/mobile viewport values are package design baselines, not enterprise-approved breakpoints.

The following remain separate:
- D-016: approved accessibility target and scope.
- D-017: approved native design-source and export governance.
- D-018: accessibility and responsive review protocol.
- D-019: requirement-specific UX acceptance oracles.
- D-020: independent review and Design Authority sign-off.

No implementation, user testing, accessibility conformance, owner approval or UAT acceptance is claimed.
