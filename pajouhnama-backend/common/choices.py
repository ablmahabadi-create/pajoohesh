from django.db import models


class RecordType(models.TextChoices):
    OPPORTUNITY = "opportunity", "Research Opportunity"
    NEED = "research_need", "Research Need"
    PROGRAM = "research_program", "Research Program"
    FUNDED_PROJECT = "funded_project", "Funded Project"


class OpportunityType(models.TextChoices):
    COMMISSIONED_RESEARCH = "commissioned_research", "Commissioned Research Project"
    RFP = "rfp", "RFP"
    OPEN_GRANT = "open_grant", "Open Grant"
    THEMATIC_GRANT = "thematic_grant", "Thematic Grant"
    SEED_GRANT = "seed_grant", "Seed Grant"
    COLLABORATIVE_GRANT = "collaborative_grant", "Collaborative Research Grant"
    DATA_PUBLICATION = "data_publication", "Data Publication Support"
    RESEARCH_CONTRACT = "research_contract", "Research Contract"
    RESEARCH_TENDER = "research_tender", "Research Tender"
    FEASIBILITY_STUDY = "feasibility_study", "Feasibility Study"
    EVALUATION_PROJECT = "evaluation_project", "Evaluation Project"
    RND = "rnd", "Research and Development"
    MASTERS_THESIS = "masters_thesis", "Master Thesis Support"
    PHD_DISSERTATION = "phd_dissertation", "PhD Dissertation Support"
    FUNDED_PHD_POSITION = "funded_phd_position", "Funded PhD Position"
    POSTDOC = "postdoc", "Postdoctoral Fellowship"
    VISITING_FELLOWSHIP = "visiting_fellowship", "Visiting Fellowship"
    RESEARCH_TRAVEL = "research_travel", "Research Travel"
    INNOVATION_CHALLENGE = "innovation_challenge", "Innovation Challenge"
    RESEARCH_AWARD = "research_award", "Research Award"
    LAB_EQUIPMENT = "lab_equipment", "Laboratory Equipment"
    DATASET = "dataset", "Dataset"
    COMPUTING_INFRASTRUCTURE = "computing_infrastructure", "Computing Infrastructure"
    RESEARCH_PARTNER = "research_partner", "Research Partner Search"
    INTERNATIONAL_COLLABORATION = "international_collaboration", "International Collaboration"
    UNIVERSITY_INDUSTRY = "university_industry", "University-Industry Collaboration"
    UNFUNDED_NEED = "unfunded_need", "Research Need Without Announced Funding"
    ORGANIZATION_PRIORITY = "organization_priority", "Organization Research Priority"
    NON_FINANCIAL_SUPPORT = "non_financial_support", "Non-financial Support"
    OTHER = "other", "Other"


class PublicationStatus(models.TextChoices):
    DRAFT = "draft", "Draft"
    PENDING_REVIEW = "pending_review", "Pending Review"
    PUBLISHED = "published", "Published"
    REJECTED = "rejected", "Rejected"
    WITHDRAWN = "withdrawn", "Withdrawn"
    ARCHIVED = "archived", "Archived"


class AcceptanceStatus(models.TextChoices):
    UPCOMING = "upcoming", "Upcoming"
    OPEN = "open", "Open"
    ROLLING = "rolling", "Rolling"
    CLOSED = "closed", "Closed"
    SUSPENDED = "suspended", "Suspended"
    CANCELLED = "cancelled", "Cancelled"


class ValidityStatus(models.TextChoices):
    VERIFIED = "verified", "Verified"
    NEEDS_REVIEW = "needs_review", "Needs Review"
    CONFLICTING = "conflicting", "Conflicting"
    OUTDATED = "outdated", "Outdated"
    UNKNOWN = "unknown", "Unknown"


class AccessStatus(models.TextChoices):
    AVAILABLE = "available", "Available"
    UNAVAILABLE = "unavailable", "Unavailable"
    UNKNOWN = "unknown", "Unknown"


class OrganizationRole(models.TextChoices):
    FUNDER = "funder", "Funder"
    COMMISSIONER = "commissioner", "Commissioner"
    PROGRAM_MANAGER = "program_manager", "Program Manager"
    HOST = "host", "Host"
    PUBLISHER = "publisher", "Publisher"
    APPLICATION_RECEIVER = "application_receiver", "Application Receiver"
    RESEARCH_PARTNER = "research_partner", "Research Partner"
    PARTNER = "partner", "Partner"


