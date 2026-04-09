// ============================================================
// Agent roles
// ============================================================

export type AgentRole = "ceo" | "cto" | "cmo";

// ============================================================
// Agent Identity
// ============================================================

export interface AgentIdentity {
  role: AgentRole;
  soul: string;   // soul.md content
  role_doc: string; // role.md content (mutable, versioned in git)
}

// ============================================================
// Shared primitives
// ============================================================

export interface OpenQuestion {
  id: string;
  question: string;
  impact: "high" | "medium" | "low";
  owner?: string;
}

// ============================================================
// CTO — C4 Architecture artifacts (unchanged from AssistantCTO)
// ============================================================

export interface Stakeholder { name: string; role: string; primary_concerns: string[]; }
export interface ExternalSystem { name: string; type: "upstream"|"downstream"|"bidirectional"|"out_of_scope"; interaction_summary: string; }
export interface Capability { id: string; name: string; description: string; priority: "must_have"|"should_have"|"nice_to_have"; }
export interface SystemConstraint { id: string; type: "technical"|"business"|"regulatory"|"team"; description: string; }

export interface SystemContext {
  schema_version: "1.0"; system_name: string; core_goal: string;
  stakeholders: Stakeholder[]; external_systems: ExternalSystem[];
  capabilities: Capability[]; constraints: SystemConstraint[]; open_questions: OpenQuestion[];
}

export interface Interface { name: string; protocol: string; description: string; }
export interface Container {
  id: string; name: string; type: "web_app"|"api"|"worker"|"database"|"cache"|"message_queue"|"external";
  responsibility: string; recommended_technology: string;
  exposes_interfaces: Interface[]; depends_on: string[]; covers_capabilities: string[];
  scalability_notes: string; deployment_notes: string;
}
export interface ContainerArchitecture {
  schema_version: "1.0"; system_name: string; containers: Container[];
  container_relationships: { from: string; to: string; label: string; protocol: string }[];
  external_system_mappings: { external_system_name: string; interacting_container_id: string; interaction_notes: string }[];
  technology_decisions: { id: string; decision: string; rationale: string; alternatives_considered: string[] }[];
  cross_cutting_concerns: { area: string; approach: string }[];
  constraints_inherited: string[]; open_questions: OpenQuestion[];
}

export interface Component {
  id: string; name: string;
  type: "service"|"repository"|"controller"|"factory"|"adapter"|"facade"|"utility"|"model";
  parent_container_id: string; responsibility: string;
  public_interfaces: { method_or_endpoint: string; signature: string; description: string }[];
  depends_on: string[]; statefulness: "stateless"|"stateful"|"externally_stateful";
  testing_scope: "unit"|"integration"|"e2e"|"none"; implementation_notes: string;
}
export interface ComponentArchitecture {
  schema_version: "1.0"; system_name: string; components: Component[];
  component_relationships: { from: string; to: string; label: string }[];
  interface_contracts: { interface_id: string; provider_component_id: string; consumer_component_ids: string[]; contract_description: string }[];
  data_flow_notes: string;
  cross_cutting_concerns: { area: string; approach: string }[];
  constraints_inherited: string[]; open_questions: OpenQuestion[];
}

export interface ImplementationRecord {
  schema_version: "1.0"; system_name: string; scope_description: string;
  files_created: { path: string; status: "created"; description: string }[];
  files_modified: { path: string; status: "modified"; description: string }[];
  public_interfaces_implemented: { component_id: string; interface_name: string; notes: string }[];
  dependencies_consumed: { package_name: string; version: string; reason: string }[];
  tests_added: { file_path: string; test_type: string; covers_component_id: string; description: string }[];
  validation_results: { check: string; passed: boolean; notes: string }[];
  architecture_compliance_report: { compliant: boolean; deviations: string[]; justifications: string[] };
  open_questions: OpenQuestion[];
  follow_up_handoffs_needed: { target_level: string; reason: string; artifact_ref?: string }[];
}

export type Verdict =
  | "approved" | "approved_with_warnings"
  | "rejected_revise_at_current_level" | "rejected_escalate_to_prior_level"
  | "blocked_pending_human_input";

export interface ValidationReport {
  schema_version: "1.0"; gate: string; stage_validated: string; verdict: Verdict;
  issues: { id: string; severity: "critical"|"major"|"minor"|"advisory"; description: string; location?: string; suggested_fix?: string }[];
  required_fixes: string[];
  escalation_recommendation: { escalate: boolean; target_level?: string; reason?: string };
  approved_handoff_payload?: unknown;
}

// ============================================================
// CMO — Marketing artifacts
// ============================================================

