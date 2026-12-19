const KEY = 'vlessia_theme';

export function getTheme() {
	try {
		const value = localStorage.getItem(KEY);
		return value === 'light' || value === 'dark' ? value : 'auto';
	} catch (e) {
		return 'auto';
	}
}

export function setTheme(value) {
	const theme = value === 'light' || value === 'dark' ? value : 'auto';
	document.documentElement.dataset.theme = theme;
	try { localStorage.setItem(KEY, theme); } catch (e) {}
	return theme;
}

export function initTheme() {
	setTheme(getTheme());
}
