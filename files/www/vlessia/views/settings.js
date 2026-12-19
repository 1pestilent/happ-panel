import { t, resultMessage } from '../i18n.js?v=1.1.0-10';
import { icon } from '../icons.js?v=1.1.0-10';
import { runJob, runReboot } from '../actions.js?v=1.1.0-10';

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const DAY_KEYS = { 1: 'Пн', 2: 'Вт', 3: 'Ср', 4: 'Чт', 5: 'Пт', 6: 'Сб', 0: 'Вс' };

function summary(reboot) {
	if (!reboot.enabled)
		return t('Выключен');
	const days = Array.isArray(reboot.days) && reboot.days.length ? reboot.days : DAY_ORDER;
	const dayText = days.length === 7
		? t('Ежедневно')
		: DAY_ORDER.filter((day) => days.includes(day)).map((day) => t(DAY_KEYS[day])).join(', ');
	return (dayText || '—') + ', ' + (reboot.time || '04:00');
}

export function mount(root, ctx) {
	const state = ctx.state;
	const autostart = !!(state.hp && state.hp.enabled);
	const reboot = (state.settings && state.settings.reboot) || { enabled: false, time: '04:00', days: DAY_ORDER };
	const saved = {
		enabled: !!reboot.enabled,
		time: reboot.time || '04:00',
		days: Array.isArray(reboot.days) && reboot.days.length ? reboot.days : DAY_ORDER
	};

	let dayChips = '';
	for (const day of DAY_ORDER) {
		const active = saved.days.includes(day);
		dayChips += '<button class="day-chip' + (active ? ' active' : '') + '" type="button" data-day="' + day + '" aria-pressed="' + (active ? 'true' : 'false') + '">'
			+ t(DAY_KEYS[day]) + '</button>';
	}

	root.innerHTML = '<div class="view-head">'
		+ '<button class="btn secondary small" type="button" id="backBtn">' + t('← Назад в панель') + '</button>'
		+ '<h2>' + t('Настройки') + '</h2></div>'
		+ '<div class="card settings-card">'
		+ '<div class="setting-row">'
		+ '<div class="setting-copy"><div class="setting-title">' + t('Автозапуск VPN') + '</div></div>'
		+ '<button class="switch' + (autostart ? ' on' : '') + '" type="button" id="autostartSwitch" role="switch" aria-checked="' + (autostart ? 'true' : 'false') + '" aria-label="' + t('Автозапуск VPN') + '"><span class="switch-thumb"></span></button>'
		+ '</div>'
		+ '<div class="setting-row">'
		+ '<div class="setting-copy"><div class="setting-title">' + t('Перезагрузка по расписанию') + '</div>'
		+ '<div class="setting-state">' + summary(saved) + '</div></div>'
		+ '<button class="btn secondary small" type="button" id="editScheduleBtn">' + t('Изменить') + '</button>'
		+ '</div>'
		+ '<div class="setting-row">'
		+ '<div class="setting-copy"><div class="setting-title">' + t('Перезагрузить сейчас') + '</div></div>'
		+ '<button class="btn secondary small" type="button" id="rebootNowBtn">' + t('Перезагрузить') + '</button>'
		+ '</div>'
		+ '<div class="setting-row">'
		+ '<div class="setting-copy"><div class="setting-title">' + t('Пакеты OpenWrt') + '</div></div>'
		+ '<button class="btn secondary small" type="button" id="updatePackagesBtn">' + icon('package') + '<span>' + t('Обновить') + '</span></button>'
		+ '</div></div>'
		+ '<dialog id="scheduleDialog" class="modal"><div class="modal-body">'
		+ '<h2>' + t('Перезагрузка по расписанию') + '</h2>'
		+ '<div class="setting-row">'
		+ '<div class="setting-copy"><div class="setting-title">' + t('Включить') + '</div></div>'
		+ '<button class="switch' + (saved.enabled ? ' on' : '') + '" type="button" id="rebootSwitch" role="switch" aria-checked="' + (saved.enabled ? 'true' : 'false') + '" aria-label="' + t('Перезагрузка по расписанию') + '"><span class="switch-thumb"></span></button>'
		+ '</div>'
		+ '<div class="setting-row">'
		+ '<label class="setting-title" for="rebootTime">' + t('Время') + '</label>'
		+ '<input type="time" id="rebootTime" value="' + saved.time + '">'
		+ '</div>'
		+ '<div class="setting-days">'
		+ '<div class="setting-title">' + t('Дни недели') + '</div>'
		+ '<div class="day-picker" role="group" aria-label="' + t('Дни недели') + '">' + dayChips + '</div>'
		+ '</div>'
		+ '<div class="modal-actions"><button class="btn" type="button" id="saveScheduleBtn">' + t('Сохранить') + '</button>'
		+ '<button class="btn secondary" type="button" id="cancelScheduleBtn">' + t('Отмена') + '</button></div>'
		+ '</div></dialog>';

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

	const dialog = root.querySelector('#scheduleDialog');
	const rebootSwitch = root.querySelector('#rebootSwitch');
	const rebootTime = root.querySelector('#rebootTime');
	const dayChipsEls = Array.from(root.querySelectorAll('.day-chip'));
	let scheduleOn = saved.enabled;
	let selectedDays = new Set(saved.days);

	function syncEditor() {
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
	}

	root.querySelector('#editScheduleBtn').addEventListener('click', () => {
		scheduleOn = saved.enabled;
		selectedDays = new Set(saved.days);
		rebootTime.value = saved.time;
		syncEditor();
		dialog.showModal();
	});

	rebootSwitch.addEventListener('click', () => {
		scheduleOn = !scheduleOn;
		syncEditor();
	});

	for (const chip of dayChipsEls) {
		chip.addEventListener('click', () => {
			const day = Number(chip.getAttribute('data-day'));
			if (selectedDays.has(day))
				selectedDays.delete(day);
			else
				selectedDays.add(day);
			syncEditor();
		});
	}

	root.querySelector('#saveScheduleBtn').addEventListener('click', async (event) => {
		if (scheduleOn && selectedDays.size === 0) {
			ctx.toast(t('Выберите хотя бы один день.'), 'error');
			return;
		}
		const button = event.currentTarget;
		button.disabled = true;
		const res = await ctx.request('set_reboot_schedule', {
			enabled: scheduleOn ? '1' : '0',
			time: rebootTime.value,
			days: DAY_ORDER.filter((day) => selectedDays.has(day)).join(',')
		});
		if (res && res.authed === false)
			return;
		ctx.toast(resultMessage(res), res && res.ok ? 'ok' : 'error');
		if (res && res.ok) {
			dialog.close();
			await ctx.refresh();
		} else {
			button.disabled = false;
		}
	});

	root.querySelector('#cancelScheduleBtn').addEventListener('click', () => dialog.close());
	root.querySelector('#rebootNowBtn').addEventListener('click', () => runReboot(ctx));
	root.querySelector('#updatePackagesBtn').addEventListener('click', () => {
		if (confirm(t('Обновить пакеты OpenWrt? Это может занять несколько минут.')))
			runJob(ctx, 'packages');
	});
}
