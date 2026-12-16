#!/bin/sh
PATH=/usr/sbin:/usr/bin:/sbin:/bin
HWID=$(cat /etc/machine-id 2>/dev/null)
for id in $(uci show happ 2>/dev/null | sed -n 's/^happ\.\([^=]*\)=subscription$/\1/p'); do
  L=$(uci -q get happ.$id.url)
  case "$L" in
    happ://*) P=$(/usr/bin/hpwnr "$L" 2>/dev/null | head -1) ;;
    http://*|https://*) P="$L" ;;
    *) P="" ;;
  esac
  case "$P" in http://*|https://*) ;; *) continue;; esac
  H=$(curl -sS -I -A 'Happ/4.8.3' -H "X-HWID: $HWID" --max-time 20 "$P" 2>/dev/null | tr -d '\r' | sed -n 's/^[Ss]ubscription-[Uu]serinfo:[[:space:]]*//p' | head -1)
  [ -n "$H" ] || continue
  uci set "happ.$id.userinfo=$H"
done
uci commit happ 2>/dev/null
