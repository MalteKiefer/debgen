<div align="center">

<img src="public/favicon.svg" alt="" width="96">

# DebGen

**The Debian `sources.list` generator that shows you every line before you run it.**

Pick your release and your software. Get `.sources` files, signing keys and an install script, ready to review.

[![Live](https://img.shields.io/badge/live-debgen.org-d70a53?style=for-the-badge&logo=debian&logoColor=white)](https://debgen.org/)
[![API](https://img.shields.io/badge/API-Swagger-85ea2d?style=for-the-badge&logo=swagger&logoColor=black)](https://debgen.org/api/)

[![CI](https://github.com/MalteKiefer/debgen/actions/workflows/ci.yml/badge.svg)](https://github.com/MalteKiefer/debgen/actions/workflows/ci.yml)
[![GitHub Pages](https://github.com/MalteKiefer/debgen/actions/workflows/pages.yml/badge.svg)](https://github.com/MalteKiefer/debgen/actions/workflows/pages.yml)
[![Repository check](https://github.com/MalteKiefer/debgen/actions/workflows/repo-check.yml/badge.svg)](https://github.com/MalteKiefer/debgen/actions/workflows/repo-check.yml)
![Products](https://img.shields.io/badge/products-500%2B-1c71d8)
![Repositories](https://img.shields.io/badge/repositories-300%2B-1c71d8)
![Debian](https://img.shields.io/badge/debian-trixie%20%7C%20bookworm%20%7C%20bullseye%20%7C%20forky%20%7C%20sid-a81d33?logo=debian&logoColor=white)
![Languages](https://img.shields.io/badge/languages-10-2ec27e)

![Software list with program logos and categories](docs/screenshots/software.png)

</div>

## ✨ Why DebGen

- 📦 **Over 500 products from over 300 repositories**: browsers, databases, Kubernetes, Proxmox, monitoring, developer tools and more
- 🔐 **One keyring per source**, referenced by `Signed-By`, checked against the published fingerprint where one exists. No `apt-key`
- 🧾 **Nothing hidden**: every file and command is shown before you run it
- 🔀 **Supported versions side by side**: Zabbix 6.0 to 8.0, Kubernetes 1.35 to 1.38, MariaDB 10.11 to 13.1
- 🕵️ **Private**: generation runs in your browser, your selection is never sent anywhere
- 🤖 **Scriptable**: static API for `curl`, with an OpenAPI description
- 🩺 **Watched**: a weekly job reports new versions, and dead repositories; end-of-life versions drop off by themselves
- 🌍 Ten languages, light and dark, keyboard shortcuts, phone layout

## 📸 Screenshots

| Review before you run | Filters, dark style |
| --- | --- |
| ![Review page with selection, warnings and commands](docs/screenshots/review.png) | ![Filter bar in dark style](docs/screenshots/dark-filters.png) |

| API reference | On the phone |
| --- | --- |
| ![Swagger UI of the static API](docs/screenshots/api.png) | <img src="docs/screenshots/mobile.png" alt="Software list on a phone" width="260"> |

## 🚀 Three steps

1. **System**: pick the Debian release, architecture, components and suites.
2. **Software**: browse or search, filter by publisher, origin, support level, compatibility or notes, and switch on what you want.
3. **Review**: check the selection and warnings, download the files, copy the commands.

## 🤖 Use it from a script

```sh
api=https://debgen.org/api/v1
curl -fsSLo /tmp/debian.sources "$api/trixie/debian.sources"
sed -n '1,50p' /tmp/debian.sources   # read it first, always
sudo install -m 0644 /tmp/debian.sources /etc/apt/sources.list.d/
```

| What | Where |
| --- | --- |
| Debian sources per release | `/api/v1/<release>/debian.sources` |
| All products | `/api/v1/vendors.json` |
| All repositories, keys and warnings | `/api/v1/sources.json` |
| Interactive reference | [debgen.org/api](https://debgen.org/api/) |

Details: [docs/api.md](docs/api.md).

## 🛡️ Repository policy

Sources run by the vendor or endorsed by the upstream project. No PPAs, no Snap, Flatpak or AppImage, no unsigned repositories.

One exception: the maintainer's [apt-repo](https://github.com/MalteKiefer/apt-repo), which repackages 60 programs that ship no repository of their own. Those entries are labelled and carry a warning.

Subscription repositories, such as Proxmox enterprise, are listed with a warning. You bring the subscription.

Admission rules, full product matrix and audit trail: [catalog maintenance](docs/catalog-maintenance.md).

## ⌨️ Keyboard shortcuts

<details>
<summary>Show all</summary>

| Keys | Action |
| --- | --- |
| `Ctrl F` or `/` | Search |
| `Alt 1`, `Alt 2`, `Alt 3` | System, All software, Selected |
| `Alt Up`, `Alt Down` | Previous or next section |
| `Ctrl Enter` | Review |
| `Alt Left` | Sidebar |
| `Ctrl ,` | Preferences |
| `Ctrl ?` | All shortcuts |

</details>

## 🧑‍💻 Development

Vue 3 with server-side rendering, TypeScript and Vite. The site is static and deployed to GitHub Pages.

```sh
npm ci
npm run dev      # build and preview the site
npm run check    # tests, typecheck, lint, build
```

Node `>=24.15.0 <25`.

## 🙌 Contributing

A repository is missing or broken? [Open an issue](https://github.com/MalteKiefer/debgen/issues) or read [CONTRIBUTING.md](CONTRIBUTING.md). Report security problems as described in [SECURITY.md](SECURITY.md).

- [Catalog maintenance](docs/catalog-maintenance.md): admission policy, key rotation, vendor audits
- [Translations](docs/translations.md): locale schema, fallback, plural rules
- [Static API](docs/api.md): manifests, canonical sources, curl safety

Icons are from the GNOME Adwaita icon theme. Program logos belong to their owners, see [NOTICE.md](NOTICE.md).
