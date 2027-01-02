# Changelog

## Unreleased

### Added

- Coffer, the maintainer's encrypted restic backup app, for Trixie and newer.
- A link to the maintainer's blog in the footer of the program and category pages.
- Ladybird from its own APT repository, for Trixie and newer. The packages are built for Ubuntu 24.04, and the program says so.
- Clash Mi, CrossDesk, Deskflow, Helix, Karing and Tolaria from the maintainer's apt-repo.
- 141 more programs from the maintainer's apt-repo, with websites and 68 logos. For the 17 that Debian also ships, the source now comes with the apt-repo's pin, so Debian's version is kept.
- Commands to disable, re-enable and remove the added repositories and their keys, on the review page and every program page, for use before a release upgrade.
- A globe link on every program in the software list that opens its website.
- The sidebar link to the program pages is named "Install guides" instead of "A-Z".
- A static page and Markdown version for every program and category under `/software/`, `llms.txt`, `llms-full.txt`, Open Graph metadata, structured data, a 404 page and a complete sitemap.

### Removed

- **Breaking:** end-of-life versions are left out of the site and API automatically. This removes the Ceph Squid entries (end of life 2026-12-02); their API URLs return 404.

### Added

- 67 products for further supported versions, offered side by side: among others Zabbix 6.0, 7.0 and 8.0, Kubernetes 1.35 to 1.38, MariaDB 10.11 to 13.1, MongoDB 7.0 to 9.0, HAProxy 2.6 to 3.5 and LLVM 22 and 23. Versioned families warn to add only one.
- Proxmox enterprise repositories for VE, Backup Server, Mail Gateway, Datacenter Manager and Ceph Squid and Tentacle (subscription required).
- API reference with Swagger UI at `/api/`, linked in the sidebar; OpenAPI file at `/api/openapi.json`.
- Every other package from the maintainer's signed repository (repo.kiefer-networks.de): AFFiNE, AppFlowy, ActivityWatch, balenaEtcher, bat, Beszel Agent, Bitwarden, Cinny, code-server, DbGate, dive, draw.io, Ente Photos, Espanso, fd, Feishin, Filen, fzf, Gopeed, grpcurl, Headlamp, Headscale, Hugo, Jan, JDownloader, Joplin, K9s, Lan Mouse, Lapce, Legcord, LocalSend, Mailspring, minikube, Mockoon, NeoHtop, Open WebUI Desktop, OpenDeck, Pandoc, Proton Pass, Proton Mail Bridge, Pulsar, Quarto, Readest, ripgrep, Rocket.Chat, RustDesk, Simplenote, SimpleX Chat, SiYuan, Sniffnet, Sparrow Wallet, SwitchHosts, Tabularis, TIDAL Hi-Fi, Trilium Notes, Upscayl, watchexec, Windscribe, zoxide. They are repackaged from upstream releases, not endorsed by upstream, and labelled with a warning.
- Filters for the software lists: publisher, source origin, support level, compatible with the chosen system, and without notes. Search also finds publishers.
- All public Proxmox repositories, Ceph, and official repositories for 119 infrastructure, enterprise and developer products: Proxmox VE, Proxmox VE (test), Proxmox Backup Server, Proxmox Backup Server (test), Proxmox Mail Gateway, Proxmox Mail Gateway (test), Proxmox Datacenter Manager, Proxmox Datacenter Manager (test), Proxmox Backup Client (test), Ceph Squid for Proxmox VE, Ceph Squid for Proxmox VE (test), Ceph Tentacle for Proxmox VE, Ceph Tentacle for Proxmox VE (test), Ceph Umbrella for Proxmox VE, Ceph Umbrella for Proxmox VE (test), Proxmox development packages, Ceph Squid, Ceph Tentacle, Ceph Umbrella, MooseFS 4, Microsoft Defender for Endpoint, Microsoft ODBC Driver 18 for SQL Server, Okta Privileged Access server agent, OpenBao, Incus (Zabbly stable), HAProxy 3.2 LTS (haproxy.debian.net), FRRouting (stable), BIRD 2, Knot DNS, Knot Resolver 6, PowerDNS Authoritative 5.0, PowerDNS Recursor 5.3, dnsdist 2.0, Netmaker netclient, Firezone Client, Twingate Client, Duo Unix, EMQX 6, OpenVox 8 agent, Rudder 9.2, Octopus Tentacle, Collabora Online Development Edition, ONLYOFFICE Docs Community, OpenProject 18, Zammad, Matrix Synapse, Rspamd, EGroupware, Zeek, OpenNMS Horizon, Fluentd (fluent-package 6 LTS), Bareos Community, Lynis, LemonLDAP::NG, Passbolt CE, Apache CloudStack 4.23, Confluent Platform 8.4 Community, Rundeck Community, Symas OpenLDAP 2.6 LTS, OpenSIPS 4.0, Dovecot CE 2.4, Salt, ScyllaDB 2026.4, MariaDB MaxScale, ISC Kea 3.2, CRI-O v1.35, Wazuh server (manager), OpenSearch Dashboards 3, Veeam Agent for Linux, NetXMS 7, Sensu Go, BeeGFS 8.3, FAI (Fully Automatic Installation), CFEngine Community, XWiki, Citus 15 (PostgreSQL 18), Nagios NCPA agent, LINBIT DRBD/LINSTOR public repo for Proxmox, Zabbix 7.4 server and proxy, Zulip Desktop, ONLYOFFICE Desktop Editors, SoftMaker FreeOffice, ejabberd, Prosody, grommunio, Group-Office, GoCD Server, GoCD Agent, CircleCI Machine Runner, Eclipse Mosquitto, Redpanda, Apache APISIX, KrakenD, Tyk Gateway, Pomerium, Sysdig Agent, OpenTelemetry Auto-Instrumentation, Graylog Server, Centreon Monitoring Agent, Sensu Go Agent, syslog-ng OSE, OpenVPN 3 Linux Client, Defguard Client, Enclave, XPipe, TurboVNC, Etherpad, witr, migrate, Charm VHS, Task, Scala 3, Anarlog, Quickemu, Clash Nyanpasu, Spotifast, SFTPGo, Arcane CLI, Grafana Pyroscope.
- Official repositories for Grafana k6, ntfy, Charm Crush, Orca, sing-box, HTTPie CLI, Sunshine, WezTerm, Lightpanda, Authelia, Glow, Bazel, mise, Jitsi Meet, Gum, Nushell, Vector, Homebridge, Beekeeper Studio, Helium, RethinkDB, GoAccess, Matomo, Sonic, Moonlight, gVisor, Odoo 19, eza, Dokku, Crystal, fish, Metasploit Framework.
- Official repository for FileBot.
- Official repositories for Cursor, Devin Desktop (Windsurf), Antigravity, Keybase, Plex Media Server.
- Official repositories for ChatGPT, Wine (WineHQ), LLVM 21, Jellyfin, ngrok, Doppler CLI, Infisical CLI, Stripe CLI, Heroku CLI, OpenResty, Varnish Cache, WeeChat, NextDNS CLI, Enpass, Intel oneAPI Toolkit, AMD ROCm 10.2, NVIDIA CUDA Toolkit, Proxmox Backup Client.
- Zen Browser, from the maintainer's own signed repository (repo.kiefer-networks.de). It is repackaged from the upstream release, not endorsed by upstream, and labelled with a warning.
- Program logos in the software lists for every program except Enpass, Sonic, witr, migrate, dive, ripgrep and k9s, which keep the category symbol.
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
