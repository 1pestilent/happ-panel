# Vlessia technical reference

This file is intended for administrators and maintainers. For normal installation and usage, see the [README](README.md).

The package contains the CGI panel, background update scripts and UCI configuration. Local behavior (root page, HTTP access, DNS name, cron schedules and proxy engine patches) is stored in `/etc/config/vlessia`.

## Dependencies

The package requires:

- `happ-proxy` (usually with `luci-app-happ-proxy`);
- `luci-app-re-homeproxy`;
- `sing-box-extended`;
- `uhttpd`, `ucode`, `curl`, `coreutils-base64`.

Some of these packages are not in the official OpenWrt feeds. The one-command installer downloads pinned versions automatically.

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
| `hide_homeproxy_menu` | `1` | Hide the proxy engine entry from the LuCI menu. |

Apply changes with:

```sh
uci commit vlessia
/root/vlessia-apply.sh
```

Backup creation/restoration and the apply log are at `/tmp/vlessia-apply.log`.

### LuCI

The package adds **Services → Vlessia** (a LuCI view that opens `/cgi-bin/vlessia-form`). The HAPP Subscriptions and proxy engine entries are hidden by default: their menu files are moved to `/usr/share/luci/menu.d/.vlessia-hidden/`, while the packages and their pages remain installed.

To restore a menu entry, set the corresponding option to `0` and apply the configuration:

```sh
uci set vlessia.main.hide_rehomeproxy_menu='0'
uci commit vlessia
/root/vlessia-apply.sh
```

When the proxy engine entry is hidden, its pages (Core & Tools, DNS, server, diagnostics) also disappear from the menu; Vlessia does not replace those settings.

### Root page

- `root_page=1`: `/www/index.html` is replaced with the panel page. The panel opens at the HTTP address and at the `vpn.lan` name; HTTPS access by IP opens LuCI (the behavior is defined by the panel page).
- `root_page=0`: `/www/index.html.luci` is restored; the panel remains available at `/vlessia.html` and `/cgi-bin/vlessia-form`.

After updating LuCI outside the panel, you may need to run `/root/vlessia-apply.sh` again. The **Update packages** button in the panel runs this script automatically.

### Proxy engine patches

The package contains ready-made file variants:

- `/etc/homeproxy/scripts/generate_client.uc`;
- `/etc/homeproxy/scripts/homeproxy.uc`.

The patches were tested with engine package version `2026.06.29-r1` (with its dependencies installed). If the installed version differs, the script will not overwrite the unknown file and will log a warning.

The three patch options are independent; when an option is toggled, the script rebuilds the file from a known source variant. With `patch_ru_local_rules=1`, local `.srs` files are placed in `/etc/homeproxy/resources/`.

## Cron

The script adds its own block to `/etc/crontabs/root`:

```text
# BEGIN vlessia
...
# END vlessia
```

Other crontab lines are preserved. If you added these tasks manually earlier, remove the old duplicates after enabling the package.

## Build

GitHub Actions builds the `.apk` with the OpenWrt SDK 25.12.6 for `mediatek/filogic`. When a `v*` tag is pushed, the file and `install.sh` are attached to a GitHub Release.

Local build (Linux with the OpenWrt SDK):

```sh
cp -a Makefile files /path/to/sdk/package/vlessia/
cd /path/to/sdk
make package/vlessia/compile V=s
```

## License

MIT. See `LICENSE`. Third-party `.srs` lists in `files/usr/share/vlessia/resources/` are distributed under the terms of their sources.
