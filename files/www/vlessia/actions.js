function jobLabel(state) {
	if (state === '' || state === 'running') return 'Выполняется…';
	if (state === 'done') return 'Готово.';
	return 'Ошибка.';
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
	if (!res || !res.ok) {
		ctx.toast('Не удалось изменить состояние VPN.', 'error');
		progress.finish('Ошибка.', false);
		return;
	}
	progress.finish('Готово.', true);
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
		ctx.toast('Не удалось запустить обновление.', 'error');
		progress.finish('Ошибка.', false);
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
				ctx.toast('Обновление завершилось с ошибкой.', 'error');
			progress.finish(ok ? 'Готово.' : 'Ошибка.', ok);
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
		ctx.toast('Не удалось перезагрузить роутер.', 'error');
		progress.finish('Ошибка.', false);
		return;
	}
	progress.setText(res.message || 'Ожидание загрузки…');
	let attempts = 0;
	const timer = setInterval(async () => {
		attempts++;
		const check = await ctx.api('state');
		if (check && check.ok) {
			clearInterval(timer);
			progress.finish('Готово.', true);
			progress.onClose = () => window.location.reload();
		} else if (attempts >= 40) {
			clearInterval(timer);
			ctx.toast('Роутер всё ещё недоступен.', 'error');
			progress.finish('Ошибка.', false);
		}
	}, 3000);
}
