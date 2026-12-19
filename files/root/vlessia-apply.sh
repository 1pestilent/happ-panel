#!/bin/sh
PATH=/usr/sbin:/usr/bin:/sbin:/bin
CFG=vlessia.main
LOG=/tmp/vlessia-apply.log
: > "$LOG"

log() {
    echo "$*" >> "$LOG"
    echo "vlessia: $*"
}

hash() {
    md5sum "$1" 2>/dev/null | awk '{print $1}'
}

opt() {
    v=$(uci -q get "$CFG.$1" 2>/dev/null)
    if [ -n "$v" ]; then
        printf '%s' "$v"
    else
        printf '%s' "$2"
    fi
}

is_on() {
    case "$1" in
        1|true|yes|on) return 0 ;;
        *) return 1 ;;
    esac
}

is_off() {
    case "$1" in
        ''|off|0|false|no) return 0 ;;
        *) return 1 ;;
    esac
}

ROOT_PAGE=$(opt root_page 1)
HTTP_PANEL=$(opt http_panel 1)
DNS_NAME=$(opt dns_name vpn.lan)
ROUTER_IP=$(opt router_ip 192.168.2.1)
SCHED_SUBS=$(opt schedule_subscriptions '30 3 * * *')
SCHED_TRAFFIC=$(opt schedule_traffic '*/30 * * * *')
SCHED_REBOOT=$(opt schedule_reboot '0 4 * * *')
PATCH_TEST=$(opt patch_test_outnodes 1)
PATCH_RU=$(opt patch_ru_local_rules 1)
PATCH_LARGE=$(opt patch_large_subscriptions 1)
HIDE_HAPP_MENU=$(opt hide_happ_menu 1)
HIDE_HOMEPROXY_MENU=$(opt hide_homeproxy_menu 1)

hide_menu_file() {
    name="$1"
    hide="$2"
    src="/usr/share/luci/menu.d/$name"
    dir="/usr/share/luci/menu.d/.vlessia-hidden"
    dst="$dir/$name"
    mkdir -p "$dir"
    if is_on "$hide"; then
        if [ -f "$src" ]; then
            mv -f "$src" "$dst"
            log "menu hidden: $name"
        fi
    elif [ -f "$dst" ] && [ ! -f "$src" ]; then
        mv "$dst" "$src"
        log "menu restored: $name"
    fi
}

# Root page
if is_on "$ROOT_PAGE" && [ -f /root/vlessia-index.html ]; then
    if [ -f /www/index.html ] && [ "$(hash /www/index.html)" != "$(hash /root/vlessia-index.html)" ]; then
        if [ ! -f /www/index.html.luci ]; then
            cp /www/index.html /www/index.html.luci
            log "saved original /www/index.html to /www/index.html.luci"
        fi
    fi
    cp /root/vlessia-index.html /www/index.html
    chmod 644 /www/index.html
    log "root page enabled"
elif [ "$ROOT_PAGE" = "0" ] || [ "$ROOT_PAGE" = "off" ]; then
    if [ -f /www/index.html.luci ]; then
        cp /www/index.html.luci /www/index.html
        chmod 644 /www/index.html
        log "root page disabled; restored /www/index.html.luci"
    fi
fi

# HTTP access
HTTP_NEW=1
is_on "$HTTP_PANEL" && HTTP_NEW=0
HTTP_OLD=$(uci -q get uhttpd.main.redirect_https 2>/dev/null)
NEED_UHTTPD_RESTART=0
if [ "$HTTP_OLD" != "$HTTP_NEW" ]; then
    uci -q set uhttpd.main.redirect_https="$HTTP_NEW"
    uci commit uhttpd
    NEED_UHTTPD_RESTART=1
    log "uhttpd redirect_https set to $HTTP_NEW"
fi

# Local DNS name
DNS_FILE=/root/.vlessia-dns
OLD_DNS=$(sed -n '1p' "$DNS_FILE" 2>/dev/null)
OLD_IP=$(sed -n '2p' "$DNS_FILE" 2>/dev/null)
if [ -n "$OLD_DNS" ] && [ "$OLD_DNS" != "off" ]; then
    if [ "$OLD_DNS" != "$DNS_NAME" ] || [ "$OLD_IP" != "$ROUTER_IP" ]; then
        uci -q del_list "dhcp.@dnsmasq[0].address=/$OLD_DNS/$OLD_IP"
    fi
fi
if ! is_off "$DNS_NAME"; then
    if ! uci show dhcp 2>/dev/null | grep -qF "/$DNS_NAME/$ROUTER_IP"; then
        uci add_list "dhcp.@dnsmasq[0].address=/$DNS_NAME/$ROUTER_IP"
        log "added DNS entry /$DNS_NAME/$ROUTER_IP"
    fi
else
    log "DNS name disabled"
