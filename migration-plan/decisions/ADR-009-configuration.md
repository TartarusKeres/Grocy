# ADR-009: Configuration compatibility

- Status: Accepted
- Date: 2026-12-11
- Author: human (planning session)
- Affects WPs: P1-03, P7-02, P7-03

## Decision

- Every setting in `config-dist.php` keeps its name and default. See [reference/config-settings.md](../reference/config-settings.md).
- Precedence, from highest to lowest:
  1. `data/settingoverrides/<NAME>.txt`
  2. environment variable `GROCY_<NAME>`
  3. `data/config.json`, the new file format
  4. defaults
- `data/config.php` is not executed. P7-02 converts it once into `config.json`.
- `GROCY_DATAPATH` keeps its meaning. The default is `/data` in Docker and `../data` during development.
- **Base path.** Next.js `basePath` is fixed at build time, unlike legacy `BASE_PATH`, which was read at runtime. Decision: build-time env `GROCY_BASE_PATH`. Official Docker images are built for `/`. Users who need a sub-path either build their own image (documented in P7-04) or use a sub-domain. `BASE_URL` is used only for absolute URLs (iCal links, OpenAPI server URL) and is read at runtime.
- `DISABLE_URL_REWRITING` is obsolete. It is accepted, ignored, and produces a startup warning.
- New settings, such as `MONGODB_URI` (env `GROCY_MONGODB_URI`) and `GROCY_LOCALIZATION_PATH`, follow the same naming and precedence.
