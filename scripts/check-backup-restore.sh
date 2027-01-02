#!/usr/bin/env bash
set -Eeuo pipefail

: "${POSTGRES_USER:?POSTGRES_USER is required}"
: "${POSTGRES_PASSWORD:?POSTGRES_PASSWORD is required}"
: "${POSTGRES_DB:?POSTGRES_DB is required}"

pg_container="$(docker ps --filter 'ancestor=postgres:17-alpine' --format '{{.ID}}' | head -n 1)"
if [[ -z "$pg_container" ]]; then
  echo "PostgreSQL 17 service container was not found." >&2
  exit 1
fi

work_dir="$(mktemp -d)"
probe_schema="restore_probe_${GITHUB_RUN_ID:-0}_$$"
restore_db="restore_check_${GITHUB_RUN_ID:-0}_$$"
marker="backup-restore-ok-${GITHUB_RUN_ID:-local}-$$"

pg_exec() {
  docker exec --env "PGPASSWORD=$POSTGRES_PASSWORD" "$pg_container" "$@"
}

cleanup() {
  if [[ -n "${pg_container:-}" ]]; then
    pg_exec psql --no-psqlrc --set ON_ERROR_STOP=1 --username="$POSTGRES_USER" \
      --host=127.0.0.1 --dbname="$POSTGRES_DB" \
      --command="DROP SCHEMA IF EXISTS $probe_schema CASCADE" >/dev/null 2>&1 || true
    pg_exec dropdb --if-exists --username="$POSTGRES_USER" \
      --host=127.0.0.1 "$restore_db" >/dev/null 2>&1 || true
  fi
  rm -rf "$work_dir"
}
trap cleanup EXIT

mkdir -p "$work_dir/source/uploads" "$work_dir/source/invoices" \
  "$work_dir/restored/uploads" "$work_dir/restored/invoices" "$work_dir/backup"

printf 'upload fixture: %s\n' "$marker" > "$work_dir/source/uploads/restore-fixture.txt"
printf 'invoice fixture: %s\n' "$marker" > "$work_dir/source/invoices/restore-fixture.txt"

# Add a uniquely named probe to the disposable CI database so the restored
# PostgreSQL archive can be verified without depending on application table names.
pg_exec psql --no-psqlrc --set ON_ERROR_STOP=1 --username="$POSTGRES_USER" \
  --host=127.0.0.1 --dbname="$POSTGRES_DB" \
  --command="CREATE SCHEMA $probe_schema; CREATE TABLE $probe_schema.probe (id integer PRIMARY KEY, marker text NOT NULL); INSERT INTO $probe_schema.probe VALUES (1, '$marker')"

# Create a consistent logical database archive and independent file archives.
pg_exec pg_dump --username="$POSTGRES_USER" --host=127.0.0.1 \
  --format=custom --no-owner --no-acl --dbname="$POSTGRES_DB" \
  > "$work_dir/backup/database.dump"
tar --create --gzip --file="$work_dir/backup/uploads.tar.gz" \
  --directory="$work_dir/source/uploads" .
tar --create --gzip --file="$work_dir/backup/invoices.tar.gz" \
  --directory="$work_dir/source/invoices" .
(
  cd "$work_dir/backup"
  sha256sum database.dump uploads.tar.gz invoices.tar.gz > SHA256SUMS
  sha256sum --check SHA256SUMS
)

# Restore the database into a new disposable database and verify restored data.
pg_exec createdb --username="$POSTGRES_USER" --host=127.0.0.1 "$restore_db"
docker exec --interactive --env "PGPASSWORD=$POSTGRES_PASSWORD" "$pg_container" \
  pg_restore --username="$POSTGRES_USER" --host=127.0.0.1 \
  --dbname="$restore_db" --no-owner --no-acl --exit-on-error \
  < "$work_dir/backup/database.dump"
restored_marker="$(pg_exec psql --no-psqlrc --tuples-only --no-align --quiet \
  --username="$POSTGRES_USER" --host=127.0.0.1 --dbname="$restore_db" \
  --command="SELECT marker FROM $probe_schema.probe WHERE id = 1" | tr -d '[:space:]')"
if [[ "$restored_marker" != "$marker" ]]; then
  echo "PostgreSQL restore verification failed." >&2
  exit 1
fi

# Restore upload and invoice files into fresh directories and compare content.
tar --extract --gzip --file="$work_dir/backup/uploads.tar.gz" \
  --directory="$work_dir/restored/uploads"
tar --extract --gzip --file="$work_dir/backup/invoices.tar.gz" \
  --directory="$work_dir/restored/invoices"
cmp "$work_dir/source/uploads/restore-fixture.txt" \
  "$work_dir/restored/uploads/restore-fixture.txt"
cmp "$work_dir/source/invoices/restore-fixture.txt" \
  "$work_dir/restored/invoices/restore-fixture.txt"

echo "Backup/restore smoke passed: PostgreSQL data, uploads archive, invoice archive, and SHA-256 checks."
