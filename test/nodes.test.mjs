import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const { Sidehop } = require('../dist/nodes/Sidehop/Sidehop.node.js');
const { LmChatSidehop } = require('../dist/nodes/LmChatSidehop/LmChatSidehop.node.js');
const { isUncensored, sidehopFields } = require('../dist/nodes/shared/models.js');

const LISTING = {
	data: [
		{
			id: 'venice-uncensored-1.2',
			capabilities: { tool_calls: false },
			pricing: { input: 0.2, output: 0.9 },
		},
		{ id: 'arlen-1', owned_by: 'Abliteration AI', capabilities: { tool_calls: true } },
		{ id: 'clef-2', endpoint: '/v1/decisions' },
	],
};
const ANSWER = {
	model: 'glm-5.4',
	choices: [{ message: { content: 'Hi' }, finish_reason: 'stop' }],
	usage: { total_tokens: 3 },
};

function run(params, { reply = ANSWER, items = 1, continueOnFail = false } = {}) {
	const requests = [];
	const answer = async (request) => {
		requests.push(request);
		if (reply instanceof Error) throw reply;
		return reply;
	};
	const context = {
		getInputData: () => Array.from({ length: items }, () => ({ json: {} })),
		getNodeParameter: (name, _item, fallback) => params[name] ?? fallback,
		getNode: () => ({ name: 'Sidehop', type: 'sidehop' }),
		continueOnFail: () => continueOnFail,
		helpers: {
			httpRequest: answer,
			httpRequestWithAuthentication: (_credential, request) => answer(request),
		},
	};
	return new Sidehop().execute.call(context).then(([output]) => ({ output, requests }));
}

const message = { operation: 'message', model: 'glm-5.4', prompt: 'Hello' };

test('a message sends only what was set', async () => {
	const { output, requests } = await run(message);
	assert.deepEqual(requests[0].body, {
		model: 'glm-5.4',
		messages: [{ role: 'user', content: 'Hello' }],
	});
	assert.deepEqual(output[0].json, {
		text: 'Hi',
		model: 'glm-5.4',
		finishReason: 'stop',
		usage: { total_tokens: 3 },
	});
});

test('options become request fields', async () => {
	const options = {
		systemPrompt: 'Be brief',
		maxTokens: 5,
		temperature: 0,
		topP: 0.5,
		reasoningEffort: 'none',
		zeroDataRetention: true,
		eco: true,
	};
	const { requests } = await run({ ...message, options });
	assert.deepEqual(requests[0].body, {
		model: 'glm-5.4',
		messages: [
			{ role: 'system', content: 'Be brief' },
			{ role: 'user', content: 'Hello' },
		],
		max_tokens: 5,
		temperature: 0,
		top_p: 0.5,
		reasoning_effort: 'none',
		zdr: true,
		service_tier: 'eco',
	});
});

test('options that are switched off are not sent', () => {
	assert.deepEqual(sidehopFields({ eco: false, zeroDataRetention: false }), {});
});

test('each input item gets its own answer', async () => {
	const { output } = await run(message, { items: 3 });
	assert.deepEqual(
		output.map((item) => item.pairedItem.item),
		[0, 1, 2],
	);
});

test('an error stops the node, or is passed on when asked', async () => {
	const reply = new Error('out of credit');
	await assert.rejects(run(message, { reply }));
	const { output } = await run(message, { reply, continueOnFail: true });
	assert.equal(output[0].json.error, 'out of credit');
});

test('List Models needs no model or prompt', async () => {
	const { output } = await run({ operation: 'listModels' }, { reply: LISTING });
	assert.equal(output.length, 3);
});

test('the dropdown leaves out models without chat and marks the uncensored ones', async () => {
	const context = { helpers: { httpRequest: async () => LISTING } };
	const options = await new LmChatSidehop().methods.loadOptions.getModels.call(context);
	assert.deepEqual(options, [
		{ name: 'arlen-1', value: 'arlen-1', description: 'Uncensored' },
		{
			name: 'venice-uncensored-1.2',
			value: 'venice-uncensored-1.2',
			description: 'Uncensored. No tools. $0.2 in, $0.9 out per 1M tokens',
		},
	]);
	assert.equal(isUncensored({ id: 'glm-5.4' }), false);
});
