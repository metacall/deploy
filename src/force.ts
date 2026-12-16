import { Deployment } from '@metacall/protocol/deployment';
import { Plans } from '@metacall/protocol/plan';
import {
	API as APIInterface,
	SubscriptionDeploy
} from '@metacall/protocol/protocol';
import args from './cli/args';
import { error, info } from './cli/messages';
import type { Config } from './config';
import { deleteDeploy } from './delete';

const deploymentSuffix = () =>
	args['addrepo']
		? args['addrepo'].split('com/')[1]?.split('/').join('-')
		: args['projectName'].toLowerCase();

export const forcePreviewPlan = async (
	api: APIInterface,
	{ baseURL, token }: Pick<Config, 'baseURL' | 'token'>
): Promise<Plans> => {
	try {
		const suffix = deploymentSuffix();
		if (
			!suffix ||
			!(await api.inspect()).some(dep => dep.suffix === suffix)
		) {
			return error('No existing deployment found to replace.');
		}

		// Protocol 0.1.35 lists available plan names from listSubscriptionsDeploys.
		// Remove this request when the upstream endpoint fix is released.
		const response = await fetch(
			new URL('/api/billing/list-subscriptions-deploys', baseURL),
			{ headers: { Authorization: `jwt ${token as string}` } }
		);
		if (!response.ok) {
			return error(
				`Could not list deployment plans (HTTP ${response.status}).`
			);
		}

		const subscriptions = (await response.json()) as SubscriptionDeploy[];
		const subscription = subscriptions.find(dep => dep.deploy === suffix);
		if (
			!subscription ||
			!Object.values(Plans).includes(subscription.plan)
		) {
			return error('No active plan found for the deployment to replace.');
		}

		return subscription.plan;
	} catch {
		return error('Could not look up the deployment plan.');
	}
};

export const force = async (api: APIInterface): Promise<string> => {
	info('Trying to deploy forcefully!');

	const suffix = deploymentSuffix();

	let res = '';

	try {
		const repoSubscriptionDetails = (
			await api.listSubscriptionsDeploys()
		).filter(dep => dep.deploy === suffix);

		const repo: Deployment[] = (await api.inspect()).filter(
			dep => dep.suffix == suffix
		);

		if (repo) {
			res = await deleteDeploy(
				repo[0].prefix,
				repo[0].suffix,
				repo[0].version,
				api
			);
			args['plan'] = repoSubscriptionDetails[0].plan;
		}
	} catch (e) {
		error(
			'Deployment Aborted because this directory is not being used by any applications.'
		);
	}

	return res;
};

// One improvement can be done is, if with force flag, a person tries to deploy an app, and the app is not present actually there then it should behave as normal deployment procedure
