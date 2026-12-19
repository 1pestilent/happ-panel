import { esc } from '../utils.js?v=1.1.0-4';
import { t, modeInfo, resultMessage } from '../i18n.js?v=1.1.0-4';
import { icon, flag } from '../icons.js?v=1.1.0-4';

function targetTitle(target) {
	if (target === 'direct') return t('Напрямую');
	if (target === 'proxy') return t('Через VPN');
	if (target === 'block' || target === 'reject') return t('Заблокировать');
	return t('Маршрут');
}

function kindTitle(kind) {
	return kind === 'ip' ? 'IP/CIDR' : t('Домены');
}

function modeSymbol(id) {
	if (id === 'proxy_banned_ru') return flag('ru');
	if (id === 'bypass_cn') return flag('cn');
	if (id === 'bypass_ir') return flag('ir');
	return icon('globe');
}

export function mount(root, ctx) {
	const state = ctx.state;
	const routes = state.routes || [];
	const mode = state.mode && state.mode.id || '';
	const modes = state.mode && state.mode.modes || [];
	const selective = mode === 'proxy_banned_ru' || mode === 'bypass_cn' || mode === 'bypass_ir';
	const modeTitle = modeInfo(mode, 'title') || (state.mode && state.mode.title) || t('не задан');

	let modeCards = '';
	for (const item of modes) {
		const active = item.id === mode;
		modeCards += '<button class="mode-option' + (active ? ' active' : '') + '" type="button" data-mode="' + esc(item.id) + '" aria-pressed="' + (active ? 'true' : 'false') + '">'
			+ '<span class="mode-option-flag">' + modeSymbol(item.id) + '</span>'
			+ '<span class="mode-option-copy"><span class="mode-option-title">' + esc(modeInfo(item.id, 'title') || item.title) + '</span>'
			+ '<span class="mode-option-note">' + esc(modeInfo(item.id, 'policy') || item.policy || '') + '</span></span>'
			+ '<span class="mode-option-check">' + icon('check') + '</span></button>';
	}

	let rules = '';
	if (!routes.length) {
		rules = '<p class="sub-empty">' + t('Пользовательских правил пока нет.') + '</p>';
	} else {
		rules = '<div class="route-list">';
		for (const rule of routes) {
			const entries = rule.entries || [];
			const preview = entries.slice(0, 3).join(', ') + (entries.length > 3 ? ' …' : '');
			const target = rule.target || 'direct';
			const targetClass = target === 'proxy' ? 'proxy' : (target === 'direct' ? 'direct' : 'block');
			rules += '<div class="route-item"><div class="route-main">'
				+ '<div class="route-title">' + esc(rule.label) + '</div>'
				+ '<div class="route-badges">'
				+ '<span class="chip route-chip target-' + targetClass + '">' + esc(targetTitle(target)) + '</span>'
				+ '<span class="chip route-chip">' + esc(kindTitle(rule.kind)) + '</span>'
				+ '<span class="chip route-chip">' + entries.length + ' ' + t('записей') + '</span>'
				+ '</div>'
				+ (preview ? '<div class="note route-preview">' + esc(preview) + '</div>' : '')
				+ '</div>'
				+ '<button class="icon-btn danger" type="button" data-remove-route="' + esc(rule.id) + '" title="' + esc(t('Удалить')) + '" aria-label="' + esc(t('Удалить')) + '">' + icon('trash') + '</button>'
				+ '</div>';
		}
		rules += '</div>';
	}

	const warning = selective ? '' : '<div class="msg warn">'
		+ t('Пользовательские правила применяются в selective-режимах (Россия / Китай / Иран). Сейчас режим: {mode}.', { mode: modeTitle })
		+ '</div>';

	root.innerHTML = '<div class="view-head">'
		+ '<button class="btn secondary small" type="button" id="backBtn">' + t('← Назад в панель') + '</button>'
		+ '<h2>' + t('Маршрутизация') + '</h2></div>'
		+ '<div class="card routing-country">'
		+ '<div class="section-head"><h2>' + t('Страна') + '</h2></div>'
		+ '<div class="mode-grid" role="group" aria-label="' + t('Страна') + '">' + modeCards + '</div>'
		+ '<button class="btn country-apply" type="button" id="applyCountryBtn" disabled>' + t('Применить') + '</button>'
		+ '</div>'
		+ warning
		+ '<div class="card routing-rules">'
		+ '<div class="section-head"><h2>' + t('Мои правила') + '</h2>'
		+ '<button class="btn" type="button" id="addRuleBtn">' + icon('plus') + '<span>' + t('Добавить правило') + '</span></button></div>'
		+ rules
		+ '<p class="note">' + t('После изменения HomeProxy перезапускается на несколько секунд.') + '</p>'
		+ '</div>'
		+ '<dialog id="routeDialog" class="modal"><div class="modal-body">'
		+ '<h2>' + t('Добавить правило') + '</h2>'
		+ '<form id="routeForm" autocomplete="off">'
		+ '<label>' + t('Название') + '<input type="text" name="label" maxlength="80" placeholder="' + t('Например, Мои сайты') + '"></label>'
		+ '<label>' + t('Тип') + '<select name="kind"><option value="domain">' + t('Домены') + '</option><option value="ip">IP / CIDR</option></select></label>'
		+ '<label>' + t('Направление') + '<select name="target"><option value="direct">' + t('Напрямую (без VPN)') + '</option><option value="proxy">' + t('Через VPN') + '</option><option value="reject">' + t('Заблокировать') + '</option></select></label>'
		+ '<label>' + t('Список') + '<textarea name="entries" rows="6" required placeholder="example.com&#10;another.example&#10;10.0.0.0/8"></textarea></label>'
		+ '<div class="modal-actions"><button class="btn" type="submit">' + t('Добавить') + '</button>'
		+ '<button class="btn secondary" type="button" id="routeCancel">' + t('Отмена') + '</button></div>'
		+ '</form></div></dialog>';

	root.querySelector('#backBtn').addEventListener('click', () => ctx.navigate(''));

	const applyButton = root.querySelector('#applyCountryBtn');
	const options = Array.from(root.querySelectorAll('.mode-option'));
	let selectedMode = mode;

	for (const option of options) {
		option.addEventListener('click', () => {
			selectedMode = option.getAttribute('data-mode');
			for (const item of options) {
				const active = item === option;
				item.classList.toggle('active', active);
				item.setAttribute('aria-pressed', active ? 'true' : 'false');
			}
			applyButton.disabled = selectedMode === mode;
		});
	}

	applyButton.addEventListener('click', async () => {
		if (!selectedMode || selectedMode === mode)
			return;
		applyButton.disabled = true;
		const res = await ctx.request('set_country', { mode: selectedMode });
		if (res && res.authed === false)
			return;
		ctx.toast(resultMessage(res), res && res.ok ? 'ok' : 'error');
		if (res && res.ok)
			await ctx.refresh();
		else
			applyButton.disabled = false;
	});

	const dialog = root.querySelector('#routeDialog');
	const form = root.querySelector('#routeForm');
	const addButton = root.querySelector('#addRuleBtn');
	if (addButton && dialog && form) {
		addButton.addEventListener('click', () => {
			form.reset();
			dialog.showModal();
		});
	}
	const cancelButton = root.querySelector('#routeCancel');
	if (cancelButton && dialog)
		cancelButton.addEventListener('click', () => dialog.close());

	if (form && dialog) {
		form.addEventListener('submit', async (event) => {
			event.preventDefault();
			const button = form.querySelector('button[type="submit"]');
			button.disabled = true;
			const res = await ctx.request('add_routing', {
				label: form.querySelector('[name="label"]').value.trim(),
				kind: form.querySelector('[name="kind"]').value,
				target: form.querySelector('[name="target"]').value,
				entries: form.querySelector('[name="entries"]').value
			});
			if (res && res.authed === false)
				return;
			if (!res || !res.ok) {
				button.disabled = false;
				ctx.toast(resultMessage(res), 'error');
				return;
			}
			ctx.toast(resultMessage(res), 'ok');
			dialog.close();
			await ctx.refresh();
		});
	}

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
