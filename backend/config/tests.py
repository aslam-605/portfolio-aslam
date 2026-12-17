from urllib.parse import parse_qs, urlsplit

from django.test import SimpleTestCase

from config.settings import (
    BASE_DIR,
    build_database_config,
    build_debug_config,
    build_storage_config,
    get_django_environment,
)


class DebugConfigurationTests(SimpleTestCase):
    def test_missing_environment_defaults_to_local_off_render(self):
        self.assertEqual(get_django_environment({}), 'local')

    def test_render_requires_production_environment(self):
        with self.assertRaisesMessage(
            RuntimeError,
            'DJANGO_ENV must be set to production on Render.',
        ):
            get_django_environment({'RENDER': 'true'})

    def test_invalid_environment_is_rejected(self):
        with self.assertRaisesMessage(
            RuntimeError,
            "DJANGO_ENV must be either 'local' or 'production'.",
        ):
            get_django_environment({'DJANGO_ENV': 'prod'})

    def test_render_rejects_local_environment(self):
        with self.assertRaisesMessage(
            RuntimeError,
            'DJANGO_ENV must be production on Render.',
        ):
            get_django_environment({
                'DJANGO_ENV': 'local',
                'RENDER': 'true',
            })

    def test_production_rejects_debug_enabled(self):
        with self.assertRaisesMessage(
            RuntimeError,
            'DJANGO_DEBUG must be false in production.',
        ):
            build_debug_config({
                'DJANGO_ENV': 'production',
                'DJANGO_DEBUG': 'true',
            })

    def test_production_disables_debug_when_false(self):
        self.assertFalse(build_debug_config({
            'DJANGO_ENV': 'production',
            'DJANGO_DEBUG': 'false',
        }))

    def test_local_development_can_enable_debug(self):
        self.assertTrue(build_debug_config({
            'DJANGO_ENV': 'local',
            'DJANGO_DEBUG': 'true',
        }))


class DatabaseConfigurationTests(SimpleTestCase):
    def test_sqlite_is_selected_without_database_url_in_development(self):
        databases = build_database_config({'DJANGO_ENV': 'local'}, BASE_DIR)

        self.assertEqual(databases['default']['ENGINE'], 'django.db.backends.sqlite3')
        self.assertEqual(databases['default']['NAME'], BASE_DIR / 'db.sqlite3')

    def test_inherited_database_url_is_ignored_in_local_development(self):
        databases = build_database_config(
            {
                'DJANGO_ENV': 'local',
                'DATABASE_URL': 'postgresql://test-user:test-password@db.example.test/neondb',
            },
            BASE_DIR,
        )

        self.assertEqual(databases['default']['ENGINE'], 'django.db.backends.sqlite3')

    def test_render_without_environment_does_not_fall_back_to_sqlite(self):
        with self.assertRaisesMessage(
            RuntimeError,
            'DJANGO_ENV must be set to production on Render.',
        ):
            build_database_config({'RENDER': 'true'}, BASE_DIR)

    def test_postgresql_is_selected_and_requires_ssl_for_database_url(self):
        databases = build_database_config(
            {
                'DATABASE_URL': 'postgresql://test-user:test-password@db.example.test/neondb?sslmode=disable',
                'DJANGO_ENV': 'production',
            },
            BASE_DIR,
        )

        self.assertEqual(databases['default']['ENGINE'], 'django.db.backends.postgresql')
        self.assertEqual(databases['default']['NAME'], 'neondb')
        self.assertEqual(databases['default']['OPTIONS']['sslmode'], 'require')
        self.assertEqual(databases['default']['CONN_MAX_AGE'], 0)

    def test_production_requires_database_url_even_when_mysql_is_configured(self):
        with self.assertRaisesMessage(
            RuntimeError,
            'DATABASE_URL is required in production.',
        ):
            build_database_config(
                {
                    'DJANGO_ENV': 'production',
                    'MYSQL_DATABASE': 'legacy',
                },
                BASE_DIR,
            )

    def test_existing_mysql_configuration_is_preserved(self):
        databases = build_database_config(
            {
                'MYSQL_DATABASE': 'portfolio',
                'MYSQL_USER': 'portfolio-user',
                'MYSQL_PASSWORD': 'test-password',
                'MYSQL_HOST': 'mysql.example.test',
                'MYSQL_PORT': '3307',
            },
            BASE_DIR,
        )

        self.assertEqual(databases['default']['ENGINE'], 'django.db.backends.mysql')
        self.assertEqual(databases['default']['NAME'], 'portfolio')
        self.assertEqual(databases['default']['USER'], 'portfolio-user')
        self.assertEqual(databases['default']['PASSWORD'], 'test-password')
        self.assertEqual(databases['default']['HOST'], 'mysql.example.test')
        self.assertEqual(databases['default']['PORT'], '3307')
        self.assertEqual(databases['default']['OPTIONS'], {'charset': 'utf8mb4'})

    def test_database_url_takes_precedence_over_legacy_mysql_variables(self):
        databases = build_database_config(
            {
                'DJANGO_ENV': 'production',
                'DATABASE_URL': 'postgresql://test-user:test-password@db.example.test/neondb',
                'MYSQL_DATABASE': 'legacy',
            },
            BASE_DIR,
        )

        self.assertEqual(databases['default']['ENGINE'], 'django.db.backends.postgresql')


