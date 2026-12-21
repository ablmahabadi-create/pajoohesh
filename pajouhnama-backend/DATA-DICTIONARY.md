# Data dictionary

Field-level reference derived from the Django models. Types are Django field
types; `UUID` means `UUIDField(primary_key=True)`, `FK` means `ForeignKey`.
All models include `created_at`/`updated_at` unless noted.

## accounts

- **UserProfile**: user (1:1 User), academic_title, academic_degree, career_stage,
  applicant_type, institution, department, main_discipline (FK), sub_disciplines,
  research_interests, preferred_keywords, excluded_keywords, publication_titles,
  research_description, residence_country (FK), nationality (FK),
  preferred_countries, execution_countries, languages, preferred_research_roles,
  preferred_support_types, preferred_opportunity_types, minimum_funding,
  preferred_currency, international_collaboration, host_availability,
  institutional_application_capacity, email_verified_at.
- **UserPreferences**: user (1:1), language, notification_language, calendar_type,
  timezone, theme, result_display_settings, notification_preferences,
  recommendation_preferences, history_enabled, saved_search_preferences,
  privacy_settings.

## opportunities

- **Opportunity** (UUID): slug (unique), internal_id (unique), official_id,
  source_record_id, reference_code, record_type, opportunity_type, program (FK),
  parent (self FK), program_name, program_round, program_year, call_code,
  topic_code, previous_round_ids, next_round_ids, related_opportunity_ids,
  alternative_identifiers, canonical_record (self FK), original_title,
  original_language, localized_titles, alternative_titles, short_title,
  localized_summaries, original_source_url, localized_descriptions,
  translation_type, translation_status, translation_reviewed_at,
  available_languages, content_limitations, summary, background,
  problem_statement, research_need, main_objective, secondary_objectives,
  research_questions, expected_outputs, expected_outcomes, deliverables,
  expected_impact, scope, excluded_topics, main_discipline (FK), research_type,
  methodology, technology_readiness_level, classification_codes,
  local_host_required, physical_presence_required, remote_participation_allowed,
  international_participation_allowed, iran_participation_status,
  iran_execution_status, payment_geography_status, geographic_restrictions,
  geographic_notes, eligibility_conditions, eligibility_exceptions,
  eligibility_evidence, unknown_eligibility_items, support_types,
  funding_mechanism, currency, original_currency_label, minimum_amount,
  maximum_amount, fixed_amount, per_project_minimum, per_project_maximum,
  total_program_budget, annual_budget, multi_year_budget, amount_basis,
  funding_duration, number_of_awards, co_funding_required, co_funding_amount,
  co_funding_percentage, indirect_costs_allowed, indirect_cost_rate,
  eligible_costs, ineligible_costs, non_financial_support, payment_method,
  disbursement_schedule, payment_restrictions, financial_notes,
  funding_evidence, original_publication_date, publication_date, first_seen_at,
  last_updated_at, last_reviewed_at, opening_date, reopening_date,
  registration_deadline, pre_registration_deadline,
  expression_of_interest_deadline, short_proposal_deadline,
  full_proposal_deadline, final_submission_deadline, next_required_deadline,
  previous_deadlines, extension_date, evaluation_date, interview_date,
  result_announcement_date, project_start_date, project_end_date,
  project_duration, project_duration_unit, original_timezone, original_calendar,
  date_precision, rolling_acceptance, mandatory_pre_registration,
  official_announcement_url, official_program_url, application_url,
  registration_url, guidelines_url, application_form_url, amendments,
  document_list, required_documents, optional_documents, annexes, faq_url,
  submission_platform, accepted_proposal_languages, submission_instructions,
  application_steps, evaluation_process, public_contact_information,
  source_access_status, last_successful_check_at, last_failed_check_at,
  review_status, review_notes, reviewer_reference, data_provenance,
  conflicting_values, unverified_fields, rights_status, licensing_notes,
  acceptance_status, validity_status, is_extended, has_amendment,
  is_rolling, is_actionable, is_cancelled, is_suspended, is_archived,
  publication_status, published_at, search_text.
