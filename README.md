# Vlessia

Vlessia is a web panel for VLESS/Re:HomeProxy on OpenWrt.

The package contains the CGI panel, background update scripts and UCI configuration. All local details (root page, HTTP access, DNS name, cron schedules and Re:HomeProxy patches) are stored in `/etc/config/vlessia`. The panel also manages custom routing rules.

## Country selection

The **Country** section inside **Routing** switches the Re:HomeProxy mode:

- **Russia** — `proxy_banned_ru`: blocklists go through VPN, everything else stays direct.
- **China** — `bypass_cn`: Chinese domains and IPs stay direct, everything else goes through VPN; built-in Chinese lists and DNS are used.
- **Iran** — `bypass_ir`: Iranian domains and IPs stay direct, everything else goes through VPN.
- **All traffic via VPN** — `global`; custom routing rules are not applied in this mode.

There is no separate routing-policy toggle: the country mode already defines the policy. It and the custom rules live on the same **Routing** screen.

## Custom routing rules

In **Routing**, you can add a list of domains or IP/CIDR entries and choose one of the directions:

- **Direct** — `direct-out`;
- **Via VPN** — `main-out`;
- **Block** — `reject`.

Lists are stored as UCI sections `homeproxy.vlessia_rt_*`; legacy `vlessia_exc_*` rules are shown here as well and can be removed. They apply in Re:HomeProxy selective modes and take precedence over built-in RU lists. Up to 500 entries are supported per list; domains match by suffix, and IPs can be entered without a mask (`/32` or `/128` is added automatically). HomeProxy restarts after changes; on failure the configuration is restored.

External URLs and binary `.srs` files are not part of this UI yet.

## Localization

Next to the gear icon in the header there is an **RU / EN** switch with flags. The selected language is saved in the browser (`localStorage`) and applied to the SPA interface; switching does not reload the page.

## Settings

The **Settings** item in the gear menu opens a screen with:

- VPN autostart toggle;
- separate VPN restart;
- scheduled router reboot: weekday selection and time (`schedule_reboot`);
- subscription update schedule (`schedule_subscriptions`) and traffic update schedule (`schedule_traffic`);
- manual router reboot button;
- OpenWrt package update button;
- theme selection: auto / light / dark.

The reboot schedule is stored in `/etc/config/vlessia` and applied through `/root/vlessia-apply.sh`; disabling it writes `off` to cron.

## Diagnostics

The **Diagnostics** item in the gear menu shows VPN and autostart status, subscription errors, the apply log at `/tmp/vlessia-apply.log`, and lets you check the external IP through Cloudflare trace.

## Subscription expiry

If `expire` is present in `Subscription-Userinfo`, the subscription card shows the expiry date and the number of days remaining. A warning is shown when fewer than 4 days remain.

## SPA interface

The panel is a SPA at `/vlessia/`: static HTML/CSS/JS modules and the JSON API `/cgi-bin/vlessia-form`. No separate server or framework is used; the browser fetches data with `fetch` and actions run without reloading the page. The old GET `/cgi-bin/vlessia-form` redirects to `/vlessia/`.

## Minimum requirements

- OpenWrt 25.12.x with the `apk` package manager (tested on 25.12.6); versions using `opkg` (for example 24.10) are not supported.
- Free overlay space: the package itself uses about 1 MiB; at least 2 MiB is needed for installation, and 8–10 MiB of free overlay is recommended in practice because the package update script requires a 2 MiB reserve.
- RAM: the panel itself does not keep a separate daemon and uses almost no memory. For Re:HomeProxy + `sing-box-extended`, at least 256 MB of RAM is recommended; 128 MB may cause out-of-memory issues. Encrypted subscriptions need at least about 128 MB, with 256 MB being comfortable.
- Architecture: the package is architecture-independent (`all`), but it was tested on `mediatek/filogic` (aarch64). Other platforms need `happ-proxy`, `luci-app-re-homeproxy` and `sing-box-extended` built for that architecture.
- Installed dependencies: `happ-proxy`, `luci-app-re-homeproxy`, `sing-box-extended`, `uhttpd`, `ucode`, `curl`, `coreutils-base64`.
- The VPN part requires TUN support in the kernel (usually `kmod-tun`, installed together with HomeProxy/Re:HomeProxy).
- SSH/root access for installing `.apk` files and editing UCI; a browser with JavaScript for the panel.
- Network: LAN access to the router and WAN access to subscription servers.

## Dependencies

The package requires:

- `happ-proxy` (usually with `luci-app-happ-proxy`);
- `luci-app-re-homeproxy`;
- `sing-box-extended`;
- `uhttpd`, `ucode`, `curl`, `coreutils-base64`.

Some of these packages may not be present in the official OpenWrt feeds — install them from your own sources before installing `vlessia`.

## Installation

### One-command install

On a clean OpenWrt 25.12.6 with `apk`:

```sh
wget -qO- https://raw.githubusercontent.com/1pestilent/vlessia/main/install.sh | sh
```

The script downloads pinned versions of `happ-proxy`, `luci-app-happ-proxy`, `luci-app-re-homeproxy`, `sing-box-extended` and `vlessia`, installs them, installs `hpwnr`, applies the configuration and prints the panel URL.

If `wget` is not available:

```sh
uclient-fetch -q -O - https://raw.githubusercontent.com/1pestilent/vlessia/main/install.sh | sh
```

Check the download links without installing:

