import { strictEqual } from 'assert';
import { execFileSync } from 'child_process';
import { basename, join, resolve } from 'path';

describe('Unit Test CLI Arguments', () => {
	for (const workdir of ['.', '..']) {
		it(`Should use the directory name for --workdir=${workdir}`, () => {
			const projectName = execFileSync(
				process.execPath,
				[
					'-p',
					'require(process.argv[1]).default.projectName',
					'--',
					join(__dirname, '../cli/args.js'),
					`--workdir=${workdir}`
				],
				{ encoding: 'utf8' }
			).trim();

			strictEqual(projectName, basename(resolve(workdir)));
		});
	}
});