- **OpportunitySubtype**: opportunity (FK), subtype.
- **OpportunityKeyword**: opportunity (FK), keyword, normalized_keyword.
- **OpportunityDiscipline**: opportunity (FK), discipline (FK), is_primary.
- **OpportunityOrganization**: opportunity (FK), organization (FK), role, notes.
- **OpportunityCountry**: opportunity (FK), country (FK), role, notes.
- **DateEvent**: opportunity (FK), event_type, label, original_value,
  normalized_value, calendar, timezone, precision, mandatory, status, evidence,
  source_url.
- **FinancialInfo**: opportunity (1:1), mirrors the financial fields above.
- **EligibilityCondition**: opportunity (FK), criterion_type, criterion_title,
  value (JSON), mandatory, verification_status, original_text, language,
  source (FK), document (FK), notes, machine_evaluable, unknown_status.
- **ChangeEvent**: opportunity (FK), event_type, changed_field, old_value,
  new_value, occurred_at, description, evidence_url, version.
- **DeduplicationRecord**: opportunity (1:1), canonical_record (FK),
  source_record_id, external_identifiers, normalized_title, organization_ids,
  program (FK), topic_code, source_url, possible_duplicate_status.
- **OpportunityRelation**: opportunity (FK), related (FK), relation_type, notes.
- **Amendment**: opportunity (FK), title, description, url, published_at,
  document (FK).

## research_needs

- **ResearchNeed** (UUID): slug, title, original_title, original_language,
  localized_titles, short_title, official_id, internal_id, organization (FK),
  country (FK), primary_source (FK), summary, problem_statement, background,
  necessity, main_objective, research_questions, expected_results,
  expected_outputs, applications_of_results, main_discipline (FK), keywords,
  required_research_type, priority, suitable_for_masters, suitable_for_phd,
  collaboration_proposal_allowed, desired_applicant_types, required_degree,
  career_stage, funding_status, funding_information, deadline, publication_date,
  last_reviewed_at, primary_document (FK), public_contact,
  expression_of_interest_url, source_evidence, validity_status, is_actionable,
  supporting_sources, sub_disciplines, persistent_documents,
  related_opportunities, related_needs, publication_status, published_at,
  search_text.

## programs

- **ResearchProgram** (UUID): slug, name, original_name, localized_names,
  short_name, aliases, official_id, description, localized_descriptions,
  objectives, program_year, program_round, total_program_budget, currency,
  original_currency_label, general_dates, general_eligibility, general_documents,
  previous_round_ids, parent_program (FK), main_discipline (FK),
  official_program_url, validity_status, review_notes, sponsor_organizations,
  sources, publication_status, published_at, search_text.
- **ProgramRound**: program (FK), round_label, program_year, description,
  objectives, opening_date, deadline, announcement_date, total_round_budget,
  currency, previous_round (FK), official_url, publication_status.
- **ProgramTopic**: program (FK), round (FK), topic_code, title, description,
  individual_budget, currency, independent_eligibility, individual_deadline,
  application_url, documents, relationship_to_parent_program,
  main_discipline (FK).
- **FundedProject**: title, plus project metadata.

## organizations / geography / disciplines / sources

- **Organization**: name, original_name, name_fa, name_en, short_name, aliases,
  organization_identifier, organization_type, country (FK), city, description,
  localized_descriptions, official_website, languages, public_contact_information,
  research_fields, logo_url, support_types, information_validity_status,
  last_updated_at, source_ids, search_text.
- **OrganizationRoleAssignment**: organization (FK), role, notes.
- **Country**: iso_code (unique), iso3_code (unique), name_fa, name_en,
  original_name, region, continent, aliases, is_active, search_text.
- **Discipline**: parent (self FK), code (unique), name_fa, name_en,
  original_name, aliases, description, classification_system,
  external_classification_code, is_active, search_text.
- **Source**: name, owner, short_name, country (FK), language, base_url,
  listing_url, data_category, opportunity_types, amendment_url_pattern,
  permitted_access_method, license_status, license_document, usage_restrictions,
  license_last_checked_at, coverage_status, last_successful_check_at,
  last_failed_check_at, limitations, description, fallback_method,
  monitoring_schedule, internal_review_owner, public_visibility, status,
  search_text.
