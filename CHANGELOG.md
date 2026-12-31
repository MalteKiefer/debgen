# Changelog

## Unreleased

### Added

- Official repositories for Grafana k6, ntfy, Charm Crush, Orca, sing-box, HTTPie CLI, Sunshine, WezTerm, Lightpanda, Authelia, Glow, Bazel, mise, Jitsi Meet, Gum, Nushell, Vector, Homebridge, Beekeeper Studio, Helium, RethinkDB, GoAccess, Matomo, Sonic, Moonlight, gVisor, Odoo 19, eza, Dokku, Crystal, fish, Metasploit Framework.
- Official repository for FileBot.
- Official repositories for Cursor, Devin Desktop (Windsurf), Antigravity, Keybase, Plex Media Server.
- Official repositories for ChatGPT, Wine (WineHQ), LLVM 21, Jellyfin, ngrok, Doppler CLI, Infisical CLI, Stripe CLI, Heroku CLI, OpenResty, Varnish Cache, WeeChat, NextDNS CLI, Enpass, Intel oneAPI Toolkit, AMD ROCm 10.2, NVIDIA CUDA Toolkit, Proxmox Backup Client.
- Zen Browser, from the maintainer's own signed repository (repo.kiefer-networks.de). It is repackaged from the upstream release, not endorsed by upstream, and labelled with a warning.
- Program logos in the software lists for every program except Enpass and Sonic, which keep the category symbol.
- GNOME style interface: sidebar with categories, system, software, selection and review pages, search, keyboard shortcuts, and a layout for narrow screens.
- Style preference (follow system, light, dark) and language preference (follow system or a fixed language).
- Claude Code, Claude Desktop, Mattermost Desktop, Bruno, electerm, Freelens, Tabby, Throne, Yazi and Zettlr.
- JDK 25 from Azul Zulu and BellSoft Liberica.
- arm64 for Google Chrome and TeamViewer; trixie for NetBird and Microsoft OpenJDK 25.
- Zabbix and Wazuh link to the documentation of the configured version.

### Removed

- Neo4j Community Edition: the signing key of its repository expired on 2026-12-31 and no renewed key is published.

### Upgrade notes

- **Breaking:** the static API no longer offers the `neo4j` source or the `neo4j-community` product.
- **Breaking:** the static API no longer offers bullseye for Docker, CouchDB, Azure CLI, Icinga, MariaDB, Signal, NordVPN, MySQL, NGINX, OpenVPN and Neo4j, bookworm for Neo4j, or armhf for Visual Studio Code. The bullseye release status is `oldoldstable / EOL`.
- `npm run dev` builds and previews the deployed site.

### Changed

- The version is 1.0.0 and is shown in the sidebar and the About dialog.
- The root page now opens the stored or browser language; `/en/` and the other language pages are unchanged.
- Web fonts were removed in favor of system fonts.
- Removed the unused Vuetify app and its dependencies.

### Fixed

- Translation errors, mixed terms and outdated page titles in all ten languages.
- Fingerprint checks reject added secret keys; package installs use `--no-remove`; the Steam source provides i386.
- Current keys for Redis and R; `powershell-7-6` installs `powershell-lts`.
- Risk warnings show on every file tab; the form no longer restores stale selections; selection is visible in forced-colors mode.
