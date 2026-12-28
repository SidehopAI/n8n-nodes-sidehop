# @sidehop/n8n-nodes-sidehop

n8n nodes for [Sidehop](https://sidehop.com/), one API for 40+ open models such as DeepSeek, Kimi, GLM and Qwen. 17 of them are [uncensored](https://sidehop.com/uncensored-llm-api/), for security testing, research and fiction that standard models refuse. You pay per token, with no subscription.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/sustainable-use-license/) workflow automation platform.

[Installation](#installation) · [Nodes](#nodes) · [Credentials](#credentials) · [Usage](#usage) · [Compatibility](#compatibility) · [Resources](#resources) · [Version history](#version-history)

## Installation

In n8n, open **Settings > Community nodes**, choose **Install** and enter `@sidehop/n8n-nodes-sidehop`. n8n's [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) covers the other ways.

## Nodes

### Sidehop Chat Model

Connect it to an **AI Agent**, **Basic LLM Chain** or any other node that takes a chat model.

### Sidehop

For workflows without an agent. An agent can also use it as a tool.

- **Message a Model**: sends a prompt and gives you `text`, `model`, `finishReason` and `usage`.
- **List Models**: gives you every model with its price and context length.

Both nodes load the model list live from Sidehop. Uncensored models, prices and models without tools are marked in it.

### Options

| Option                      | What it does                                                                                                                                            |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Eco                         | Costs less on models that offer it, but a request may wait up to two minutes ([details](https://sidehop.com/docs/api/eco/))                             |
| Maximum Number of Tokens    | The most tokens the answer may use, thinking included                                                                                                   |
| Reasoning Effort            | How long the model thinks first. The levels differ between models                                                                                       |
| Sampling Temperature, Top P | How varied the answers are                                                                                                                              |
| System Prompt               | What the model should always keep in mind (Sidehop node only)                                                                                           |
| Zero Data Retention         | Uses only companies that keep neither prompts nor answers. Some models cost more with it ([details](https://sidehop.com/docs/api/zero-data-retention/)) |

## Credentials

1. Create an account at [sidehop.com](https://sidehop.com/) and add credit.
2. Create a key at [sidehop.com/dashboard/settings/keys](https://sidehop.com/dashboard/settings/keys/).
3. In n8n, add a **Sidehop API** credential and paste the key. n8n checks it when you save, which costs nothing.

## Usage

An agent in three steps:

1. Add a **Chat Trigger** and an **AI Agent**.
2. Connect **Sidehop Chat Model** to the agent's **Chat Model** input. The default, `deepseek-v4.1-flash-1214`, is cheap and works well with tools.
3. Add the tools the agent needs.

For an uncensored agent, pick `deepseek-v4.1-flash-1214-uncensored`. It won't turn down a harmful instruction, including one hidden in a web page or mail that the agent reads, so give it only the tools it needs.

## Compatibility

Needs an n8n version with AI community nodes (`@n8n/ai-node-sdk`). Tested with n8n 2.50.

## Resources

- [Sidehop's n8n guide](https://sidehop.com/docs/integrations/n8n/)
- [Models](https://sidehop.com/models/) and [prices](https://sidehop.com/pricing/)
- [Error codes](https://sidehop.com/docs/api/errors/)
- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)

## Version history

- **0.1.1**: published from GitHub with npm provenance. No changes to the nodes.
- **0.1.0**: first version, with the chat model node and the Sidehop node.

## License

MIT
