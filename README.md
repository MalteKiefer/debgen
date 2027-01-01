# DebGen

[![CI](https://github.com/MalteKiefer/debgen/actions/workflows/ci.yml/badge.svg)](https://github.com/MalteKiefer/debgen/actions/workflows/ci.yml)
[![GitHub Pages](https://github.com/MalteKiefer/debgen/actions/workflows/pages.yml/badge.svg)](https://github.com/MalteKiefer/debgen/actions/workflows/pages.yml)

A Debian APT source generator. Pick a release, an architecture and repositories, get `.sources` files, signing key setup and an install script to review before running.

**Live at [debgen.org](https://debgen.org/).** Generation runs in the browser; nothing you select is sent to a server.

## Using the site

1. **System**: pick the Debian release, architecture, components and suites.
2. **Software**: browse a category or All software, or search, narrow the list with filters (publisher, origin, support level, compatible, without notes), and switch on what you want.
3. **Review**: check the selection, download the files and copy the install commands.

Style and language are under Preferences in the main menu. Keyboard shortcuts:

| Keys | Action |
| --- | --- |
| `Ctrl F` or `/` | Search |
| `Alt 1`, `Alt 2`, `Alt 3` | System, All software, Selected |
| `Alt Up`, `Alt Down` | Previous or next section |
| `Ctrl Enter` | Review |
| `Alt Left` | Sidebar |
| `Ctrl ,` | Preferences |
| `Ctrl ?` | All shortcuts |

## Features

- Trixie, Bookworm, Bullseye (end of life), Forky and Sid, in DEB822; legacy list format for Bookworm and Bullseye
- 360 products from 259 repositories, run by the vendor or upstream project except for the 60 packages from the maintainer's [apt-repo](https://github.com/MalteKiefer/apt-repo): no PPAs, no unsigned repositories, no `apt-key`
- One keyring per source, referenced by `Signed-By`, checked against the vendor's published fingerprint where one exists; the script reports keys without one
- A static versioned API under `/api/v1/` with the same data, documented at [debgen.org/api](https://debgen.org/api/)
- Ten languages, light and dark style, keyboard shortcuts and a layout for phones

## Quick curl

```sh
api=https://debgen.org/api/v1
curl -fsSLo /tmp/debian.sources "$api/trixie/debian.sources"
sed -n '1,50p' /tmp/debian.sources   # read it first, always
sudo install -m 0644 /tmp/debian.sources /etc/apt/sources.list.d/
```

## Repository policy

Manufacturer-operated or explicitly upstream-endorsed sources only, with one exception: Zen Browser comes from the maintainer's own [apt-repo](https://github.com/MalteKiefer/apt-repo) and is labelled as such. No PPAs, no Snap/Flatpak/AppImage, no unsigned HTTP repos, no security-critical product on community infrastructure. Full matrix, admission rules, and audit trail in [catalog maintenance](docs/catalog-maintenance.md).

## Local dev

```sh
npm ci
npm run dev      # build and preview the site
npm run check    # tests, typecheck, lint, build
```

Node `>=24.15.0 <25`.

## Docs

- [Catalog maintenance](docs/catalog-maintenance.md): product matrix, admission policy, key rotation, vendor audits
- [Translations](docs/translations.md): locale schema, fallback, plural rules
- [Static API](docs/api.md): manifests, canonical sources, curl safety, relative URL resolution

Icons are from the GNOME Adwaita icon theme, see [NOTICE.md](NOTICE.md).
