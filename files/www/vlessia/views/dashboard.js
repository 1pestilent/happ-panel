import { esc, trafficHtml, statusBadges } from '../utils.js';

function modeTitle(state) {
	return state.mode && state.mode.title || '—';
}

function topActions(state) {
	const running = !!(state.hp && state.hp.running);
	const enabled = !!(state.hp && state.hp.enabled);
	return '<div class="top-actions">'
		+ '<button class="btn ' + (running ? 'danger' : '') + '" type="button" id="vpnToggleBtn" data-vpn="' + (running ? 'vpn_off' : 'vpn_on') + '">'
		+ (running ? 'Отключить VPN' : 'Включить VPN') + '</button>'
		+ '<details class="more-menu"><summary class="btn secondary more-menu-toggle">Ещё</summary><div class="more-menu-body">'
		+ '<div class="more-menu-label">Настройки</div>'
		+ '<button class="btn secondary" type="button" data-nav="country">Страна: ' + esc(modeTitle(state)) + '</button>'
		+ '<button class="btn secondary" type="button" data-nav="routing">Маршрутизация</button>'
		+ '<div class="more-menu-label">Система</div>'
		+ '<button class="btn secondary" type="button" data-action="' + (enabled ? 'autostart_off' : 'autostart_on') + '">'
		+ (enabled ? 'Отключить автозапуск' : 'Включить автозапуск') + '</button>'
		+ '<button class="btn secondary" type="button" data-action="reboot">Перезагрузить</button>'
		+ (running ? '<button class="btn secondary" type="button" id="checkCurrentBtn">Проверить YouTube</button><span class="ping-result" id="currentCheckResult"></span>' : '')
		+ '<div class="more-menu-label">Обновления</div>'
		+ '<button class="btn secondary" type="button" data-action="updatepackages">Обновить пакеты</button>'
		+ '<div class="more-menu-label">Сессия</div>'
		+ '<button class="btn secondary" type="button" data-action="logout">Выйти</button>'
		+ '</div></details></div>';
}

function statusCard(state) {
	const running = !!(state.hp && state.hp.running);
	const server = running ? (state.main_label || '—') : 'Подключение выключено';
	return '<div class="card status-card"><div class="status-hero ' + (running ? 'on' : 'off') + '">'
		+ '<div class="status-dot"></div>'
		+ '<div class="status-copy"><div class="status-eyebrow">VPN</div>'
		+ '<div class="status-title">' + (running ? 'Включён' : 'Выключен') + '</div>'
		+ '<div class="status-sub">' + esc(server) + '</div></div></div>'
		+ '<div class="status-grid status-grid-inner">'
		+ '<div class="stat"><div class="stat-label">Серверов</div><div class="stat-value">' + (state.nodes || []).length + '</div></div>'
		+ '<div class="stat"><div class="stat-label">Подписок</div><div class="stat-value">' + (state.subscriptions || []).length + '</div></div>'
		+ '<div class="stat"><div class="stat-label">Режим</div><div class="stat-value">' + esc(modeTitle(state)) + '</div></div>'
		+ '<div class="stat"><div class="stat-label">Автозапуск</div><div class="stat-value">'
		+ (state.hp && state.hp.enabled ? '<span class="badge on">Включён</span>' : '<span class="badge off">Выключен</span>')
		+ '</div></div></div></div>';
}

function subscriptionsCard(state) {
	const subs = state.subscriptions || [];
	let items = '';
	if (!subs.length) {
		items = '<p class="sub-empty">Подписок пока нет. Добавьте первую — она появится здесь.</p>';
	} else {
		for (const sub of subs) {
			items += '<div class="sub-item"><div class="sub-main"><div class="sub-name">' + esc(sub.name) + '</div>'
				+ '<div class="sub-meta">' + statusBadges(sub)
				+ '<span class="note">' + esc(sub.status && sub.status.updated_label || 'ещё не обновлялась') + '</span></div></div>'
				+ trafficHtml(sub)
				+ '<div class="sub-actions">'
				+ '<button class="btn" type="button" data-action="refresh:' + esc(sub.id) + '">Обновить сервера</button>'
				+ '<button class="btn secondary" type="button" data-action="delete:' + esc(sub.id) + '">Удалить</button>'
				+ '</div></div>';
		}
	}
	return '<div class="card"><div class="section-head"><h2>Подписки</h2><div class="sub-actions">'
		+ '<button class="btn secondary" type="button" data-action="updatevpn">Обновить все сервера</button>'
		+ '<button class="btn" type="button" id="addSubBtn">Добавить подписку</button>'
		+ '</div></div>' + items + '</div>';
}

