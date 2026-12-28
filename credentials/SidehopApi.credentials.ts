import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	Icon,
	INodeProperties,
} from 'n8n-workflow';

export class SidehopApi implements ICredentialType {
	name = 'sidehopApi';

	displayName = 'Sidehop API';

	icon: Icon = { light: 'file:../icons/sidehop.svg', dark: 'file:../icons/sidehop.dark.svg' };

	documentationUrl = 'https://sidehop.com/docs/integrations/n8n/';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			description:
				'Create one at <a href="https://sidehop.com/dashboard/settings/keys/">sidehop.com/dashboard/settings/keys</a>',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: { headers: { Authorization: '=Bearer {{$credentials.apiKey}}' } },
	};

	test: ICredentialTestRequest = {
		// The model list is public, so it can't check a key. Listing batch jobs needs one and is free.
		request: { baseURL: 'https://api.sidehop.com/v1', url: '/batches', qs: { limit: 1 } },
	};
}
