import { t, resultMessage } from '../i18n.js?v=1.1.0-9';
import { icon } from '../icons.js?v=1.1.0-9';
import { runJob, runReboot } from '../actions.js?v=1.1.0-9';

export function mount(root, ctx) {
	const state = ctx.state;
	const autostart = !!(state.hp && state.hp.enabled);
	const reboot = (state.settings && state.settings.reboot) || { enabled: false, time: '04:00' };
	const scheduleEnabled = !!reboot.enabled;
	const time = reboot.time || '04:00';
	const dayOrder = [1, 2, 3, 4, 5, 6, 0];
	const dayKeys = { 1: 'Пн', 2: 'Вт', 3: 'Ср', 4: 'Чт', 5: 'Пт', 6: 'Сб', 0: 'Вс' };
	const initialDays = Array.isArray(reboot.days) && reboot.days.length ? reboot.days : dayOrder;
	const selectedDays = new Set(initialDays);
	let dayChips = '';
	for (const day of dayOrder) {
		const active = selectedDays.has(day);
		dayChips += '<button class="day-chip' + (active ? ' active' : '') + '" type="button" data-day="' + day + '" aria-pressed="' + (active ? 'true' : 'false') + '">'
			+ t(dayKeys[day]) + '</button>';
	}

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
		+ '<div class="setting-row setting-days">'
		+ '<div class="setting-title">' + t('Дни недели') + '</div>'
		+ '<div class="day-picker" role="group" aria-label="' + t('Дни недели') + '">' + dayChips + '</div>'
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
	const dayChipsEls = Array.from(root.querySelectorAll('.day-chip'));
	let scheduleOn = scheduleEnabled;

	function syncSchedule() {
		rebootSwitch.classList.toggle('on', scheduleOn);
		rebootSwitch.setAttribute('aria-checked', scheduleOn ? 'true' : 'false');
		rebootTime.disabled = !scheduleOn;
		for (const chip of dayChipsEls) {
			const day = Number(chip.getAttribute('data-day'));
			const active = selectedDays.has(day);
			chip.classList.toggle('active', active);
			chip.setAttribute('aria-pressed', active ? 'true' : 'false');
			chip.disabled = !scheduleOn;
		}
		if (!scheduleOn)
			scheduleState.textContent = t('Выключен');
		else if (selectedDays.size === 7)
			scheduleState.textContent = t('Ежедневно');
		else
			scheduleState.textContent = selectedDays.size
				? dayOrder.filter((day) => selectedDays.has(day)).map((day) => t(dayKeys[day])).join(', ')
				: '—';
	}
	syncSchedule();

	rebootSwitch.addEventListener('click', () => {
		scheduleOn = !scheduleOn;
		syncSchedule();
	});

	for (const chip of dayChipsEls) {
		chip.addEventListener('click', () => {
			const day = Number(chip.getAttribute('data-day'));
			if (selectedDays.has(day))
				selectedDays.delete(day);
			else
				selectedDays.add(day);
			syncSchedule();
		});
	}

	root.querySelector('#saveScheduleBtn').addEventListener('click', async (event) => {
		const button = event.currentTarget;
		if (scheduleOn && selectedDays.size === 0) {
			ctx.toast(t('Выберите хотя бы один день.'), 'error');
			return;
		}
		button.disabled = true;
		const res = await ctx.request('set_reboot_schedule', {
			enabled: scheduleOn ? '1' : '0',
			time: rebootTime.value,
			days: dayOrder.filter((day) => selectedDays.has(day)).join(',')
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
