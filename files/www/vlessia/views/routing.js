import { esc } from '../utils.js';

function targetTitle(target) {
	if (target === 'direct') return 'Напрямую';
	if (target === 'proxy') return 'Через VPN';
	if (target === 'block') return 'Заблокировать';
	return 'Маршрут';
}

function kindTitle(kind) {
	return kind === 'ip' ? 'IP/CIDR' : 'Домены';
}

export function mount(root, ctx) {
	const state = ctx.state;
	const routes = state.routes || [];
	const mode = state.mode && state.mode.id || '';
	const selective = mode === 'proxy_banned_ru' || mode === 'bypass_cn' || mode === 'bypass_ir';

	let routeHtml = '';
	if (!routes.length) {
		routeHtml = '<p class="sub-empty">Пользовательских правил пока нет.</p>';
	} else {
		for (const r of routes) {
			const entries = r.entries || [];
			const preview = entries.slice(0, 3).join(', ') + (entries.length > 3 ? ' …' : '');
			routeHtml += '<div class="route-item"><div class="route-main"><b>' + esc(r.label) + '</b>'
				+ '<div class="note">' + esc(targetTitle(r.target)) + ' · ' + esc(kindTitle(r.kind))
				+ ' · ' + entries.length + ' записей</div>'
				+ '<div class="note">' + esc(preview) + '</div></div>'
				+ '<button class="btn secondary" type="button" data-remove-route="' + esc(r.id) + '">Удалить</button></div>';
		}
	}

	root.innerHTML = '<div class="view-head">'
		+ '<button class="btn secondary small" type="button" id="backBtn">← Назад в панель</button>'
		+ '<h2>Правила маршрутизации</h2></div>'
		+ (selective ? '' : '<div class="msg warn">Пользовательские правила применяются в selective-режимах (Россия / Китай / Иран). Сейчас режим: ' + esc(state.mode && state.mode.title || 'не задан') + '.</div>')
		+ '<div class="card"><h2>Добавить правило</h2>'
		+ '<p class="note">Списки работают как пользовательские advanced-правила Re:HomeProxy и имеют приоритет над встроенными списками. Домены матчатся по суффиксу; IP можно указывать без маски.</p>'
		+ '<form id="routeForm" autocomplete="off">'
		+ '<label>Название<input type="text" name="label" maxlength="80" placeholder="Например, Мои сайты"></label>'
		+ '<label>Тип<select name="kind"><option value="domain">Домены</option><option value="ip">IP / CIDR</option></select></label>'
		+ '<label>Направление<select name="target"><option value="direct">Напрямую (без VPN)</option><option value="proxy">Через VPN</option><option value="reject">Заблокировать</option></select></label>'
		+ '<label>Список<textarea name="entries" rows="8" required placeholder="example.com&#10;another.example&#10;10.0.0.0/8"></textarea></label>'
		+ '<button class="btn" type="submit">Добавить правило</button>'
		+ '</form></div>'
		+ '<div class="card"><h2>Мои правила</h2>' + routeHtml + '</div>'
		+ '<p class="note">После изменения HomeProxy перезапускается на несколько секунд.</p>';

	root.querySelector('#backBtn').addEventListener('click', () => ctx.navigate(''));

	const form = root.querySelector('#routeForm');
	form.addEventListener('submit', async (event) => {
		event.preventDefault();
		const button = form.querySelector('button[type="submit"]');
		button.disabled = true;
		const res = await ctx.request('add_routing', {
			label: form.label.value.trim(),
			kind: form.kind.value,
			target: form.querySelector('[name="target"]').value,
			entries: form.entries.value
		});
		button.disabled = false;
		if (res && res.authed === false)
			return;
		ctx.toast(res && res.message ? res.message : (res && res.ok ? 'Правило добавлено.' : 'Не удалось добавить правило.'), res && res.ok ? 'ok' : 'error');
		if (res && res.ok)
			await ctx.refresh();
	});

	root.addEventListener('click', async (event) => {
		const button = event.target.closest('[data-remove-route]');
		if (!button)
			return;
		const id = button.getAttribute('data-remove-route');
		if (!confirm('Удалить правило?'))
			return;
		button.disabled = true;
		const res = await ctx.request('remove_routing:' + id);
		if (res && res.authed === false)
			return;
		ctx.toast(res && res.message ? res.message : (res && res.ok ? 'Правило удалено.' : 'Не удалось удалить правило.'), res && res.ok ? 'ok' : 'error');
		if (res && res.ok)
			await ctx.refresh();
	});
}
