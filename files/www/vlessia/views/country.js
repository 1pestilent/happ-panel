import { esc } from '../utils.js';

export function mount(root, ctx) {
	const state = ctx.state;
	const current = state.mode && state.mode.id || '';
	const modes = state.mode && state.mode.modes || [];
	const currentTitle = state.mode && state.mode.title || '—';

	let options = '';
	let descriptions = '';
	for (const mode of modes) {
		options += '<option value="' + esc(mode.id) + '"' + (mode.id === current ? ' selected' : '') + '>'
			+ esc(mode.title) + ' — ' + esc(mode.policy) + '</option>';
		descriptions += '<div class="mode-row"><b>' + esc(mode.title) + '</b>'
			+ '<div class="note">' + esc(mode.policy) + '. ' + esc(mode.desc) + '</div></div>';
	}

	root.innerHTML = '<div class="view-head">'
		+ '<button class="btn secondary small" type="button" id="backBtn">← Назад в панель</button>'
		+ '<h2>Страна и политика обхода</h2></div>'
		+ '<div class="card">'
		+ '<p class="note">Выбор страны уже задаёт политику: что идёт напрямую, а что через VPN. Для точечных исключений используйте «Маршрутизацию».</p>'
		+ '<p class="note">Сейчас: <b>' + esc(currentTitle) + '</b>'
		+ (current ? ' <span class="note">(' + esc(current) + ')</span>' : '') + '</p>'
		+ '<form id="countryForm">'
		+ '<label>Страна<select name="mode">' + options + '</select></label>'
		+ '<button class="btn" type="submit">Применить</button>'
		+ '</form></div>'
		+ '<div class="card"><h2>Режимы</h2>' + descriptions + '</div>';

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
		ctx.toast(res && res.message ? res.message : (res && res.ok ? 'Режим изменён.' : 'Не удалось изменить режим.'), res && res.ok ? 'ok' : 'error');
		if (res && res.ok)
			await ctx.refresh();
	});
}
