import { t, resultMessage } from '../i18n.js?v=1.1.0-17';
import { icon } from '../icons.js?v=1.1.0-17';
import { runJob, runReboot, runVpnRestart } from '../actions.js?v=1.1.0-17';
import { getTheme, setTheme } from '../theme.js?v=1.1.0-17';

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const DAY_KEYS = { 1: 'Пн', 2: 'Вт', 3: 'Ср', 4: 'Чт', 5: 'Пт', 6: 'Сб', 0: 'Вс' };

function summary(schedule) {
	if (!schedule.enabled)
		return t('Выключен');
	const days = Array.isArray(schedule.days) && schedule.days.length ? schedule.days : DAY_ORDER;
	const dayText = days.length === 7
		? t('Ежедневно')
		: DAY_ORDER.filter((day) => days.includes(day)).map((day) => t(DAY_KEYS[day])).join(', ');
	return (dayText || '—') + ', ' + (schedule.time || '04:00');
}

function dayChipsHtml(days) {
	let html = '';
	for (const day of DAY_ORDER) {
		const active = days.includes(day);
		html += '<button class="day-chip' + (active ? ' active' : '') + '" type="button" data-day="' + day + '" aria-pressed="' + (active ? 'true' : 'false') + '">'
			+ t(DAY_KEYS[day]) + '</button>';
	}
	return html;
}

