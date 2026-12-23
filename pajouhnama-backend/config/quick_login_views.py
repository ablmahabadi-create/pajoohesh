from django.contrib.auth import get_user_model, login
from django.http import HttpResponseRedirect
from django.urls import reverse
from django.contrib.sessions.backends.db import SessionStore
from django.views import View

User = get_user_model()


class QuickAdminLoginView(View):
    """Quick login as admin for development"""
    def get(self, request):
        try:
            user = User.objects.get(username='admin')
            session = SessionStore()
            session['_auth_user_id'] = user.pk
            session['_auth_user_backend'] = 'django.contrib.auth.backends.ModelBackend'
            session['_auth_user_hash'] = ''
            session.save()
            login(request, user)
            return HttpResponseRedirect(reverse('admin:index'))
        except User.DoesNotExist:
            return HttpResponseRedirect('/admin/login/')


class QuickUserLoginView(View):
    """Quick login as regular user for development"""
    def get(self, request):
        try:
            user, created = User.objects.get_or_create(
                username='testuser',
                defaults={'email': 'test@pajouhnama.example', 'is_active': True}
            )
            if not user.check_password('testpass123'):
                user.set_password('testpass123')
                user.save()
            session = SessionStore()
            session['_auth_user_id'] = user.pk
            session['_auth_user_backend'] = 'django.contrib.auth.backends.ModelBackend'
            session['_auth_user_hash'] = ''
            session.save()
            login(request, user)
            return HttpResponseRedirect('/fa/')
        except Exception:
            return HttpResponseRedirect('/')