class StorageConfigurationTests(SimpleTestCase):
    def r2_environment(self):
        return {
            'DJANGO_ENV': 'production',
            'AWS_ACCESS_KEY_ID': 'test-access-key',
            'AWS_SECRET_ACCESS_KEY': 'test-secret-key',
            'AWS_STORAGE_BUCKET_NAME': 'aslam-portfolio-media',
            'AWS_S3_REGION_NAME': 'auto',
            'AWS_S3_ENDPOINT_URL': 'https://accountid.r2.cloudflarestorage.com',
        }

    def test_local_media_uses_filesystem_and_static_files_remain_separate(self):
        storages = build_storage_config({'DJANGO_ENV': 'local'})

        self.assertEqual(
            storages['default']['BACKEND'],
            'django.core.files.storage.FileSystemStorage',
        )
        self.assertEqual(
            storages['staticfiles']['BACKEND'],
            'whitenoise.storage.CompressedManifestStaticFilesStorage',
        )

    def test_render_without_environment_does_not_fall_back_to_local_media(self):
        with self.assertRaisesMessage(
            RuntimeError,
            'DJANGO_ENV must be set to production on Render.',
        ):
            build_storage_config({'RENDER': 'true'})

    def test_production_media_uses_private_r2_and_preserves_static_storage(self):
        storages = build_storage_config(self.r2_environment())

        self.assertEqual(
            storages['default']['BACKEND'],
            'storages.backends.s3.S3Storage',
        )
        self.assertEqual(
            storages['staticfiles']['BACKEND'],
            'whitenoise.storage.CompressedManifestStaticFilesStorage',
        )
        self.assertEqual(
            storages['default']['OPTIONS'],
            {
                'access_key': 'test-access-key',
                'secret_key': 'test-secret-key',
                'bucket_name': 'aslam-portfolio-media',
                'region_name': 'auto',
                'endpoint_url': 'https://accountid.r2.cloudflarestorage.com',
                'signature_version': 's3v4',
                'use_ssl': True,
                'verify': True,
                'default_acl': None,
                'querystring_auth': True,
                'querystring_expire': 900,
                'file_overwrite': False,
            },
        )

    def test_production_requires_all_r2_environment_variables(self):
        with self.assertRaisesMessage(
            RuntimeError,
            'R2 storage requires environment variables: AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_STORAGE_BUCKET_NAME, AWS_S3_REGION_NAME, AWS_S3_ENDPOINT_URL',
        ):
            build_storage_config({'DJANGO_ENV': 'production'})

    def test_production_rejects_non_https_or_non_auto_r2_settings(self):
        environment = self.r2_environment()
        environment['AWS_S3_ENDPOINT_URL'] = 'http://accountid.r2.cloudflarestorage.com'
        with self.assertRaisesMessage(
            RuntimeError,
            'AWS_S3_ENDPOINT_URL must be an HTTPS endpoint without credentials, query, or fragment.',
        ):
            build_storage_config(environment)

        environment = self.r2_environment()
        environment['AWS_S3_REGION_NAME'] = 'us-east-1'
        with self.assertRaisesMessage(
            RuntimeError,
            "AWS_S3_REGION_NAME must be 'auto'.",
        ):
            build_storage_config(environment)

    def test_private_r2_media_urls_are_expiring_signed_urls(self):
        from storages.backends.s3 import S3Storage

        options = build_storage_config(self.r2_environment())['default']['OPTIONS']
        storage = S3Storage(**options)
        url = storage.url('resume/private-resume.pdf')
        query = parse_qs(urlsplit(url).query)

        self.assertEqual(query.get('X-Amz-Expires'), ['900'])
        self.assertIn('X-Amz-Signature', query)
