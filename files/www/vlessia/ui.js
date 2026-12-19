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
	const descEl = document.getElementById('progressDesc');
	const spinner = document.getElementById('progressSpinner');
	const stateEl = document.getElementById('progressState');
	const logEl = document.getElementById('progressLog');
	const closeBtn = document.getElementById('progressCloseBtn');

	titleEl.textContent = title || '';
	descEl.textContent = desc || '';
	stateEl.textContent = 'Запуск…';
	spinner.hidden = false;
	logEl.hidden = true;
	logEl.textContent = '';
	closeBtn.textContent = 'Скрыть';

	const controller = {
		onClose: null,
		setText(text) { stateEl.textContent = text || ''; },
		showLog(text) {
			if (!text) return;
			logEl.hidden = false;
			logEl.textContent = text;
		},
		finish(text, ok) {
			spinner.hidden = true;
			stateEl.textContent = text || (ok ? 'Готово.' : 'Ошибка.');
			closeBtn.textContent = ok ? 'Закрыть и обновить' : 'Закрыть';
		},
		close() { dialog.close(); }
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
	const closeBtn = document.getElementById('progressCloseBtn');
	if (closeBtn)
		closeBtn.addEventListener('click', () => dialog.close());
	dialog.addEventListener('close', () => {
		const progress = activeProgress;
		activeProgress = null;
		if (progress && typeof progress.onClose === 'function')
			progress.onClose();
	});
}

bindProgress();
