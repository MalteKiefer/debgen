# Catalog maintenance

The catalog is a checked, static snapshot. Its verification date is `2026-08-29`; sources added later carry their own date in `verifiedAt`. Do not treat a successful download as evidence that a product is still admissible. Before changing it, repeat the audit below and run the catalog validation and the complete check suite.

## Data model

`VendorProduct` is the selectable thing. It owns its stable `id`, display name, category, packages, release and architecture matrix, support level, provenance, security classification, and warning keys. Its non-null `sourceId` points to a `RepositorySource`.

`RepositorySource` is the trust and transport definition. It owns the official documentation URL, `verifiedAt`, one or more release and architecture scoped locations, keys, auxiliary trust files, preference files, and source-wide warnings. A location can use a normal suite and components or an exact path suite such as `/` or `apt/stable/`; exact-path suites have no components.

Products and sources intentionally have different cardinality. Selecting Mullvad VPN and Mullvad Browser, Terraform and Vault, or Grafana and Alloy must generate one source definition and install each shared key, auxiliary file, and preference file once. Package selections are deduplicated and sorted.

The validator rejects unknown or unselected sources, duplicate IDs and package names, incomplete source release and architecture coverage, unsafe URLs and paths, conflicting keyring definitions, arbitrary auxiliary destinations, incomplete key coverage, and an unsafe provenance combination.

## Admission and security policy

Use a manufacturer-operated or upstream-project-operated HTTPS repository by default. `community-endorsed` is permitted only if the manufacturer or upstream explicitly recommends that exact repository, the product is not security critical, and the product is labelled `community-endorsed`. Security-critical products never use community infrastructure.

