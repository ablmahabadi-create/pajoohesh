from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.test import TestCase
from rest_framework.test import APIClient


class EditorialPanelTests(TestCase):
    base = '/api/v1/editorial/'

    def setUp(self):
        self.client = APIClient()
        self.admin = get_user_model().objects.create_user(username='panel')
        self.admin.groups.add(Group.objects.get_or_create(name='Admin')[0])
        self.plain = get_user_model().objects.create_user(username='plain')

    def test_resource_permissions_and_schema(self):
        for resource in ('opportunities', 'conferences', 'sources', 'conference-indexings'):
            path = self.base + resource + '/form-fields/'
            self.client.force_authenticate(self.plain)
            self.assertEqual(self.client.get(path).status_code, 403)
            self.client.force_authenticate(self.admin)
            fields = self.client.get(path)
            self.assertEqual(fields.status_code, 200)
            names = {field['name'] for field in fields.data}
            self.assertTrue(names)
            self.assertFalse({'version', 'review_status', 'publication_status', 'id'} & names)

    def test_private_source_lifecycle(self):
        self.client.force_authenticate(self.admin)
        base = self.base + 'sources/'
        created = self.client.post(base, {'name': 'Candidate'}, format='json')
        self.assertEqual(created.status_code, 201, created.data)
        path = base + str(created.data['id']) + '/'
        self.assertEqual(self.client.get(path + 'edit-data/').data['name'], 'Candidate')
        self.client.force_authenticate(self.plain)
        self.assertEqual(self.client.delete(path + 'candidate/').status_code, 403)
        self.client.force_authenticate(self.admin)
        for visible in (True, False):
            update = self.client.patch(path, {'public_visibility': visible}, format='json')
            self.assertEqual(update.status_code, 200, update.data)
            result = self.client.delete(path + 'candidate/')
            self.assertEqual(result.status_code, 400 if visible else 204, result.data)
        self.assertEqual(self.client.get(path).status_code, 404)

    def test_role_matrix_for_editorial_endpoints(self):
        url = self.base + 'opportunities/'
        for name, expected in (('Editor', 200), ('Reviewer', 200), ('Source Manager', 403), ('Support', 403)):
            role_user = get_user_model().objects.create_user(username='role-' + name)
            role_user.groups.add(Group.objects.get_or_create(name=name)[0])
            self.client.force_authenticate(role_user)
            with self.subTest(role=name):
                self.assertEqual(self.client.get(url).status_code, expected)
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.get(url).status_code, 200)

    def test_import_permissions(self):
        for name in ('Reviewer', 'Source Manager'):
            role_user = get_user_model().objects.create_user(username='import-' + name)
            role_user.groups.add(Group.objects.get_or_create(name=name)[0])
            self.client.force_authenticate(role_user)
            with self.subTest(role=name):
                self.assertEqual(self.client.post(self.base + 'import/opportunities/', {}, format='json').status_code, 403)
        editor = get_user_model().objects.create_user(username='import-Editor')
        editor.groups.add(Group.objects.get_or_create(name='Editor')[0])
        self.client.force_authenticate(editor)
        self.assertNotEqual(self.client.post(self.base + 'import/opportunities/', {}, format='json').status_code, 403)

    def test_unprivileged_mutations_denied(self):
        self.client.force_authenticate(self.plain)
        uid = '12345678-1234-4234-8234-123456789abc'
        routes = ['import/opportunities/', f'import/batches/{uid}/rollback/',
                  f'corrections/{uid}/resolve/', f'conference-indexings/{uid}/verify/']
        for kind in ('submissions', 'record-suggestions'):
            routes.extend(f'{kind}/{uid}/{decision}/' for decision in ('approve', 'reject'))
        for kind in ('opportunities', 'conferences'):
            routes.extend(f'{kind}/{uid}/{action}/' for action in (
                'review', 'archive', 'publish', 'revisions',
                f'revisions/{uid}/review', f'revisions/{uid}/publish'))
        for kind in ('opportunities', 'conferences', 'sources', 'conference-indexings'):
            routes.append(kind + '/')
            self.assertEqual(self.client.patch(self.base + kind + '/' + uid + '/').status_code, 403)
        for route in routes:
            with self.subTest(route=route):
                self.assertEqual(self.client.post(self.base + route).status_code, 403)

    def test_draft_conflicts_and_queue(self):
        self.client.force_authenticate(self.admin)
        base = self.base + 'conferences/'
        created = self.client.post(base, {'title_fa': 'آزمایش', 'title_en': 'Panel QA', 'scope': 'international',
                                          'attendance_mode': 'hybrid'}, format='json')
        self.assertEqual(created.status_code, 201, created.data)
        path = base + str(created.data['id']) + '/'
        form = self.client.get(path + 'edit-data/').data
        self.assertEqual(form['publication_status'], 'draft')
        self.assertEqual(self.client.get(base + '?queue=all').data['results'][0]['publication_status'], 'draft')
        self.assertEqual(self.client.get(base + '?queue=revisions').data['count'], 0)
        tag = f'"{form["version"]}"'
        patch = {'title_en': 'Edited'}
        self.assertEqual(self.client.patch(path, patch, format='json', HTTP_IF_MATCH=tag).status_code, 200)
        self.assertEqual(self.client.patch(path, patch, format='json', HTTP_IF_MATCH=tag).status_code, 409)
        self.assertEqual(self.client.post(path + 'review/', {}, HTTP_IF_MATCH=tag).status_code, 409)
        self.assertEqual(self.client.delete(path + 'draft/', HTTP_IF_MATCH=tag).status_code, 409)
        self.client.force_authenticate(self.plain)
        self.assertEqual(self.client.delete(path + 'draft/').status_code, 403)
        self.client.force_authenticate(self.admin)
        tag = str(form['version'] + 1)
        self.assertEqual(self.client.delete(path + 'draft/', HTTP_IF_MATCH=tag).status_code, 204)
