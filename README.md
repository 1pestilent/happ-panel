# Vlessia

Vlessia is a web panel for managing VLESS VPN subscriptions and servers on OpenWrt.

## Features

- subscription management with traffic usage and expiry date;
- server list with ping and one-click selection;
- country modes: Russia, China, Iran and All traffic via VPN;
- custom routing rules for domains and IP/CIDR;
- VPN on/off, autostart and restart;
- scheduled router reboot and subscription/traffic updates;
- diagnostics, external IP check and apply log;
- Russian and English interface;
- auto, light and dark themes.

## Requirements

- OpenWrt 25.12.x (tested on 25.12.6) with `apk`;
- root SSH access and internet access;
- a browser with JavaScript;
- about 256 MB RAM and 8–10 MB free overlay space recommended.

The one-command installer also installs the required dependencies.

## Installation

### One-command install

On a clean OpenWrt 25.12.6:

```sh
wget -qO- https://raw.githubusercontent.com/1pestilent/vlessia/main/install.sh | sh
```

If `wget` is not available:

```sh
uclient-fetch -q -O - https://raw.githubusercontent.com/1pestilent/vlessia/main/install.sh | sh
```

The installer checks the system, downloads the required packages, installs them, applies the configuration and prints the panel address.

To check the download and package resolution without installing:

```sh
wget -qO- https://raw.githubusercontent.com/1pestilent/vlessia/main/install.sh | sh -s -- --dry-run
```

### Manual install

The required dependencies must already be installed; see [TECHNICAL.md](TECHNICAL.md). Then install the release APK:

```sh
apk add --allow-untrusted /tmp/vlessia-*.apk
```

## Usage

Open the panel at:

- `http://<router-ip>/` or `http://<router-ip>/vlessia/`;
- LuCI: **Services → Vlessia**.

Sign in with the router `root` password.

1. Add a subscription.
2. Choose a server.
3. Enable VPN.

The subscription card shows the remaining traffic and expiry date.

## Country selection

The **Country** section is available inside **Routing**:

- **Russia** — blocklists via VPN, everything else direct;
- **China** — Chinese domains and IPs direct, everything else via VPN;
- **Iran** — Iranian domains and IPs direct, everything else via VPN;
- **All traffic via VPN** — everything through VPN.

## Custom routing rules

In **Routing**, you can add domains or IP/CIDR lists and set the direction:

- direct;
- via VPN;
- block.

Custom rules take precedence over built-in lists and apply in selective country modes.

## Settings

The **Settings** item in the gear menu lets you manage:

- VPN autostart and restart;
- scheduled router reboot: weekdays and time;
- subscription and traffic update schedules;
- manual router reboot;
- OpenWrt package updates;
- interface theme: auto, light or dark.

## Diagnostics

The **Diagnostics** item shows VPN and autostart status, subscription errors, the apply log and an external IP check.

## Upgrading from happ-panel

If you previously installed `happ-panel`, remove the old package before installing Vlessia:

```sh
apk del happ-panel
```

## Security

The panel may be available over plain HTTP on the local network. Use it only in a trusted network. The APK is not signed; install it with `--allow-untrusted`.

## Advanced

Configuration table, LuCI internals, system details and build instructions are in [TECHNICAL.md](TECHNICAL.md).

## License

MIT. See `LICENSE`. Third-party `.srs` lists in `files/usr/share/vlessia/resources/` are distributed under the terms of their sources.
