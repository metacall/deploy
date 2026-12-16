import { strictEqual } from 'assert';
import { execFileSync } from 'child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync } from 'fs';
import { tmpdir } from 'os';
import { basename, join, resolve } from 'path';

const projectNameFor = (workdir: string, cwd = process.cwd()) =>
	execFileSync(
		process.execPath,
		[
			'-p',
			'require(process.argv[1]).default.projectName',
			'--',
			join(__dirname, '../cli/args.js'),
			`--workdir=${workdir}`
		],
		{ cwd, encoding: 'utf8' }
	).trim();

describe('Unit Test CLI Arguments', () => {
	for (const workdir of ['.', '..']) {
		it(`Should use the directory name for --workdir=${workdir}`, () => {
			strictEqual(projectNameFor(workdir), basename(resolve(workdir)));
		});
	}

	it('Should follow a symlink before looking up its parent directory', function () {
		if (process.platform === 'win32') this.skip();

		const root = mkdtempSync(join(tmpdir(), 'deploy-args-'));
		try {
			const cwd = join(root, 'workspace');
			const target = join(root, 'physical-parent', 'project');
			mkdirSync(cwd);
			mkdirSync(target, { recursive: true });
			symlinkSync(target, join(cwd, 'alias'), 'dir');

			strictEqual(projectNameFor('alias', cwd), 'alias');
			strictEqual(projectNameFor('alias/..', cwd), 'physical-parent');
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});
});
