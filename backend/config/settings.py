
"""
Django settings for config project.
"""

import os
from datetime import timedelta
from pathlib import Path
from urllib.parse import urlsplit

import dj_database_url

BASE_DIR = Path(__file__).resolve().parent.parent


def get_django_environment(environ):
    environment = environ.get('DJANGO_ENV', '').strip().lower()
    is_render = environ.get('RENDER', '').strip().lower() == 'true'

    if not environment:
        if is_render:
            raise RuntimeError('DJANGO_ENV must be set to production on Render.')
        return 'local'

    if environment not in {'local', 'production'}:
        raise RuntimeError("DJANGO_ENV must be either 'local' or 'production'.")

    if is_render and environment != 'production':
        raise RuntimeError('DJANGO_ENV must be production on Render.')

    return environment


# Debug configuration

def build_debug_config(environ):
    debug = environ.get('DJANGO_DEBUG', 'false').strip().lower() == 'true'
    is_production = get_django_environment(environ) == 'production'

    if is_production and debug:
        raise RuntimeError('DJANGO_DEBUG must be false in production.')

    return debug


DEBUG = build_debug_config(os.environ)

ALLOWED_HOSTS = [
    host.strip()
    for host in os.getenv(
        'DJANGO_ALLOWED_HOSTS',
        '127.0.0.1,localhost'
    ).split(',')
    if host.strip()
]


# Applications

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'corsheaders',
    'rest_framework',
    'rest_framework_simplejwt',
    'portfolio',
    'contact',
]


# Middleware

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]


ROOT_URLCONF = 'config.urls'


# Templates

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'config.wsgi.application'


# Database configuration

def build_database_config(environ, base_dir):
    database_url = environ.get('DATABASE_URL', '').strip()
    is_production = get_django_environment(environ) == 'production'

    if is_production and not database_url:
        raise RuntimeError('DATABASE_URL is required in production.')

    if is_production:
        database = dj_database_url.parse(
            database_url,
            conn_max_age=0,
            ssl_require=True,
        )

        if database['ENGINE'] != 'django.db.backends.postgresql':
            raise RuntimeError('DATABASE_URL must use a PostgreSQL URL.')

        return {'default': database}

    if environ.get('MYSQL_DATABASE'):
        return {
            'default': {
                'ENGINE': 'django.db.backends.mysql',
                'NAME': environ.get('MYSQL_DATABASE'),
                'USER': environ.get('MYSQL_USER', 'root'),
                'PASSWORD': environ.get('MYSQL_PASSWORD', ''),
                'HOST': environ.get('MYSQL_HOST', '127.0.0.1'),
                'PORT': environ.get('MYSQL_PORT', '3306'),
                'OPTIONS': {'charset': 'utf8mb4'},
            }
        }

    return {
        'default': {
            'ENGINE': 'django.db.backends.sqlite3',
            'NAME': base_dir / 'db.sqlite3',
        }
    }


DATABASES = build_database_config(os.environ, BASE_DIR)


# Storage configuration

def build_storage_config(environ):

    staticfiles_storage = {
        'BACKEND': 'whitenoise.storage.CompressedManifestStaticFilesStorage',
    }

    if get_django_environment(environ) != 'production':
        return {
            'default': {
                'BACKEND': 'django.core.files.storage.FileSystemStorage',
            },
            'staticfiles': staticfiles_storage,
        }

    required_variables = (
        'AWS_ACCESS_KEY_ID',
        'AWS_SECRET_ACCESS_KEY',
        'AWS_STORAGE_BUCKET_NAME',
        'AWS_S3_REGION_NAME',
        'AWS_S3_ENDPOINT_URL',
    )

    missing_variables = [
        name for name in required_variables
        if not environ.get(name, '').strip()
    ]

    if missing_variables:
        raise RuntimeError(
            'R2 storage requires environment variables: '
            + ', '.join(missing_variables)
        )

    region_name = environ['AWS_S3_REGION_NAME'].strip()

    if region_name != 'auto':
        raise RuntimeError("AWS_S3_REGION_NAME must be 'auto'.")

    endpoint_url = environ['AWS_S3_ENDPOINT_URL'].strip().rstrip('/')

    try:
        endpoint = urlsplit(endpoint_url)
    except ValueError as exc:
        raise RuntimeError(
            'AWS_S3_ENDPOINT_URL must be a valid HTTPS endpoint.'
        ) from exc

    if (
        endpoint.scheme.lower() != 'https'
        or not endpoint.hostname
        or endpoint.username
        or endpoint.password
        or endpoint.query
        or endpoint.fragment
    ):
        raise RuntimeError(
            'AWS_S3_ENDPOINT_URL must be an HTTPS endpoint without credentials, query, or fragment.'
        )

    return {
        'default': {
            'BACKEND': 'storages.backends.s3.S3Storage',
            'OPTIONS': {
                'access_key': environ['AWS_ACCESS_KEY_ID'].strip(),
                'secret_key': environ['AWS_SECRET_ACCESS_KEY'].strip(),
                'bucket_name': environ['AWS_STORAGE_BUCKET_NAME'].strip(),
                'region_name': region_name,
                'endpoint_url': endpoint_url,
                'signature_version': 's3v4',
                'use_ssl': True,
                'verify': True,
                'default_acl': None,
                'querystring_auth': True,
                'querystring_expire': 900,
                'file_overwrite': False,
            },
        },
        'staticfiles': staticfiles_storage,
    }


# Secret key

SECRET_KEY = os.getenv('DJANGO_SECRET_KEY')

if not SECRET_KEY:
    if get_django_environment(os.environ) == 'production':
        raise RuntimeError('DJANGO_SECRET_KEY is required in production.')

    SECRET_KEY = 'django-insecure-local-development-only'


# Password validation

AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]


# Internationalization

LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True


# Static files

STATIC_URL = 'static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'

MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

STORAGES = build_storage_config(os.environ)


# CORS

CORS_ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        'CORS_ALLOWED_ORIGINS',
        'http://localhost:5173,http://127.0.0.1:5173',
    ).split(',')
    if origin.strip()
]

CORS_ALLOW_CREDENTIALS = True


# Django REST Framework

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.AllowAny',
    ),
    'DEFAULT_THROTTLE_RATES': {
        'contact_submission': '5/hour',
    },
}


# JWT

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=30),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=1),
    'ROTATE_REFRESH_TOKENS': True,
}


DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# Production HTTPS security

if get_django_environment(os.environ) == 'production':

    SECURE_SSL_REDIRECT = True
    SECURE_REDIRECT_EXEMPT = [r'^api/health/$']

    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True

    SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')

    SECURE_HSTS_SECONDS = 31536000
    SECURE_HSTS_INCLUDE_SUBDOMAINS = False
    SECURE_HSTS_PRELOAD = False