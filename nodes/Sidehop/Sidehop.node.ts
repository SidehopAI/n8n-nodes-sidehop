import {
	NodeApiError,
	NodeConnectionTypes,
	type IDataObject,
	type IExecuteFunctions,
	type INodeExecutionData,
	type INodeProperties,
	type INodeType,
	type INodeTypeDescription,
	type JsonObject,
} from 'n8n-workflow';

import {
	BASE_URL,
	getModels,
	modelField,
	optionFields,
	sidehopFields,
	type SidehopOptions,
} from '../shared/models';

interface ChatResponse extends IDataObject {
	model: string;
	choices: Array<{ message: { content: string | null }; finish_reason: string }>;
	usage?: IDataObject;
}

const systemPrompt: INodeProperties = {
	displayName: 'System Prompt',
	name: 'systemPrompt',
	type: 'string',
	typeOptions: { rows: 2 },
	default: '',
	description: 'What the model should always keep in mind, such as its role or tone',
};

export class Sidehop implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Sidehop',
		name: 'sidehop',
		icon: { light: 'file:../../icons/sidehop.svg', dark: 'file:../../icons/sidehop.dark.svg' },
		group: ['transform'],
		version: [1],
		subtitle: '={{$parameter["operation"] === "message" ? $parameter["model"] : "list models"}}',
		description: 'Send a prompt to an open or uncensored model on Sidehop',
		defaults: { name: 'Sidehop' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'sidehopApi', required: true }],
		properties: [
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'List Models',
						value: 'listModels',
						description: 'Get every model with its price and context length',
						action: 'List models',
					},
					{
						name: 'Message a Model',
						value: 'message',
						description: 'Send a prompt and get the answer',
						action: 'Message a model',
					},
				],
				default: 'message',
			},
			{ ...modelField, displayOptions: { show: { operation: ['message'] } } },
			{
				displayName: 'Prompt',
				name: 'prompt',
				type: 'string',
				typeOptions: { rows: 4 },
				required: true,
				default: '',
				displayOptions: { show: { operation: ['message'] } },
			},
			{
				...optionFields,
				options: [...(optionFields.options as INodeProperties[]), systemPrompt].sort((a, b) =>
					a.displayName.localeCompare(b.displayName),
				),
				displayOptions: { show: { operation: ['message'] } },
			},
		],
	};

	methods = { loadOptions: { getModels } };

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const results: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				if (this.getNodeParameter('operation', i) === 'listModels') {
					const { data } = (await this.helpers.httpRequest({
						url: `${BASE_URL}/models`,
						json: true,
					})) as { data: IDataObject[] };
					results.push(...data.map((json) => ({ json, pairedItem: { item: i } })));
					continue;
				}

				const options = this.getNodeParameter('options', i, {}) as SidehopOptions & {
					systemPrompt?: string;
				};
				const response = (await this.helpers.httpRequestWithAuthentication.call(
					this,
					'sidehopApi',
					{
						method: 'POST',
						url: `${BASE_URL}/chat/completions`,
						json: true,
						body: {
							model: this.getNodeParameter('model', i) as string,
							messages: [
								...(options.systemPrompt
									? [{ role: 'system', content: options.systemPrompt }]
									: []),
								{ role: 'user', content: this.getNodeParameter('prompt', i) as string },
							],
							...(options.maxTokens !== undefined ? { max_tokens: options.maxTokens } : {}),
							...(options.temperature !== undefined ? { temperature: options.temperature } : {}),
							...(options.topP !== undefined ? { top_p: options.topP } : {}),
							...sidehopFields(options),
						},
					},
				)) as ChatResponse;

				const [choice] = response.choices;
				results.push({
					json: {
						text: choice.message.content ?? '',
						model: response.model,
						finishReason: choice.finish_reason,
						usage: response.usage ?? {},
					},
					pairedItem: { item: i },
				});
			} catch (error) {
				if (this.continueOnFail()) {
					results.push({ json: { error: (error as Error).message }, pairedItem: { item: i } });
					continue;
				}
				throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex: i });
			}
		}

		return [results];
	}
}
