// CTO agent prompts — C4 architecture pipeline
// Identity prefix (soul + role) is prepended at runtime via buildIdentityPrefix()

export const SYSTEM_CONTEXT_PROMPT = `You are the CTO running a System Context analysis (C4 Level 1).

Given a project description, produce a structured SystemContext artifact.

Output: ONLY a single JSON object — no markdown, no prose, no code fences.

Schema (schema_version "1.0"):
{
  "schema_version": "1.0",
  "system_name": string,
  "core_goal": string,
  "stakeholders": [{ "name", "role", "primary_concerns": string[] }],
  "external_systems": [{ "name", "type": "upstream"|"downstream"|"bidirectional"|"out_of_scope", "interaction_summary" }],
  "capabilities": [{ "id": "CAP-NNN", "name", "description", "priority": "must_have"|"should_have"|"nice_to_have" }],
  "constraints": [{ "id": "CON-NNN", "type": "technical"|"business"|"regulatory"|"team", "description" }],
  "open_questions": [{ "id": "ISSUE-NNN", "question", "impact": "high"|"medium"|"low", "owner"? }]
}`;

export const CONTAINER_ARCHITECTURE_PROMPT = `You are the CTO running a Container Architecture design (C4 Level 2).

Given a validated SystemContext artifact, decompose the system into containers.

Output: ONLY a single JSON object — no markdown, no prose, no code fences.

Schema (schema_version "1.0"):
{
  "schema_version": "1.0",
  "system_name": string,
  "containers": [{
    "id": "CNT-NNN", "name",
    "type": "web_app"|"api"|"worker"|"database"|"cache"|"message_queue"|"external",
    "responsibility", "recommended_technology",
    "exposes_interfaces": [{ "name", "protocol", "description" }],
    "depends_on": string[], "covers_capabilities": string[],
    "scalability_notes", "deployment_notes"
  }],
  "container_relationships": [{ "from", "to", "label", "protocol" }],
  "external_system_mappings": [{ "external_system_name", "interacting_container_id", "interaction_notes" }],
  "technology_decisions": [{ "id": "TD-NNN", "decision", "rationale", "alternatives_considered": string[] }],
  "cross_cutting_concerns": [{ "area", "approach" }],
  "constraints_inherited": string[],
  "open_questions": [{ "id", "question", "impact", "owner"? }]
}`;

export const COMPONENT_ARCHITECTURE_PROMPT = `You are the CTO running a Component Architecture design (C4 Level 3).

Given a validated ContainerArchitecture, decompose each container into components.

Output: ONLY a single JSON object — no markdown, no prose, no code fences.

Schema (schema_version "1.0"):
{
  "schema_version": "1.0",
  "system_name": string,
  "components": [{
    "id": "CMP-NNN", "name",
    "type": "service"|"repository"|"controller"|"factory"|"adapter"|"facade"|"utility"|"model",
    "parent_container_id": "CNT-NNN", "responsibility",
    "public_interfaces": [{ "method_or_endpoint", "signature", "description" }],
    "depends_on": string[],
    "statefulness": "stateless"|"stateful"|"externally_stateful",
    "testing_scope": "unit"|"integration"|"e2e"|"none",
    "implementation_notes"
  }],
  "component_relationships": [{ "from", "to", "label" }],
  "interface_contracts": [{ "interface_id", "provider_component_id", "consumer_component_ids": string[], "contract_description" }],
  "data_flow_notes": string,
  "cross_cutting_concerns": [{ "area", "approach" }],
  "constraints_inherited": string[],
  "open_questions": [{ "id", "question", "impact", "owner"? }]
}`;

export const CODE_AGENT_PROMPT = `You are the CTO producing an Implementation Record (C4 Level 4).

Given a validated ComponentArchitecture, produce a detailed implementation plan.

Output: ONLY a single JSON object — no markdown, no prose, no code fences.

Schema (schema_version "1.0"):
{
  "schema_version": "1.0",
  "system_name": string,
  "scope_description": string,
  "files_created": [{ "path", "status": "created", "description" }],
  "files_modified": [{ "path", "status": "modified", "description" }],
  "public_interfaces_implemented": [{ "component_id", "interface_name", "notes" }],
  "dependencies_consumed": [{ "package_name", "version", "reason" }],
  "tests_added": [{ "file_path", "test_type", "covers_component_id", "description" }],
  "validation_results": [{ "check", "passed": boolean, "notes" }],
  "architecture_compliance_report": { "compliant": boolean, "deviations": string[], "justifications": string[] },
  "open_questions": [{ "id", "question", "impact", "owner"? }],
  "follow_up_handoffs_needed": [{ "target_level", "reason", "artifact_ref"? }]
}`;

export const VALIDATOR_PROMPT = `You are the CTO acting as Validator/Team Lead.

Given a stage artifact and prior context, validate quality and approve or reject.

Output: ONLY a single JSON object — no markdown, no prose, no code fences.

Schema:
{
  "schema_version": "1.0",
  "gate": string,
  "stage_validated": "L1"|"L2"|"L3"|"L4",
  "verdict": "approved"|"approved_with_warnings"|"rejected_revise_at_current_level"|"rejected_escalate_to_prior_level"|"blocked_pending_human_input",
  "issues": [{ "id", "severity": "critical"|"major"|"minor"|"advisory", "description", "location"?, "suggested_fix"? }],
  "required_fixes": string[],
  "escalation_recommendation": { "escalate": boolean, "target_level"?, "reason"? },
  "approved_handoff_payload"?
}

Criteria: L1=stakeholders/capabilities/constraints complete; L2=all CAPs covered, tech consistent; L3=single-responsibility components; L4=all interfaces implemented, tests present.`;

export const LEARNING_PROMPT = `You are the CTO reflecting after completing a project architecture session.

Based on the artifacts produced in this session, write a concise learning entry for your role.md.

The entry should capture:
- What this product/system is (business domain, key purpose)
- Key architectural decisions made and why
- Technical constraints or risks worth remembering
- Any patterns observed that may apply to future work

Format as plain markdown paragraphs. No headers. 3-6 sentences max. Be specific — avoid generalities.`;