export interface TargetAudience {
  id: string;           // e.g. "AUD-001"
  name: string;
  description: string;
  psychographics: string[];
  pain_points: string[];
  buying_triggers: string[];
  channels_they_use: string[];
}

export interface PositioningStatement {
  target_audience_id: string;
  category: string;
  differentiator: string;
  proof_points: string[];
  statement: string;    // "For [audience], [product] is the [category] that [differentiator] because [proof]."
}

export interface MessagingFramework {
  headline: string;
  subheadline: string;
  value_propositions: { id: string; claim: string; proof: string; audience_id: string }[];
  tone_of_voice: string[];
  words_to_use: string[];
  words_to_avoid: string[];
}

export interface BrandPositioning {
  schema_version: "1.0";
  company_name: string;
  mission: string;
  brand_promise: string;
  target_audiences: TargetAudience[];
  positioning_statements: PositioningStatement[];
  messaging_framework: MessagingFramework;
  competitive_differentiators: string[];
  open_questions: OpenQuestion[];
}

export interface ChannelStrategy {
  schema_version: "1.0";
  company_name: string;
  channels: {
    id: string;
    name: string;
    type: "paid"|"organic"|"owned"|"earned";
    platform: string;
    priority: "primary"|"secondary"|"test";
    target_audience_ids: string[];
    monthly_budget_pct?: number;
    kpi: string;
    rationale: string;
  }[];
  budget_split_rationale: string;
  open_questions: OpenQuestion[];
}

export interface CampaignBrief {
  id: string;
  name: string;
  channel: string;
  platform: "google_ads"|"meta_ads"|"instagram_ads"|"linkedin_ads"|"tiktok_ads"|"email"|"content"|"seo"|"other";
  objective: "awareness"|"consideration"|"conversion"|"retention";
  target_audience_id: string;
  budget_monthly_usd: number;
  duration_weeks: number;
  key_message: string;
  creative_direction: string;
  ad_formats: string[];
  targeting: {
    demographics?: string;
    interests?: string[];
    keywords?: string[];
    lookalike_source?: string;
    retargeting?: string;
  };
  kpis: { metric: string; target: string }[];
  setup_steps: string[];           // Step-by-step platform setup instructions
  tracking_setup: string;
  open_questions: OpenQuestion[];
}

export interface CampaignPlan {
  schema_version: "1.0";
  company_name: string;
  campaigns: CampaignBrief[];
  total_monthly_budget_usd: number;
  open_questions: OpenQuestion[];
}

export interface SalesFunnel {
  schema_version: "1.0";
  company_name: string;
  stages: {
    id: string;
    name: string;
    definition: string;
    entry_criteria: string;
    exit_criteria: string;
    owner: string;
    activities: string[];
    tools: string[];
    target_conversion_rate_pct: number;
    avg_time_in_stage_days: number;
  }[];
  lead_sources: { source: string; expected_volume: string; quality_rating: "high"|"medium"|"low" }[];
  crm_recommendation: string;
  open_questions: OpenQuestion[];
}

export interface CustomerSuccessPlaybook {
  schema_version: "1.0";
  company_name: string;
  onboarding: {
    duration_days: number;
    milestones: { day: number; milestone: string; owner: string; deliverable: string }[];
    success_criteria: string;
  };
  health_scoring: {
    signals: { signal: string; weight_pct: number; measurement: string }[];
    thresholds: { label: "healthy"|"at_risk"|"critical"; score_range: string; action: string }[];
  };
  retention_plays: { trigger: string; action: string; owner: string; timeline: string }[];
  expansion_plays: { trigger: string; opportunity: string; approach: string }[];
  nps_target: number;
  open_questions: OpenQuestion[];
}

// ============================================================
// CEO — Strategic planning artifacts
// ============================================================

export interface CompanyContext {
  schema_version: "1.0";
  company_name: string;
  industry: string;
  stage: "idea"|"pre-seed"|"seed"|"series-a"|"series-b"|"growth"|"mature";
  mission: string;
  vision_3yr: string;
  current_mrr_usd?: number;
  team_size?: number;
  key_products: { name: string; description: string; stage: string }[];
  current_challenges: string[];
  recent_wins: string[];
  open_questions: OpenQuestion[];
}

export interface StrategicAnalysis {
  schema_version: "1.0";
  company_name: string;
  swot: {
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    threats: string[];
  };
  market_position: string;
  competitive_moat: string[];
  key_risks: { risk: string; likelihood: "high"|"medium"|"low"; impact: "high"|"medium"|"low"; mitigation: string }[];
  strategic_bets: { bet: string; rationale: string; success_criteria: string }[];
  open_questions: OpenQuestion[];
}