fi
uci commit dhcp
printf '%s\n%s\n' "$DNS_NAME" "$ROUTER_IP" > "$DNS_FILE"
/etc/init.d/dnsmasq reload >/dev/null 2>&1

# Cron entries managed between markers
CRON=/etc/crontabs/root
TMP=/tmp/vlessia-crontab.$$
awk '
    /^# BEGIN vlessia/ { skip=1; next }
    /^# END vlessia/ { skip=0; next }
    !skip { print }
' "$CRON" 2>/dev/null > "$TMP"
{
    echo '# BEGIN vlessia'
    if ! is_off "$SCHED_SUBS"; then
        echo "$SCHED_SUBS /bin/sh /root/update-subscriptions.sh"
    fi
    if ! is_off "$SCHED_TRAFFIC"; then
        echo "$SCHED_TRAFFIC /bin/sh /root/update-traffic.sh"
    fi
    if ! is_off "$SCHED_REBOOT"; then
        echo "$SCHED_REBOOT /sbin/reboot"
    fi
    echo '# END vlessia'
} >> "$TMP"
chmod 600 "$TMP"
mv "$TMP" "$CRON"
/etc/init.d/cron reload >/dev/null 2>&1

# Re:HomeProxy variants
HP_CHANGED=0
if [ -f /etc/homeproxy/scripts/generate_client.uc ] && [ -f /usr/share/vlessia/re-homeproxy/generate_client.uc.base ]; then
    TEST=0
    RU=0
    LARGE=0
    is_on "$PATCH_TEST" && TEST=1
    is_on "$PATCH_RU" && RU=1
    is_on "$PATCH_LARGE" && LARGE=1

    if [ "$RU" = "1" ]; then
        mkdir -p /etc/homeproxy/resources
        cp /usr/share/vlessia/resources/*.srs /etc/homeproxy/resources/ 2>/dev/null
    fi

    TARGET=/etc/homeproxy/scripts/generate_client.uc
    KNOWN=0
    for v in /usr/share/vlessia/re-homeproxy/generate_client.uc.*; do
        [ -f "$v" ] || continue
        if [ "$(hash "$TARGET")" = "$(hash "$v")" ]; then
            KNOWN=1
            break
        fi
    done
    if [ "$KNOWN" = "1" ]; then
        case "${TEST}${RU}" in
            00) SRC=/usr/share/vlessia/re-homeproxy/generate_client.uc.base ;;
            10) SRC=/usr/share/vlessia/re-homeproxy/generate_client.uc.outnodes ;;
            01) SRC=/usr/share/vlessia/re-homeproxy/generate_client.uc.rulocal ;;
            11) SRC=/usr/share/vlessia/re-homeproxy/generate_client.uc.both ;;
        esac
        if [ "$(hash "$TARGET")" != "$(hash "$SRC")" ]; then
            cp "$SRC" "$TARGET"
            chmod 755 "$TARGET"
            HP_CHANGED=1
            log "generate_client.uc updated: test=$TEST ru=$RU"
        fi
    else
        log "generate_client.uc is not a supported version; patch skipped"
    fi

    TARGET=/etc/homeproxy/scripts/homeproxy.uc
    KNOWN=0
    for v in /usr/share/vlessia/re-homeproxy/homeproxy.uc.*; do
        [ -f "$v" ] || continue
        if [ "$(hash "$TARGET")" = "$(hash "$v")" ]; then
            KNOWN=1
            break
        fi
    done
    if [ "$KNOWN" = "1" ]; then
        if [ "$LARGE" = "1" ]; then
            SRC=/usr/share/vlessia/re-homeproxy/homeproxy.uc.large
        else
            SRC=/usr/share/vlessia/re-homeproxy/homeproxy.uc.base
        fi
        if [ "$(hash "$TARGET")" != "$(hash "$SRC")" ]; then
            cp "$SRC" "$TARGET"
            chmod 644 "$TARGET"
            HP_CHANGED=1
            log "homeproxy.uc updated: large=$LARGE"
        fi
    else
        log "homeproxy.uc is not a supported version; patch skipped"
    fi

    if [ "$HP_CHANGED" = "1" ] && /etc/init.d/homeproxy status 2>&1 | grep -q running; then
        /etc/init.d/homeproxy restart >/dev/null 2>&1
        log "homeproxy restarted"
    fi
else
    log "Re:HomeProxy files not found; patches skipped"
fi

hide_menu_file luci-app-happ-proxy.json "$HIDE_HAPP_MENU"
hide_menu_file luci-app-re-homeproxy.json "$HIDE_HOMEPROXY_MENU"

if [ "$NEED_UHTTPD_RESTART" = "1" ]; then
    /etc/init.d/uhttpd restart >/dev/null 2>&1
    log "uhttpd restarted"
fi

logger -t vlessia "configuration applied"
exit 0
