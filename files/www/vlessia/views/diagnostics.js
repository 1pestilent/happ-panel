import { esc } from '../utils.js?v=1.1.0-17';
import { t, getLang } from '../i18n.js?v=1.1.0-17';

function countryName(code) {
	if (!code)
		return '';
	try {
		const names = new Intl.DisplayNames([getLang() === 'ru' ? 'ru-RU' : 'en-GB'], { type: 'region' });
		return names.of(code) || code;
	} catch (e) {
		return code;
	}
}

export function mount(root, ctx) {
	root.innerHTML = '<div class="view-head">'
		+ '<button class="btn secondary small" type="button" id="backBtn">' + t('← Назад в панель') + '</button>'
		+ '<h2>' + t('Диагностика') + '</h2></div>'
		+ '<div id="diagBody"><p class="sub-empty">' + t('Загрузка…') + '</p></div>';

	root.querySelector('#backBtn').addEventListener('click', () => ctx.navigate(''));

	async function load() {
		const res = await ctx.request('diagnostics');
		if (res && res.authed === false)
			return;
		const body = root.querySelector('#diagBody');
		if (!res || !res.ok) {
			body.innerHTML = '<div class="msg error">' + t('Не удалось загрузить диагностику.') + '</div>';
			return;
		}
		const hp = res.hp || {};
		let errors = '';
		if (res.subscription_errors && res.subscription_errors.length) {
			for (const item of res.subscription_errors)
				errors += '<div class="diag-error"><b>' + esc(item.name) + '</b><div class="note">' + esc(item.error) + '</div></div>';
		} else {
			errors = '<p class="sub-empty">' + t('Ошибок нет.') + '</p>';
		}
		const log = res.apply_log
			? '<pre class="diag-log">' + esc(res.apply_log) + '</pre>'
			: '<p class="sub-empty">' + t('Журнал пуст.') + '</p>';

		body.innerHTML = '<div class="card panel-card diag-card">'
			+ '<div class="section-head panel-head"><h2>' + t('Сервис') + '</h2></div>'
			+ '<div class="diag-row"><span>' + t('VPN') + '</span>'
			+ (hp.running ? '<span class="badge on">' + t('Включён') + '</span>' : '<span class="badge off">' + t('Выключен') + '</span>') + '</div>'
			+ '<div class="diag-row"><span>' + t('Автозапуск VPN') + '</span>'
			+ (hp.enabled ? '<span class="badge on">' + t('Включён') + '</span>' : '<span class="badge off">' + t('Выключен') + '</span>') + '</div>'
			+ '</div>'
			+ '<div class="card panel-card diag-card">'
			+ '<div class="section-head panel-head"><h2>' + t('Проверка выхода') + '</h2>'
			+ '<button class="btn secondary small" type="button" id="checkExitBtn">' + t('Проверить IP') + '</button></div>'
			+ '<div class="diag-exit" id="exitResult"><span class="note">' + t('Внешний IP') + '</span></div>'
			+ '</div>'
			+ '<div class="card panel-card diag-card">'
			+ '<div class="section-head panel-head"><h2>' + t('Ошибки подписок') + '</h2></div>' + errors + '</div>'
			+ '<div class="card panel-card diag-card">'
			+ '<div class="section-head panel-head"><h2>' + t('Журнал применения') + '</h2></div>' + log + '</div>';

		const checkButton = root.querySelector('#checkExitBtn');
		const exitResult = root.querySelector('#exitResult');
		checkButton.addEventListener('click', async () => {
			if (checkButton.disabled)
				return;
			checkButton.disabled = true;
			checkButton.textContent = t('Проверяем…');
			const check = await ctx.request('check_exit');
			if (check && check.authed === false)
				return;
			checkButton.disabled = false;
			checkButton.textContent = t('Проверить IP');
			if (!check || !check.ok) {
				exitResult.innerHTML = '<span class="note">' + t('Не удалось проверить внешний IP.') + '</span>';
				return;
			}
			const country = countryName(check.country);
			exitResult.innerHTML = '<b>' + esc(check.ip) + '</b>'
				+ (country ? '<span class="diag-country">' + esc(country) + (check.country ? ' (' + esc(check.country) + ')' : '') + '</span>' : '');
		});
	}

	load();
}
