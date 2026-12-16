import { doesNotMatch, match, rejects } from 'assert';
import { rm } from 'fs/promises';
import { join } from 'path';
import { createTmpDirectory, runWithInput } from './cli';

const fetchStub = `--require "${join(
	__dirname,
	'fixtures',
	'dry-run-fetch.js'
)}"`;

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
					NODE_OPTIONS: fetchStub
				},
				false
			).promise;

			doesNotMatch(output, /Deployment deletion requested/);
			match(output, /Would deploy directory:/);
		} finally {
			await rm(directory, { recursive: true, force: true });
		}
	});
	it('Should preview a forced cloud deployment on its existing plan', async () => {
		const directory = await createTmpDirectory();
		try {
			const output = await runWithInput(
				'dist/index.js',
				[
					'--dryRun',
					'--force',
					'--projectName=demo',
					`--workdir=${directory}`,
					`--confDir=${directory}`
				],
				[],
				{
					NODE_OPTIONS: fetchStub,
					METACALL_API_KEY: 'offline-test'
				},
				false
			).promise;

			doesNotMatch(output, /Deployment deletion requested/);
			match(output, /Would deploy directory:/);
			match(output, /Plan: Premium/);
		} finally {
			await rm(directory, { recursive: true, force: true });
		}
	});
	it('Should reject a forced cloud preview if only the billing record exists', async () => {
		const directory = await createTmpDirectory();
		try {
			await rejects(
				runWithInput(
					'dist/index.js',
					[
						'--dryRun',
						'--force',
						'--projectName=demo',
						`--workdir=${directory}`,
						`--confDir=${directory}`
					],
					[],
					{
						NODE_OPTIONS: fetchStub,
						METACALL_API_KEY: 'offline-test',
						DRY_RUN_TEST_MISSING_DEPLOYMENT: 'true'
					},
					false
				).promise,
				/No existing deployment found to replace/
			);
		} finally {
			await rm(directory, { recursive: true, force: true });
		}
	});
});
