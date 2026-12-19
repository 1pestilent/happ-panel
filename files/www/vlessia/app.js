import { api } from './api.js?v=1.1.0-17';
import { toast, openProgress } from './ui.js?v=1.1.0-17';
import { renderHeader } from './header.js?v=1.1.0-17';
import { t, getLang } from './i18n.js?v=1.1.0-17';
import { initTheme } from './theme.js?v=1.1.0-17';
import * as dashboard from './views/dashboard.js?v=1.1.0-17';
import * as routing from './views/routing.js?v=1.1.0-17';
import * as settings from './views/settings.js?v=1.1.0-17';
import * as diagnostics from './views/diagnostics.js?v=1.1.0-17';

initTheme();

const appEl = document.getElementById('app');

let state = null;

const routes = {
	'': { title: 'панель управления VPN', view: dashboard },
	'routing': { title: 'маршрутизация', view: routing },
	'settings': { title: 'настройки', view: settings },
	'diagnostics': { title: 'диагностика', view: diagnostics }
};

function setSubtitle(text) {
	document.title = 'Vlessia';
}

function currentRoute() {
	let key = location.hash.replace(/^#\/?/, '');
	if (key === 'country')
		key = 'routing';
	if (!routes[key])
		key = '';
	return key;
}

function showLogin(message = '') {
	state = null;
	const header = document.getElementById('headerActions');
	if (header)
		header.innerHTML = '';
	const status = document.getElementById('headerStatus');
	if (status)
		status.innerHTML = '';
	setSubtitle(t('вход'));
	const error = message
		? '<div class="msg error">' + message + '</div>'
		: '';
	appEl.innerHTML = '<div class="card login-card">'
		+ '<h2>' + t('Вход в панель') + '</h2>'
		+ error
		+ '<form id="loginForm" autocomplete="off">'
		+ '<label>' + t('Пароль пользователя root')
		+ '<input type="password" name="password" required autofocus autocomplete="current-password"></label>'
		+ '<button class="btn" type="submit">' + t('Войти') + '</button>'
		+ '</form></div>';

	const form = document.getElementById('loginForm');
	form.addEventListener('submit', async (event) => {
		event.preventDefault();
		const button = form.querySelector('button[type="submit"]');
		const password = form.password.value;
		button.disabled = true;
		button.textContent = t('Вход…');
		const res = await api('login', { username: 'root', password });
		if (!res.ok) {
			button.disabled = false;
			button.textContent = t('Войти');
			toast(getLang() === 'ru' && res.message ? res.message : t('Неверный пароль.'), 'error');
			return;
		}
		await refresh();
	});
}

async function loadState() {
	const res = await api('state');
	if (res && res.authed === false) {
		showLogin();
		return false;
	}
	if (!res || !res.ok) {
		showLogin(res && res.message ? res.message : t('Не удалось загрузить состояние панели.'));
		return false;
	}
	state = res;
	return true;
}

async function refresh() {
	if (await loadState()) {
		renderHeader(ctx);
		renderRoute();
	}
}

const ctx = {
	get state() { return state; },
	api,
	async request(action, data) {
		const res = await api(action, data);
		if (res && res.authed === false)
			showLogin(t('Сессия истекла. Войдите снова.'));
		return res;
	},
	refresh,
	rerender,
	async logout() {
		await api('logout');
		showLogin();
	},
	navigate(path) {
		const target = '#/' + (path || '');
		if (location.hash === target)
			renderRoute();
		else
			location.hash = target;
	},
	toast,
	openProgress
};

function renderRoute() {
	if (!state)
		return;
	const key = currentRoute();
	const route = routes[key];
	setSubtitle(t(route.title));
	appEl.innerHTML = '';
	const headerStatus = document.getElementById('headerStatus');
	if (headerStatus)
		headerStatus.innerHTML = '';
	const viewRoot = document.createElement('div');
	viewRoot.id = 'view';
	appEl.appendChild(viewRoot);
	route.view.mount(viewRoot, ctx);
}

function rerender() {
	if (!state)
		return;
	renderHeader(ctx);
	renderRoute();
}

window.addEventListener('hashchange', () => {
	if (state)
		renderRoute();
});

(async function init() {
	if (await loadState()) {
		renderHeader(ctx);
		renderRoute();
	}
})();
