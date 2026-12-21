# Database ERD

Textual entity-relationship overview. All relationships are enforced by Django
foreign keys unless noted.

## Core content

```
Country 1---* Organization
Country 1---* Source
Country 1---* OpportunityCountry *---1 Opportunity
Discipline 1---* Discipline (parent/children)
Discipline 1---* OpportunityDiscipline *---1 Opportunity
Organization 1---* OrganizationRoleAssignment
Organization 1---* OpportunityOrganization *---1 Opportunity

ResearchProgram 1---* ProgramRound
ResearchProgram 1---* ProgramTopic
ResearchProgram 1---* Opportunity
ProgramRound *---1 ProgramRound (previous_round)
ProgramTopic *---1 ProgramRound

Opportunity 1---* DateEvent
Opportunity 1---1 FinancialInfo
Opportunity 1---* EligibilityCondition
Opportunity 1---* ChangeEvent
Opportunity 1---1 DeduplicationRecord
Opportunity 1---* Amendment
Opportunity 1---* OpportunityKeyword
Opportunity 1---* OpportunitySubtype
Opportunity *---* Opportunity (OpportunityRelation)
Opportunity *---1 Opportunity (canonical_record)

ResearchNeed *---1 Organization
ResearchNeed *---1 Country
ResearchNeed *---1 Discipline
ResearchNeed *---* ResearchNeed (related_needs)
ResearchNeed *---* Opportunity (related_opportunities)

Source 1---* Document (generic content_object)
Source 1---* EvidenceItem (generic content_object)
Source 1---* Translation (generic content_object)
```

## Search

```
GlossaryConcept 1---* GlossaryTerm
GlossaryTerm 1---* TermRelation *---1 GlossaryTerm
```

## Accounts and workspace

```
User 1---1 UserProfile
User 1---1 UserPreferences
User 1---* UserOpportunityState *---1 Opportunity
User 1---* Folder 1---* FolderItem *---1 Opportunity
User 1---* PersonalNote *---1 Opportunity (nullable)
User 1---* PlannerTask *---1 Opportunity (nullable)
User 1---* CalendarEvent *---1 Opportunity / PlannerTask (nullable)
User 1---* Reminder *---1 Opportunity / CalendarEvent (nullable)
User 1---* SavedSearch 1---* AlertRule
User 1---* Notification *---1 Opportunity / SavedSearch (nullable)
User 1---* Watchlist *---1 Organization / Discipline / Country / ResearchProgram
User 1---* SearchHistory
User 1---* ComparisonState
User 1---* RecommendationFeedback *---1 Opportunity
```

## Submissions and audit

```
User 1---* OpportunitySuggestion
User 1---* CorrectionRequest *---1 Opportunity (nullable)
User 1---* ContactMessage
User 1---* AuditLog (actor, nullable)
```

## Notes

- `Notification` has a unique constraint on `(user, deduplication_key)`.
- `UserOpportunityState` has a unique constraint on `(user, opportunity)`.
- `Folder` has a unique constraint on `(user, name)`.
- `FolderItem` has a unique constraint on `(folder, opportunity)`.
- `OpportunityCountry`, `OpportunityOrganization` include a `role` in their
  uniqueness constraints.
