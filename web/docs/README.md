<!-- Owner WP: P7-04b -->

# Grocy documentation

Documentation of the Next.js Grocy app in `web/`. Paths in these pages are relative to `web/`
unless they start with `../`.

## Administrators

| Page                                                         | What it covers                                                                     |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| [Deploying Grocy on a home server](deploy.md)                | Docker Compose install, first sign-in, backup and restore, updating                |
| [Installing without Docker](admin/install-without-docker.md) | Running the standalone Node build next to your own MongoDB                         |
| [Configuration reference](admin/configuration.md)            | Every setting, where to set it, environment-only variables, the data directory     |
| [Authentication](admin/authentication.md)                    | Login form, reverse-proxy authentication, no authentication, users and permissions |
| [Barcode lookup plugins](admin/barcode-lookup-plugins.md)    | Choosing a lookup plugin, writing your own, porting a legacy PHP plugin            |

Image and container helper commands: [`docker/README.md`](../docker/README.md).

## Developers

| Page                                                           | What it covers                                                     |
| -------------------------------------------------------------- | ------------------------------------------------------------------ |
| [Developer guide](developer/README.md)                         | Architecture, repository layout, request flows, conventions        |
| [Testing](developer/testing.md)                                | Test kinds, parity tests, fixtures, running tests and Playwright   |
| [Migration workflow and `mp`](developer/migration-workflow.md) | How work packages are claimed, built and merged with the `mp` tool |

Toolchain, scripts and lint rules: [`README.md`](../README.md).