- **Document**: content_type/object_id (generic FK), name, document_type,
  url, description, language, source (FK), official, checksum, retrieved_at.
- **EvidenceItem**: content_type/object_id (generic FK), field_name, value,
  source (FK), document (FK), notes, captured_at, confidence.
- **Translation**: content_type/object_id (generic FK), source_language,
  target_language, original_text, translated_text, translation_type,
  translation_status, translator_type, reviewed_at, review_status,
  reviewer_reference, limitations.

## search

- **GlossaryConcept**: slug, name_fa, name_en.
- **GlossaryTerm**: concept (FK), term, normalized_term, language,
  expand_by_default.
- **TermRelation**: from_term (FK), to_term (FK), relationship_type,
  expand_by_default.

## submissions

- **OpportunitySuggestion**: tracking_id, submitted_by (FK), submitter_name,
  submitter_email, title, original_title, original_language, localized_titles,
  summary, background, problem_statement, main_objective, research_questions,
  expected_outputs, organization_names, organization_roles, country_codes,
  main_discipline (FK), discipline_names, keywords, applicant_types,
  academic_degrees, career_stages, geographic_restrictions, support_types,
  currency, minimum_amount, maximum_amount, funding_notes, opening_date,
  deadline, deadline_notes, official_url, application_url, required_documents,
  document_urls, evidence_url, notes, consent, status, review_notes,
  reviewed_by (FK), reviewed_at, published_opportunity (FK).
- **CorrectionRequest**: tracking_id, opportunity (FK), submitted_by (FK),
  report_type, field_name, current_value, suggested_value, description,
  evidence_url, submitter_name, submitter_email, status, reviewed_at,
  resolution, resolution_reason, reviewed_by (FK).
- **ContactMessage**: name, email, subject, category, message, consent, status.

## workspace

- **UserOpportunityState**: user (FK), opportunity (FK), is_saved, is_compared,
  personal_status, personal_notes, next_action, internal_deadline,
  user_reported_submission_date, user_reported_outcome, viewed_at,
  last_viewed_at, saved_at, personal_tags.
- **Folder**: user (FK), name, description, color, icon.
- **FolderItem**: folder (FK), opportunity (FK).
- **PersonalNote**: user (FK), opportunity (FK, nullable), title, body, tag,
  importance, next_action.
- **PlannerTask**: user (FK), opportunity (FK, nullable), title, description,
  priority, status, due_date, reminder_date, notes, completed_at.
- **CalendarEvent**: user (FK), opportunity (FK), task (FK), event_kind, title,
  description, start, end, all_day, timezone, source_event_key.
- **Reminder**: user (FK), opportunity (FK), calendar_event (FK), reminder_type,
  custom_offset_minutes, remind_at, reference_deadline, is_manual, is_active,
  is_cancelled, deduplication_key, notes, last_triggered_at.
- **SavedSearch**: user (FK), name, description, query, filters, collection_type,
  sorting, language, geographic_scope, last_executed_at, last_result_count,
  alert_settings, is_active, public_share_token.
- **AlertRule**: user (FK), saved_search (FK), event_types, frequency, channel,
  language, is_active, last_run_at.
- **Notification**: user (FK), title, description, event_type, opportunity (FK),
  saved_search (FK), occurred_at, read_at, importance, previous_value,
  new_value, action_url, deduplication_key.
- **Watchlist**: user (FK), watch_type, organization (FK), discipline (FK),
  country (FK), program (FK), notify.
- **SearchHistory**: user (FK), query, filters, collection_type, searched_at,
  result_count.
- **ComparisonState**: user (FK), opportunities, name.
- **RecommendationFeedback**: user (FK), opportunity (FK), feedback_type,
  reason, excluded_keyword, excluded_discipline.

## audit

- **AuditLog**: actor (FK, nullable), action, target_type, target_id, metadata,
  created_at.
