import { t, resultMessage } from '../i18n.js?v=1.1.0-8';
import { icon } from '../icons.js?v=1.1.0-8';
import { runJob, runReboot } from '../actions.js?v=1.1.0-8';

export function mount(root, ctx) {
	const state = ctx.state;
	const autostart = !!(state.hp && state.hp.enabled);
	const reboot = (state.settings && state.settings.reboot) || { enabled: false, time: '04:00' };
	const scheduleEnabled = !!reboot.enabled;
	const time = reboot.time || '04:00';

	root.innerHTML = '<div class="view-head">'
		+ '<button class="btn secondary small" type="button" id="backBtn">' + t('← Назад в панель') + '</button>'
		+ '<h2>' + t('Настройки') + '</h2></div>'
		+ '<div class="card settings-card">'
		+ '<div class="section-head"><h2>VPN</h2></div>'
		+ '<div class="setting-row">'
		+ '<div class="setting-copy"><div class="setting-title">' + t('Автозапуск VPN') + '</div>'
		+ '<div class="setting-state">' + (autostart ? t('Включён') : t('Выключен')) + '</div></div>'
		+ '<button class="switch' + (autostart ? ' on' : '') + '" type="button" id="autostartSwitch" role="switch" aria-checked="' + (autostart ? 'true' : 'false') + '" aria-label="' + t('Автозапуск VPN') + '"><span class="switch-thumb"></span></button>'
		+ '</div></div>'
		+ '<div class="card settings-card">'
		+ '<div class="section-head"><h2>' + t('Роутер') + '</h2></div>'
		+ '<div class="setting-row">'
		+ '<div class="setting-copy"><div class="setting-title">' + t('Перезагрузка по расписанию') + '</div>'
		+ '<div class="setting-state" id="scheduleState">' + (scheduleEnabled ? t('Ежедневно') : t('Выключен')) + '</div></div>'
		+ '<button class="switch' + (scheduleEnabled ? ' on' : '') + '" type="button" id="rebootSwitch" role="switch" aria-checked="' + (scheduleEnabled ? 'true' : 'false') + '" aria-label="' + t('Перезагрузка по расписанию') + '"><span class="switch-thumb"></span></button>'
		+ '</div>'
		+ '<div class="setting-row setting-time">'
		+ '<label class="setting-title" for="rebootTime">' + t('Время') + '</label>'
		+ '<input type="time" id="rebootTime" value="' + time + '">'
		+ '</div>'
		+ '<div class="settings-actions"><button class="btn" type="button" id="saveScheduleBtn">' + t('Сохранить') + '</button></div>'
		+ '<div class="setting-row">'
		+ '<div class="setting-copy"><div class="setting-title">' + t('Перезагрузить сейчас') + '</div></div>'
		+ '<button class="btn secondary" type="button" id="rebootNowBtn">' + t('Перезагрузить') + '</button>'
		+ '</div></div>'
		+ '<div class="card settings-card">'
		+ '<div class="section-head"><h2>' + t('Обновления') + '</h2></div>'
		+ '<button class="btn settings-update-btn" type="button" id="updatePackagesBtn">' + icon('package') + '<span>' + t('Обновить пакеты') + '</span></button>'
		+ '</div>';

	root.querySelector('#backBtn').addEventListener('click', () => ctx.navigate(''));

	const autostartSwitch = root.querySelector('#autostartSwitch');
	autostartSwitch.addEventListener('click', async () => {
		if (autostartSwitch.disabled)
			return;
		autostartSwitch.disabled = true;
		const res = await ctx.request(autostart ? 'autostart_off' : 'autostart_on');
		if (res && res.authed === false)
			return;
		ctx.toast(resultMessage(res), res && res.ok ? 'ok' : 'error');
		if (res && res.ok)
			await ctx.refresh();
		else
			autostartSwitch.disabled = false;
	});

	const rebootSwitch = root.querySelector('#rebootSwitch');
	const rebootTime = root.querySelector('#rebootTime');
	const scheduleState = root.querySelector('#scheduleState');
	let scheduleOn = scheduleEnabled;

	function syncSchedule() {
		rebootSwitch.classList.toggle('on', scheduleOn);
		rebootSwitch.setAttribute('aria-checked', scheduleOn ? 'true' : 'false');
		rebootTime.disabled = !scheduleOn;
		scheduleState.textContent = scheduleOn ? t('Ежедневно') : t('Выключен');
	}
	syncSchedule();

	rebootSwitch.addEventListener('click', () => {
		scheduleOn = !scheduleOn;
		syncSchedule();
	});

	root.querySelector('#saveScheduleBtn').addEventListener('click', async (event) => {
		const button = event.currentTarget;
		button.disabled = true;
		const res = await ctx.request('set_reboot_schedule', {
			enabled: scheduleOn ? '1' : '0',
			time: rebootTime.value
		});
		if (res && res.authed === false)
			return;
		ctx.toast(resultMessage(res), res && res.ok ? 'ok' : 'error');
		if (res && res.ok)
			await ctx.refresh();
		else
			button.disabled = false;
	});

	root.querySelector('#rebootNowBtn').addEventListener('click', () => runReboot(ctx));
	root.querySelector('#updatePackagesBtn').addEventListener('click', () => {
		if (confirm(t('Обновить пакеты OpenWrt? Это может занять несколько минут.')))
			runJob(ctx, 'packages');
	});
}
