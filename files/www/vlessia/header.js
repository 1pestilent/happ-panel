import { esc } from './utils.js?v=1.1.0-17';
import { icon, flag } from './icons.js?v=1.1.0-17';
import { t, getLang, setLang, modeInfo } from './i18n.js?v=1.1.0-17';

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

	const mode = modeInfo(state.mode && state.mode.id, 'title') || (state.mode && state.mode.title) || '—';
	const item = (attrs, iconName, label, extra = '') => '<button class="menu-item" type="button" '
		+ attrs + '>' + icon(iconName) + '<span class="menu-item-label">' + label + '</span>' + extra + '</button>';
	const currentLang = getLang();
	const langSwitch = '<div class="lang-switch" role="group" aria-label="' + esc(t('Язык')) + '">'
		+ '<button class="lang-btn' + (currentLang === 'ru' ? ' active' : '') + '" type="button" data-lang="ru" title="' + esc(t('Русский')) + '" aria-label="' + esc(t('Русский')) + '">'
		+ flag('ru') + '<span class="lang-code">RU</span></button>'
		+ '<button class="lang-btn' + (currentLang === 'en' ? ' active' : '') + '" type="button" data-lang="en" title="' + esc(t('English')) + '" aria-label="' + esc(t('English')) + '">'
		+ flag('en') + '<span class="lang-code">EN</span></button>'
		+ '</div>';

	container.innerHTML = langSwitch + '<details class="more-menu header-menu">'
		+ '<summary class="brand-gear" aria-label="' + esc(t('Настройки')) + '" title="' + esc(t('Настройки')) + '">' + GEAR + '</summary>'
		+ '<div class="more-menu-body">'
		+ '<div class="more-menu-label">' + t('Разделы') + '</div>'
		+ item('data-header-nav="routing"', 'route', t('Маршрутизация'), '<span class="menu-item-value">' + esc(mode) + '</span>')
		+ item('data-header-nav="settings"', 'gear', t('Настройки'))
		+ item('data-header-nav="diagnostics"', 'activity', t('Диагностика'))
		+ '<div class="more-menu-label">' + t('Сессия') + '</div>'
		+ '<button class="menu-item danger" type="button" data-header-action="logout">' + icon('logout')
		+ '<span class="menu-item-label">' + t('Выйти') + '</span></button>'
		+ '</div></details>';

	container.onclick = async (event) => {
		const langButton = event.target.closest('[data-lang]');
		if (langButton) {
			const next = langButton.getAttribute('data-lang');
			if (next !== getLang()) {
				setLang(next);
				ctx.rerender();
			}
			return;
		}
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
	};
}
