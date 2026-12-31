# Changelog

## Unreleased

### Upgrade notes

- **Breaking:** the static API no longer offers bullseye for Docker, CouchDB, Azure CLI, Icinga, MariaDB, Signal, NordVPN, MySQL, NGINX, OpenVPN and Neo4j, bookworm for Neo4j, or armhf for Visual Studio Code. The bullseye release status is `oldoldstable / EOL`.
- `npm run dev` builds and previews the deployed site.

### Changed

- Removed the unused Vuetify app and its dependencies.

### Fixed

- Fingerprint checks reject added secret keys; package installs use `--no-remove`; the Steam source provides i386.
- Current keys for Redis and R; `powershell-7-6` installs `powershell-lts`.
- Risk warnings show on every file tab; the form no longer restores stale selections; selection is visible in forced-colors mode.
