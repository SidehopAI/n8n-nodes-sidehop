import type { ILoadOptionsFunctions, INodeProperties, INodePropertyOptions } from 'n8n-workflow';

export const BASE_URL = 'https://api.sidehop.com/v1';

export const DEFAULT_MODEL = 'deepseek-v4.1-flash-1214';

const CHAT_ENDPOINT = '/v1/chat/completions';

export interface ListedModel {
	id: string;
	owned_by?: string;
	endpoint?: string;
	context_length?: number;
	pricing?: { input?: number; output?: number };
	capabilities?: { tool_calls?: boolean };
}

export interface SidehopOptions {
	eco?: boolean;
	maxTokens?: number;
	reasoningEffort?: string;
	temperature?: number;
	topP?: number;
	zeroDataRetention?: boolean;
}

export function isChatModel(model: ListedModel): boolean {
	return (model.endpoint ?? CHAT_ENDPOINT) === CHAT_ENDPOINT;
}

export function isUncensored(model: ListedModel): boolean {
	return /uncensored|abliterat|heretic/i.test(model.id) || model.owned_by === 'Abliteration AI';
}

export function toOption(model: ListedModel): INodePropertyOptions {
	const { input, output } = model.pricing ?? {};
	const facts = [
		isUncensored(model) ? 'Uncensored' : undefined,
		model.capabilities?.tool_calls === false ? 'No tools' : undefined,
		input !== undefined && output !== undefined
			? `$${input} in, $${output} out per 1M tokens`
			: undefined,
	];
	return {
		name: model.id,
		value: model.id,
		description: facts.filter((fact) => fact !== undefined).join('. '),
	};
}

export async function getModels(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
	// The list is public, so no key is sent.
	const { data } = (await this.helpers.httpRequest({ url: `${BASE_URL}/models`, json: true })) as {
		data: ListedModel[];
	};
	return data
		.filter(isChatModel)
		.map(toOption)
		.sort((a, b) => a.name.localeCompare(b.name));
}

/** The fields Sidehop adds to the OpenAI format. */
export function sidehopFields(options: SidehopOptions) {
	return {
		...(options.reasoningEffort ? { reasoning_effort: options.reasoningEffort } : {}),
		...(options.zeroDataRetention ? { zdr: true } : {}),
		...(options.eco ? { service_tier: 'eco' } : {}),
	};
}

export const modelField: INodeProperties = {
	displayName: 'Model Name or ID',
	name: 'model',
	type: 'options',
	typeOptions: { loadOptionsMethod: 'getModels' },
	default: DEFAULT_MODEL,
	description:
		'The model that writes the answer. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
};

export const optionFields: INodeProperties = {
	displayName: 'Options',
	name: 'options',
	type: 'collection',
	placeholder: 'Add Option',
	default: {},
	options: [
		{
			displayName: 'Eco',
			name: 'eco',
			type: 'boolean',
			default: false,
			description:
				'Whether to pay less on models that offer it, in return for a wait of up to two minutes',
		},
		{
			displayName: 'Maximum Number of Tokens',
			name: 'maxTokens',
			type: 'number',
			typeOptions: { minValue: 1 },
			default: 1024,
			description: 'The most tokens the answer may use, thinking included',
		},
		{
			displayName: 'Reasoning Effort',
			name: 'reasoningEffort',
			type: 'options',
			options: [
				{ name: 'High', value: 'high' },
				{ name: 'Low', value: 'low' },
				{ name: 'Max', value: 'max' },
				{ name: 'Medium', value: 'medium' },
				{ name: 'None', value: 'none' },
				{ name: 'Very High', value: 'xhigh' },
			],
			default: 'medium',
			description: 'How long the model thinks first. The levels that work differ between models.',
		},
		{
			displayName: 'Sampling Temperature',
			name: 'temperature',
			type: 'number',
			typeOptions: { minValue: 0, maxValue: 2, numberPrecision: 1 },
			default: 1,
			description: 'Lower is more predictable, higher is more varied',
		},
		{
			displayName: 'Top P',
			name: 'topP',
			type: 'number',
			typeOptions: { minValue: 0, maxValue: 1, numberPrecision: 2 },
			default: 1,
			description: 'Another way to limit variety. Change this or the temperature, not both.',
		},
		{
			displayName: 'Zero Data Retention',
			name: 'zeroDataRetention',
			type: 'boolean',
			default: false,
			description:
				'Whether to use only companies that keep neither prompts nor answers. Some models cost more with it.',
		},
	],
};