class GeographyRole(models.TextChoices):
    SPONSOR = "sponsor", "Sponsor"
    PUBLISHER = "publisher", "Publisher"
    HOST = "host", "Host"
    ELIGIBLE_APPLICANT = "eligible_applicant", "Eligible Applicant"
    ELIGIBLE_PROJECT = "eligible_project", "Eligible Project"
    ELIGIBLE_RESIDENCE = "eligible_residence", "Eligible Residence"
    ELIGIBLE_NATIONALITY = "eligible_nationality", "Eligible Nationality"
    EXCLUDED = "excluded", "Excluded"


class SupportType(models.TextChoices):
    GRANT = "grant", "Grant"
    RESEARCH_CONTRACT = "research_contract", "Research Contract"
    LOAN = "loan", "Loan"
    AWARD = "award", "Award"
    FELLOWSHIP = "fellowship", "Fellowship"
    CASH_SUPPORT = "cash_support", "Cash Support"
    NON_FINANCIAL = "non_financial", "Non-financial Support"
    EQUIPMENT = "equipment", "Equipment"
    DATA = "data", "Data"
    COMPUTING = "computing_infrastructure", "Computing Infrastructure"
    TRAVEL = "travel", "Travel"
    ACCOMMODATION = "accommodation", "Accommodation"
    RESEARCHER_SALARY = "researcher_salary", "Researcher Salary"
    MIXED = "mixed", "Mixed Support"
    UNKNOWN = "unknown", "Unknown"


class ApplicantType(models.TextChoices):
    INDIVIDUAL = "individual", "Individual"
    STUDENT = "student", "Student"
    INDEPENDENT_RESEARCHER = "independent_researcher", "Independent Researcher"
    FACULTY_MEMBER = "faculty_member", "Faculty Member"
    PROFESSOR = "professor", "Professor"
    POSTDOCTORAL_RESEARCHER = "postdoctoral_researcher", "Postdoctoral Researcher"
    UNIVERSITY = "university", "University"
    RESEARCH_INSTITUTE = "research_institute", "Research Institute"
    COMPANY = "company", "Company"
    KNOWLEDGE_BASED_COMPANY = "knowledge_based_company", "Knowledge-based Company"
    STARTUP = "startup", "Startup"
    GOVERNMENT_ORGANIZATION = "government_organization", "Government Organization"
    NGO = "ngo", "NGO"
    CHARITY = "charity", "Charity"
    RESEARCH_GROUP = "research_group", "Research Group"
    CONSORTIUM = "consortium", "Consortium"
    LEGAL_ENTITY = "legal_entity", "Legal Entity"
    OTHER = "other", "Other"
    UNKNOWN = "unknown", "Unknown"


class AcademicDegree(models.TextChoices):
    BACHELOR = "bachelor", "Bachelor"
    MASTER = "master", "Master"
    PHD = "phd", "PhD"
    POSTDOC = "postdoc", "Postdoctoral"
    NO_RESTRICTION = "no_restriction", "No Restriction"
    UNKNOWN = "unknown", "Unknown"


class CareerStage(models.TextChoices):
    EARLY_CAREER = "early_career", "Early Career Researcher"
    MID_CAREER = "mid_career", "Mid-career Researcher"
    SENIOR = "senior", "Senior Researcher"
    ASSISTANT_PROFESSOR = "assistant_professor", "Assistant Professor"
    ASSOCIATE_PROFESSOR = "associate_professor", "Associate Professor"
    PROFESSOR = "professor", "Professor"
    NO_RESTRICTION = "no_restriction", "No Restriction"
    UNKNOWN = "unknown", "Unknown"


class EligibilityResult(models.TextChoices):
    COMPATIBLE = "compatible", "Compatible"
    MISMATCH = "mismatch", "Mismatch"
    NEEDS_REVIEW = "needs_review", "Unknown / Needs Review"


class TranslationType(models.TextChoices):
    ORIGINAL = "original", "Original"
    MACHINE = "machine_translated", "Machine Translated"
    HUMAN = "human_translated", "Human Translated"
    REVIEWED = "reviewed", "Reviewed"
    PARTIALLY_REVIEWED = "partially_reviewed", "Partially Reviewed"


class DateEventType(models.TextChoices):
    PUBLICATION = "publication", "Publication"
    OPENING = "opening", "Opening"
    REOPENING = "reopening", "Reopening"
    REGISTRATION_DEADLINE = "registration_deadline", "Registration Deadline"
    PRE_REGISTRATION_DEADLINE = "pre_registration_deadline", "Pre-registration Deadline"
    EXPRESSION_OF_INTEREST = "expression_of_interest", "Expression of Interest"
    SHORT_PROPOSAL_DEADLINE = "short_proposal_deadline", "Short Proposal Deadline"
    FULL_PROPOSAL_DEADLINE = "full_proposal_deadline", "Full Proposal Deadline"
    FINAL_SUBMISSION_DEADLINE = "final_submission_deadline", "Final Submission Deadline"
    EXTENSION = "extension", "Extension"
    EVALUATION = "evaluation", "Evaluation"
    INTERVIEW = "interview", "Interview"
    RESULT_ANNOUNCEMENT = "result_announcement", "Result Announcement"
    PROJECT_START = "project_start", "Project Start"
    PROJECT_END = "project_end", "Project End"
    OTHER = "other", "Other"


