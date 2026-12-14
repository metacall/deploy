let deployed = true;

globalThis.fetch = (input): Promise<Response> => {
	switch (new URL(String(input)).pathname) {
		case '/validate':
			return Promise.resolve(new Response('true'));
		case '/api/billing/list-subscriptions':
			return Promise.resolve(
				new Response('[{"deploy":"demo","plan":"Essential"}]')
			);
		case '/api/inspect':
			return Promise.resolve(
				new Response(
					deployed
						? '[{"prefix":"account","suffix":"demo","version":"v1"}]'
						: '[]'
				)
			);
		case '/api/deploy/delete':
			deployed = false;
			console.log('Deployment deletion requested');
			return Promise.resolve(
				new Response(JSON.stringify('Deploy Delete Succeed'))
			);
		default:
			return Promise.reject(
				new Error(`Unexpected request: ${String(input)}`)
			);
	}
};
