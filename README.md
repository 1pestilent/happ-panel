# Vlessia

**Vle(Ru)ssia** — веб-панель для VLESS/Re:HomeProxy на OpenWrt.

Vlessia — стилизация **Vle(Ru)ssia**: VLESS + Russia. Пакет содержит CGI-панель, скрипты фоновых обновлений и конфигурацию UCI. Все локальные особенности (корневая страница, HTTP-доступ, DNS-имя, cron-расписания и патчи Re:HomeProxy) вынесены в `/etc/config/vlessia`. В панели также есть управление исключениями из VPN.

## Исключения из VPN

Кнопка «Исключения» в панели добавляет домен, который должен идти напрямую, в обход VPN. Для каждого домена создаётся правило маршрутизации Re:HomeProxy с выходом `direct-out`; оно имеет приоритет над RU-списками. Правила хранятся как UCI-секции `homeproxy.vlessia_exc_*` и работают в selective-режимах Re:HomeProxy (`proxy_banned_ru`, `bypass_cn`, `bypass_ir`).

Панель сама включает `homeproxy.config.show_advanced_rules='1'`. После добавления или удаления исключения служба HomeProxy перезапускается.

## Минимальные требования

- OpenWrt 25.12.x с пакетным менеджером `apk` (проверено на 25.12.6); версии с `opkg` (например, 24.10) не поддерживаются.
- Свободное место в overlay: около 1 МиБ занимает сам пакет; для установки с запасом нужно не менее 2 МиБ. Скрипт обновления пакетов требует резерв 2 МиБ, поэтому практически рекомендуется 8–10 МиБ свободного overlay.
- RAM: сама панель не держит отдельного демона и почти не расходует память. Для Re:HomeProxy + `sing-box-extended` рекомендуется не менее 256 МБ ОЗУ; при 128 МБ возможны нехватка памяти и OOM. Для зашифрованных подписок минимум около 128 МБ, комфортно 256 МБ.
- Архитектура: пакет архитектурно-независимый (`all`), но проверен на `mediatek/filogic` (aarch64). На других платформах нужны `happ-proxy`, `luci-app-re-homeproxy` и `sing-box-extended`, собранные под их архитектуру.
- Установленные зависимости: `happ-proxy`, `luci-app-re-homeproxy`, `sing-box-extended`, `uhttpd`, `ucode`, `curl`, `coreutils-base64`.
- Для VPN-части нужен TUN в ядре (обычно `kmod-tun`, ставится вместе с HomeProxy/Re:HomeProxy).
- Доступ по SSH/root для установки `.apk` и правки UCI; браузер с JavaScript для панели.
- Сеть: LAN-доступ к роутеру и WAN-доступ к серверам подписок.

## Зависимости

Пакет требует установленные:

- `happ-proxy` (и обычно `luci-app-happ-proxy`);
- `luci-app-re-homeproxy`;
- `sing-box-extended`;
- `uhttpd`, `ucode`, `curl`, `coreutils-base64`.

Часть этих пакетов может отсутствовать в официальных фидах OpenWrt — установите их из своих источников до `vlessia`.

## Установка

Скачайте `.apk` из раздела Releases и установите:

```sh
apk add --allow-untrusted /tmp/vlessia-*.apk
```

После установки выполняется `/root/vlessia-apply.sh`, который применяет настройки из `/etc/config/vlessia`.

## Переход с прежней версии

Пакет переименован. Удалите старый пакет до установки нового:

```sh
apk del happ-panel
```

Старый URL `/cgi-bin/happ-form` и cookie `happ_auth` больше не используются. После установки проверьте `/etc/crontabs/root`: старый блок с задачами нужно удалить, новый блок `# BEGIN vlessia` создаст `/root/vlessia-apply.sh`.

## Настройка

Конфиг:

```sh
uci show vlessia
```

