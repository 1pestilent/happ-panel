import { esc } from '../utils.js?v=1.1.0-3';
import { t, modeInfo, resultMessage } from '../i18n.js?v=1.1.0-3';
import { icon, flag } from '../icons.js?v=1.1.0-3';

export function mount(root, ctx) {
	const state = ctx.state;
	const current = state.mode && state.mode.id || '';
	const modes = state.mode && state.mode.modes || [];

	let cards = '';
	for (const mode of modes) {
		const title = modeInfo(mode.id, 'title') || mode.title;
		const policy = modeInfo(mode.id, 'policy') || mode.policy || '';
		const symbol = mode.id === 'bypass_cn' ? flag('cn')
			: (mode.id === 'bypass_ir' ? flag('ir')
				: (mode.id === 'proxy_banned_ru' ? flag('ru') : icon('globe')));
		const active = mode.id === current;
		cards += '<button class="mode-option' + (active ? ' active' : '') + '" type="button" data-mode="' + esc(mode.id) + '" aria-pressed="' + (active ? 'true' : 'false') + '">'
			+ '<span class="mode-option-flag">' + symbol + '</span>'
			+ '<span class="mode-option-copy"><span class="mode-option-title">' + esc(title) + '</span>'
			+ '<span class="mode-option-note">' + esc(policy) + '</span></span>'
			+ '<span class="mode-option-check">' + icon('check') + '</span></button>';
	}

	root.innerHTML = '<div class="view-head">'
		+ '<button class="btn secondary small" type="button" id="backBtn">' + t('← Назад в панель') + '</button>'
		+ '<h2>' + t('Страна') + '</h2></div>'
		+ '<div class="card country-card">'
		+ '<div class="mode-grid" role="group" aria-label="' + t('Страна') + '">' + cards + '</div>'
		+ '<button class="btn country-apply" type="button" id="applyCountryBtn" disabled>' + t('Применить') + '</button>'
		+ '</div>';

	root.querySelector('#backBtn').addEventListener('click', () => ctx.navigate(''));

	const applyButton = root.querySelector('#applyCountryBtn');
	const options = Array.from(root.querySelectorAll('.mode-option'));
	let selected = current;

	for (const option of options) {
		option.addEventListener('click', () => {
			selected = option.getAttribute('data-mode');
			for (const item of options) {
				const active = item === option;
				item.classList.toggle('active', active);
				item.setAttribute('aria-pressed', active ? 'true' : 'false');
			}
			applyButton.disabled = selected === current;
		});
	}

	applyButton.addEventListener('click', async () => {
		if (!selected || selected === current)
			return;
		applyButton.disabled = true;
		const res = await ctx.request('set_country', { mode: selected });
		if (res && res.authed === false)
			return;
		ctx.toast(resultMessage(res), res && res.ok ? 'ok' : 'error');
		if (res && res.ok)
			await ctx.refresh();
		else
			applyButton.disabled = false;
	});
}