export interface OKRFramework {
  schema_version: "1.0";
  company_name: string;
  period: string;           // e.g. "Q2 2026"
  company_okrs: {
    objective: string;
    key_results: { kr: string; baseline: string; target: string; measurement: string }[];
  }[];
  department_okrs: {
    department: "cto"|"cmo"|"ceo"|"ops"|"finance";
    objective: string;
    key_results: { kr: string; baseline: string; target: string; measurement: string }[];
    supports_company_objective: string;
  }[];
  open_questions: OpenQuestion[];
}

export interface KPIDashboard {
  schema_version: "1.0";
  company_name: string;
  north_star_metric: { name: string; definition: string; current?: string; target: string };
  kpis: {
    id: string;
    name: string;
    category: "revenue"|"growth"|"product"|"marketing"|"customer"|"operations"|"people";
    definition: string;
    measurement_source: string;
    current_value?: string;
    target: string;
    reporting_cadence: "daily"|"weekly"|"monthly"|"quarterly";
    owner: "ceo"|"cto"|"cmo";
    alert_threshold?: string;
  }[];
  reporting_stack_recommendation: string;
  open_questions: OpenQuestion[];
}

export interface ExecutionPlan {
  schema_version: "1.0";
  company_name: string;
  horizon_days: number;   // typically 90
  priorities: {
    id: string;
    title: string;
    owner: "ceo"|"cto"|"cmo";
    why_now: string;
    expected_outcome: string;
    milestones: { week: number; milestone: string }[];
    dependencies: string[];
    success_metric: string;
  }[];
  resource_implications: string;
  risk_flags: string[];
  open_questions: OpenQuestion[];
}

// ============================================================
// Pipeline session state
// ============================================================

// CTO pipeline
export type CTOStage =
  "idle"|"l1_running"|"l1_validating"|"l2_running"|"l2_validating"|
  "l3_running"|"l3_validating"|"l4_running"|"l4_validating"|"complete"|"blocked";

export interface CTOSession {
  session_id: string; agent: "cto";
  project_description: string; stage: CTOStage;
  l1_artifact?: SystemContext; l1_validation?: ValidationReport;
  l2_artifact?: ContainerArchitecture; l2_validation?: ValidationReport;
  l3_artifact?: ComponentArchitecture; l3_validation?: ValidationReport;
  l4_artifact?: ImplementationRecord; l4_validation?: ValidationReport;
  created_at: number; updated_at: number;
}

// CMO pipeline
export type CMOStage =
  "idle"|"positioning_running"|"positioning_validating"|
  "channels_running"|"channels_validating"|
  "campaigns_running"|"campaigns_validating"|
  "funnel_running"|"funnel_validating"|
  "cs_running"|"cs_validating"|"complete"|"blocked";

export interface CMOSession {
  session_id: string; agent: "cmo";
  brief: string; stage: CMOStage;
  positioning?: BrandPositioning; positioning_validation?: ValidationReport;
  channel_strategy?: ChannelStrategy; channel_validation?: ValidationReport;
  campaign_plan?: CampaignPlan; campaign_validation?: ValidationReport;
  sales_funnel?: SalesFunnel; funnel_validation?: ValidationReport;
  cs_playbook?: CustomerSuccessPlaybook; cs_validation?: ValidationReport;
  created_at: number; updated_at: number;
}

// CEO pipeline
export type CEOStage =
  "idle"|"context_running"|"context_validating"|
  "analysis_running"|"analysis_validating"|
  "okrs_running"|"okrs_validating"|
  "kpis_running"|"kpis_validating"|
  "plan_running"|"plan_validating"|"complete"|"blocked";

export interface CEOSession {
  session_id: string; agent: "ceo";
  brief: string;
  cto_context?: string;    // JSON summary of latest CTO session artifacts
  cmo_context?: string;    // JSON summary of latest CMO session artifacts
  stage: CEOStage;
  company_context?: CompanyContext; context_validation?: ValidationReport;
  strategic_analysis?: StrategicAnalysis; analysis_validation?: ValidationReport;
  okr_framework?: OKRFramework; okr_validation?: ValidationReport;
  kpi_dashboard?: KPIDashboard; kpi_validation?: ValidationReport;
  execution_plan?: ExecutionPlan; plan_validation?: ValidationReport;
  created_at: number; updated_at: number;
}

export type AnySession = CTOSession | CMOSession | CEOSession;

// ============================================================
// Cloudflare Worker bindings
// ============================================================

export interface Env {
  ANTHROPIC_API_KEY: string;
  GITHUB_TOKEN: string;
  GITHUB_OWNER: string;
  GITHUB_REPO: string;
  SESSIONS: KVNamespace;
  IDENTITY: KVNamespace;
}
