import { runAgent, parseArtifact } from "../agents/runner";
import { loadIdentity, buildIdentityPrefix, appendLearning } from "../identity";
import {
  BRAND_POSITIONING_PROMPT, CHANNEL_STRATEGY_PROMPT, CAMPAIGN_PLAN_PROMPT,
  SALES_FUNNEL_PROMPT, CUSTOMER_SUCCESS_PROMPT,
  CMO_VALIDATOR_PROMPT, CMO_LEARNING_PROMPT,
} from "../agents/cmo/prompts";
import type {
  CMOSession, CMOStage, ValidationReport,
  BrandPositioning, ChannelStrategy, CampaignPlan, SalesFunnel, CustomerSuccessPlaybook, Env,
} from "../types";

export function newCMOSession(brief: string): CMOSession {
  return {
    session_id: crypto.randomUUID(), agent: "cmo",
    brief, stage: "idle",
    created_at: Date.now(), updated_at: Date.now(),
  };
}

export async function advanceCMO(opts: {
  state: CMOSession; apiKey: string; env: Env;
  onToken: (t: string) => void; onStageChange: (s: CMOStage) => void;
}): Promise<CMOSession> {
  const { state, apiKey, env, onToken, onStageChange } = opts;
  const identity = await loadIdentity("cmo", env);
  const prefix = buildIdentityPrefix(identity);

  const agent = (system: string, user: string) =>
    runAgent({ apiKey, systemPrompt: prefix + system, userMessage: user, onToken });

  const validate = async (gate: string, stageLabel: string, artifact: unknown, ctx: string = "") => {
    const raw = await agent(CMO_VALIDATOR_PROMPT,
      `Gate: ${gate}\nStage: ${stageLabel}\n\nArtifact:\n${JSON.stringify(artifact, null, 2)}${ctx}`);
    return parseArtifact<ValidationReport>(raw);
  };

  async function runPositioning(): Promise<CMOSession> {
    onStageChange("positioning_running"); state.stage = "positioning_running";
    const raw = await agent(BRAND_POSITIONING_PROMPT, `Company/product brief:\n\n${state.brief}`);
    state.positioning = parseArtifact<BrandPositioning>(raw);
    return validatePositioning();
  }

  async function validatePositioning(): Promise<CMOSession> {
    onStageChange("positioning_validating"); state.stage = "positioning_validating";
    state.positioning_validation = await validate("Positioning→Channels gate", "Brand Positioning", state.positioning);
    const v = state.positioning_validation.verdict;
    if (v === "approved" || v === "approved_with_warnings") return runChannels();
    if (v === "rejected_revise_at_current_level") return runPositioning();
    state.stage = "blocked"; onStageChange("blocked"); return state;
  }

  async function runChannels(): Promise<CMOSession> {
    onStageChange("channels_running"); state.stage = "channels_running";
    const raw = await agent(CHANNEL_STRATEGY_PROMPT,
      `Brief:\n${state.brief}\n\nBrand Positioning:\n${JSON.stringify(state.positioning, null, 2)}`);
    state.channel_strategy = parseArtifact<ChannelStrategy>(raw);
    return validateChannels();
  }

  async function validateChannels(): Promise<CMOSession> {
    onStageChange("channels_validating"); state.stage = "channels_validating";
    state.channel_validation = await validate("Channels→Campaigns gate", "Channel Strategy", state.channel_strategy,
      `\n\nPositioning context:\n${JSON.stringify(state.positioning, null, 2)}`);
    const v = state.channel_validation.verdict;
    if (v === "approved" || v === "approved_with_warnings") return runCampaigns();
    if (v === "rejected_revise_at_current_level") return runChannels();
    if (v === "rejected_escalate_to_prior_level") return runPositioning();
    state.stage = "blocked"; onStageChange("blocked"); return state;
  }

  async function runCampaigns(): Promise<CMOSession> {
    onStageChange("campaigns_running"); state.stage = "campaigns_running";
    const raw = await agent(CAMPAIGN_PLAN_PROMPT,
      `Brief:\n${state.brief}\n\nPositioning:\n${JSON.stringify(state.positioning, null, 2)}\n\nChannels:\n${JSON.stringify(state.channel_strategy, null, 2)}`);
    state.campaign_plan = parseArtifact<CampaignPlan>(raw);
    return validateCampaigns();
  }

  async function validateCampaigns(): Promise<CMOSession> {
    onStageChange("campaigns_validating"); state.stage = "campaigns_validating";
    state.campaign_validation = await validate("Campaigns→Funnel gate", "Campaign Plan", state.campaign_plan);
    const v = state.campaign_validation.verdict;
    if (v === "approved" || v === "approved_with_warnings") return runFunnel();
    if (v === "rejected_revise_at_current_level") return runCampaigns();
    if (v === "rejected_escalate_to_prior_level") return runChannels();
    state.stage = "blocked"; onStageChange("blocked"); return state;
  }

  async function runFunnel(): Promise<CMOSession> {
    onStageChange("funnel_running"); state.stage = "funnel_running";
    const raw = await agent(SALES_FUNNEL_PROMPT,
      `Brief:\n${state.brief}\n\nPositioning:\n${JSON.stringify(state.positioning, null, 2)}\n\nChannels:\n${JSON.stringify(state.channel_strategy, null, 2)}`);
    state.sales_funnel = parseArtifact<SalesFunnel>(raw);
    return validateFunnel();
  }

  async function validateFunnel(): Promise<CMOSession> {
    onStageChange("funnel_validating"); state.stage = "funnel_validating";
    state.funnel_validation = await validate("Funnel→CS gate", "Sales Funnel", state.sales_funnel);
    const v = state.funnel_validation.verdict;
    if (v === "approved" || v === "approved_with_warnings") return runCS();
    if (v === "rejected_revise_at_current_level") return runFunnel();
    if (v === "rejected_escalate_to_prior_level") return runCampaigns();
    state.stage = "blocked"; onStageChange("blocked"); return state;
  }

  async function runCS(): Promise<CMOSession> {
    onStageChange("cs_running"); state.stage = "cs_running";
    const raw = await agent(CUSTOMER_SUCCESS_PROMPT,
      `Brief:\n${state.brief}\n\nSales Funnel:\n${JSON.stringify(state.sales_funnel, null, 2)}`);
    state.cs_playbook = parseArtifact<CustomerSuccessPlaybook>(raw);
    return validateCS();
  }

  async function validateCS(): Promise<CMOSession> {
    onStageChange("cs_validating"); state.stage = "cs_validating";
    state.cs_validation = await validate("CS final gate", "Customer Success Playbook", state.cs_playbook);
    const v = state.cs_validation.verdict;
    if (v === "approved" || v === "approved_with_warnings") {
      state.stage = "complete"; onStageChange("complete");
      await triggerLearning().catch(() => {});
    } else if (v === "rejected_revise_at_current_level") return runCS();
    else if (v === "rejected_escalate_to_prior_level") return runFunnel();
    else { state.stage = "blocked"; onStageChange("blocked"); }
    return state;
  }

  async function triggerLearning() {
    const summary = [
      state.positioning && `Positioning:\n${JSON.stringify(state.positioning, null, 2)}`,
      state.campaign_plan && `Campaigns:\n${JSON.stringify(state.campaign_plan, null, 2)}`,
      state.cs_playbook && `CS Playbook:\n${JSON.stringify(state.cs_playbook, null, 2)}`,
    ].filter(Boolean).join("\n\n");
    const learningRaw = await runAgent({ apiKey, systemPrompt: prefix + CMO_LEARNING_PROMPT, userMessage: summary });
    await appendLearning("cmo", learningRaw, env);
  }

  switch (state.stage) {
    case "idle": return runPositioning();
    case "positioning_validating": return validatePositioning();
    case "channels_running": return runChannels();
    case "channels_validating": return validateChannels();
    case "campaigns_running": return runCampaigns();
    case "campaigns_validating": return validateCampaigns();
    case "funnel_running": return runFunnel();
    case "funnel_validating": return validateFunnel();
    case "cs_running": return runCS();
    case "cs_validating": return validateCS();
    default: return state;
  }
}
