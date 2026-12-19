import { esc } from './utils.js';
import { runJob, runReboot } from './actions.js';
import { icon } from './icons.js';

const GEAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
	+ '<circle cx="12" cy="12" r="3"></circle>'
	+ '<path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15 4.6a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1Z"></path>'
	+ '</svg>';

export function renderHeader(ctx) {
	const container = document.getElementById('headerActions');
	if (!container)
		return;
	const state = ctx.state;
	if (!state) {
		container.innerHTML = '';
		container.onclick = null;
		return;
	}

	const running = !!(state.hp && state.hp.running);
	const enabled = !!(state.hp && state.hp.enabled);
	const mode = state.mode && state.mode.title || '—';
	const item = (attrs, iconName, label, extra = '') => '<button class="menu-item" type="button" '
		+ attrs + '>' + icon(iconName) + '<span class="menu-item-label">' + label + '</span>' + extra + '</button>';

	container.innerHTML = '<details class="more-menu header-menu">'
		+ '<summary class="brand-gear" aria-label="Настройки" title="Настройки">' + GEAR + '</summary>'
		+ '<div class="more-menu-body">'
		+ '<div class="more-menu-label">Настройки</div>'
		+ item('data-header-nav="country"', 'globe', 'Страна', '<span class="menu-item-value">' + esc(mode) + '</span>')
		+ item('data-header-nav="routing"', 'route', 'Маршрутизация')
		+ '<div class="more-menu-label">Система</div>'
		+ item('data-header-action="' + (enabled ? 'autostart_off' : 'autostart_on') + '"', 'power',
			enabled ? 'Отключить автозапуск' : 'Включить автозапуск')
		+ item('data-header-action="reboot"', 'refresh', 'Перезагрузить')
		+ (running ? item('data-header-action="checkcurrent"', 'play', 'Проверить YouTube')
			+ '<span class="ping-result" id="headerCurrentCheck"></span>' : '')
		+ '<div class="more-menu-label">Обновления</div>'
		+ item('data-header-action="updatepackages"', 'package', 'Обновить пакеты')
		+ '<div class="more-menu-label">Сессия</div>'
		+ '<button class="menu-item danger" type="button" data-header-action="logout">' + icon('logout')
		+ '<span class="menu-item-label">Выйти</span></button>'
		+ '</div></details>';

	container.onclick = async (event) => {
		const nav = event.target.closest('[data-header-nav]');
		if (nav) {
			const menu = container.querySelector('details');
			if (menu)
				menu.open = false;
			ctx.navigate(nav.getAttribute('data-header-nav'));
			return;
		}
		const button = event.target.closest('[data-header-action]');
		if (!button)
			return;
		const action = button.getAttribute('data-header-action');

		if (action === 'logout') {
			await ctx.logout();
			return;
		}
		if (action === 'reboot') {
			await runReboot(ctx);
			return;
		}
		if (action === 'updatepackages') {
			if (confirm('Обновить пакеты OpenWrt? Это может занять несколько минут.'))
				await runJob(ctx, 'packages');
			return;
		}
		if (action === 'checkcurrent') {
			const out = document.getElementById('headerCurrentCheck');
			if (!out || button.disabled)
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
			return;
		}
		if (action === 'autostart_off' || action === 'autostart_on') {
			const res = await ctx.request(action);
			if (res && res.authed === false)
				return;
			ctx.toast(res && res.message ? res.message : (res && res.ok ? 'Готово.' : 'Ошибка.'), res && res.ok ? 'ok' : 'error');
			if (res && res.ok)
				await ctx.refresh();
		}
	};
}
