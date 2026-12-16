#!/bin/sh
PATH=/usr/sbin:/usr/bin:/sbin:/bin
LOG=/tmp/job-vpn.log
STATE=/tmp/job-vpn.state
LOCK=/tmp/job-vpn.lock
if ! mkdir "$LOCK" 2>/dev/null; then
  echo running > "$STATE"
  exit 0
fi
trap 'rmdir "$LOCK" 2>/dev/null' EXIT
: > "$LOG"
echo running > "$STATE"
echo "Запуск обновления всех подписок..." >> "$LOG"
/root/update-subscriptions.sh >> "$LOG" 2>&1
rc=$?
if [ "$rc" -eq 0 ]; then
  echo "Обновление подписок завершено." >> "$LOG"
  echo done > "$STATE"
else
  echo "Обновление подписок завершилось с ошибкой $rc." >> "$LOG"
  echo "error $rc" > "$STATE"
fi
exit "$rc"
