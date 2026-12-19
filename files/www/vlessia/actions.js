function jobLabel(state) {
	if (state === '' || state === 'running') return 'Выполняется…';
	if (state === 'done') return 'Готово.';
	if (state === 'error no-space') return 'Отменено: недостаточно свободного места.';
	if (state.startsWith('error apk-update')) return 'Ошибка обновления списка пакетов.';
	if (state.startsWith('error apk-upgrade')) return 'Ошибка установки пакетов.';
	if (state.startsWith('error')) return 'Ошибка.';
	return state;
}

export async function runVpn(ctx, action) {
	const progress = ctx.openProgress({
		title: action === 'vpn_on' ? 'Включение VPN' : 'Отключение VPN',
		desc: 'Перезапускаем HomeProxy и применяем настройки.'
	});
	const res = await ctx.request(action);
	if (res && res.authed === false) {
		progress.close();
		return;
	}
	const message = res && (res.message || res.text);
	progress.finish(message || (res && res.ok ? 'Готово.' : 'Ошибка.'), !!(res && res.ok));
	if (res && res.ok)
		progress.onClose = () => ctx.refresh();
}

export async function runJob(ctx, kind) {
	const isVpn = kind === 'vpn';
	const progress = ctx.openProgress({
		title: isVpn ? 'Обновление серверов' : 'Обновление пакетов',
		desc: isVpn ? 'Обновляются все VPN-подписки и серверы.' : 'Обновляются пакеты OpenWrt. Загрузки идут в RAM, перед установкой проверяется свободное место.'
	});
	const res = await ctx.request(isVpn ? 'updatevpn' : 'updatepackages');
	if (res && res.authed === false) {
		progress.close();
		return;
	}
	if (!res || !res.ok) {
		progress.finish(res && res.message ? res.message : 'Не удалось запустить обновление.', false);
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
		if (job.log)
			progress.showLog(job.log);
		if (current === '' || current === 'running') {
			setTimeout(poll, 1500);
		} else {
			const ok = current === 'done';
			progress.finish(jobLabel(current), ok);
			if (ok)
				progress.onClose = () => ctx.refresh();
		}
	};
	poll();
}

export async function runReboot(ctx) {
	if (!confirm('Перезагрузить роутер? Интернет и VPN временно отключатся.'))
		return;
	const progress = ctx.openProgress({
		title: 'Перезагрузка роутера',
		desc: 'Роутер перезагружается. Ожидание загрузки…'
	});
	const res = await ctx.request('reboot');
	if (res && res.authed === false) {
		progress.close();
		return;
	}
	if (!res || !res.ok) {
		progress.finish(res && res.message ? res.message : 'Не удалось перезагрузить роутер.', false);
		return;
	}
	progress.setText(res.message || 'Ожидание загрузки…');
	let attempts = 0;
	const timer = setInterval(async () => {
		attempts++;
		const check = await ctx.api('state');
		if (check && check.ok) {
			clearInterval(timer);
			progress.finish('Роутер снова доступен. Войдите в панель заново.', true);
			progress.onClose = () => window.location.reload();
		} else if (attempts >= 40) {
			clearInterval(timer);
			progress.finish('Роутер всё ещё недоступен. Обновите страницу вручную.', false);
		}
	}, 3000);
}
