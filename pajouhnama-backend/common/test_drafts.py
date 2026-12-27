from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from rest_framework.test import APITestCase


class DraftTests(APITestCase):
    def test_permissions_validation_and_versions(self):
        user = get_user_model().objects.create_user(username='draft-test')
        self.client.force_authenticate(user)
        admin = Group.objects.get_or_create(name='Admin')[0]
        editor = Group.objects.get_or_create(name='Editor')[0]
        for kind, data in [('opportunities', dict(slug='test', internal_id='test', original_title='Test', opportunity_type='open_grant')), ('conferences', dict(title_fa='آزمون'))]:
            url = f'/api/v1/editorial/{kind}/'
            user.groups.clear()
            self.assertEqual(self.client.get(url).status_code, 403)
            self.assertEqual(self.client.post(url, data).status_code, 403)
            user.groups.add(admin)
            self.assertEqual(self.client.post(url, {}).status_code, 400)
            response = self.client.post(url, data, format='json')
            self.assertEqual(response.status_code, 201, response.data)
            detail = url + str(response.data['id']) + '/'
            self.assertEqual(self.client.get(url).data['results'][0]['version'], 1)
            user.groups.clear()
            self.assertEqual(self.client.get(detail).status_code, 403)
            self.assertEqual(self.client.patch(detail, data).status_code, 403)
            user.groups.add(admin)
            self.assertEqual(self.client.patch(detail, dict(data, version=1), format='json').status_code, 200)
            self.assertEqual(self.client.patch(detail, data, HTTP_IF_MATCH='"1"').status_code, 409)
            user.groups.set([editor])
            self.assertEqual(self.client.delete(detail, HTTP_IF_MATCH='2').status_code, 405)
            self.assertEqual(self.client.delete(detail + 'draft/', HTTP_IF_MATCH='2').status_code, 403)
            user.groups.set([admin])
            self.assertEqual(self.client.delete(detail + 'draft/', HTTP_IF_MATCH='1').status_code, 409)
            self.assertEqual(self.client.delete(detail + 'draft/', HTTP_IF_MATCH='2').status_code, 204)
            self.assertEqual(self.client.get(detail).status_code, 404)