function serverGroup(title, list, state) {
	const main = state.main_node;
	const priority = state.priority && state.priority.id;
	let rows = '';
	for (const node of list) {
		const active = node.id === priority;
		rows += '<div class="server-row"><div class="server-info"><div class="server-title">'
			+ '<button class="star-btn' + (active ? ' active' : '') + '" type="button" data-action="priority:' + esc(node.id) + '"'
			+ ' title="' + (active ? 'Снять приоритет' : 'Сделать приоритетным') + '" aria-label="Приоритет">' + (active ? '★' : '☆') + '</button>'
			+ '<b>' + esc(node.label) + '</b></div>'
			+ '<span class="note">' + esc(node.type) + ' · ' + esc(node.address) + ':' + esc(node.port) + '</span></div>'
			+ '<div class="server-actions">'
			+ (node.id === main ? '<span class="chip">выбран</span>' : '')
			+ '<button class="btn" type="button" data-action="select:' + esc(node.id) + '">Выбрать</button>'
			+ '<button class="btn secondary ping-btn" type="button" data-ping-id="' + esc(node.id) + '">Проверка</button>'
			+ '<span class="ping-result" id="ping-' + esc(node.id) + '"></span>'
			+ '</div></div>';
	}
	return '<details class="server-group" open><summary class="server-group-head">'
		+ '<span class="server-group-name">' + esc(title) + '</span>'
		+ '<span class="server-group-count">' + list.length + '</span></summary>' + rows + '</details>';
}

function serversCard(state) {
	const nodes = state.nodes || [];
	let content = '';
	if (!nodes.length) {
		content = '<p>Серверов нет. Добавьте или обновите подписку.</p>';
	} else {
		const groups = new Map();
		for (const node of nodes) {
			const gh = node.group_hash || '';
			if (!groups.has(gh))
				groups.set(gh, []);
			groups.get(gh).push(node);
		}
		const used = new Set();
		for (const sub of state.subscriptions || []) {
			const gh = sub.group_hash || '';
			if (!groups.has(gh) || used.has(gh))
				continue;
			used.add(gh);
			content += serverGroup(sub.name, groups.get(gh), state);
		}
		for (const [gh, list] of groups) {
			if (used.has(gh))
				continue;
			content += serverGroup('Другие серверы', list, state);
		}
		if (!content)
			content = '<p>Серверов нет. Добавьте или обновите подписку.</p>';
	}
	return '<div class="card"><div class="section-head"><h2>Доступные серверы</h2>'
		+ '<button class="btn secondary" type="button" id="checkAllBtn">Проверить все</button></div>'
		+ content + '<p class="note">Проверка выполняет реальный HTTP-запрос через узел — как обычный трафик через VPN.</p></div>';
}

function addSubscriptionsDialog() {
	return '<dialog id="addSubDialog" class="modal"><div class="modal-body">'
		+ '<h2>Добавить подписку</h2>'
		+ '<form id="addSubForm" autocomplete="off">'
		+ '<label>Ссылка подписки<input type="text" name="url" required pattern="(happ|https)://.+" inputmode="url" placeholder="Вставьте ссылку подписки" autocapitalize="off" spellcheck="false" autocomplete="off"></label>'
		+ '<p class="note">Вставьте зашифрованную ссылку подписки или обычную HTTPS-ссылку. Название подставится автоматически — из метаданных, которые сообщает провайдер (если их нет — из адреса провайдера).</p>'
		+ '<div class="modal-actions"><button class="btn" type="submit">Добавить</button>'
		+ '<button class="btn secondary" type="button" id="addSubCancel">Отмена</button></div>'
		+ '</form></div></dialog>';
}

function jobLabel(state) {
	if (state === '' || state === 'running') return 'Выполняется…';
	if (state === 'done') return 'Готово.';
	if (state === 'error no-space') return 'Отменено: недостаточно свободного места.';
	if (state.startsWith('error apk-update')) return 'Ошибка обновления списка пакетов.';
	if (state.startsWith('error apk-upgrade')) return 'Ошибка установки пакетов.';
	if (state.startsWith('error')) return 'Ошибка.';
	return state;
}

