from django.db.models.signals import m2m_changed, post_delete, post_save
from django.dispatch import receiver

from disciplines.models import Discipline
from geography.models import Country
from organizations.models import Organization
from research_needs.models import ResearchNeed

from .models import Opportunity, OpportunityCountry, OpportunityDiscipline, OpportunityKeyword, OpportunityOrganization


@receiver(post_save, sender=OpportunityKeyword)
@receiver(post_delete, sender=OpportunityKeyword)
@receiver(post_save, sender=OpportunityCountry)
@receiver(post_delete, sender=OpportunityCountry)
@receiver(post_save, sender=OpportunityDiscipline)
@receiver(post_delete, sender=OpportunityDiscipline)
@receiver(post_save, sender=OpportunityOrganization)
@receiver(post_delete, sender=OpportunityOrganization)
def refresh_opportunity_search(sender, instance, **kwargs):
    opportunity = Opportunity.objects.filter(pk=instance.opportunity_id).first()
    if opportunity:
        opportunity.refresh_search_text()


@receiver(m2m_changed, sender=Opportunity.countries.through)
@receiver(m2m_changed, sender=Opportunity.disciplines.through)
@receiver(m2m_changed, sender=Opportunity.organizations.through)
def refresh_many_to_many_search(sender, instance, action, reverse, pk_set, **kwargs):
    if reverse:
        if action == "pre_clear":
            instance._search_opportunity_ids = list(instance.opportunities.values_list("pk", flat=True))
        if action in {"post_add", "post_remove", "post_clear"}:
            identifiers = getattr(instance, "_search_opportunity_ids", []) if action == "post_clear" else pk_set
            for opportunity in Opportunity.objects.filter(pk__in=identifiers or []):
                opportunity.refresh_search_text()
    elif action in {"post_add", "post_remove", "post_clear"}:
        instance.refresh_search_text()


@receiver(post_save, sender=Country)
@receiver(post_save, sender=Discipline)
@receiver(post_save, sender=Organization)
def refresh_related_search(sender, instance, **kwargs):
    for opportunity in instance.opportunities.all().distinct():
        opportunity.refresh_search_text()
    if sender is Country:
        needs = ResearchNeed.objects.filter(country=instance)
    elif sender is Discipline:
        needs = ResearchNeed.objects.filter(main_discipline=instance)
    else:
        needs = ResearchNeed.objects.filter(organization=instance)
    for need in needs.iterator():
        need.refresh_search_text()
