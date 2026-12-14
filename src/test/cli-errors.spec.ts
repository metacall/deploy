import { match, strictEqual } from 'assert';
import { spawnSync } from 'child_process';
import { rm, writeFile } from 'fs/promises';
import { join } from 'path';
import { createTmpDirectory } from './cli';

describe('Unit Test CLI Errors', () => {
	it('Should report invalid configuration and exit with a failure status', async () => {
		const directory = await createTmpDirectory();
		try {
			await writeFile(
				join(directory, 'config.ini'),
				'renewTime=invalid\n'
			);

			const result = spawnSync(
				process.execPath,
				['dist/index.js', '--dev', `--confDir=${directory}`],
				{ encoding: 'utf8' }
			);

			strictEqual(result.status, 1);
			match(result.stderr, /renewTime/);
		} finally {
			await rm(directory, { recursive: true, force: true });
		}
	});
});
