import { t } from './i18n.js?v=1.1.0-15';

let toastTimer = null;
let activeProgress = null;

export function toast(message, type = 'ok') {
	const el = document.getElementById('toast');
	if (!el)
		return;
	el.textContent = message || '';
	el.className = 'toast ' + type;
	el.hidden = false;
	if (toastTimer)
		clearTimeout(toastTimer);
	toastTimer = setTimeout(() => { el.hidden = true; }, 4500);
}

export function openProgress({ title, desc }) {
	const dialog = document.getElementById('progressDialog');
	if (!dialog)
		return { setText() {}, showLog() {}, finish() {}, close() {} };

	const titleEl = document.getElementById('progressTitle');
	const spinner = document.getElementById('progressSpinner');
	const stateEl = document.getElementById('progressState');

	titleEl.textContent = title || '';
	stateEl.textContent = t('Выполняется…');
	spinner.hidden = false;
	let closeTimer = null;

	const controller = {
		onClose: null,
		setText(text) { stateEl.textContent = text || ''; },
		showLog() {},
		finish(text, ok) {
			spinner.hidden = true;
			stateEl.textContent = text || (ok ? t('Готово.') : t('Ошибка.'));
			if (closeTimer)
				clearTimeout(closeTimer);
			closeTimer = setTimeout(() => {
				if (dialog.open)
					dialog.close();
			}, 500);
		},
		close() {
			if (closeTimer)
				clearTimeout(closeTimer);
			if (dialog.open)
				dialog.close();
		}
	};

	activeProgress = controller;
	if (!dialog.open)
		dialog.showModal();
	return controller;
}

function bindProgress() {
	const dialog = document.getElementById('progressDialog');
	if (!dialog)
		return;
	dialog.addEventListener('close', () => {
		const progress = activeProgress;
		activeProgress = null;
		if (progress && typeof progress.onClose === 'function')
			progress.onClose();
	});
}

bindProgress();