```sh
wget -qO- https://raw.githubusercontent.com/1pestilent/vlessia/main/install.sh | sh -s -- --dry-run
```

The script requires internet access, root access and OpenWrt 25.12.6; the dependencies are downloaded from their GitHub releases.

### Manual installation

Download the `.apk` from the Releases page and install it:

```sh
apk add --allow-untrusted /tmp/vlessia-*.apk
```

After installation, `/root/vlessia-apply.sh` runs automatically and applies the settings from `/etc/config/vlessia`.

## Upgrading from a previous version

The package was renamed. Remove the old package before installing the new one:

```sh
apk del happ-panel
```

The old URL `/cgi-bin/happ-form` and the `happ_auth` cookie are no longer used. After installation, check `/etc/crontabs/root`: remove the old task block; `/root/vlessia-apply.sh` creates the new `# BEGIN vlessia` block.

## Configuration

View the configuration:

```sh
uci show vlessia
```

| Option | Default | Purpose |
|---|---|---|
| `root_page` | `1` | Replace `/www/index.html` with the panel page. The original LuCI file is saved as `/www/index.html.luci`. |
| `http_panel` | `1` | Allow HTTP access to the panel (`uhttpd.main.redirect_https=0`). `0` restores the HTTPS redirect. |
| `dns_name` | `vpn.lan` | Additional local DNS name. `off` disables it. |
| `router_ip` | `192.168.2.1` | IP address for the DNS record. |
| `schedule_subscriptions` | `30 3 * * *` | Cron schedule for updating all subscriptions. `off` disables it. |
| `schedule_traffic` | `*/30 * * * *` | Cron schedule for updating traffic statistics. `off` disables it. |
| `schedule_reboot` | `0 4 * * *` | Cron schedule for router reboot. `off` disables it. |
| `patch_test_outnodes` | `1` | Add test outbound nodes for checking servers from the panel. |
| `patch_ru_local_rules` | `1` | Use local `.srs` files for RU rules instead of downloading them from GitHub. |
| `patch_large_subscriptions` | `1` | Raise the configuration generator response limit to 4 MiB for large subscriptions. |
| `hide_happ_menu` | `1` | Hide the HAPP Subscriptions entry from the LuCI menu. |
| `hide_homeproxy_menu` | `1` | Hide the Re:HomeProxy entry from the LuCI menu. |

Apply changes with:

```sh
uci commit vlessia
/root/vlessia-apply.sh
```

Backup creation/restoration and the apply log are at `/tmp/vlessia-apply.log`.

### LuCI

The package adds **Services → Vlessia** (a LuCI view that opens `/cgi-bin/vlessia-form`). HAPP Subscriptions and Re:HomeProxy entries are hidden by default: their menu files are moved to `/usr/share/luci/menu.d/.vlessia-hidden/`, while the packages and their pages remain installed.

To restore a menu entry, set the corresponding option to `0` and apply the configuration:

```sh
uci set vlessia.main.hide_rehomeproxy_menu='0'
uci commit vlessia
/root/vlessia-apply.sh
```

When Re:HomeProxy is hidden, its pages (Core & Tools, DNS, server, diagnostics) also disappear from the menu; Vlessia does not replace those settings.

### Root page

- `root_page=1`: `/www/index.html` is replaced with the panel page. The panel opens at the HTTP address and at the `vpn.lan` name; HTTPS access by IP opens LuCI (the behavior is defined by the panel page).
- `root_page=0`: `/www/index.html.luci` is restored; the panel remains available at `/vlessia.html` and `/cgi-bin/vlessia-form`.

After updating LuCI outside the panel, you may need to run `/root/vlessia-apply.sh` again. The **Update packages** button in the panel runs this script automatically.

### Re:HomeProxy patches

The package contains ready-made file variants:

- `/etc/homeproxy/scripts/generate_client.uc`;
- `/etc/homeproxy/scripts/homeproxy.uc`.

The patches were tested with Re:HomeProxy `2026.06.29-r1` from this repository (with its dependencies installed). If the installed version differs, the script will not overwrite the unknown file and will log a warning.

The three patch options are independent; when an option is toggled, the script rebuilds the file from a known source variant. With `patch_ru_local_rules=1`, local `.srs` files are placed in `/etc/homeproxy/resources/`.

## Cron

The script adds its own block to `/etc/crontabs/root`:

```text
# BEGIN vlessia
...
# END vlessia
```

Other crontab lines are preserved. If you added these tasks manually earlier, remove the old duplicates after enabling the package.

## Security

- `http_panel=1` disables HTTPS redirect for all of `uhttpd`: the password-protected panel is available over LAN in plain HTTP. Use it only in a trusted network.
- The package is not signed; installation uses `--allow-untrusted`.
- The package does not replace `happ-proxy`, Re:HomeProxy or `sing-box`.

## Build

GitHub Actions builds the `.apk` with the OpenWrt SDK 25.12.6 for `mediatek/filogic`. When a `v*` tag is pushed, the file is also attached to a GitHub Release.

Local build (Linux with the OpenWrt SDK):

```sh
cp -a Makefile files /path/to/sdk/package/vlessia/
cd /path/to/sdk
make package/vlessia/compile V=s
```

## License

MIT. See `LICENSE`. Third-party `.srs` lists in `files/usr/share/vlessia/resources/` are distributed under the terms of their sources (Re:HomeProxy / Re-filter / allow-domains).
