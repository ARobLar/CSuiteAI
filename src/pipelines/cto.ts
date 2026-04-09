import { runAgent, parseArtifact } from "../agents/runner";
import { loadIdentity, buildIdentityPrefix, appendLearning } from "../identity";
import {
  SYSTEM_CONTEXT_PROMPT, CONTAINER_ARCHITECTURE_PROMPT,
  COMPONENT_ARCHITECTURE_PROMPT, CODE_AGENT_PROMPT,
  VALIDATOR_PROMPT, LEARNING_PROMPT,
} from "../agents/cto/prompts";
import type {
  CTOSession, CTOStage, ValidationReport,
  SystemContext, ContainerArchitecture, ComponentArchitecture, ImplementationRecord, Env,
} from "../types";

export function newCTOSession(projectDescription: string): CTOSession {
  return {
    session_id: crypto.randomUUID(), agent: "cto",
    project_description: projectDescription, stage: "idle",
    created_at: Date.now(), updated_at: Date.now(),
  };
}

export async function advanceCTO(opts: {
  state: CTOSession; apiKey: string; env: Env;
  onToken: (t: string) => void; onStageChange: (s: CTOStage) => void;
}): Promise<CTOSession> {
  const { state, apiKey, env, onToken, onStageChange } = opts;
  const identity = await loadIdentity("cto", env);
  const prefix = buildIdentityPrefix(identity);

  const agent = (system: string, user: string) =>
    runAgent({ apiKey, systemPrompt: prefix + system, userMessage: user, onToken });

  const validate = async (gate: string, stageLabel: string, artifact: unknown, ctx: string = "") => {
    const raw = await agent(VALIDATOR_PROMPT,
      `Gate: ${gate}\nStage: ${stageLabel}\n\nArtifact:\n${JSON.stringify(artifact, null, 2)}${ctx}`);
    return parseArtifact<ValidationReport>(raw);
  };

  async function runL1(): Promise<CTOSession> {
    onStageChange("l1_running"); state.stage = "l1_running";
    const raw = await agent(SYSTEM_CONTEXT_PROMPT, `Project description:\n\n${state.project_description}`);
    state.l1_artifact = parseArtifact<SystemContext>(raw);
    return runL1Validate();
  }

  async function runL1Validate(): Promise<CTOSession> {
    onStageChange("l1_validating"); state.stage = "l1_validating";
    state.l1_validation = await validate("L1→L2 gate", "L1", state.l1_artifact);
    const v = state.l1_validation.verdict;
    if (v === "approved" || v === "approved_with_warnings") return runL2();
    if (v === "rejected_revise_at_current_level") return runL1();
    state.stage = "blocked"; onStageChange("blocked"); return state;
  }

  async function runL2(): Promise<CTOSession> {
    onStageChange("l2_running"); state.stage = "l2_running";
    const raw = await agent(CONTAINER_ARCHITECTURE_PROMPT,
      `L1 SystemContext:\n${JSON.stringify(state.l1_artifact, null, 2)}`);
    state.l2_artifact = parseArtifact<ContainerArchitecture>(raw);
    return runL2Validate();
  }

  async function runL2Validate(): Promise<CTOSession> {
    onStageChange("l2_validating"); state.stage = "l2_validating";
    state.l2_validation = await validate("L2→L3 gate", "L2", state.l2_artifact,
      `\n\nL1 context:\n${JSON.stringify(state.l1_artifact, null, 2)}`);
    const v = state.l2_validation.verdict;
    if (v === "approved" || v === "approved_with_warnings") return runL3();
    if (v === "rejected_revise_at_current_level") return runL2();
    if (v === "rejected_escalate_to_prior_level") return runL1();
    state.stage = "blocked"; onStageChange("blocked"); return state;
  }

  async function runL3(): Promise<CTOSession> {
    onStageChange("l3_running"); state.stage = "l3_running";
    const raw = await agent(COMPONENT_ARCHITECTURE_PROMPT,
      `L2 ContainerArchitecture:\n${JSON.stringify(state.l2_artifact, null, 2)}`);
    state.l3_artifact = parseArtifact<ComponentArchitecture>(raw);
    return runL3Validate();
  }

  async function runL3Validate(): Promise<CTOSession> {
    onStageChange("l3_validating"); state.stage = "l3_validating";
    state.l3_validation = await validate("L3→L4 gate", "L3", state.l3_artifact,
      `\n\nL1:\n${JSON.stringify(state.l1_artifact, null, 2)}\n\nL2:\n${JSON.stringify(state.l2_artifact, null, 2)}`);
    const v = state.l3_validation.verdict;
    if (v === "approved" || v === "approved_with_warnings") return runL4();
    if (v === "rejected_revise_at_current_level") return runL3();
    if (v === "rejected_escalate_to_prior_level") return runL2();
    state.stage = "blocked"; onStageChange("blocked"); return state;
  }

  async function runL4(): Promise<CTOSession> {
    onStageChange("l4_running"); state.stage = "l4_running";
    const raw = await agent(CODE_AGENT_PROMPT,
      `L3 ComponentArchitecture:\n${JSON.stringify(state.l3_artifact, null, 2)}\n\nL2:\n${JSON.stringify(state.l2_artifact, null, 2)}\n\nL1:\n${JSON.stringify(state.l1_artifact, null, 2)}`);
    state.l4_artifact = parseArtifact<ImplementationRecord>(raw);
    return runL4Validate();
  }

  async function runL4Validate(): Promise<CTOSession> {
    onStageChange("l4_validating"); state.stage = "l4_validating";
    state.l4_validation = await validate("L4 final gate", "L4", state.l4_artifact,
      `\n\nL3:\n${JSON.stringify(state.l3_artifact, null, 2)}`);
    const v = state.l4_validation.verdict;
    if (v === "approved" || v === "approved_with_warnings") {
      state.stage = "complete"; onStageChange("complete");
      // Learning update — best effort
      await triggerLearning().catch(() => {});
    } else if (v === "rejected_revise_at_current_level") return runL4();
    else if (v === "rejected_escalate_to_prior_level") return runL3();
    else { state.stage = "blocked"; onStageChange("blocked"); }
    return state;
  }

  async function triggerLearning() {
    const summary = [
      state.l1_artifact && `L1:\n${JSON.stringify(state.l1_artifact, null, 2)}`,
      state.l4_artifact && `L4:\n${JSON.stringify(state.l4_artifact, null, 2)}`,
    ].filter(Boolean).join("\n\n");
    const learningRaw = await runAgent({ apiKey, systemPrompt: prefix + LEARNING_PROMPT, userMessage: summary });
    await appendLearning("cto", learningRaw, env);
  }

  // Dispatch based on current stage
  switch (state.stage) {
    case "idle":          return runL1();
    case "l1_validating": return runL1Validate();
    case "l2_running":    return runL2();
    case "l2_validating": return runL2Validate();
    case "l3_running":    return runL3();
    case "l3_validating": return runL3Validate();
    case "l4_running":    return runL4();
    case "l4_validating": return runL4Validate();
    default: return state;
  }
}