class DatePrecision(models.TextChoices):
    EXACT = "exact", "Exact"
    DAY = "day", "Day"
    MONTH = "month", "Month"
    YEAR = "year", "Year"
    APPROXIMATE = "approximate", "Approximate"
    UNKNOWN = "unknown", "Unknown"


class SourceStatus(models.TextChoices):
    CANDIDATE = "candidate", "Candidate"
    UNDER_REVIEW = "under_review", "Under Review"
    ACTIVE = "active", "Active"
    STOPPED = "stopped", "Stopped"
    UNAVAILABLE = "unavailable", "Unavailable"
    LICENSE_REQUIRED = "license_required", "License Required"
    LIMITED_COVERAGE = "limited_coverage", "Limited Coverage"
    UNKNOWN = "unknown", "Unknown"


class PersonalStatus(models.TextChoices):
    SAVED = "saved", "Saved"
    REVIEWING = "reviewing", "Reviewing"
    NEEDS_CLARIFICATION = "needs_clarification", "Needs Clarification"
    PREPARING = "preparing", "Preparing"
    READY_TO_SUBMIT = "ready_to_submit", "Ready to Submit"
    SUBMITTED = "submitted", "Submitted"
    AWAITING_RESULT = "awaiting_result", "Awaiting Result"
    ACCEPTED = "accepted", "Accepted"
    REJECTED = "rejected", "Rejected"
    WITHDRAWN = "withdrawn", "Withdrawn"
    OUTCOME_RECEIVED = "outcome_received", "Outcome Received"
    PERSONAL_ARCHIVE = "personal_archive", "Personal Archive"


class TaskPriority(models.TextChoices):
    LOW = "low", "Low"
    NORMAL = "normal", "Normal"
    HIGH = "high", "High"
    URGENT = "urgent", "Urgent"


class TaskStatus(models.TextChoices):
    PENDING = "pending", "Pending"
    IN_PROGRESS = "in_progress", "In Progress"
    COMPLETED = "completed", "Completed"
    CANCELLED = "cancelled", "Cancelled"


class ReminderType(models.TextChoices):
    SAME_DAY = "same_day", "Same Day"
    ONE_DAY_BEFORE = "one_day_before", "One Day Before"
    THREE_DAYS_BEFORE = "three_days_before", "Three Days Before"
    ONE_WEEK_BEFORE = "one_week_before", "One Week Before"
    TWO_WEEKS_BEFORE = "two_weeks_before", "Two Weeks Before"
    ONE_MONTH_BEFORE = "one_month_before", "One Month Before"
    CUSTOM = "custom", "Custom"


class AlertEvent(models.TextChoices):
    NEW_OPPORTUNITY = "new_opportunity", "New Opportunity"
    EXTENSION = "extension", "Extension"
    DEADLINE_CHANGED = "deadline_changed", "Deadline Changed"
    FUNDING_CHANGED = "funding_changed", "Funding Changed"
    ELIGIBILITY_CHANGED = "eligibility_changed", "Eligibility Changed"
    DOCUMENTS_CHANGED = "documents_changed", "Documents Changed"
    SUSPENDED = "suspended", "Suspended"
    CANCELLED = "cancelled", "Cancelled"
    REOPENED = "reopened", "Reopened"
    NEW_ROUND = "new_round", "New Round"
    UPCOMING_DEADLINE = "upcoming_deadline", "Upcoming Deadline"


class AlertFrequency(models.TextChoices):
    IMMEDIATE = "immediate", "Immediate"
    DAILY = "daily", "Daily"
    WEEKLY = "weekly", "Weekly"
    MONTHLY = "monthly", "Monthly"
    IMPORTANT_ONLY = "important_only", "Important Changes Only"


class NotificationChannel(models.TextChoices):
    IN_APP = "in_app", "In-App Notification"
    EMAIL = "email", "Email"
    DIGEST = "digest", "Digest"


class WatchlistType(models.TextChoices):
    ORGANIZATION = "organization", "Organization"
    DISCIPLINE = "discipline", "Discipline"
    COUNTRY = "country", "Country"
    PROGRAM = "program", "Research Program"


