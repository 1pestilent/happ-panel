#!/bin/sh
PATH=/usr/sbin:/usr/bin:/sbin:/bin
LOG=/tmp/job-packages.log
STATE=/tmp/job-packages.state
LOCK=/tmp/job-packages.lock
if ! mkdir "$LOCK" 2>/dev/null; then
  echo running > "$STATE"
  exit 0
fi
trap 'rmdir "$LOCK" 2>/dev/null' EXIT
: > "$LOG"
echo running > "$STATE"
log() { echo "$*" >> "$LOG"; }

sysupgrade -b /root/config-before-package-update.tar.gz >> "$LOG" 2>&1 || log "Не удалось создать резервную копию конфигурации."

log "=== apk update ==="
apk update >> "$LOG" 2>&1
rc=$?
if [ "$rc" -ne 0 ]; then
  log "Ошибка apk update: $rc"
  echo "error apk-update-$rc" > "$STATE"
  exit "$rc"
fi

SIM=/tmp/apk-upgrade-sim.txt
apk upgrade --simulate > "$SIM" 2>&1
sim_rc=$?
cat "$SIM" >> "$LOG"
if [ "$sim_rc" -ne 0 ]; then
  log "Ошибка симуляции обновления: $sim_rc"
  echo "error simulate-$sim_rc" > "$STATE"
  rm -f "$SIM"
  exit "$sim_rc"
fi

need_kb=0
PKGS=$(sed -n -e 's/^([^)]*) Upgrading \([^ ]*\).*/\1/p' -e 's/^([^)]*) Installing \([^ ]*\).*/\1/p' -e 's/^([^)]*) Downgrading \([^ ]*\).*/\1/p' -e 's/^([^)]*) Replacing \([^ ]*\).*/\1/p' "$SIM")
for p in $PKGS; do
  vals=$(apk info -s "$p" 2>/dev/null | awk '/installed size:/{getline; v=$1; u=$2; if (u=="MiB") v*=1024; else if (u=="GiB") v*=1048576; print int(v)}')
  set -- $vals
  if [ "$#" -ge 2 ]; then
    old=$1; new=$2
  else
    old=0; new=${1:-0}
  fi
  need_kb=$((need_kb + new - old))
done
free_kb=$(df -Pk /overlay | awk 'NR==2 {print $4}')
reserve_kb=2048
if [ "$need_kb" -gt 0 ]; then
  min_kb=$((need_kb + reserve_kb))
else
  min_kb=$reserve_kb
fi
log "Свободно: ${free_kb} КиБ; ожидаемое изменение: ${need_kb} КиБ; требуется минимум: ${min_kb} КиБ"
if [ "$free_kb" -lt "$min_kb" ]; then
  log "Обновление отменено: недостаточно свободного места."
  echo "error no-space" > "$STATE"
  rm -f "$SIM"
  exit 1
fi
rm -f "$SIM"

if [ "$JOB_DRY_RUN" = "1" ]; then
  log "Проверка завершена (DRY RUN)."
  echo done > "$STATE"
  exit 0
fi

log "=== apk upgrade ==="
apk upgrade >> "$LOG" 2>&1
rc=$?

if [ -x /root/vlessia-apply.sh ]; then
  /root/vlessia-apply.sh >> "$LOG" 2>&1
else
  if [ -f /root/vlessia-index.html ]; then
    cp /root/vlessia-index.html /www/index.html
    chmod 644 /www/index.html
  fi
  uci -q set uhttpd.main.redirect_https='0'
  uci commit uhttpd >/dev/null 2>&1
  if ! uci show dhcp 2>/dev/null | grep -q 'vpn\.lan'; then
    uci add_list 'dhcp.@dnsmasq[0].address=/vpn.lan/192.168.2.1'
    uci commit dhcp
    /etc/init.d/dnsmasq reload >/dev/null 2>&1
  fi
  /etc/init.d/uhttpd restart >/dev/null 2>&1
fi

for p in happ-proxy luci-app-re-homeproxy sing-box-extended; do
  if ! apk info -e "$p" >/dev/null 2>&1; then
    log "Критический пакет отсутствует после обновления: $p"
    rc=1
  fi
done
log "=== df ==="
df -h /overlay >> "$LOG" 2>&1
if [ "$rc" -eq 0 ]; then
  echo done > "$STATE"
else
  echo "error apk-upgrade-$rc" > "$STATE"
fi
exit "$rc"
