import { t } from './i18n.js?v=1.1.0-17';

function jobLabel(state) {
	if (state === '' || state === 'running') return t('Выполняется…');
	if (state === 'done') return t('Готово.');
	return t('Ошибка.');
}

export async function runVpn(ctx, action) {
	const progress = ctx.openProgress({
		title: action === 'vpn_on' ? t('Включение VPN') : t('Отключение VPN')
	});
	const res = await ctx.request(action);
	if (res && res.authed === false) {
		progress.close();
		return;
	}
	if (!res || !res.ok) {
		ctx.toast(t('Не удалось изменить состояние VPN.'), 'error');
		progress.finish(t('Ошибка.'), false);
		return;
	}
	progress.finish(t('Готово.'), true);
	progress.onClose = () => ctx.refresh();
}

export async function runVpnRestart(ctx) {
	if (!confirm(t('Перезапустить VPN? Подключение прервётся на несколько секунд.')))
		return;
	const progress = ctx.openProgress({ title: t('Перезапуск VPN') });
	const res = await ctx.request('restart_vpn');
	if (res && res.authed === false) {
		progress.close();
		return;
	}
	if (!res || !res.ok) {
		ctx.toast(t('Не удалось перезапустить VPN.'), 'error');
		progress.finish(t('Ошибка.'), false);
		return;
	}
	progress.finish(t('Готово.'), true);
	progress.onClose = () => ctx.refresh();
}

export async function runJob(ctx, kind) {
	const isVpn = kind === 'vpn';
	const progress = ctx.openProgress({
		title: isVpn ? t('Обновление серверов') : t('Обновление пакетов')
	});
	const res = await ctx.request(isVpn ? 'updatevpn' : 'updatepackages');
	if (res && res.authed === false) {
		progress.close();
		return;
	}
	if (!res || !res.ok) {
		ctx.toast(t('Не удалось запустить обновление.'), 'error');
		progress.finish(t('Ошибка.'), false);
		return;
	}

	const poll = async () => {
		const job = await ctx.request('jobstatus', { kind });
		if (job && job.authed === false)
			return;
		if (!job || !job.ok) {
			setTimeout(poll, 3000);
			return;
		}
		const current = job.state || '';
		progress.setText(jobLabel(current));
		if (current === '' || current === 'running') {
			setTimeout(poll, 1500);
		} else {
			const ok = current === 'done';
			if (!ok)
				ctx.toast(t('Обновление завершилось с ошибкой.'), 'error');
			progress.finish(ok ? t('Готово.') : t('Ошибка.'), ok);
			if (ok)
				progress.onClose = () => ctx.refresh();
		}
	};
	poll();
}

export async function runReboot(ctx) {
	if (!confirm(t('Перезагрузить роутер? Интернет и VPN временно отключатся.')))
		return;
	const progress = ctx.openProgress({
		title: t('Перезагрузка роутера')
	});
	const res = await ctx.request('reboot');
	if (res && res.authed === false) {
		progress.close();
		return;
	}
	if (!res || !res.ok) {
		ctx.toast(t('Не удалось перезагрузить роутер.'), 'error');
		progress.finish(t('Ошибка.'), false);
		return;
	}
	progress.setText(t('Ожидание загрузки…'));
	let attempts = 0;
	const timer = setInterval(async () => {
		attempts++;
		const check = await ctx.api('state');
		if (check && check.ok) {
			clearInterval(timer);
			progress.finish(t('Готово.'), true);
			progress.onClose = () => window.location.reload();
		} else if (attempts >= 40) {
			clearInterval(timer);
			ctx.toast(t('Роутер всё ещё недоступен.'), 'error');
			progress.finish(t('Ошибка.'), false);
		}
	}, 3000);
}
