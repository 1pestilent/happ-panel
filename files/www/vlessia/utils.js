export function esc(value) {
	return String(value == null ? '' : value)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

export function parseUserinfo(str) {
	const result = { upload: 0, download: 0, total: 0, expire: 0, used: 0 };
	if (!str)
		return result;
	for (const part of String(str).split(';')) {
		const pos = part.indexOf('=');
		if (pos < 0)
			continue;
		const key = part.slice(0, pos).trim();
		const value = parseInt(part.slice(pos + 1).trim(), 10) || 0;
		if (key === 'upload') result.upload = value;
		else if (key === 'download') result.download = value;
		else if (key === 'total') result.total = value;
		else if (key === 'expire') result.expire = value;
	}
	result.used = result.upload + result.download;
	return result;
}

export function fmtBytes(n) {
	n = Number(n) || 0;
	if (n >= 1000000000) return (n / 1000000000).toFixed(1) + ' ГБ';
	if (n >= 1000000) return (n / 1000000).toFixed(1) + ' МБ';
	if (n >= 1000) return Math.round(n / 1000) + ' КБ';
	return Math.round(n) + ' Б';
}

export function trafficHtml(sub) {
	if (!sub || !sub.userinfo)
		return '';
	const ui = parseUserinfo(sub.userinfo);
	if (ui.total > 0) {
		const pct = ui.used * 100 / ui.total;
		const width = Math.min(100, pct);
		const cls = pct >= 95 ? ' danger' : (pct >= 80 ? ' warn' : '');
		const text = fmtBytes(ui.used) + ' / ' + fmtBytes(ui.total) + ' · ' + Math.round(pct) + '%';
		return '<div class="traffic"><div class="traffic-bar"><span class="traffic-fill' + cls
			+ '" style="width:' + width.toFixed(1) + '%"></span></div>'
			+ '<span class="traffic-text">' + esc(text) + '</span></div>';
	}
	return '<div class="traffic"><div class="traffic-bar unlimited"></div>'
		+ '<span class="traffic-text">' + esc('безлимит · ' + fmtBytes(ui.used)) + '</span></div>';
}

export function statusBadges(sub) {
	let html = '';
	const s = sub && sub.status;
	if (!s)
		html = '<span class="badge warn">не загружена</span>';
	else if (s.cached && s.has_error)
		html = '<span class="badge warn">ошибка обновления</span>';
	else if (s.has_error)
		html = '<span class="badge off">ошибка загрузки</span>';
	else if (!s.cached)
		html = '<span class="badge warn">не загружена</span>';
	if (sub && !sub.enabled)
		html += ' <span class="badge off">выключена</span>';
	return html;
}