One exception: `maintainer` marks a package built by the DebGen maintainer in [apt-repo](https://github.com/MalteKiefer/apt-repo). The maintainer decided to offer every package of that repository except `kiefer-repo`, its own setup package. Each one carries the `apt-repo-repackaged` warning; upstream does not endorse it. This also covers programs named in the exclusion list at the end of this document (Bitwarden, RustDesk): the exclusion applies to their vendors' own delivery. Add or remove products as the repository's package index changes.

Do not add PPAs, unendorsed mirrors, standalone DEB downloads, Snap, Flatpak, AppImage, HTTP repositories, opaque remote setup scripts, `apt-key`, or unsigned repositories. Yarn is specifically Yarn Classic 1.x; current Yarn is distributed through Corepack rather than a new APT source. NodeSource remains excluded.

`explicit` means an official statement and repository availability cover the selected Debian release and architecture. `generic-debian` means a technically available Debian-generic repository without an explicit release statement. `repository-only` is reserved for a repository availability assertion with no stronger vendor-release support claim. Do not upgrade a support level based only on a successful installation.

## Keys, trust files, preferences, and rotation

Every source uses HTTPS, DEB822, a separate keyring under `/etc/apt/keyrings` or `/usr/share/keyrings`, and `Signed-By`. A `RepositoryKey` has an ID, release scope, URL, format, deterministic keyring path, and the complete manufacturer-published primary fingerprint set when available. A fingerprint extracted only from a downloaded key is audit evidence, not a published pin.

When a vendor rotates a key, re-audit its official documentation and metadata first. Add the old and new primary fingerprints together only for the documented overlap, retain the same keyring path only when its definition is compatible, test every supported release, then remove the old key only after the vendor's published retirement date. Never replace a pin merely because a download has changed.

Auxiliary trust files use a closed destination kind, never an arbitrary filesystem path. The current 1Password source is the required example: `onepassword-policy` installs at `/etc/debsig/policies/AC2D62742012EA22/1password.pol`, and `onepassword-keyring` installs at `/usr/share/debsig/keyrings/AC2D62742012EA22/debsig.gpg`. Preserve its expected media type and any published fingerprint. Preference files are source-owned definitions; keep their content deterministic and install each only once, including for shared NGINX, Mozilla, and Syncthing sources.

## Repeatable vendor audit

1. Read the official installation documentation and confirm operator provenance.
2. Inspect the official `Release` or `InRelease`, package index, suite, components, and published architectures for every claimed combination.
3. Download only for inspection, identify the signing primary fingerprint set, and record only manufacturer-published full pins as pins.
4. Confirm key URL, format, release scope, deterministic keyring path, location URI, exact-path rules, packages, and operational warnings.
5. Classify support conservatively as `explicit`, `generic-debian`, or `repository-only`; mark the security classification deliberately.
6. Verify whether the product shares a source before creating a new one. Add source-wide data once and product-specific packages or warnings to the product.
7. Run focused catalog, compatibility, source, generator, and API tests, then `npm run check`.

## Current 360-product matrix

Columns are product ID, source, package set, supported releases, architectures, support level, provenance, and security-critical status. This is the authoritative maintenance snapshot; changes belong in `src/features/vendors/catalog.ts` and `src/features/vendors/sources.ts` together.

The latest additions are OpenVPN Community in `vpn-secure-networking` with explicit upstream support, LibreWolf in `web-browsers` with generic-Debian upstream support, and Lutris in `games` with explicit community-endorsed support. Lutris is non-security-critical; the other two are security-critical.

| ID | Source | Packages | Releases | Architectures | Support | Provenance | Critical |
| --- | --- | --- | --- | --- | --- | --- | --- |
| brave-browser | brave-browser | brave-browser | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | explicit | manufacturer | yes |
| mozilla-firefox | mozilla | firefox | trixie, bookworm, bullseye | amd64, arm64 | explicit | upstream | yes |
| google-chrome | google-chrome | google-chrome-stable | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | explicit | manufacturer | yes |
| microsoft-edge | microsoft-edge | microsoft-edge-stable | trixie, bookworm, bullseye, forky, sid | amd64 | explicit | manufacturer | yes |
| vivaldi | vivaldi | vivaldi-stable | trixie, forky, sid | amd64, arm64 | explicit | manufacturer | yes |
| opera | opera | opera-stable | trixie, bookworm, bullseye, forky, sid | amd64 | explicit | manufacturer | yes |
| signal-desktop | signal | signal-desktop | trixie, bookworm, forky, sid | amd64 | explicit | manufacturer | yes |
| proton-vpn | proton-vpn | proton-vpn-gnome-desktop | trixie | amd64, arm64 | explicit | manufacturer | yes |
| mullvad-vpn | mullvad | mullvad-vpn | trixie, bookworm, forky, sid | amd64, arm64 | explicit | manufacturer | yes |
| tor | tor | tor | trixie, bookworm | amd64, arm64 | explicit | upstream | yes |
| docker-engine | docker | docker-ce, docker-ce-cli, containerd.io, docker-buildx-plugin, docker-compose-plugin | trixie, bookworm | amd64, arm64, armhf | explicit | manufacturer | yes |
| kubernetes-tools-v1-36 | kubernetes-v1-36 | kubectl | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | explicit | upstream | yes |
| google-cloud-cli | google-cloud | google-cloud-cli | trixie, bookworm, bullseye | amd64, arm64 | explicit | manufacturer | yes |
| azure-cli | microsoft-azure-cli | azure-cli | bookworm | amd64, arm64 | explicit | manufacturer | yes |
| github-cli | github-cli | gh | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | explicit | manufacturer | yes |
| hashicorp-terraform | hashicorp | terraform | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| postgresql-pgdg | postgresql-pgdg | postgresql | trixie, bookworm, forky, sid | amd64, arm64 | explicit | upstream | yes |
| mongodb-community-8-0 | mongodb-community-8-0 | mongodb-org | bookworm | amd64 | explicit | manufacturer | yes |
| grafana | grafana | grafana | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | explicit | manufacturer | yes |
| nvidia-container-toolkit | nvidia-container-toolkit | nvidia-container-toolkit | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | explicit | manufacturer | yes |
| mariadb-community-11-8 | mariadb-community-11-8 | mariadb-server | trixie, bookworm, sid | amd64, arm64 | explicit | manufacturer | yes |
| redis-open-source | redis-open-source | redis | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| clickhouse | clickhouse | clickhouse-server, clickhouse-client | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| influxdb-3-core | influxdb-3-core | influxdb3-core | trixie, bookworm, forky, sid | amd64, arm64 | explicit | manufacturer | yes |
| zabbix-7-4 | zabbix-7-4 | zabbix-agent2 | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| mullvad-browser | mullvad | mullvad-browser | trixie, bookworm | amd64 | explicit | manufacturer | yes |
| onepassword | onepassword | 1password | trixie, bookworm, bullseye | amd64 | explicit | manufacturer | yes |
| visual-studio-code | visual-studio-code | code | trixie, bookworm, bullseye | amd64, arm64 | explicit | manufacturer | yes |
| powershell-7-6 | microsoft-prod | powershell-lts | trixie | amd64, arm64 | explicit | manufacturer | yes |
| dotnet-sdk-10 | microsoft-prod | dotnet-sdk-10.0 | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| tailscale | tailscale | tailscale | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf, i386 | explicit | manufacturer | yes |
| cloudflare-warp | cloudflare-warp | cloudflare-warp | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| cloudflared | cloudflared | cloudflared | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | generic-debian | manufacturer | yes |
| opentofu | opentofu | tofu | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf, i386 | generic-debian | upstream | yes |
| anydesk | anydesk | anydesk | trixie, bookworm, bullseye | amd64, arm64 | generic-debian | manufacturer | yes |
| sublime-text | sublime | sublime-text | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | no |
| element-desktop | element | element-desktop | trixie, bookworm, bullseye | amd64, arm64 | explicit | manufacturer | yes |
| oracle-virtualbox-7-2 | oracle-virtualbox | virtualbox-7.2 | trixie, bookworm, bullseye | amd64 | explicit | manufacturer | yes |
| gitlab-ce | gitlab-ce | gitlab-ce | trixie, bookworm, bullseye | amd64, arm64 | explicit | manufacturer | yes |
| gitlab-runner | gitlab-runner | gitlab-runner | trixie, bookworm, bullseye, forky | amd64, arm64 | explicit | manufacturer | yes |
| jenkins-lts | jenkins-lts | jenkins | trixie | amd64, arm64 | explicit | upstream | yes |
| nginx-stable | nginx-stable | nginx | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| hashicorp-vault | hashicorp | vault | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| hashicorp-packer | hashicorp | packer | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| elastic-stack-9 | elastic-9 | elasticsearch, kibana, logstash, filebeat | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| syncthing-stable-v2 | syncthing | syncthing | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | generic-debian | upstream | yes |
| amazon-corretto-21 | corretto | java-21-amazon-corretto-jdk | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| eclipse-temurin-25 | adoptium | temurin-25-jdk | trixie, bookworm, bullseye | amd64, arm64 | explicit | upstream | yes |
| grafana-alloy | grafana | alloy | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | explicit | manufacturer | yes |
| caddy | caddy | caddy | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | generic-debian | upstream | yes |
| zerotier-one | zerotier-one | zerotier-one | trixie, bookworm, bullseye | amd64, arm64, armhf, i386 | explicit | manufacturer | yes |
| yarn-classic-1 | yarn | yarn | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf, i386 | generic-debian | upstream | yes |
| netbird | netbird | netbird | trixie, bookworm | amd64, arm64, armhf | explicit | manufacturer | yes |
| mozilla-thunderbird | mozilla-thunderbird | thunderbird | trixie, bookworm, bullseye | amd64 | explicit | upstream | yes |
| firefox-developer-edition | mozilla | firefox-devedition | trixie, bookworm, bullseye | amd64, arm64 | explicit | upstream | yes |
| onepassword-cli | onepassword | 1password-cli | trixie, bookworm, bullseye | amd64, arm64 | explicit | manufacturer | yes |
| gitlab-ee | gitlab-ee | gitlab-ee | trixie, bookworm, bullseye | amd64, arm64 | explicit | manufacturer | yes |
| jenkins-weekly | jenkins-weekly | jenkins | trixie | amd64, arm64 | explicit | upstream | yes |
| nginx-mainline | nginx-mainline | nginx | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| grafana-enterprise | grafana | grafana-enterprise | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | explicit | manufacturer | yes |
| hashicorp-consul | hashicorp | consul | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| hashicorp-nomad | hashicorp | nomad | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| hashicorp-boundary | hashicorp | boundary | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| elastic-agent-9 | elastic-9 | elastic-agent | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| kubernetes-node-tools-v1-36 | kubernetes-v1-36 | kubelet, kubeadm | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | explicit | upstream | yes |
| microsoft-openjdk-21 | microsoft-prod | msopenjdk-21 | bookworm | amd64, arm64 | explicit | manufacturer | yes |
| microsoft-openjdk-25 | microsoft-prod | msopenjdk-25 | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| eclipse-temurin-8 | adoptium | temurin-8-jdk | trixie, bookworm, bullseye | amd64, arm64 | explicit | upstream | yes |
| eclipse-temurin-11 | adoptium | temurin-11-jdk | trixie, bookworm, bullseye | amd64, arm64 | explicit | upstream | yes |
| eclipse-temurin-17 | adoptium | temurin-17-jdk | trixie, bookworm, bullseye | amd64, arm64 | explicit | upstream | yes |
| eclipse-temurin-21 | adoptium | temurin-21-jdk | trixie, bookworm, bullseye | amd64, arm64 | explicit | upstream | yes |
| amazon-corretto-8 | corretto | java-1.8.0-amazon-corretto-jdk | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| amazon-corretto-11 | corretto | java-11-amazon-corretto-jdk | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| amazon-corretto-17 | corretto | java-17-amazon-corretto-jdk | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| amazon-corretto-25 | corretto | java-25-amazon-corretto-jdk | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| azul-zulu-jdk-21 | azul-zulu | zulu21-jdk | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| bellsoft-liberica-jdk-21 | bellsoft-liberica | bellsoft-java21 | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| teamviewer | teamviewer | teamviewer | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| steam-launcher | steam | steam-launcher | trixie, bookworm, bullseye, forky, sid | amd64 | generic-debian | manufacturer | no |
| google-earth-pro | google-earth | google-earth-pro-stable | trixie, bookworm, bullseye, forky, sid | amd64 | generic-debian | manufacturer | no |
| sublime-merge | sublime | sublime-merge | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | no |
| typora | typora | typora | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | no |
| warp-terminal | warp | warp-terminal | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | no |
| nordvpn | nordvpn | nordvpn | trixie, bookworm, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| ivpn | ivpn | ivpn | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| teleport-community-18 | teleport-18 | teleport | trixie, bookworm, bullseye | amd64, arm64 | explicit | upstream | yes |
| wazuh-agent | wazuh | wazuh-agent | trixie, bookworm, bullseye, forky, sid | amd64, arm64, i386 | generic-debian | manufacturer | yes |
| apache-couchdb-3-5 | apache-couchdb | couchdb | trixie, bookworm | amd64, arm64 | explicit | upstream | yes |
| icinga2 | icinga | icinga2 | trixie, bookworm | amd64, arm64 | explicit | upstream | yes |
| mysql-community-server-8-4-lts | mysql-8-4 | mysql-server | trixie, bookworm | amd64 | explicit | manufacturer | yes |
| opensearch-3 | opensearch-3 | opensearch | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | upstream | yes |
| datadog-agent-7 | datadog | datadog-agent | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| falco | falco | falco | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | upstream | yes |
| trivy | trivy | trivy | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | upstream | yes |
| crowdsec-security-engine | crowdsec | crowdsec | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| fluent-bit | fluent-bit | fluent-bit | trixie, bookworm, bullseye | amd64, arm64 | explicit | upstream | yes |
| dbeaver-community | dbeaver | dbeaver-ce | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | upstream | no |
| buildkite-agent | buildkite-agent | buildkite-agent | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| buildkite-cli | buildkite-cli | bk | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| openvpn-community | openvpn-community | openvpn | trixie, bookworm | amd64, arm64 | explicit | upstream | yes |
| librewolf | librewolf | librewolf | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | upstream | yes |
| lutris | lutris | lutris | trixie | amd64 | explicit | community-endorsed | no |
| zen-browser | kiefer-networks | zen-browser | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | yes |
| affine | kiefer-networks | affine | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| appflowy | kiefer-networks | appflowy | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| aw-tauri | kiefer-networks | aw-tauri | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| balena-etcher | kiefer-networks | balena-etcher | trixie, bookworm, forky, sid | amd64 | explicit | maintainer | yes |
| bat | kiefer-networks | bat | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| beszel-agent | kiefer-networks | beszel-agent | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | yes |
| bitwarden | kiefer-networks | bitwarden | trixie, bookworm, forky, sid | amd64 | explicit | maintainer | yes |
| cinny | kiefer-networks | cinny | trixie, bookworm, forky, sid | amd64 | explicit | maintainer | yes |
| code-server | kiefer-networks | code-server | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | yes |
| dbgate | kiefer-networks | dbgate | trixie, bookworm, forky, sid | amd64 | explicit | maintainer | yes |
| dive | kiefer-networks | dive | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| draw-io | kiefer-networks | draw.io | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| ente | kiefer-networks | ente | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | yes |
| espanso | kiefer-networks | espanso | trixie, bookworm, forky, sid | amd64 | explicit | maintainer | yes |
| fd | kiefer-networks | fd | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| feishin | kiefer-networks | feishin | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| filen | kiefer-networks | filen | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | yes |
| fzf | kiefer-networks | fzf | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| gopeed | kiefer-networks | gopeed | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| grpcurl | kiefer-networks | grpcurl | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| headlamp | kiefer-networks | headlamp | trixie, bookworm, forky, sid | amd64 | explicit | maintainer | yes |
| headscale | kiefer-networks | headscale | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | yes |
| hugo | kiefer-networks | hugo | trixie, bookworm, forky, sid | amd64 | explicit | maintainer | no |
| jan | kiefer-networks | jan | trixie, bookworm, forky, sid | amd64 | explicit | maintainer | no |
| jdownloader | kiefer-networks | jdownloader | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| joplin | kiefer-networks | joplin | trixie, bookworm, forky, sid | amd64 | explicit | maintainer | no |
| k9s | kiefer-networks | k9s | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | yes |
| lan-mouse | kiefer-networks | lan-mouse | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | yes |
| lapce | kiefer-networks | lapce | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| legcord | kiefer-networks | legcord | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | yes |
| localsend | kiefer-networks | localsend | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | yes |
| mailspring | kiefer-networks | mailspring | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | yes |
| minikube | kiefer-networks | minikube | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | yes |
| mockoon | kiefer-networks | mockoon | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| neo-htop | kiefer-networks | neo-htop | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| open-webui | kiefer-networks | open-webui | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| opendeck | kiefer-networks | opendeck | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| pandoc | kiefer-networks | pandoc | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| proton-pass | kiefer-networks | proton-pass | trixie, bookworm, forky, sid | amd64 | explicit | maintainer | yes |
| protonmail-bridge | kiefer-networks | protonmail-bridge | trixie, bookworm, forky, sid | amd64 | explicit | maintainer | yes |
| pulsar | kiefer-networks | pulsar | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| quarto | kiefer-networks | quarto | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| readest | kiefer-networks | readest | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| ripgrep | kiefer-networks | ripgrep | trixie, bookworm, forky, sid | amd64 | explicit | maintainer | no |
| rocketchat | kiefer-networks | rocketchat | trixie, bookworm, forky, sid | amd64 | explicit | maintainer | yes |
| rustdesk | kiefer-networks | rustdesk | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | yes |
| simplenote | kiefer-networks | simplenote | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| simplex | kiefer-networks | simplex | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | yes |
| siyuan | kiefer-networks | siyuan | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| sniffnet | kiefer-networks | sniffnet | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | yes |
| sparrowwallet | kiefer-networks | sparrowwallet | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | yes |
| switch-hosts | kiefer-networks | switch-hosts | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | yes |
| tabularis | kiefer-networks | tabularis | trixie, bookworm, forky, sid | amd64 | explicit | maintainer | yes |
| tidal-hifi | kiefer-networks | tidal-hifi | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| trilium | kiefer-networks | trilium | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| upscayl | kiefer-networks | upscayl | trixie, bookworm, forky, sid | amd64 | explicit | maintainer | no |
| watchexec-cli | kiefer-networks | watchexec-cli | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| windscribe | kiefer-networks | windscribe | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | yes |
| zoxide | kiefer-networks | zoxide | trixie, bookworm, forky, sid | amd64, arm64 | explicit | maintainer | no |
| pritunl-client | pritunl-client | pritunl-client | trixie, bookworm | amd64 | explicit | manufacturer | yes |
| azure-functions-core-tools-4 | microsoft-prod | azure-functions-core-tools-4 | bookworm | amd64, arm64 | explicit | manufacturer | yes |
| mysql-shell-8-4 | mysql-8-4 | mysql-shell | trixie, bookworm | amd64 | explicit | manufacturer | yes |
| telegraf | influxdb-3-core | telegraf | trixie, bookworm, forky, sid | amd64, arm64 | explicit | manufacturer | yes |
| grafana-loki | grafana | loki | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | explicit | manufacturer | yes |
| elastic-metricbeat-9 | elastic-9 | metricbeat | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| osquery | osquery | osquery | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | upstream | yes |
| dart-sdk | dart | dart | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | generic-debian | manufacturer | yes |
| r-cran | r-cran | r-base | trixie, bookworm | amd64, arm64 | explicit | upstream | yes |
| angie | angie | angie | trixie, bookworm, bullseye | amd64, arm64 | explicit | manufacturer | yes |
| hashicorp-vagrant | hashicorp | vagrant | trixie, bookworm | amd64 | explicit | manufacturer | yes |
| azul-zulu-jdk-25 | azul-zulu | zulu25-jdk | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| bellsoft-liberica-jdk-25 | bellsoft-liberica | bellsoft-java25 | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| mattermost-desktop | mattermost | mattermost-desktop | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| bruno | bruno | bruno | trixie, bookworm, bullseye, forky, sid | amd64 | generic-debian | manufacturer | yes |
| claude-code | claude-code | claude-code | trixie, bookworm, bullseye | amd64, arm64 | explicit | manufacturer | yes |
| claude-desktop | claude-desktop | claude-desktop | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| electerm | electerm | electerm | trixie, bookworm, bullseye, forky, sid | amd64 | generic-debian | upstream | yes |
| freelens | freelensapp | freelens | trixie, bookworm | amd64, arm64 | explicit | upstream | yes |
| tabby | tabby | tabby-terminal | trixie, bookworm, bullseye, forky | amd64, arm64 | generic-debian | upstream | yes |
| throne | throne | throne | trixie, bookworm, bullseye | amd64, arm64 | explicit | upstream | yes |
| yazi | yazi | yazi | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | upstream | no |
| zettlr | zettlr | zettlr | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | upstream | no |
| chatgpt | chatgpt | chatgpt | trixie | amd64, arm64 | explicit | manufacturer | yes |
| wine | wine | winehq-stable | trixie, forky | amd64 | explicit | upstream | no |
| llvm | llvm | clang-21 lld-21 lldb-21 | trixie, bookworm, forky, sid | amd64, arm64 | explicit | upstream | no |
| jellyfin | jellyfin | jellyfin | trixie, bookworm, bullseye | amd64, arm64 | explicit | upstream | yes |
| ngrok | ngrok | ngrok | trixie, bookworm, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| doppler | doppler | doppler | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| infisical | infisical | infisical | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| stripe-cli | stripe-cli | stripe | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| heroku-cli | heroku-cli | heroku | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| openresty | openresty | openresty | trixie, bookworm, bullseye | amd64, arm64 | explicit | upstream | yes |
| varnish | varnish | varnish | trixie, bookworm, bullseye | amd64, arm64 | explicit | upstream | yes |
| weechat | weechat | weechat-curses weechat-plugins | trixie, bookworm, bullseye | amd64, arm64, armhf | explicit | upstream | yes |
| nextdns | nextdns | nextdns | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | generic-debian | manufacturer | yes |
| enpass | enpass | enpass | trixie, bookworm, bullseye, forky, sid | amd64 | generic-debian | manufacturer | yes |
| intel-oneapi | intel-oneapi | intel-oneapi-toolkit | trixie | amd64 | explicit | manufacturer | no |
| amd-rocm | amd-rocm | amdrocm10.2 | trixie, bookworm | amd64 | explicit | manufacturer | yes |
| nvidia-cuda | nvidia-cuda | cuda-toolkit | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| proxmox-backup-client | proxmox-backup-client | proxmox-backup-client | trixie, bookworm, bullseye | amd64 | explicit | manufacturer | yes |
| cursor | cursor | cursor | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| devin-desktop | devin-desktop | devin-desktop | trixie, bookworm, bullseye, forky, sid | amd64 | generic-debian | manufacturer | yes |
| antigravity | antigravity | antigravity-app | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| keybase | keybase | keybase | trixie, bookworm, bullseye, forky, sid | amd64 | generic-debian | manufacturer | yes |
| plex | plex | plexmediaserver | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | generic-debian | manufacturer | yes |
| filebot | filebot | filebot | trixie, bookworm, bullseye, forky, sid | amd64 | generic-debian | manufacturer | yes |
| k6 | k6 | k6 | trixie, bookworm, bullseye, forky, sid | amd64 | generic-debian | manufacturer | no |
| ntfy | ntfy | ntfy | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | generic-debian | upstream | yes |
| crush | charm | crush | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | generic-debian | manufacturer | yes |
| orca-ide | orca-ide | orca-ide | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| sing-box | sing-box | sing-box | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | generic-debian | upstream | yes |
| httpie | httpie | httpie | trixie, bookworm, bullseye, forky, sid | amd64 | generic-debian | upstream | yes |
| sunshine | sunshine | sunshine | trixie | amd64, arm64 | explicit | upstream | yes |
| wezterm | wezterm | wezterm | trixie, bookworm, forky, sid | amd64, arm64 | generic-debian | upstream | yes |
| lightpanda | lightpanda | lightpanda | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | upstream | yes |
| authelia | authelia | authelia | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | generic-debian | upstream | yes |
| glow | charm | glow | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | generic-debian | manufacturer | no |
| bazel | bazel | bazel | trixie, bookworm, bullseye, forky, sid | amd64 | generic-debian | manufacturer | no |
| mise | mise | mise | trixie, bookworm, bullseye | amd64, arm64 | explicit | upstream | no |
| jitsi-meet | jitsi-meet | jitsi-meet | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | generic-debian | upstream | yes |
| gum | charm | gum | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | generic-debian | manufacturer | no |
| nushell | nushell | nushell | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | upstream | no |
| vector | vector | vector | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | generic-debian | manufacturer | no |
| homebridge | homebridge | homebridge | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | generic-debian | upstream | yes |
| beekeeper-studio | beekeeper-studio | beekeeper-studio | trixie, forky, sid | amd64, arm64 | generic-debian | manufacturer | no |
| helium-browser | helium-browser | helium-bin | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | upstream | yes |
| rethinkdb | rethinkdb | rethinkdb | trixie, bookworm, bullseye | amd64, arm64 | explicit | upstream | yes |
| goaccess | goaccess | goaccess | trixie, bookworm | amd64, arm64, armhf | explicit | upstream | no |
| matomo | matomo | matomo-vanilla | trixie, bookworm, bullseye, forky, sid | amd64 | generic-debian | manufacturer | yes |
| sonic-search | sonic-search | sonic | bookworm | amd64 | explicit | upstream | no |
| moonlight-qt | moonlight-qt | moonlight-qt | trixie, bookworm, bullseye | arm64, armhf | explicit | upstream | no |
| gvisor | gvisor | runsc | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| odoo | odoo | odoo | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | generic-debian | manufacturer | yes |
| eza | eza | eza | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | generic-debian | community-endorsed | no |
| dokku | dokku | dokku | trixie, bookworm, bullseye | amd64, arm64 | explicit | upstream | yes |
| crystal | crystal | crystal | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | explicit | upstream | no |
| fish-shell | fish-shell | fish | trixie, bookworm, sid | amd64, arm64, armhf | explicit | upstream | no |
| metasploit-framework | metasploit-framework | metasploit-framework | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| proxmox-ve | proxmox-ve | proxmox-ve | trixie | amd64, arm64 | explicit | manufacturer | yes |
| proxmox-ve-enterprise | proxmox-ve-enterprise | proxmox-ve | trixie | amd64, arm64 | explicit | manufacturer | yes |
| proxmox-ve-test | proxmox-ve-test | proxmox-ve | trixie | amd64, arm64 | explicit | manufacturer | yes |
| proxmox-backup-server | proxmox-backup-server | proxmox-backup-server | trixie | amd64 | explicit | manufacturer | yes |
| proxmox-backup-server-enterprise | proxmox-backup-server-enterprise | proxmox-backup-server | trixie | amd64 | explicit | manufacturer | yes |
| proxmox-backup-server-test | proxmox-backup-server-test | proxmox-backup-server | trixie | amd64 | explicit | manufacturer | yes |
| proxmox-mail-gateway | proxmox-mail-gateway | proxmox-mailgateway | trixie | amd64 | explicit | manufacturer | yes |
| proxmox-mail-gateway-enterprise | proxmox-mail-gateway-enterprise | proxmox-mailgateway | trixie | amd64 | explicit | manufacturer | yes |
| proxmox-mail-gateway-test | proxmox-mail-gateway-test | proxmox-mailgateway | trixie | amd64 | explicit | manufacturer | yes |
| proxmox-datacenter-manager | proxmox-datacenter-manager | proxmox-datacenter-manager-meta | trixie | amd64 | explicit | manufacturer | yes |
| proxmox-datacenter-manager-enterprise | proxmox-datacenter-manager-enterprise | proxmox-datacenter-manager-meta | trixie | amd64 | explicit | manufacturer | yes |
| proxmox-datacenter-manager-test | proxmox-datacenter-manager-test | proxmox-datacenter-manager-meta | trixie | amd64 | explicit | manufacturer | yes |
| proxmox-backup-client-test | proxmox-backup-client-test | proxmox-backup-client | trixie | amd64, arm64 | explicit | manufacturer | yes |
| proxmox-ceph-squid | proxmox-ceph-squid | ceph-common | trixie | amd64 | explicit | manufacturer | yes |
| proxmox-ceph-squid-enterprise | proxmox-ceph-squid-enterprise | ceph-common | trixie | amd64 | explicit | manufacturer | yes |
| proxmox-ceph-squid-test | proxmox-ceph-squid-test | ceph-common | trixie | amd64 | explicit | manufacturer | yes |
| proxmox-ceph-tentacle | proxmox-ceph-tentacle | ceph-common | trixie | amd64, arm64 | explicit | manufacturer | yes |
| proxmox-ceph-tentacle-enterprise | proxmox-ceph-tentacle-enterprise | ceph-common | trixie | amd64, arm64 | explicit | manufacturer | yes |
| proxmox-ceph-tentacle-test | proxmox-ceph-tentacle-test | ceph-common | trixie | amd64, arm64 | explicit | manufacturer | yes |
| proxmox-ceph-umbrella | proxmox-ceph-umbrella | ceph-common | trixie | amd64, arm64 | explicit | manufacturer | yes |
| proxmox-ceph-umbrella-test | proxmox-ceph-umbrella-test | ceph-common | trixie | amd64, arm64 | explicit | manufacturer | yes |
| proxmox-devel | proxmox-devel | debcargo | trixie | amd64, arm64 | explicit | manufacturer | yes |
| ceph-squid | ceph-squid | cephadm ceph-common | bookworm | amd64, arm64 | explicit | upstream | yes |
| ceph-tentacle | ceph-tentacle | cephadm ceph-common | bookworm | amd64, arm64 | explicit | upstream | yes |
| ceph-umbrella | ceph-umbrella | cephadm ceph-common | trixie, bookworm | amd64, arm64 | explicit | upstream | yes |
| moosefs | moosefs | moosefs-client | trixie, bookworm, bullseye | amd64, arm64, armhf | explicit | manufacturer | yes |
| microsoft-defender-endpoint | microsoft-prod | mdatp | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| microsoft-msodbcsql18 | microsoft-prod | msodbcsql18 mssql-tools18 | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| okta-sftd | okta-sftd | scaleft-server-tools | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| openbao | openbao | openbao | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | generic-debian | upstream | yes |
| incus | incus | incus | trixie, bookworm | amd64, arm64 | explicit | upstream | yes |
| haproxy-debian-3-2 | haproxy-debian-3-2 | haproxy | trixie, bookworm | amd64, arm64 | explicit | upstream | yes |
| frrouting | frrouting | frr | trixie, bookworm, bullseye | amd64, arm64, armhf | explicit | upstream | yes |
| bird2 | bird2 | bird2 | trixie, bookworm, bullseye, forky | amd64, arm64, armhf | explicit | upstream | yes |
| knot-dns | knot-dns | knot | trixie, bookworm, bullseye | amd64, arm64, armhf | explicit | upstream | yes |
| knot-resolver | knot-resolver | knot-resolver6 | trixie, bookworm, bullseye | amd64, arm64, armhf | explicit | upstream | yes |
| powerdns-auth | powerdns-auth | pdns-server | trixie, bookworm, bullseye | amd64, arm64 | explicit | manufacturer | yes |
| powerdns-recursor | powerdns-recursor | pdns-recursor | trixie, bookworm, bullseye | amd64, arm64 | explicit | manufacturer | yes |
| dnsdist | dnsdist | dnsdist | trixie, bookworm, bullseye | amd64, arm64 | explicit | manufacturer | yes |
| netmaker-netclient | netmaker-netclient | netclient | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | generic-debian | manufacturer | yes |
| firezone-client | firezone-client | firezone-client-gui | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| twingate-client | twingate-client | twingate | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| duo-unix | duo-unix | duo-unix | trixie, bookworm, bullseye | amd64 | explicit | manufacturer | yes |
| emqx-enterprise | emqx-enterprise | emqx-enterprise | trixie, bookworm, bullseye | amd64, arm64 | explicit | manufacturer | yes |
| openvox-agent | openvox-agent | openvox-agent | trixie, bookworm, bullseye | amd64, arm64 | explicit | upstream | yes |
| rudder | rudder | rudder-agent | trixie, bookworm | amd64 | explicit | manufacturer | yes |
| octopus-tentacle | octopus-tentacle | tentacle | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | generic-debian | manufacturer | yes |
| collabora-code | collabora-code | coolwsd code-brand | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| onlyoffice-docs | onlyoffice-docs | onlyoffice-documentserver | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| openproject | openproject | openproject | bookworm, bullseye | amd64 | explicit | upstream | yes |
| zammad | zammad | zammad | trixie, bookworm, bullseye | amd64 | explicit | upstream | yes |
| matrix-synapse | matrix-synapse | matrix-synapse-py3 | trixie, bookworm, bullseye, sid | amd64 | explicit | upstream | yes |
| rspamd | rspamd | rspamd | trixie, bookworm, bullseye | amd64, arm64 | explicit | upstream | yes |
| egroupware | egroupware | egroupware-docker | trixie, bookworm, bullseye | amd64 | explicit | upstream | yes |
| zeek | zeek | zeek | trixie, bookworm | amd64, arm64 | explicit | upstream | yes |
| opennms-horizon | opennms-horizon | opennms | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | generic-debian | upstream | yes |
| fluent-package | fluent-package | fluent-package | trixie, bookworm | amd64, arm64 | explicit | upstream | yes |
| bareos | bareos | bareos | trixie, bookworm | amd64 | explicit | manufacturer | yes |
| cisofy-lynis | cisofy-lynis | lynis | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | upstream | yes |
| lemonldap-ng | lemonldap-ng | lemonldap-ng | trixie, bookworm, bullseye, forky, sid | amd64 | generic-debian | upstream | yes |
| passbolt-ce | passbolt-ce | passbolt-ce-server | trixie | amd64, arm64 | explicit | manufacturer | yes |
| cloudstack | cloudstack | cloudstack-management | bookworm | amd64, arm64 | explicit | upstream | yes |
| confluent-platform-8-4 | confluent-platform-8-4 | confluent-community-2.13 | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| rundeck | rundeck | rundeck | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| symas-openldap | symas-openldap | symas-openldap-server symas-openldap-clients | trixie, bookworm, bullseye | amd64, arm64 | explicit | manufacturer | yes |
| opensips-4-0 | opensips-4-0 | opensips | trixie, bookworm, bullseye | amd64 | explicit | upstream | yes |
| dovecot-ce-2-4 | dovecot-ce-2-4 | dovecot-core | trixie, bookworm | amd64 | explicit | manufacturer | yes |
| salt | salt | salt-minion salt-master | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| scylladb | scylladb | scylla | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| mariadb-maxscale | mariadb-maxscale | maxscale | trixie, bookworm, bullseye | amd64, arm64 | explicit | manufacturer | yes |
| isc-kea-3-2 | isc-kea-3-2 | isc-kea | trixie, bookworm, bullseye | amd64, arm64 | explicit | upstream | yes |
| cri-o | cri-o | cri-o | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | upstream | yes |
| wazuh-manager | wazuh | wazuh-manager | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| opensearch-dashboards-3 | opensearch-dashboards-3 | opensearch-dashboards | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | upstream | yes |
| veeam-agent-linux | veeam-agent-linux | veeam | trixie, bookworm, bullseye, forky, sid | amd64 | generic-debian | manufacturer | yes |
| netxms | netxms | netxms-server netxms-agent | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| sensu-go | sensu-go | sensu-go-backend sensu-go-agent | trixie, bookworm, bullseye | amd64, arm64 | explicit | manufacturer | yes |
| beegfs-8 | beegfs-8 | beegfs-mgmtd beegfs-storage | trixie, bookworm, bullseye | amd64, arm64 | explicit | manufacturer | yes |
| fai | fai | fai-server | trixie, bookworm | amd64, arm64 | explicit | upstream | yes |
| cfengine-community | cfengine-community | cfengine-community | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| xwiki | xwiki | xwiki-tomcat10-pgsql | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | upstream | yes |
| citus | citus | postgresql-18-citus-15.0 | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| nagios-ncpa | nagios-ncpa | ncpa | trixie, bookworm, bullseye | amd64 | explicit | manufacturer | yes |
| linbit-drbd-proxmox | linbit-drbd-proxmox | linstor-proxmox drbd-dkms | trixie | amd64 | explicit | manufacturer | yes |
| zabbix-server-7-4 | zabbix-7-4 | zabbix-server-pgsql zabbix-proxy-sqlite3 | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| zulip-desktop | zulip-desktop | zulip | trixie, bookworm, bullseye, forky, sid | amd64 | generic-debian | upstream | no |
| onlyoffice-desktop-editors | onlyoffice-docs | onlyoffice-desktopeditors | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | no |
| softmaker-freeoffice | softmaker-freeoffice | softmaker-freeoffice-2024 | trixie, bookworm, bullseye, forky, sid | amd64 | generic-debian | manufacturer | no |
| ejabberd | ejabberd | ejabberd | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | upstream | yes |
| prosody | prosody | prosody | trixie, bookworm | amd64, arm64, armhf | explicit | upstream | yes |
| grommunio | grommunio | grommunio-setup | trixie, bookworm | amd64, arm64, armhf | explicit | manufacturer | yes |
| group-office | group-office | groupoffice | trixie, bookworm, bullseye | amd64, arm64 | generic-debian | upstream | yes |
| gocd-server | gocd-server | go-server | trixie, bookworm, bullseye, forky, sid | amd64 | generic-debian | upstream | yes |
| gocd-agent | gocd-server | go-agent | trixie, bookworm, bullseye, forky, sid | amd64 | generic-debian | upstream | yes |
| circleci-runner | circleci-runner | circleci-runner | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| mosquitto | mosquitto | mosquitto mosquitto-clients | trixie, bookworm, bullseye | amd64, armhf | explicit | upstream | yes |
| redpanda | redpanda | redpanda | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| apache-apisix | apache-apisix | apisix | bookworm | amd64, arm64 | explicit | upstream | yes |
| krakend | krakend | krakend | trixie, bookworm, bullseye, forky, sid | amd64 | generic-debian | manufacturer | yes |
| tyk-gateway | tyk-gateway | tyk-gateway | trixie, bookworm, bullseye | amd64, arm64 | explicit | manufacturer | yes |
| pomerium | pomerium | pomerium | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| sysdig-agent | sysdig-agent | draios-agent | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| opentelemetry-packages | opentelemetry-packages | opentelemetry | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | upstream | yes |
| graylog-server | graylog-server | graylog-server | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| centreon-monitoring-agent | centreon-monitoring-agent | centreon-monitoring-agent | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| sensu-go-agent | sensu-go-agent | sensu-go-agent | bookworm, bullseye | amd64, arm64, armhf | explicit | manufacturer | yes |
| syslog-ng-ose | syslog-ng-ose | syslog-ng | trixie, bookworm | amd64, arm64 | explicit | upstream | yes |
| openvpn3-client | openvpn3-client | openvpn3-client | trixie, bookworm | amd64, arm64 | explicit | upstream | yes |
| defguard-client | defguard-client | defguard-client | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| enclave | enclave | enclave | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | generic-debian | manufacturer | yes |
| xpipe | xpipe | xpipe | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | upstream | yes |
| turbovnc | turbovnc | turbovnc | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | upstream | yes |
| etherpad | etherpad | etherpad | forky, sid | amd64, arm64 | generic-debian | upstream | yes |
| witr | witr | witr | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | explicit | upstream | no |
| golang-migrate | golang-migrate | migrate | bookworm, bullseye | amd64 | generic-debian | upstream | yes |
| vhs | charm | vhs | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | generic-debian | manufacturer | no |
| task | task | task | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | generic-debian | upstream | no |
| scala | scala | scala3 | trixie, bookworm, bullseye, forky, sid | amd64 | generic-debian | upstream | no |
| anarlog | anarlog | anarlog | trixie, forky, sid | amd64, arm64 | explicit | upstream | yes |
| quickemu | quickemu | quickemu | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | upstream | no |
| clash-nyanpasu | clash-nyanpasu | clash-nyanpasu | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | upstream | yes |
| spotifast | spotifast | spotifast | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | upstream | no |
| sftpgo | sftpgo | sftpgo | trixie, bookworm, bullseye | amd64, arm64 | explicit | upstream | yes |
| arcane-cli | arcane-cli | arcane-cli | trixie, bookworm, bullseye, forky, sid | amd64, arm64, armhf | generic-debian | upstream | yes |
| pyroscope | grafana | pyroscope | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | explicit | manufacturer | yes |
| beegfs-8-4 | beegfs-8-4 | beegfs-mgmtd beegfs-storage | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| beegfs-8-5 | beegfs-8-5 | beegfs-mgmtd beegfs-storage | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| bird-3 | bird-3 | bird3 | trixie, bookworm, bullseye, forky | amd64, arm64, armhf | explicit | upstream | yes |
| centreon-monitoring-agent-24-10 | centreon-monitoring-agent-24-10 | centreon-monitoring-agent | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| centreon-monitoring-agent-26-10 | centreon-monitoring-agent-26-10 | centreon-monitoring-agent | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| clickhouse-lts | clickhouse-lts | clickhouse-server clickhouse-client | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| confluent-platform-7-9 | confluent-platform-7-9 | confluent-community-2.13 | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| confluent-platform-8-2 | confluent-platform-8-2 | confluent-community-2.13 | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| confluent-platform-8-3 | confluent-platform-8-3 | confluent-community-2.13 | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| cri-o-1-36 | cri-o-1-36 | cri-o | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | upstream | yes |
| cri-o-1-37 | cri-o-1-37 | cri-o | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | upstream | yes |
| dnsdist-2-1 | dnsdist-2-1 | dnsdist | trixie, bookworm, bullseye | amd64, arm64 | explicit | manufacturer | yes |
| dovecot-ce-2-3 | dovecot-ce-2-3 | dovecot-core | bullseye | amd64 | explicit | manufacturer | yes |
| elastic-stack-8 | elastic-8 | elasticsearch kibana logstash filebeat | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| elastic-agent-8 | elastic-8 | elastic-agent | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| elastic-metricbeat-8 | elastic-8 | metricbeat | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| emqx-enterprise-5 | emqx-enterprise-5 | emqx-enterprise | trixie, bookworm, bullseye | amd64, arm64 | explicit | manufacturer | yes |
| graylog-server-7-1 | graylog-server-7-1 | graylog-server | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| haproxy-debian-2-6 | haproxy-debian-2-6 | haproxy | bookworm, bullseye | amd64, arm64 | explicit | upstream | yes |
| haproxy-debian-2-8 | haproxy-debian-2-8 | haproxy | bookworm, bullseye | amd64, arm64 | explicit | upstream | yes |
| haproxy-debian-3-0 | haproxy-debian-3-0 | haproxy | bookworm, bullseye | amd64, arm64 | explicit | upstream | yes |
| haproxy-debian-3-4 | haproxy-debian-3-4 | haproxy | trixie | amd64, arm64 | explicit | upstream | yes |
| haproxy-debian-3-5 | haproxy-debian-3-5 | haproxy | trixie | amd64, arm64 | explicit | upstream | yes |
| incus-6-0 | incus-6-0 | incus | trixie, bookworm | amd64, arm64 | explicit | upstream | yes |
| incus-7-0 | incus-7-0 | incus | trixie, bookworm | amd64, arm64 | explicit | upstream | yes |
| isc-kea-3-0 | isc-kea-3-0 | isc-kea | trixie, bookworm, bullseye | amd64, arm64 | explicit | upstream | yes |
| kubernetes-tools-v1-35 | kubernetes-v1-35 | kubectl | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | explicit | upstream | yes |
| kubernetes-node-tools-v1-35 | kubernetes-v1-35 | kubelet kubeadm | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | explicit | upstream | yes |
| kubernetes-tools-v1-37 | kubernetes-v1-37 | kubectl | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | explicit | upstream | yes |
| kubernetes-node-tools-v1-37 | kubernetes-v1-37 | kubelet kubeadm | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | explicit | upstream | yes |
| kubernetes-tools-v1-38 | kubernetes-v1-38 | kubectl | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | explicit | upstream | yes |
| kubernetes-node-tools-v1-38 | kubernetes-v1-38 | kubelet kubeadm | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | explicit | upstream | yes |
| llvm-22 | llvm-22 | clang-22 lld-22 lldb-22 | trixie, bookworm, bullseye, sid | amd64, arm64 | explicit | upstream | no |
| llvm-23 | llvm-23 | clang-23 lld-23 lldb-23 | trixie, bookworm, bullseye, sid | amd64, arm64 | explicit | upstream | no |
| mariadb-community-10-11 | mariadb-community-10-11 | mariadb-server | bookworm | amd64, arm64 | explicit | manufacturer | yes |
| mariadb-community-11-4 | mariadb-community-11-4 | mariadb-server | bookworm | amd64, arm64 | explicit | manufacturer | yes |
| mariadb-community-12-3 | mariadb-community-12-3 | mariadb-server | trixie, bookworm, sid | amd64, arm64 | explicit | manufacturer | yes |
| mariadb-community-13-1 | mariadb-community-13-1 | mariadb-server | trixie, bookworm, sid | amd64, arm64 | explicit | manufacturer | yes |
| mongodb-community-7-0 | mongodb-community-7-0 | mongodb-org | bookworm, bullseye | amd64 | explicit | manufacturer | yes |
| mongodb-community-8-3 | mongodb-community-8-3 | mongodb-org | bookworm | amd64 | explicit | manufacturer | yes |
| mongodb-community-9-0 | mongodb-community-9-0 | mongodb-org | trixie, bookworm | amd64 | explicit | manufacturer | yes |
| mysql-community-server-9-7 | mysql-9-7 | mysql-server | trixie, bookworm | amd64 | explicit | manufacturer | yes |
| mysql-shell-9-7 | mysql-9-7 | mysql-shell | trixie, bookworm | amd64 | explicit | manufacturer | yes |
| mysql-community-server-innovation | mysql-innovation | mysql-server | trixie, bookworm | amd64 | explicit | manufacturer | yes |
| mysql-shell-innovation | mysql-innovation | mysql-shell | trixie, bookworm | amd64 | explicit | manufacturer | yes |
| odoo-18-0 | odoo-18-0 | odoo | trixie, bookworm, forky, sid | amd64, arm64, armhf | generic-debian | manufacturer | yes |
| opensearch-2 | opensearch-2 | opensearch | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | upstream | yes |
| opensearch-dashboards-2 | opensearch-dashboards-2 | opensearch-dashboards | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | upstream | yes |
| opensips-3-6 | opensips-3-6 | opensips | trixie, bookworm, bullseye | amd64 | explicit | upstream | yes |
| openvox-agent-9 | openvox-agent-9 | openvox-agent | trixie, bookworm | amd64, arm64 | explicit | upstream | yes |
| powerdns-auth-5-1 | powerdns-auth-5-1 | pdns-server | trixie, bookworm, bullseye | amd64, arm64 | explicit | manufacturer | yes |
| powerdns-recursor-5-4 | powerdns-recursor-5-4 | pdns-recursor | trixie, bookworm, bullseye | amd64, arm64 | explicit | manufacturer | yes |
| rudder-9-1 | rudder-9-1 | rudder-agent | trixie, bookworm | amd64 | explicit | manufacturer | yes |
| scylladb-2025-1 | scylladb-2025-1 | scylla | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| scylladb-2026-1 | scylladb-2026-1 | scylla | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| scylladb-2026-3 | scylladb-2026-3 | scylla | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| symas-openldap-2-5 | symas-openldap-2-5 | symas-openldap-server symas-openldap-clients | bookworm, bullseye | amd64, arm64 | explicit | manufacturer | yes |
| symas-openldap-2-7 | symas-openldap-2-7 | symas-openldap-servers symas-openldap-clients | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| teleport-community-19 | teleport-19 | teleport | trixie, bookworm, bullseye | amd64, arm64 | explicit | upstream | yes |
| wazuh-agent-5 | wazuh-5 | wazuh-agent | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| wazuh-manager-5 | wazuh-5 | wazuh-manager | trixie, bookworm, bullseye, forky, sid | amd64, arm64 | generic-debian | manufacturer | yes |
| zabbix-6-0 | zabbix-6-0 | zabbix-agent2 | trixie, bookworm, bullseye | amd64 | explicit | manufacturer | yes |
| zabbix-server-6-0 | zabbix-6-0 | zabbix-server-pgsql zabbix-proxy-sqlite3 | trixie, bookworm, bullseye | amd64 | explicit | manufacturer | yes |
| zabbix-7-0 | zabbix-7-0 | zabbix-agent2 | trixie, bookworm, bullseye | amd64 | explicit | manufacturer | yes |
| zabbix-server-7-0 | zabbix-7-0 | zabbix-server-pgsql zabbix-proxy-sqlite3 | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |
| zabbix-8-0 | zabbix-8-0 | zabbix-agent2 | trixie, bookworm, bullseye | amd64 | explicit | manufacturer | yes |
| zabbix-server-8-0 | zabbix-8-0 | zabbix-server-pgsql zabbix-proxy-sqlite3 | trixie, bookworm | amd64, arm64 | explicit | manufacturer | yes |

## Explicit exclusions

Do not add Tor Browser, Docker Desktop, Discord, Zoom, Slack, JetBrains Toolbox, Postman, Bitwarden Desktop, GitKraken, RustDesk, OBS Studio, Dropbox, or Spotify. Also exclude RabbitMQ, Percona, Puppet Core, Netdata, New Relic, TimescaleDB, CockroachDB, Kopia, OpenVPN Access Server, and Helm. Their delivery, transport, key, community provenance, support policy, or version coupling does not meet this release policy. Helm is particularly excluded because its documented APT infrastructure is community operated while its use is security critical.

## Proxmox enterprise repositories

Listed on request, with the `proxmox-subscription` warning. They answer 401 without a subscription, so URIs and components come from the Proxmox documentation, are not verified by fetching, and the weekly check skips them.

## Versions

Every version a vendor still supports is offered side by side. An end-of-life version is left out of the site and API automatically: add its date to `src/features/vendors/eol.ts` and the daily Pages build does the rest. Versions without a published date stay. The weekly check does not list hidden entries.

## Automated repository check

`.github/workflows/repo-check.yml` runs `scripts/check-repos.ts` every Monday and keeps one issue with newer version channels and unreachable or missing Release files. It changes nothing. A source with a version in its URL, suite or component belongs in `VERSIONED` there, a test enforces it; channels with only alpha, beta or rc packages are skipped, add other rejected channels to `ignore`.
