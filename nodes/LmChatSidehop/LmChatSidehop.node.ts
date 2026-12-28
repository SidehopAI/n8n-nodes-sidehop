import { supplyModel } from '@n8n/ai-node-sdk';
import {
	NodeConnectionTypes,
	type INodeType,
	type INodeTypeDescription,
	type ISupplyDataFunctions,
	type SupplyData,
} from 'n8n-workflow';

import {
	BASE_URL,
	getModels,
	modelField,
	optionFields,
	sidehopFields,
	type SidehopOptions,
} from '../shared/models';

export class LmChatSidehop implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Sidehop Chat Model',
		name: 'lmChatSidehop',
		icon: { light: 'file:../../icons/sidehop.svg', dark: 'file:../../icons/sidehop.dark.svg' },
		group: ['transform'],
		version: [1],
		subtitle: '={{$parameter["model"]}}',
		description: 'Open and uncensored chat models from Sidehop, for agents and chains',
		defaults: { name: 'Sidehop Chat Model' },
		codex: {
			categories: ['AI'],
			subcategories: {
				AI: ['Language Models', 'Root Nodes'],
				'Language Models': ['Chat Models (Recommended)'],
			},
			resources: {
				primaryDocumentation: [{ url: 'https://sidehop.com/docs/integrations/n8n/' }],
			},
		},
		inputs: [],
		outputs: [NodeConnectionTypes.AiLanguageModel],
		outputNames: ['Model'],
		credentials: [{ name: 'sidehopApi', required: true }],
		properties: [modelField, optionFields],
	};

	methods = { loadOptions: { getModels } };

	async supplyData(this: ISupplyDataFunctions, itemIndex: number): Promise<SupplyData> {
		const credentials = await this.getCredentials<{ apiKey: string }>('sidehopApi');
		const model = this.getNodeParameter('model', itemIndex) as string;
		const options = this.getNodeParameter('options', itemIndex, {}) as SidehopOptions;

		return supplyModel(this, {
			type: 'openai',
			baseUrl: BASE_URL,
			apiKey: credentials.apiKey,
			model,
			maxTokens: options.maxTokens,
			temperature: options.temperature,
			topP: options.topP,
			additionalParams: sidehopFields(options),
		});
	}
}
