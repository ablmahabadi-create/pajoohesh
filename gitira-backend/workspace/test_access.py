from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from workspace.models import Folder


class FolderAccessTests(TestCase):
    def test_cannot_add_to_another_users_folder(self):
        user = get_user_model().objects.create_user(username="user")
        other = get_user_model().objects.create_user(username="other")
        folder = Folder.objects.create(user=other, name="private")
        from opportunities.models import Opportunity
        opportunity = Opportunity.objects.create(slug="access", internal_id="access", original_title="Test", opportunity_type="open_grant")
        client = APIClient()
        client.force_authenticate(user=user)
        response = client.post("/api/v1/me/folder-items/", {"folder": str(folder.pk), "opportunity": str(opportunity.pk)})
        self.assertEqual(response.status_code, 400)
