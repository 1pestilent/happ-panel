import { t } from './i18n.js?v=1.1.0-16';

const API_URL = '/cgi-bin/vlessia-form';

export async function api(action, data = {}) {
	const body = new URLSearchParams();
	body.set('action', action);
	body.set('format', 'json');
	for (const [key, value] of Object.entries(data || {}))
		body.set(key, value == null ? '' : String(value));

	let response;
	try {
		response = await fetch(API_URL, {
			method: 'POST',
			credentials: 'same-origin',
			cache: 'no-store',
			headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
			body
		});
	} catch (error) {
		return { ok: false, network: true, message: t('Нет связи с роутером.') };
	}

	const text = await response.text();
	try {
		return JSON.parse(text);
	} catch (error) {
		return { ok: false, message: t('Некорректный ответ сервера.') };
	}
}