| Опция | По умолчанию | Назначение |
|---|---|---|
| `root_page` | `1` | Подменять `/www/index.html` страницей панели. Исходный файл LuCI сохраняется в `/www/index.html.luci`. |
| `http_panel` | `1` | Разрешить HTTP-доступ к панели (`uhttpd.main.redirect_https=0`). `0` — вернуть HTTPS-редирект. |
| `dns_name` | `vpn.lan` | Дополнительное локальное имя. `off` — отключить. |
| `router_ip` | `192.168.2.1` | IP для DNS-записи. |
| `schedule_subscriptions` | `30 3 * * *` | Cron обновления всех подписок. `off` — отключить. |
| `schedule_traffic` | `*/30 * * * *` | Cron обновления данных трафика. `off` — отключить. |
| `schedule_reboot` | `0 4 * * *` | Cron перезагрузки. `off` — отключить. |
| `patch_test_outnodes` | `1` | Добавлять тестовые outbound-узлы для проверки серверов из панели. |
| `patch_ru_local_rules` | `1` | Использовать локальные `.srs` для RU-правил вместо загрузки с GitHub. |
| `patch_large_subscriptions` | `1` | Увеличить лимит ответа генератора конфигурации до 4 МиБ для больших подписок. |

Изменения применяются командой:

```sh
uci commit vlessia
/root/vlessia-apply.sh
```

Скрипт создания/восстановления резервной копии и лог применения: `/tmp/vlessia-apply.log`.

### Корневая страница

- `root_page=1`: `/www/index.html` заменяется страницей панели. На HTTP-адресе и по имени `vpn.lan` открывается панель, на HTTPS по IP — LuCI (логика задаётся страницей панели).
- `root_page=0`: восстанавливается `/www/index.html.luci`, панель остаётся доступна по `/vlessia.html` и `/cgi-bin/vlessia-form`.

После обновления LuCI вне панели может потребоваться повторно выполнить `/root/vlessia-apply.sh`. Кнопка «Обновить пакеты» в панели выполняет этот скрипт автоматически.

### Патчи Re:HomeProxy

Пакет содержит готовые варианты файлов:

- `/etc/homeproxy/scripts/generate_client.uc`;
- `/etc/homeproxy/scripts/homeproxy.uc`.

Применение проверено с версией Re:HomeProxy из этого репозитория `2026.06.29-r1` (и установленными зависимостями). Если установленная версия отличается, скрипт не будет перезаписывать неизвестный файл и запишет предупреждение в лог.

Параметры трёх патчей независимы; при переключении опций скрипт пересобирает файл из известного исходного варианта. Для `patch_ru_local_rules=1` рядом кладутся локальные `.srs` в `/etc/homeproxy/resources/`.

## Cron

Скрипт добавляет собственный блок в `/etc/crontabs/root`:

```text
# BEGIN vlessia
...
# END vlessia
```

Остальные строки crontab сохраняются. Если раньше вы добавляли эти задачи вручную, удалите старые дубли после включения пакета.

## Безопасность

- `http_panel=1` отключает перенаправление на HTTPS для всего `uhttpd`: панель с паролем доступна по LAN в открытом виде. Используйте только в доверенной сети.
- Пакет не подписан; при установке используется `--allow-untrusted`.
- Пакет не заменяет `happ-proxy`/Re:HomeProxy/`sing-box`.

## Сборка

GitHub Actions собирает `.apk` в OpenWrt SDK 25.12.6 для `mediatek/filogic`. При пуше тега `v*` файл также прикрепляется к GitHub Release.

Локальная сборка (Linux с OpenWrt SDK):

```sh
cp -a Makefile files /path/to/sdk/package/vlessia/
cd /path/to/sdk
make package/vlessia/compile V=s
```

## Лицензия

MIT. См. `LICENSE`. Сторонние списки `.srs` в `files/usr/share/vlessia/resources/` распространяются на условиях их источников (Re:HomeProxy / Re-filter / allow-domains).
