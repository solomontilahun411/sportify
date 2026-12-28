from copy import copy
from decimal import Decimal
from django.apps import apps
from django.core.management.base import BaseCommand
from django.db import connection, transaction
from django.db.models import NOT_PROVIDED
from django.utils import timezone

LOCAL_APPS = (
    "accounts",
    "categories",
    "products",
    "carts",
    "wishlist",
    "orders",
    "payments",
    "reviews",
    "inventory",
    "coupons",
)


def _fallback_default(field):
    internal = field.get_internal_type()
    if internal in ("CharField", "TextField", "EmailField", "URLField", "SlugField"):
        return ""
    if internal in ("BooleanField",):
        return False
    if internal in ("DateTimeField",):
        return timezone.now
    if internal in (
        "IntegerField",
        "PositiveIntegerField",
        "BigIntegerField",
        "SmallIntegerField",
        "PositiveSmallIntegerField",
    ):
        return 0
    if internal in ("DecimalField",):
        return Decimal("0")
    if internal in ("FloatField",):
        return 0.0
    if internal in ("JSONField",):
        return dict
    return NOT_PROVIDED


class Command(BaseCommand):
    help = (
        "Safely creates missing database tables and adds missing columns for local "
        "Django apps when migrations were not committed to git."
    )

    def handle(self, *args, **options):
        existing_tables = set(connection.introspection.table_names())
        models_to_check = []
        for app_label in LOCAL_APPS:
            try:
                app_config = apps.get_app_config(app_label)
            except LookupError:
                continue
            for model in app_config.get_models():
                if not model._meta.managed or model._meta.proxy:
                    continue
                models_to_check.append(model)

        created_tables = []
        pending_models = [
            m for m in models_to_check if m._meta.db_table not in existing_tables
        ]

        # Multi-pass creation so FK dependencies resolve cleanly without failing.
        for _ in range(3):
            if not pending_models:
                break
            still_pending = []
            for model in pending_models:
                table = model._meta.db_table
                try:
                    with transaction.atomic():
                        with connection.schema_editor() as schema_editor:
                            schema_editor.create_model(model)
                    existing_tables.add(table)
                    created_tables.append(table)
                    self.stdout.write(self.style.SUCCESS(f"Created table: {table}"))
                except Exception as exc:
                    still_pending.append((model, exc))
            if len(still_pending) == len(pending_models):
                for model, exc in still_pending:
                    self.stderr.write(
                        f"Could not create table {model._meta.db_table}: {exc}"
                    )
                break
            pending_models = [m for m, _ in still_pending]

        # Add any missing columns on existing tables (e.g. newly added fields).
        added_columns = []
        for model in models_to_check:
            table = model._meta.db_table
            if table not in existing_tables or table in created_tables:
                continue
            with connection.cursor() as cursor:
                existing_cols = {
                    col.name
                    for col in connection.introspection.get_table_description(
                        cursor, table
                    )
                }
            for field in model._meta.local_fields:
                if field.auto_created or not field.concrete or not field.column:
                    continue
                if field.column in existing_cols:
                    continue
                field_clone = copy(field)
                if not field_clone.null and field_clone.default is NOT_PROVIDED:
                    fallback = _fallback_default(field_clone)
                    if fallback is not NOT_PROVIDED:
                        field_clone.default = fallback
                try:
                    with transaction.atomic():
                        with connection.schema_editor() as schema_editor:
                            schema_editor.add_field(model, field_clone)
                    existing_cols.add(field.column)
                    added_columns.append(f"{table}.{field.column}")
                    self.stdout.write(
                        self.style.SUCCESS(f"Added column: {table}.{field.column}")
                    )
                except Exception as exc:
                    self.stderr.write(
                        f"Could not add column {table}.{field.column}: {exc}"
                    )

        if not created_tables and not added_columns:
            self.stdout.write("Database schema is already up to date.")
