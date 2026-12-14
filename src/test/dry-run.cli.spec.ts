import { doesNotMatch, match } from 'assert';
import { rm } from 'fs/promises';
import { join } from 'path';
import { createTmpDirectory, runWithInput } from './cli';

describe('Unit Test Dry Run', () => {
	it('Should preview a forced deployment without deleting it', async () => {
		const directory = await createTmpDirectory();
		try {
			const output = await runWithInput(
				'dist/index.js',
				[
					'--dev',
					'--dryRun',
					'--force',
					'--projectName=demo',
					`--workdir=${directory}`,
					`--confDir=${directory}`
				],
				[],
				{
					NODE_OPTIONS: `--require "${join(
						__dirname,
						'fixtures',
						'dry-run-fetch.js'
					)}"`
				},
				false
			).promise;

			doesNotMatch(output, /Deployment deletion requested/);
			match(output, /Would deploy directory:/);
		} finally {
			await rm(directory, { recursive: true, force: true });
		}
	});
});
