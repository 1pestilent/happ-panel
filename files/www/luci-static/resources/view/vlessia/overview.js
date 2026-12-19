'use strict';
'require view';

return view.extend({
	render: function() {
		window.location.replace('/cgi-bin/vlessia-form');
		return E('div', { 'class': 'cbi-map' }, [
			E('h2', {}, 'Vlessia'),
			E('p', {}, 'Открываем панель Vlessia…')
		]);
	}
});