export function mount(root, ctx) {
	const state = ctx.state;
	root.innerHTML = topActions(state) + statusCard(state) + subscriptionsCard(state)
		+ serversCard(state) + addSubscriptionsDialog();

	async function refreshView() {
		await ctx.refresh();
	}

	async function simpleAction(action, confirmText) {
		if (confirmText && !confirm(confirmText))
			return;
		const res = await ctx.request(action);
		if (res && res.authed === false)
			return;
		ctx.toast(res && res.message ? res.message : (res && res.ok ? 'Готово.' : 'Ошибка.'), res && res.ok ? 'ok' : 'error');
		if (res && res.ok)
			await refreshView();
	}

	async function longAction(title, desc, action) {
		const progress = ctx.openProgress({ title, desc });
		const res = await ctx.request(action);
		if (res && res.authed === false) {
			progress.close();
			return;
		}
		const message = res && (res.message || res.text);
		progress.finish(message || (res && res.ok ? 'Готово.' : 'Ошибка.'), !!(res && res.ok));
		if (res && res.ok)
			progress.onClose = refreshView;
	}

	async function runVpn(action) {
		const progress = ctx.openProgress({
			title: action === 'vpn_on' ? 'Включение VPN' : 'Отключение VPN',
			desc: 'Перезапускаем HomeProxy и применяем настройки.'
		});
		const res = await ctx.request(action);
		if (res && res.authed === false) {
			progress.close();
			return;
		}
		const message = res && (res.message || res.text);
		progress.finish(message || (res && res.ok ? 'Готово.' : 'Ошибка.'), !!(res && res.ok));
		if (res && res.ok)
			progress.onClose = refreshView;
	}

	async function runJob(kind) {
		const isVpn = kind === 'vpn';
		const progress = ctx.openProgress({
			title: isVpn ? 'Обновление серверов' : 'Обновление пакетов',
			desc: isVpn ? 'Обновляются все VPN-подписки и серверы.' : 'Обновляются пакеты OpenWrt. Загрузки идут в RAM, перед установкой проверяется свободное место.'
		});
		const res = await ctx.request(isVpn ? 'updatevpn' : 'updatepackages');
		if (res && res.authed === false) {
			progress.close();
			return;
		}
		if (!res || !res.ok) {
			progress.finish(res && res.message ? res.message : 'Не удалось запустить обновление.', false);
			return;
		}

		const poll = async () => {
			const job = await ctx.request('jobstatus', { kind });
			if (job && job.authed === false)
				return;
			if (!job || !job.ok) {
				setTimeout(poll, 3000);
				return;
			}
			const current = job.state || '';
			progress.setText(jobLabel(current));
			if (job.log)
				progress.showLog(job.log);
			if (current === '' || current === 'running') {
				setTimeout(poll, 1500);
			} else {
				const ok = current === 'done';
				progress.finish(jobLabel(current), ok);
				if (ok)
					progress.onClose = refreshView;
			}
		};
		poll();
	}

	async function runReboot() {
		if (!confirm('Перезагрузить роутер? Интернет и VPN временно отключатся.'))
			return;
		const progress = ctx.openProgress({
			title: 'Перезагрузка роутера',
			desc: 'Роутер перезагружается. Ожидание загрузки…'
		});
		const res = await ctx.request('reboot');
		if (res && res.authed === false) {
			progress.close();
			return;
		}
		if (!res || !res.ok) {
			progress.finish(res && res.message ? res.message : 'Не удалось перезагрузить роутер.', false);
			return;
		}
		progress.setText(res.message || 'Ожидание загрузки…');
		let attempts = 0;
		const timer = setInterval(async () => {
			attempts++;
			const check = await ctx.api('state');
			if (check && check.ok) {
				clearInterval(timer);
				progress.finish('Роутер снова доступен. Войдите в панель заново.', true);
				progress.onClose = () => window.location.reload();
			} else if (attempts >= 40) {
				clearInterval(timer);
				progress.finish('Роутер всё ещё недоступен. Обновите страницу вручную.', false);
			}
		}, 3000);
	}

	async function pingNode(button) {
		const id = button.getAttribute('data-ping-id');
		const out = document.getElementById('ping-' + id);
		if (!out || button.disabled)
			return;
		button.disabled = true;
		out.className = 'ping-result';
		out.textContent = 'проверяем…';
		const res = await ctx.request('ping:' + id);
		if (res && res.authed === false)
			return;
		if (res && res.ok) {
			const latency = parseFloat(res.latency);
			out.className = 'ping-result ok';
			out.textContent = isNaN(latency) ? (res.text || 'ok') : latency.toFixed(1) + ' мс';
		} else {
			out.className = 'ping-result warn';
			out.textContent = (res && res.text) || 'не отвечает';
		}
		button.disabled = false;
	}

	async function checkCurrent() {
		const button = root.querySelector('#checkCurrentBtn');
		const out = root.querySelector('#currentCheckResult');
		if (!button || !out || button.disabled)
			return;
		button.disabled = true;
		out.className = 'ping-result';
		out.textContent = 'проверяем…';
		const res = await ctx.request('checkcurrent');
		if (res && res.authed === false)
			return;
		if (res && res.ok) {
			const latency = parseFloat(res.latency);
			out.className = 'ping-result ok';
			out.textContent = isNaN(latency) ? (res.text || 'ok') : latency.toFixed(1) + ' мс';
		} else {
			out.className = 'ping-result warn';
			out.textContent = (res && res.text) || 'не отвечает';
		}
		button.disabled = false;
	}

	const vpnButton = root.querySelector('#vpnToggleBtn');
	if (vpnButton)
		vpnButton.addEventListener('click', () => runVpn(vpnButton.getAttribute('data-vpn')));

	const checkCurrentButton = root.querySelector('#checkCurrentBtn');
	if (checkCurrentButton)
		checkCurrentButton.addEventListener('click', checkCurrent);

	const addSubBtn = root.querySelector('#addSubBtn');
	const addSubDialog = root.querySelector('#addSubDialog');
	const addSubForm = root.querySelector('#addSubForm');
	if (addSubBtn && addSubDialog) {
		addSubBtn.addEventListener('click', () => {
			const submit = addSubForm && addSubForm.querySelector('button[type="submit"]');
			if (submit)
				submit.disabled = false;
			addSubDialog.showModal();
		});
	}
	const addSubCancel = root.querySelector('#addSubCancel');
	if (addSubCancel && addSubDialog)
		addSubCancel.addEventListener('click', () => addSubDialog.close());
	if (addSubForm && addSubDialog) {
		addSubForm.addEventListener('submit', async (event) => {
			event.preventDefault();
			const button = addSubForm.querySelector('button[type="submit"]');
			const url = addSubForm.url.value.trim();
			if (!url)
				return;
			button.disabled = true;
			addSubDialog.close();
			const progress = ctx.openProgress({ title: 'Добавление подписки', desc: 'Загружаем серверы и метаданные…' });
			const res = await ctx.request('add', { url });
			if (res && res.authed === false) {
				progress.close();
				return;
			}
			progress.finish(res && res.message ? res.message : (res && res.ok ? 'Подписка добавлена.' : 'Не удалось добавить подписку.'), !!(res && res.ok));
			if (res && res.ok)
				progress.onClose = refreshView;
		});
	}

	const checkAllBtn = root.querySelector('#checkAllBtn');
	if (checkAllBtn) {
		checkAllBtn.addEventListener('click', async () => {
			if (checkAllBtn.disabled)
				return;
			checkAllBtn.disabled = true;
			const oldText = checkAllBtn.textContent;
			checkAllBtn.textContent = 'Проверяем…';
			const buttons = Array.from(root.querySelectorAll('.ping-btn'));
			await Promise.all(buttons.map(pingNode));
			checkAllBtn.disabled = false;
			checkAllBtn.textContent = oldText;
		});
	}

	root.addEventListener('click', async (event) => {
		const nav = event.target.closest('[data-nav]');
		if (nav) {
			ctx.navigate(nav.getAttribute('data-nav'));
			return;
		}
		const ping = event.target.closest('[data-ping-id]');
		if (ping) {
			await pingNode(ping);
			return;
		}
		const actionEl = event.target.closest('[data-action]');
		if (!actionEl)
			return;
		const action = actionEl.getAttribute('data-action');

		if (action === 'logout') {
			await ctx.logout();
			return;
		}
		if (action === 'reboot') {
			await runReboot();
			return;
		}
		if (action === 'updatevpn') {
			await runJob('vpn');
			return;
		}
		if (action === 'updatepackages') {
			if (confirm('Обновить пакеты OpenWrt? Это может занять несколько минут.'))
				await runJob('packages');
			return;
		}
		if (action === 'autostart_off' || action === 'autostart_on') {
			await simpleAction(action);
			return;
		}
		if (action.startsWith('select:') || action.startsWith('priority:')) {
			await simpleAction(action);
			return;
		}
		if (action.startsWith('delete:')) {
			await simpleAction(action, 'Удалить подписку?');
			return;
		}
		if (action.startsWith('refresh:')) {
			await longAction('Обновление подписки', 'Обновляем серверы и метаданные…', action);
		}
	});
}
