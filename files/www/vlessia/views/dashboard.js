import { esc, trafficHtml, statusBadges } from '../utils.js';
import { runJob, runVpn } from '../actions.js';
import { icon } from '../icons.js';

function modeTitle(state) {
	return state.mode && state.mode.title || '—';
}

function statusCard(state) {
	const running = !!(state.hp && state.hp.running);
	const server = running ? (state.main_label || '—') : 'Подключение выключено';
	return '<div class="status-card"><div class="status-hero ' + (running ? 'on' : 'off') + '">'
		+ '<div class="status-dot"></div>'
		+ '<div class="status-copy"><div class="status-eyebrow">VPN</div>'
		+ '<div class="status-title">' + (running ? 'Включён' : 'Выключен') + '</div>'
		+ '<div class="status-sub">' + esc(server) + '</div></div>'
		+ '<button class="btn status-vpn-btn ' + (running ? 'is-stop' : 'is-start') + '" type="button" id="vpnToggleBtn" data-vpn="' + (running ? 'vpn_off' : 'vpn_on') + '">'
		+ '<svg class="vpn-action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v10"></path><path d="M18.36 6.64a9 9 0 1 1-12.73 0"></path></svg>'
		+ '<span>' + (running ? 'Отключить VPN' : 'Включить VPN') + '</span></button></div>'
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
				+ '<button class="btn secondary" type="button" data-action="refresh:' + esc(sub.id) + '">' + icon('refresh') + '<span>Обновить сервера</span></button>'
				+ '<button class="btn danger-soft" type="button" data-action="delete:' + esc(sub.id) + '">' + icon('trash') + '<span>Удалить</span></button>'
				+ '</div></div>';
		}
	}
	return '<div class="card"><div class="section-head"><h2>Подписки</h2><div class="sub-actions">'
		+ '<button class="btn secondary" type="button" data-action="updatevpn">' + icon('refresh') + '<span>Обновить все сервера</span></button>'
		+ '<button class="btn" type="button" id="addSubBtn">' + icon('plus') + '<span>Добавить подписку</span></button>'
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
			+ '<span class="ping-result" id="ping-' + esc(node.id) + '"></span>'
			+ '<button class="btn secondary ping-btn" type="button" data-ping-id="' + esc(node.id) + '">' + icon('activity') + '<span>Проверка</span></button>'
			+ (node.id === main ? '<span class="chip server-choice">выбран</span>' : '<button class="btn server-choice" type="button" data-action="select:' + esc(node.id) + '">' + icon('check') + '<span>Выбрать</span></button>')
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
		+ '<button class="btn secondary" type="button" id="checkAllBtn">' + icon('activity') + '<span>Проверить все</span></button></div>'
		+ content + '<p class="note">Проверка выполняет реальный HTTP-запрос через узел — как обычный трафик через VPN.</p></div>';
}

function addSubscriptionsDialog() {
	return '<dialog id="addSubDialog" class="modal"><div class="modal-body">'
		+ '<h2>Добавить подписку</h2>'
		+ '<form id="addSubForm" autocomplete="off">'
		+ '<label>Ссылка подписки<input type="text" name="url" required pattern="(happ|https)://.+" inputmode="url" placeholder="Вставьте ссылку подписки" autocapitalize="off" spellcheck="false" autocomplete="off"></label>'
		+ '<div class="modal-actions"><button class="btn" type="submit">Добавить</button>'
		+ '<button class="btn secondary" type="button" id="addSubCancel">Отмена</button></div>'
		+ '</form></div></dialog>';
}

export function mount(root, ctx) {
	const state = ctx.state;
	const headerStatus = document.getElementById('headerStatus');
	if (headerStatus)
		headerStatus.innerHTML = statusCard(state);
	root.innerHTML = subscriptionsCard(state)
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
		if (!res || !res.ok) {
			ctx.toast('Не удалось обновить подписку.', 'error');
			progress.finish('Ошибка.', false);
			return;
		}
		progress.finish('Готово.', true);
		progress.onClose = refreshView;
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

	const vpnButton = headerStatus ? headerStatus.querySelector('#vpnToggleBtn') : null;
	if (vpnButton)
		vpnButton.addEventListener('click', () => runVpn(ctx, vpnButton.getAttribute('data-vpn')));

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
			if (!res || !res.ok) {
				ctx.toast('Не удалось добавить подписку.', 'error');
				progress.finish('Ошибка.', false);
				return;
			}
			progress.finish('Готово.', true);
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
		const ping = event.target.closest('[data-ping-id]');
		if (ping) {
			await pingNode(ping);
			return;
		}
		const actionEl = event.target.closest('[data-action]');
		if (!actionEl)
			return;
		const action = actionEl.getAttribute('data-action');

		if (action === 'updatevpn') {
			await runJob(ctx, 'vpn');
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
