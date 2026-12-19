import { esc } from '../utils.js';
import { t, modeInfo, resultMessage } from '../i18n.js';

export function mount(root, ctx) {
	const state = ctx.state;
	const current = state.mode && state.mode.id || '';
	const modes = state.mode && state.mode.modes || [];
	const currentTitle = modeInfo(current, 'title') || (state.mode && state.mode.title) || '—';

	let options = '';
	let descriptions = '';
	for (const mode of modes) {
		const title = modeInfo(mode.id, 'title') || mode.title;
		const policy = modeInfo(mode.id, 'policy') || mode.policy;
		const desc = modeInfo(mode.id, 'desc') || mode.desc;
		options += '<option value="' + esc(mode.id) + '"' + (mode.id === current ? ' selected' : '') + '>'
			+ esc(title) + ' — ' + esc(policy) + '</option>';
		descriptions += '<div class="mode-row"><b>' + esc(title) + '</b>'
			+ '<div class="note">' + esc(policy) + '. ' + esc(desc) + '</div></div>';
	}

	root.innerHTML = '<div class="view-head">'
		+ '<button class="btn secondary small" type="button" id="backBtn">' + t('← Назад в панель') + '</button>'
		+ '<h2>' + t('Страна и политика обхода') + '</h2></div>'
		+ '<div class="card">'
		+ '<p class="note">' + t('Выбор страны уже задаёт политику: что идёт напрямую, а что через VPN. Для точечных исключений используйте «Маршрутизацию».') + '</p>'
		+ '<p class="note">' + t('Сейчас:') + ' <b>' + esc(currentTitle) + '</b>'
		+ (current ? ' <span class="note">(' + esc(current) + ')</span>' : '') + '</p>'
		+ '<form id="countryForm">'
		+ '<label>' + t('Страна') + '<select name="mode">' + options + '</select></label>'
		+ '<button class="btn" type="submit">' + t('Применить') + '</button>'
		+ '</form></div>'
		+ '<div class="card"><h2>' + t('Режимы') + '</h2>' + descriptions + '</div>';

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
