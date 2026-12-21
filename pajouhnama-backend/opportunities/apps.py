from django.apps import AppConfig


class OpportunitiesConfig(AppConfig):
    name = 'opportunities'

    def ready(self):
        from . import signals

        return signals
