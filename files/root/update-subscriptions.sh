#!/bin/sh
PATH=/usr/sbin:/usr/bin:/sbin:/bin
LOG="logger -t update-subs"

WAS_ON=0
if /etc/init.d/homeproxy status 2>&1 | grep -q running; then WAS_ON=1; fi
if /etc/init.d/homeproxy enabled >/dev/null 2>&1; then WAS_ON=1; fi

$LOG "start: refresh all subscriptions"
for id in $(uci -q show happ 2>/dev/null | sed -n 's/^happ\.\([^=]*\)=subscription$/\1/p'); do
  enabled=$(uci -q get happ.$id.enabled)
  if [ "$enabled" = "0" ]; then continue; fi
  /usr/bin/happ-proxy ctl refresh "$id" >/dev/null 2>&1
  $LOG "queued refresh: $id"
done

sleep 15

$LOG "updating nodes"
/etc/homeproxy/scripts/update_subscriptions.uc >/dev/null 2>&1

if [ "$WAS_ON" = "0" ]; then
  /etc/init.d/homeproxy stop >/dev/null 2>&1
  /etc/init.d/homeproxy disable >/dev/null 2>&1
fi
$LOG "done"
