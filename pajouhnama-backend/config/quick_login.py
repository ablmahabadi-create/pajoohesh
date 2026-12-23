from django.contrib.auth import get_user_model, login
from django.http import HttpResponseRedirect
from django.shortcuts import redirect
from django.contrib.sessions.backends.db import SessionStore

User = get_user_model()


def quick_admin_login(request):
    """Quick login as admin for development"""
    try:
        user = User.objects.get(username='admin')
        session = SessionStore()
        session['_auth_user_id'] = user.pk
        session['_auth_user_backend'] = 'django.contrib.auth.backends.ModelBackend'
        session['_auth_user_hash'] = ''
        session.save()
        login(request, user)
        return HttpResponseRedirect('/admin/')
    except User.DoesNotExist:
        return HttpResponseRedirect('/admin/login/')


def quick_user_login(request):
    """Quick login as regular user for development"""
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
        return HttpResponseRedirect('/admin/')
    except Exception:
        return HttpResponseRedirect('/admin/')