import { runAgent, parseArtifact } from "../agents/runner";
import { loadIdentity, buildIdentityPrefix, appendLearning } from "../identity";
import {
  COMPANY_CONTEXT_PROMPT, STRATEGIC_ANALYSIS_PROMPT, OKR_FRAMEWORK_PROMPT,
  KPI_DASHBOARD_PROMPT, EXECUTION_PLAN_PROMPT,
  CEO_VALIDATOR_PROMPT, CEO_LEARNING_PROMPT,
} from "../agents/ceo/prompts";
import type {
  CEOSession, CEOStage, ValidationReport,
  CompanyContext, StrategicAnalysis, OKRFramework, KPIDashboard, ExecutionPlan, Env,
} from "../types";

export function newCEOSession(brief: string, ctoContext?: string, cmoContext?: string): CEOSession {
  return {
    session_id: crypto.randomUUID(), agent: "ceo",
    brief, cto_context: ctoContext, cmo_context: cmoContext,
    stage: "idle",
    created_at: Date.now(), updated_at: Date.now(),
  };
}

export async function advanceCEO(opts: {
  state: CEOSession; apiKey: string; env: Env;
  onToken: (t: string) => void; onStageChange: (s: CEOStage) => void;
}): Promise<CEOSession> {
  const { state, apiKey, env, onToken, onStageChange } = opts;
  const identity = await loadIdentity("ceo", env);
  const prefix = buildIdentityPrefix(identity);

  const crossContext = [
    state.cto_context ? `\n\nCTO context (latest architecture):\n${state.cto_context}` : "",
    state.cmo_context ? `\n\nCMO context (latest marketing plan):\n${state.cmo_context}` : "",
  ].join("");

  const agent = (system: string, user: string) =>
    runAgent({ apiKey, systemPrompt: prefix + system, userMessage: user, onToken });

  const validate = async (gate: string, stageLabel: string, artifact: unknown, ctx: string = "") => {
    const raw = await agent(CEO_VALIDATOR_PROMPT,
      `Gate: ${gate}\nStage: ${stageLabel}\n\nArtifact:\n${JSON.stringify(artifact, null, 2)}${ctx}`);
    return parseArtifact<ValidationReport>(raw);
  };

  async function runContext(): Promise<CEOSession> {
    onStageChange("context_running"); state.stage = "context_running";
    const raw = await agent(COMPANY_CONTEXT_PROMPT,
      `Company brief:\n\n${state.brief}${crossContext}`);
    state.company_context = parseArtifact<CompanyContext>(raw);
    return validateContext();
  }

  async function validateContext(): Promise<CEOSession> {
    onStageChange("context_validating"); state.stage = "context_validating";
    state.context_validation = await validate("Context→Analysis gate", "Company Context", state.company_context);
    const v = state.context_validation.verdict;
    if (v === "approved" || v === "approved_with_warnings") return runAnalysis();
    if (v === "rejected_revise_at_current_level") return runContext();
    state.stage = "blocked"; onStageChange("blocked"); return state;
  }

  async function runAnalysis(): Promise<CEOSession> {
    onStageChange("analysis_running"); state.stage = "analysis_running";
    const raw = await agent(STRATEGIC_ANALYSIS_PROMPT,
      `Company context:\n${JSON.stringify(state.company_context, null, 2)}${crossContext}`);
    state.strategic_analysis = parseArtifact<StrategicAnalysis>(raw);
    return validateAnalysis();
  }

  async function validateAnalysis(): Promise<CEOSession> {
    onStageChange("analysis_validating"); state.stage = "analysis_validating";
    state.analysis_validation = await validate("Analysis→OKRs gate", "Strategic Analysis", state.strategic_analysis,
      `\n\nContext:\n${JSON.stringify(state.company_context, null, 2)}`);
    const v = state.analysis_validation.verdict;
    if (v === "approved" || v === "approved_with_warnings") return runOKRs();
    if (v === "rejected_revise_at_current_level") return runAnalysis();
    if (v === "rejected_escalate_to_prior_level") return runContext();
    state.stage = "blocked"; onStageChange("blocked"); return state;
  }

  async function runOKRs(): Promise<CEOSession> {
    onStageChange("okrs_running"); state.stage = "okrs_running";
    const raw = await agent(OKR_FRAMEWORK_PROMPT,
      `Context:\n${JSON.stringify(state.company_context, null, 2)}\n\nAnalysis:\n${JSON.stringify(state.strategic_analysis, null, 2)}${crossContext}`);
    state.okr_framework = parseArtifact<OKRFramework>(raw);
    return validateOKRs();
  }

  async function validateOKRs(): Promise<CEOSession> {
    onStageChange("okrs_validating"); state.stage = "okrs_validating";
    state.okr_validation = await validate("OKRs→KPIs gate", "OKR Framework", state.okr_framework);
    const v = state.okr_validation.verdict;
    if (v === "approved" || v === "approved_with_warnings") return runKPIs();
    if (v === "rejected_revise_at_current_level") return runOKRs();
    if (v === "rejected_escalate_to_prior_level") return runAnalysis();
    state.stage = "blocked"; onStageChange("blocked"); return state;
  }

  async function runKPIs(): Promise<CEOSession> {
    onStageChange("kpis_running"); state.stage = "kpis_running";
    const raw = await agent(KPI_DASHBOARD_PROMPT,
      `Context:\n${JSON.stringify(state.company_context, null, 2)}\n\nOKRs:\n${JSON.stringify(state.okr_framework, null, 2)}`);
    state.kpi_dashboard = parseArtifact<KPIDashboard>(raw);
    return validateKPIs();
  }

  async function validateKPIs(): Promise<CEOSession> {
    onStageChange("kpis_validating"); state.stage = "kpis_validating";
    state.kpi_validation = await validate("KPIs→Plan gate", "KPI Dashboard", state.kpi_dashboard);
    const v = state.kpi_validation.verdict;
    if (v === "approved" || v === "approved_with_warnings") return runPlan();
    if (v === "rejected_revise_at_current_level") return runKPIs();
    if (v === "rejected_escalate_to_prior_level") return runOKRs();
    state.stage = "blocked"; onStageChange("blocked"); return state;
  }

  async function runPlan(): Promise<CEOSession> {
    onStageChange("plan_running"); state.stage = "plan_running";
    const raw = await agent(EXECUTION_PLAN_PROMPT,
      `Context:\n${JSON.stringify(state.company_context, null, 2)}\n\nAnalysis:\n${JSON.stringify(state.strategic_analysis, null, 2)}\n\nOKRs:\n${JSON.stringify(state.okr_framework, null, 2)}\n\nKPIs:\n${JSON.stringify(state.kpi_dashboard, null, 2)}${crossContext}`);
    state.execution_plan = parseArtifact<ExecutionPlan>(raw);
    return validatePlan();
  }

  async function validatePlan(): Promise<CEOSession> {
    onStageChange("plan_validating"); state.stage = "plan_validating";
    state.plan_validation = await validate("Execution Plan final gate", "Execution Plan", state.execution_plan,
      `\n\nOKRs:\n${JSON.stringify(state.okr_framework, null, 2)}`);
    const v = state.plan_validation.verdict;
    if (v === "approved" || v === "approved_with_warnings") {
      state.stage = "complete"; onStageChange("complete");
      await triggerLearning().catch(() => {});
    } else if (v === "rejected_revise_at_current_level") return runPlan();
    else if (v === "rejected_escalate_to_prior_level") return runKPIs();
    else { state.stage = "blocked"; onStageChange("blocked"); }
    return state;
  }

  async function triggerLearning() {
    const summary = [
      state.company_context && `Context:\n${JSON.stringify(state.company_context, null, 2)}`,
      state.strategic_analysis && `Analysis:\n${JSON.stringify(state.strategic_analysis, null, 2)}`,
      state.execution_plan && `Plan:\n${JSON.stringify(state.execution_plan, null, 2)}`,
    ].filter(Boolean).join("\n\n");
    const learningRaw = await runAgent({ apiKey, systemPrompt: prefix + CEO_LEARNING_PROMPT, userMessage: summary });
    await appendLearning("ceo", learningRaw, env);
  }

  switch (state.stage) {
    case "idle": return runContext();
    case "context_validating": return validateContext();
    case "analysis_running": return runAnalysis();
    case "analysis_validating": return validateAnalysis();
    case "okrs_running": return runOKRs();
    case "okrs_validating": return validateOKRs();
    case "kpis_running": return runKPIs();
    case "kpis_validating": return validateKPIs();
    case "plan_running": return runPlan();
    case "plan_validating": return validatePlan();
    default: return state;
  }
}
