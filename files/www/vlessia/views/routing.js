import { esc } from '../utils.js?v=1.1.0-3';
import { t, modeInfo, resultMessage } from '../i18n.js?v=1.1.0-3';

function targetTitle(target) {
	if (target === 'direct') return t('Напрямую');
	if (target === 'proxy') return t('Через VPN');
	if (target === 'block') return t('Заблокировать');
	return t('Маршрут');
}

function kindTitle(kind) {
	return kind === 'ip' ? 'IP/CIDR' : t('Домены');
}

export function mount(root, ctx) {
	const state = ctx.state;
	const routes = state.routes || [];
	const mode = state.mode && state.mode.id || '';
	const selective = mode === 'proxy_banned_ru' || mode === 'bypass_cn' || mode === 'bypass_ir';
	const modeTitle = modeInfo(mode, 'title') || (state.mode && state.mode.title) || t('не задан');

	let routeHtml = '';
	if (!routes.length) {
		routeHtml = '<p class="sub-empty">' + t('Пользовательских правил пока нет.') + '</p>';
	} else {
		for (const r of routes) {
			const entries = r.entries || [];
			const preview = entries.slice(0, 3).join(', ') + (entries.length > 3 ? ' …' : '');
			routeHtml += '<div class="route-item"><div class="route-main"><b>' + esc(r.label) + '</b>'
				+ '<div class="note">' + esc(targetTitle(r.target)) + ' · ' + esc(kindTitle(r.kind))
				+ ' · ' + entries.length + ' ' + t('записей') + '</div>'
				+ '<div class="note">' + esc(preview) + '</div></div>'
				+ '<button class="btn danger-soft" type="button" data-remove-route="' + esc(r.id) + '">' + t('Удалить') + '</button></div>';
		}
	}

	root.innerHTML = '<div class="view-head">'
		+ '<button class="btn secondary small" type="button" id="backBtn">' + t('← Назад в панель') + '</button>'
		+ '<h2>' + t('Правила маршрутизации') + '</h2></div>'
		+ (selective ? '' : '<div class="msg warn">' + t('Пользовательские правила применяются в selective-режимах (Россия / Китай / Иран). Сейчас режим: {mode}.', { mode: modeTitle }) + '</div>')
		+ '<div class="card"><h2>' + t('Добавить правило') + '</h2>'
		+ '<p class="note">' + t('Списки работают как пользовательские advanced-правила Re:HomeProxy и имеют приоритет над встроенными списками. Домены матчатся по суффиксу; IP можно указывать без маски.') + '</p>'
		+ '<form id="routeForm" autocomplete="off">'
		+ '<label>' + t('Название') + '<input type="text" name="label" maxlength="80" placeholder="' + t('Например, Мои сайты') + '"></label>'
		+ '<label>' + t('Тип') + '<select name="kind"><option value="domain">' + t('Домены') + '</option><option value="ip">IP / CIDR</option></select></label>'
		+ '<label>' + t('Направление') + '<select name="target"><option value="direct">' + t('Напрямую (без VPN)') + '</option><option value="proxy">' + t('Через VPN') + '</option><option value="reject">' + t('Заблокировать') + '</option></select></label>'
		+ '<label>' + t('Список') + '<textarea name="entries" rows="8" required placeholder="example.com&#10;another.example&#10;10.0.0.0/8"></textarea></label>'
		+ '<button class="btn" type="submit">' + t('Добавить правило') + '</button>'
		+ '</form></div>'
		+ '<div class="card"><h2>' + t('Мои правила') + '</h2>' + routeHtml + '</div>'
		+ '<p class="note">' + t('После изменения HomeProxy перезапускается на несколько секунд.') + '</p>';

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
		ctx.toast(resultMessage(res), res && res.ok ? 'ok' : 'error');
		if (res && res.ok)
			await ctx.refresh();
	});

	root.addEventListener('click', async (event) => {
		const button = event.target.closest('[data-remove-route]');
		if (!button)
			return;
		const id = button.getAttribute('data-remove-route');
		if (!confirm(t('Удалить правило?')))
			return;
		button.disabled = true;
		const res = await ctx.request('remove_routing:' + id);
		if (res && res.authed === false)
			return;
		ctx.toast(resultMessage(res), res && res.ok ? 'ok' : 'error');
		if (res && res.ok)
			await ctx.refresh();
	});
}
