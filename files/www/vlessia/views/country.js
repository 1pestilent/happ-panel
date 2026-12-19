import { esc } from '../utils.js';
import { t, modeInfo, resultMessage } from '../i18n.js';

export function mount(root, ctx) {
	const state = ctx.state;
	const current = state.mode && state.mode.id || '';
	const modes = state.mode && state.mode.modes || [];

	let options = '';
	for (const mode of modes) {
		const title = modeInfo(mode.id, 'title') || mode.title;
		options += '<option value="' + esc(mode.id) + '"' + (mode.id === current ? ' selected' : '') + '>'
			+ esc(title) + '</option>';
	}

	root.innerHTML = '<div class="view-head">'
		+ '<button class="btn secondary small" type="button" id="backBtn">' + t('← Назад в панель') + '</button>'
		+ '<h2>' + t('Страна') + '</h2></div>'
		+ '<div class="card country-card">'
		+ '<form id="countryForm">'
		+ '<select name="mode" aria-label="' + t('Страна') + '">' + options + '</select>'
		+ '<button class="btn" type="submit">' + t('Применить') + '</button>'
		+ '</form></div>';

	root.querySelector('#backBtn').addEventListener('click', () => ctx.navigate(''));

	const form = root.querySelector('#countryForm');
	form.addEventListener('submit', async (event) => {
		event.preventDefault();
		const button = form.querySelector('button[type="submit"]');
		const mode = form.mode.value;
		button.disabled = true;
		const res = await ctx.request('set_country', { mode });
		button.disabled = false;
		if (res && res.authed === false)
			return;
		ctx.toast(resultMessage(res), res && res.ok ? 'ok' : 'error');
		if (res && res.ok)
			await ctx.refresh();
	});
}
