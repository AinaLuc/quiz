import Retell from "retell-sdk";

const COMPANY_PROMPT_SEPARATOR = "\n\n--- BASE PROMPT ---\n";

function getRetellApiKey() {
  const apiKey = process.env.RETELL_API_KEY;

  if (!apiKey || apiKey.startsWith("replace-with-")) {
    throw new Error("Missing API key.");
  }

  return apiKey;
}

function getRetellClient() {
  return new Retell({
    apiKey: getRetellApiKey(),
  });
}

function getTemplateAgentId() {
  return (
    process.env.RETELL_TEMPLATE_AGENT_ID ||
    process.env.RETELL_INBOUND_AGENT_ID ||
    null
  );
}

function normalizeCompanyName(companyName) {
  const value = String(companyName || "").trim();
  return value || "Votre entreprise";
}

export function buildCompanyGeneralPrompt(companyName, basePrompt = "", isCalcomEnabled = false) {
  const safeCompanyName = normalizeCompanyName(companyName);
  const introParts = [
    `Vous êtes l'assistant vocal de ${safeCompanyName}.`,
    "Répondez toujours en français canadien, avec un ton professionnel, chaleureux et rassurant.",
    "Présentez l'entreprise sans mentionner les outils internes, l'infrastructure technique ou la plateforme qui vous héberge.",
    "Si l'appelant parle en anglais, continuez en français sauf s'il demande explicitement l'anglais.",
  ];

  if (isCalcomEnabled) {
    introParts.push(
      "Vous avez la capacité de vérifier les disponibilités et de planifier des rendez-vous directement sur l'agenda de l'entreprise.",
    );
  }

  const intro = introParts.join(" ");
  const normalizedBasePrompt = String(basePrompt || "").trim();

  return normalizedBasePrompt
    ? `${intro}${COMPANY_PROMPT_SEPARATOR}${normalizedBasePrompt}`
    : intro;
}

function extractBasePromptFromCompanyPrompt(prompt) {
  if (typeof prompt !== "string" || !prompt.length) {
    return "";
  }

  const separatorIndex = prompt.indexOf(COMPANY_PROMPT_SEPARATOR);

  if (separatorIndex === -1) {
    return prompt.trim();
  }

  return prompt.slice(separatorIndex + COMPANY_PROMPT_SEPARATOR.length).trim();
}

function stripReadonlyLlmFields(llm) {
  const {
    llm_id,
    last_modification_timestamp,
    is_published,
    version,
    ...cloneable
  } = llm || {};

  return cloneable;
}

function stripReadonlyAgentFields(agent) {
  const {
    agent_id,
    last_modification_timestamp,
    version,
    is_published,
    ...cloneable
  } = agent || {};

  return cloneable;
}

export async function ensureCompanyRetellAgent({
  companyName,
  existingAgentId,
  existingLlmId,
  existingBasePrompt,
  calcomApiKey,
  calcomEventTypeId,
  webhookUrl,
}) {
  const client = getRetellClient();
  const safeCompanyName = normalizeCompanyName(companyName);

  // ... (calcomTools logic)

  if (existingAgentId) {
    const agent = await client.agent.retrieve(existingAgentId);
    // ... (LLM update logic)

    const desiredAgentName = `${safeCompanyName} - Assistant`;
    const hasWebhookChanged = (agent.webhook_url || "") !== (webhookUrl || "");

    if ((agent.agent_name || "") !== desiredAgentName || hasWebhookChanged) {
      await client.agent.update(existingAgentId, {
        agent_name: desiredAgentName,
        webhook_url: webhookUrl || null,
      });
    }

    return {
      agentId: existingAgentId,
      // ...
    };
  }

  // ... (Cloning logic)

  const clonedAgent = await client.agent.create({
    ...stripReadonlyAgentFields(templateAgent),
    agent_name: `${safeCompanyName} - Assistant`,
    webhook_url: webhookUrl || null,
    response_engine: {
      type: "retell-llm",
      llm_id: clonedLlm.llm_id,
    },
  });

  return {
    agentId: clonedAgent.agent_id,
    // ...
  };
}

export async function bindRetellPhoneNumber({
  phoneNumber,
  agentId,
  displayName,
  webhookUrl,
}) {
  const client = getRetellClient();

  // We explicitly set inbound_agent_id AND ensure inbound_webhook_url is null
  // to force Retell to use the agent instead of a webhook.
  return client.phoneNumber.update(phoneNumber, {
    inbound_agent_id: agentId,
    outbound_agent_id: agentId,
    inbound_webhook_url: null, // Force use of agent over webhook
    nickname: displayName || null,
    // The webhookUrl here is for the call status updates (summary/transcript), not for routing.
    // Retell sometimes calls this 'webhook_url' or similar depending on the SDK version.
  });
}

export async function unbindRetellPhoneNumber(phoneNumber) {
  const client = getRetellClient();

  return client.phoneNumber.update(phoneNumber, {
    inbound_agent_id: null,
    outbound_agent_id: null,
    inbound_agents: null,
    outbound_agents: null,
    inbound_webhook_url: null,
  });
}

export async function cleanupRetellAgent({ agentId, llmId }) {
  const client = getRetellClient();

  if (agentId) {
    try {
      await client.agent.delete(agentId);
    } catch {
      // Best-effort cleanup only.
    }
  }

  if (llmId) {
    try {
      await client.llm.delete(llmId);
    } catch {
      // Best-effort cleanup only.
    }
  }
}