export function mount(root, ctx) {
	const state = ctx.state;
	const autostart = !!(state.hp && state.hp.enabled);
	const reboot = (state.settings && state.settings.reboot) || { enabled: false, time: '04:00', days: DAY_ORDER };
	const subs = (state.settings && state.settings.subscriptions) || { enabled: false, time: '03:30', days: DAY_ORDER };
	const traffic = (state.settings && state.settings.traffic) || { enabled: true, interval: 30 };
	const savedReboot = {
		enabled: !!reboot.enabled,
		time: reboot.time || '04:00',
		days: Array.isArray(reboot.days) && reboot.days.length ? reboot.days : DAY_ORDER
	};
	const savedSubs = {
		enabled: !!subs.enabled,
		time: subs.time || '03:30',
		days: Array.isArray(subs.days) && subs.days.length ? subs.days : DAY_ORDER
	};
	const savedTraffic = {
		enabled: !!traffic.enabled,
		interval: Number(traffic.interval) || 30
	};
	const theme = getTheme();
	const intervals = [15, 30, 60, 120];
	if (!intervals.includes(savedTraffic.interval))
		intervals.push(savedTraffic.interval);
	intervals.sort((a, b) => a - b);

	let trafficOptions = '';
	for (const value of intervals) {
		trafficOptions += '<option value="' + value + '"' + (value === savedTraffic.interval ? ' selected' : '') + '>'
			+ t('каждые {n} мин', { n: value }) + '</option>';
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
		+ '<div class="setting-copy"><div class="setting-title">' + t('Перезапустить VPN') + '</div></div>'
		+ '<button class="btn secondary small" type="button" id="restartVpnBtn">' + t('Перезапустить') + '</button>'
		+ '</div>'
		+ '<div class="setting-row">'
		+ '<div class="setting-copy"><div class="setting-title">' + t('Перезагрузка по расписанию') + '</div>'
		+ '<div class="setting-state">' + summary(savedReboot) + '</div></div>'
		+ '<button class="btn secondary small" type="button" id="editScheduleBtn">' + t('Изменить') + '</button>'
		+ '</div>'
		+ '<div class="setting-row">'
		+ '<div class="setting-copy"><div class="setting-title">' + t('Обновление подписок') + '</div>'
		+ '<div class="setting-state">' + summary(savedSubs) + '</div></div>'
		+ '<button class="btn secondary small" type="button" id="editUpdateBtn">' + t('Изменить') + '</button>'
		+ '</div>'
		+ '<div class="setting-row">'
		+ '<div class="setting-copy"><div class="setting-title">' + t('Перезагрузить сейчас') + '</div></div>'
		+ '<button class="btn secondary small" type="button" id="rebootNowBtn">' + t('Перезагрузить') + '</button>'
		+ '</div>'
		+ '<div class="setting-row">'
		+ '<div class="setting-copy"><div class="setting-title">' + t('Пакеты OpenWrt') + '</div></div>'
		+ '<button class="btn secondary small" type="button" id="updatePackagesBtn">' + icon('package') + '<span>' + t('Обновить') + '</span></button>'
		+ '</div>'
		+ '<div class="setting-row">'
		+ '<label class="setting-title" for="themeSelect">' + t('Тема') + '</label>'
		+ '<select class="settings-select" id="themeSelect">'
		+ '<option value="auto"' + (theme === 'auto' ? ' selected' : '') + '>' + t('Авто') + '</option>'
		+ '<option value="light"' + (theme === 'light' ? ' selected' : '') + '>' + t('Светлая') + '</option>'
		+ '<option value="dark"' + (theme === 'dark' ? ' selected' : '') + '>' + t('Тёмная') + '</option>'
		+ '</select></div></div>'
		+ '<dialog id="scheduleDialog" class="modal"><div class="modal-body">'
		+ '<h2>' + t('Перезагрузка по расписанию') + '</h2>'
		+ '<div class="setting-row">'
		+ '<div class="setting-copy"><div class="setting-title">' + t('Включить') + '</div></div>'
		+ '<button class="switch' + (savedReboot.enabled ? ' on' : '') + '" type="button" id="rebootSwitch" role="switch" aria-checked="' + (savedReboot.enabled ? 'true' : 'false') + '" aria-label="' + t('Перезагрузка по расписанию') + '"><span class="switch-thumb"></span></button>'
		+ '</div>'
		+ '<div class="setting-row">'
		+ '<label class="setting-title" for="rebootTime">' + t('Время') + '</label>'
		+ '<input type="time" id="rebootTime" value="' + savedReboot.time + '">'
		+ '</div>'
		+ '<div class="setting-days">'
		+ '<div class="setting-title">' + t('Дни недели') + '</div>'
		+ '<div class="day-picker" role="group" aria-label="' + t('Дни недели') + '">' + dayChipsHtml(savedReboot.days) + '</div>'
		+ '</div>'
		+ '<div class="modal-actions"><button class="btn" type="button" id="saveScheduleBtn">' + t('Сохранить') + '</button>'
		+ '<button class="btn secondary" type="button" id="cancelScheduleBtn">' + t('Отмена') + '</button></div>'
		+ '</div></dialog>'
		+ '<dialog id="updateDialog" class="modal"><div class="modal-body">'
		+ '<h2>' + t('Расписание обновлений') + '</h2>'
		+ '<div class="setting-row">'
		+ '<div class="setting-copy"><div class="setting-title">' + t('Подписки') + '</div></div>'
		+ '<button class="switch' + (savedSubs.enabled ? ' on' : '') + '" type="button" id="subsSwitch" role="switch" aria-checked="' + (savedSubs.enabled ? 'true' : 'false') + '" aria-label="' + t('Подписки') + '"><span class="switch-thumb"></span></button>'
		+ '</div>'
		+ '<div class="setting-row">'
		+ '<label class="setting-title" for="subsTime">' + t('Время') + '</label>'
		+ '<input type="time" id="subsTime" value="' + savedSubs.time + '">'
		+ '</div>'
		+ '<div class="setting-days">'
		+ '<div class="setting-title">' + t('Дни недели') + '</div>'
		+ '<div class="day-picker" id="subsDays" role="group" aria-label="' + t('Дни недели') + '">' + dayChipsHtml(savedSubs.days) + '</div>'
		+ '</div>'
		+ '<div class="setting-row">'
		+ '<div class="setting-copy"><div class="setting-title">' + t('Трафик') + '</div></div>'
		+ '<button class="switch' + (savedTraffic.enabled ? ' on' : '') + '" type="button" id="trafficSwitch" role="switch" aria-checked="' + (savedTraffic.enabled ? 'true' : 'false') + '" aria-label="' + t('Трафик') + '"><span class="switch-thumb"></span></button>'
		+ '</div>'
		+ '<div class="setting-row">'
		+ '<label class="setting-title" for="trafficInterval">' + t('Интервал') + '</label>'
		+ '<select class="settings-select" id="trafficInterval">' + trafficOptions + '</select>'
		+ '</div>'
		+ '<div class="modal-actions"><button class="btn" type="button" id="saveUpdateBtn">' + t('Сохранить') + '</button>'
		+ '<button class="btn secondary" type="button" id="cancelUpdateBtn">' + t('Отмена') + '</button></div>'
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
		if (!res || !res.ok) {
			ctx.toast(resultMessage(res), 'error');
			autostartSwitch.disabled = false;
			return;
		}
		await ctx.refresh();
	});

	root.querySelector('#restartVpnBtn').addEventListener('click', () => runVpnRestart(ctx));

	const scheduleDialog = root.querySelector('#scheduleDialog');
	const rebootSwitch = root.querySelector('#rebootSwitch');
	const rebootTime = root.querySelector('#rebootTime');
	const rebootDayChips = Array.from(scheduleDialog.querySelectorAll('.day-chip'));
	let rebootOn = savedReboot.enabled;
	let rebootDays = new Set(savedReboot.days);

	function syncRebootEditor() {
		rebootSwitch.classList.toggle('on', rebootOn);
		rebootSwitch.setAttribute('aria-checked', rebootOn ? 'true' : 'false');
		rebootTime.disabled = !rebootOn;
		for (const chip of rebootDayChips) {
			const day = Number(chip.getAttribute('data-day'));
			const active = rebootDays.has(day);
			chip.classList.toggle('active', active);
			chip.setAttribute('aria-pressed', active ? 'true' : 'false');
			chip.disabled = !rebootOn;
		}
	}

	root.querySelector('#editScheduleBtn').addEventListener('click', () => {
		rebootOn = savedReboot.enabled;
		rebootDays = new Set(savedReboot.days);
		rebootTime.value = savedReboot.time;
		syncRebootEditor();
		scheduleDialog.showModal();
	});

	rebootSwitch.addEventListener('click', () => {
		rebootOn = !rebootOn;
		syncRebootEditor();
	});

	for (const chip of rebootDayChips) {
		chip.addEventListener('click', () => {
			const day = Number(chip.getAttribute('data-day'));
			if (rebootDays.has(day))
				rebootDays.delete(day);
			else
				rebootDays.add(day);
			syncRebootEditor();
		});
	}

	root.querySelector('#saveScheduleBtn').addEventListener('click', async (event) => {
		if (rebootOn && rebootDays.size === 0) {
			ctx.toast(t('Выберите хотя бы один день.'), 'error');
			return;
		}
		const button = event.currentTarget;
		button.disabled = true;
		const res = await ctx.request('set_reboot_schedule', {
			enabled: rebootOn ? '1' : '0',
			time: rebootTime.value,
			days: DAY_ORDER.filter((day) => rebootDays.has(day)).join(',')
		});
		if (res && res.authed === false)
			return;
		ctx.toast(resultMessage(res), res && res.ok ? 'ok' : 'error');
		if (res && res.ok) {
			scheduleDialog.close();
			await ctx.refresh();
		} else {
			button.disabled = false;
		}
	});

	root.querySelector('#cancelScheduleBtn').addEventListener('click', () => scheduleDialog.close());

	const updateDialog = root.querySelector('#updateDialog');
	const subsSwitch = root.querySelector('#subsSwitch');
	const subsTime = root.querySelector('#subsTime');
	const subsDayChips = Array.from(root.querySelector('#subsDays').querySelectorAll('.day-chip'));
	const trafficSwitch = root.querySelector('#trafficSwitch');
	const trafficInterval = root.querySelector('#trafficInterval');
	let subsOn = savedSubs.enabled;
	let subsDays = new Set(savedSubs.days);
	let trafficOn = savedTraffic.enabled;

	function syncUpdateEditor() {
		subsSwitch.classList.toggle('on', subsOn);
		subsSwitch.setAttribute('aria-checked', subsOn ? 'true' : 'false');
		subsTime.disabled = !subsOn;
		for (const chip of subsDayChips) {
			const day = Number(chip.getAttribute('data-day'));
			const active = subsDays.has(day);
			chip.classList.toggle('active', active);
			chip.setAttribute('aria-pressed', active ? 'true' : 'false');
			chip.disabled = !subsOn;
		}
		trafficSwitch.classList.toggle('on', trafficOn);
		trafficSwitch.setAttribute('aria-checked', trafficOn ? 'true' : 'false');
		trafficInterval.disabled = !trafficOn;
	}

	root.querySelector('#editUpdateBtn').addEventListener('click', () => {
		subsOn = savedSubs.enabled;
		subsDays = new Set(savedSubs.days);
		trafficOn = savedTraffic.enabled;
		subsTime.value = savedSubs.time;
		trafficInterval.value = String(savedTraffic.interval);
		syncUpdateEditor();
		updateDialog.showModal();
	});

	subsSwitch.addEventListener('click', () => {
		subsOn = !subsOn;
		syncUpdateEditor();
	});

	for (const chip of subsDayChips) {
		chip.addEventListener('click', () => {
			const day = Number(chip.getAttribute('data-day'));
			if (subsDays.has(day))
				subsDays.delete(day);
			else
				subsDays.add(day);
			syncUpdateEditor();
		});
	}

	trafficSwitch.addEventListener('click', () => {
		trafficOn = !trafficOn;
		syncUpdateEditor();
	});

	root.querySelector('#saveUpdateBtn').addEventListener('click', async (event) => {
		if (subsOn && subsDays.size === 0) {
			ctx.toast(t('Выберите хотя бы один день.'), 'error');
			return;
		}
		const button = event.currentTarget;
		button.disabled = true;
		const res = await ctx.request('set_update_schedule', {
			subs_enabled: subsOn ? '1' : '0',
			subs_time: subsTime.value,
			subs_days: DAY_ORDER.filter((day) => subsDays.has(day)).join(','),
			traffic_enabled: trafficOn ? '1' : '0',
			traffic_interval: trafficInterval.value
		});
		if (res && res.authed === false)
			return;
		ctx.toast(resultMessage(res), res && res.ok ? 'ok' : 'error');
		if (res && res.ok) {
			updateDialog.close();
			await ctx.refresh();
		} else {
			button.disabled = false;
		}
	});

	root.querySelector('#cancelUpdateBtn').addEventListener('click', () => updateDialog.close());
	root.querySelector('#rebootNowBtn').addEventListener('click', () => runReboot(ctx));
	root.querySelector('#updatePackagesBtn').addEventListener('click', () => {
		if (confirm(t('Обновить пакеты OpenWrt? Это может занять несколько минут.')))
			runJob(ctx, 'packages');
	});
	root.querySelector('#themeSelect').addEventListener('change', (event) => setTheme(event.target.value));
}