class FeedbackType(models.TextChoices):
    IRRELEVANT = "irrelevant", "Irrelevant"
    TOO_EXPENSIVE = "too_expensive", "Too Expensive"
    WRONG_COUNTRY = "wrong_country", "Wrong Country"
    WRONG_DISCIPLINE = "wrong_discipline", "Wrong Discipline"
    OTHER = "other", "Other"


class SubmissionStatus(models.TextChoices):
    RECEIVED = "received", "Received"
    VALIDATED = "validated", "Validated"
    REVIEW = "review", "Under Review"
    VERIFIED = "verified", "Verified"
    APPROVED = "approved", "Approved"
    REJECTED = "rejected", "Rejected"
    PUBLISHED = "published", "Published"
    RETURNED = "returned", "Returned for Correction"


class CorrectionType(models.TextChoices):
    WRONG_TITLE = "wrong_title", "Wrong Title"
    WRONG_TRANSLATION = "wrong_translation", "Wrong Translation"
    WRONG_AMOUNT = "wrong_amount", "Wrong Amount"
    WRONG_CURRENCY = "wrong_currency", "Wrong Currency"
    WRONG_DEADLINE = "wrong_deadline", "Wrong Deadline"
    UNDECLARED_EXTENSION = "undeclared_extension", "Undeclared Extension"
    CLOSED_CALL = "closed_call", "Closed Call"
    CANCELLED_CALL = "cancelled_call", "Cancelled Call"
    BROKEN_LINK = "broken_link", "Broken Link"
    WRONG_ELIGIBILITY = "wrong_eligibility", "Wrong Eligibility"
    WRONG_GEOGRAPHY = "wrong_geography", "Wrong Geography"
    DUPLICATE = "duplicate", "Duplicate"
    INVALID_SOURCE = "invalid_source", "Invalid Source"
    INCOMPLETE = "incomplete", "Incomplete Information"
    COPYRIGHT = "copyright", "Copyright Issue"
    CORRECTION_REQUEST = "correction_request", "Correction Request"
    DELETION_REQUEST = "deletion_request", "Deletion Request"
    OTHER = "other", "Other"


class ContactStatus(models.TextChoices):
    NEW = "new", "New"
    IN_PROGRESS = "in_progress", "In Progress"
    RESOLVED = "resolved", "Resolved"
    CLOSED = "closed", "Closed"


class RelationshipType(models.TextChoices):
    EXACT_EQUIVALENT = "exact_equivalent", "Exact Equivalent"
    SYNONYM = "synonym", "Synonym"
    ACRONYM = "acronym", "Acronym"
    RELATED_CONCEPT = "related_concept", "Related Concept"
    BROADER_TERM = "broader_term", "Broader Term"
    NARROWER_TERM = "narrower_term", "Narrower Term"


class DeduplicationStatus(models.TextChoices):
    UNIQUE = "unique", "Unique"
    POSSIBLE_DUPLICATE = "possible_duplicate", "Possible Duplicate"
    CANONICAL = "canonical", "Canonical"
    MERGED = "merged", "Merged"


class Importance(models.TextChoices):
    LOW = "low", "Low"
    NORMAL = "normal", "Normal"
    HIGH = "high", "High"
    URGENT = "urgent", "Urgent"


class ConferenceEventType(models.TextChoices):
    CONFERENCE = "conference", "Conference"
    CONGRESS = "congress", "Congress"
    SYMPOSIUM = "symposium", "Symposium"
    WORKSHOP = "workshop", "Workshop"
    SEMINAR = "seminar", "Seminar"
    FORUM = "forum", "Forum"
    COLLOQUIUM = "colloquium", "Colloquium"
    OTHER = "other", "Other"


class ConferenceScope(models.TextChoices):
    NATIONAL = "national", "National"
    INTERNATIONAL = "international", "International"


class AttendanceMode(models.TextChoices):
    IN_PERSON = "in_person", "In person"
    ONLINE = "online", "Online"
    HYBRID = "hybrid", "Hybrid"


class ConferenceIndexName(models.TextChoices):
    SCOPUS = "scopus", "Scopus"
    WEB_OF_SCIENCE = "web_of_science", "Web of Science"
    ISC = "isc", "ISC"
    CIVILICA = "civilica", "Civilica"
    OTHER = "other", "Other"


class IndexVerificationStatus(models.TextChoices):
    ORGANIZER_CLAIM = "organizer_claim", "Claimed by organizer (not verified)"
    INDEPENDENTLY_VERIFIED = "independently_verified", "Independently verified"
    REJECTED = "rejected", "Claim rejected"
    UNKNOWN = "unknown", "Unknown"
