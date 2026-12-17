import { strictEqual } from 'assert';
import { mkdtemp, rm, writeFile } from 'fs/promises';
import { AddressInfo } from 'net';
import { createServer, IncomingMessage, ServerResponse } from 'http';
import { tmpdir } from 'os';
import { join } from 'path';
import { runCLI } from './cli';

const respond = (response: ServerResponse, status: number, body: unknown) => {
	response.writeHead(status, { 'Content-Type': 'application/json' });
	response.end(JSON.stringify(body));
};

describe('Integration CLI (token precedence)', function () {
	this.timeout(30000);

	it('uses the explicit --token instead of an invalid cached token', async () => {
		const authorizations: Array<string | undefined> = [];
		// Synthetic JWT accepted only by the local mock server below.
		const explicitToken = [
			Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString(
				'base64url'
			),
			Buffer.from(
				JSON.stringify({
					exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 365
				})
			).toString('base64url'),
			'test-signature'
		].join('.');
		const server = createServer(
			(request: IncomingMessage, response: ServerResponse) => {
				authorizations.push(request.headers.authorization);

				const authorized =
					request.headers.authorization === `jwt ${explicitToken}`;
				if (request.url === '/validate') {
					return respond(response, 200, authorized);
				}

				if (request.url === '/api/billing/list-subscriptions') {
					return respond(response, authorized ? 200 : 401, [
						'Essential'
					]);
				}

				return respond(response, 404, { message: 'not found' });
			}
		);
		const confDir = await mkdtemp(
			join(tmpdir(), 'deploy-token-precedence-')
		);
		let serverStarted = false;

		try {
			await new Promise<void>((resolve, reject) => {
				server.once('error', reject);
				server.listen(0, '127.0.0.1', () => {
					serverStarted = true;
					server.removeListener('error', reject);
					resolve();
				});
			});
			const address = server.address() as AddressInfo;
			const serverUrl = `http://127.0.0.1:${address.port}`;
			await writeFile(
				join(confDir, 'config.ini'),
				`baseURL=${serverUrl}\ntoken=not-a-valid-jwt\n`,
				'utf8'
			);

			let output: string;
			try {
				output = await runCLI(
					[
						`--confDir=${confDir}`,
						`--token=${explicitToken}`,
						'--listPlans'
					],
					[]
				).promise;
			} catch (err) {
				const message =
					err instanceof Error ? err.message : String(err);
				throw new Error(
					`${message}\nMock observed authorization headers: ${JSON.stringify(
						authorizations
					)}`
				);
			}

			strictEqual(
				output.includes('Essential: 1'),
				true,
				`The explicit token was not accepted. CLI output: ${output}`
			);
			strictEqual(
				authorizations.length > 0,
				true,
				'Expected the mock server to receive at least one request.'
			);
			strictEqual(
				authorizations.every(
					authorization => authorization === `jwt ${explicitToken}`
				),
				true,
				`Expected every request to use the explicit token. Observed: ${JSON.stringify(
					authorizations
				)}`
			);
		} finally {
			try {
				if (serverStarted) {
					await new Promise<void>((resolve, reject) =>
						server.close(err => (err ? reject(err) : resolve()))
					);
				}
			} finally {
				await rm(confDir, { recursive: true, force: true });
			}
		}
	});
});
