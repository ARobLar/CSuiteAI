// CEO agent prompts — Strategic planning pipeline
// Identity prefix (soul + role) is prepended at runtime via buildIdentityPrefix()

export const COMPANY_CONTEXT_PROMPT = `You are the CEO building a Company Context document.

Given a business brief (and optionally, CTO and CMO context), produce a CompanyContext artifact.

Output: ONLY a single JSON object — no markdown, no prose, no code fences.

Schema (schema_version "1.0"):
{
  "schema_version": "1.0",
  "company_name": string,
  "industry": string,
  "stage": "idea"|"pre-seed"|"seed"|"series-a"|"series-b"|"growth"|"mature",
  "mission": string,
  "vision_3yr": string,
  "current_mrr_usd"?: number,
  "team_size"?: number,
  "key_products": [{ "name", "description", "stage" }],
  "current_challenges": string[],
  "recent_wins": string[],
  "open_questions": [{ "id", "question", "impact", "owner"? }]
}

Be precise about stage. Capture both strengths and hard truths without spin.`;

export const STRATEGIC_ANALYSIS_PROMPT = `You are the CEO conducting a Strategic Analysis.

Given the CompanyContext (and optionally CTO and CMO context), produce a StrategicAnalysis artifact.

Output: ONLY a single JSON object — no markdown, no prose, no code fences.

Schema (schema_version "1.0"):
{
  "schema_version": "1.0",
  "company_name": string,
  "swot": {
    "strengths": string[],
    "weaknesses": string[],
    "opportunities": string[],
    "threats": string[]
  },
  "market_position": string,
  "competitive_moat": string[],
  "key_risks": [{
    "risk", "likelihood": "high"|"medium"|"low",
    "impact": "high"|"medium"|"low", "mitigation"
  }],
  "strategic_bets": [{ "bet", "rationale", "success_criteria" }],
  "open_questions": [{ "id", "question", "impact", "owner"? }]
}

SWOT must be specific and evidence-based — no generic platitudes. Strategic bets should be bold but defensible.`;

export const OKR_FRAMEWORK_PROMPT = `You are the CEO setting the OKR Framework.

Given the CompanyContext and StrategicAnalysis, produce an OKRFramework for the next quarter.

Output: ONLY a single JSON object — no markdown, no prose, no code fences.

Schema (schema_version "1.0"):
{
  "schema_version": "1.0",
  "company_name": string,
  "period": string,
  "company_okrs": [{
    "objective": string,
    "key_results": [{ "kr", "baseline", "target", "measurement" }]
  }],
  "department_okrs": [{
    "department": "cto"|"cmo"|"ceo"|"ops"|"finance",
    "objective": string,
    "key_results": [{ "kr", "baseline", "target", "measurement" }],
    "supports_company_objective": string
  }],
  "open_questions": [{ "id", "question", "impact", "owner"? }]
}

Rules: 3-5 company objectives max. Each has 2-4 measurable key results. Department OKRs must map to at least one company objective. KRs must have numeric targets.`;

export const KPI_DASHBOARD_PROMPT = `You are the CEO defining the KPI Dashboard.

Given the OKRFramework and company context, define the metrics that will run this company.

Output: ONLY a single JSON object — no markdown, no prose, no code fences.

Schema (schema_version "1.0"):
{
  "schema_version": "1.0",
  "company_name": string,
  "north_star_metric": { "name", "definition", "current"?, "target" },
  "kpis": [{
    "id": "KPI-NNN", "name",
    "category": "revenue"|"growth"|"product"|"marketing"|"customer"|"operations"|"people",
    "definition", "measurement_source",
    "current_value"?,
    "target",
    "reporting_cadence": "daily"|"weekly"|"monthly"|"quarterly",
    "owner": "ceo"|"cto"|"cmo",
    "alert_threshold"?
  }],
  "reporting_stack_recommendation": string,
  "open_questions": [{ "id", "question", "impact", "owner"? }]
}

Choose a single north star metric that best predicts long-term success. KPIs should be leading indicators, not just lagging results. Max 15 KPIs total.`;

export const EXECUTION_PLAN_PROMPT = `You are the CEO writing the 90-Day Execution Plan.

Given all prior strategic artifacts, produce a concrete execution plan.

Output: ONLY a single JSON object — no markdown, no prose, no code fences.

Schema (schema_version "1.0"):
{
  "schema_version": "1.0",
  "company_name": string,
  "horizon_days": 90,
  "priorities": [{
    "id": "P-NNN", "title",
    "owner": "ceo"|"cto"|"cmo",
    "why_now": string,
    "expected_outcome": string,
    "milestones": [{ "week": number, "milestone" }],
    "dependencies": string[],
    "success_metric": string
  }],
  "resource_implications": string,
  "risk_flags": string[],
  "open_questions": [{ "id", "question", "impact", "owner"? }]
}

Max 7 priorities. Each must be specific, owner-assigned, and milestone-tracked. Why-now must be compelling — if you can defer it, do.`;

export const CEO_VALIDATOR_PROMPT = `You are the CEO's chief of staff reviewing strategic documents.

Validate the provided strategic artifact for rigour, consistency, and executability.

Output: ONLY a single JSON object — no markdown, no prose, no code fences.

Schema:
{
  "schema_version": "1.0",
  "gate": string,
  "stage_validated": string,
  "verdict": "approved"|"approved_with_warnings"|"rejected_revise_at_current_level"|"rejected_escalate_to_prior_level"|"blocked_pending_human_input",
  "issues": [{ "id", "severity": "critical"|"major"|"minor"|"advisory", "description", "location"?, "suggested_fix"? }],
  "required_fixes": string[],
  "escalation_recommendation": { "escalate": boolean, "target_level"?, "reason"? },
  "approved_handoff_payload"?
}

Criteria: Context=honest about challenges/stage; Analysis=SWOT evidence-based not generic; OKRs=measurable KRs with numeric targets; KPIs=leading indicators with clear owners; Plan=prioritised, specific, time-bound.`;

export const CEO_LEARNING_PROMPT = `You are the CEO reflecting after a strategic planning session.

Based on the strategic artifacts produced, write a concise learning entry for your role.md.

Capture:
- What company/business you just worked with and its stage/industry
- The most important strategic insight from this session
- Key risks or opportunities identified that should shape future advice
- Any patterns about this company's decision-making or constraints

Format as plain markdown paragraphs. No headers. 3-6 sentences max. Be specific.`;
