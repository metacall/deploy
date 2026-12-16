let deployed = process.env['DRY_RUN_TEST_MISSING_DEPLOYMENT'] !== 'true';

globalThis.fetch = (input): Promise<Response> => {
	switch (new URL(String(input)).pathname) {
		case '/validate':
			return Promise.resolve(new Response('true'));
		case '/api/billing/list-subscriptions':
			return Promise.resolve(new Response('["Essential"]'));
		case '/api/billing/list-subscriptions-deploys':
			return Promise.resolve(
				new Response('[{"deploy":"demo","plan":"Premium"}]')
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
