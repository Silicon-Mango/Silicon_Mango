#!/usr/bin/env bash
# Dumps the Docker Compose database to backups/ (gzipped SQL) and deletes dumps older than KEEP_DAYS.
# Run on the server from cron, e.g. daily at 02:30:
#   30 2 * * * /path/to/Silicon_Mango/scripts/backup-db.sh >> /path/to/Silicon_Mango/backups/backup.log 2>&1
# Copy backups/ off the server too (a dump on the same disk doesn't survive losing that disk).
# Restore: see README, "Backups".
set -euo pipefail

cd "$(dirname "$0")/.."
BACKUP_DIR="${BACKUP_DIR:-./backups}"
KEEP_DAYS="${KEEP_DAYS:-14}"

mkdir -p "$BACKUP_DIR"
file="$BACKUP_DIR/silicon_mango-$(date +%Y%m%d-%H%M%S).sql.gz"
trap 'rm -f "$file.partial"' EXIT # a failed dump leaves nothing behind

# The db container already has POSTGRES_USER / POSTGRES_DB in its environment.
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner --clean --if-exists' \
  | gzip > "$file.partial"
mv "$file.partial" "$file"

find "$BACKUP_DIR" -name 'silicon_mango-*.sql.gz' -mtime "+$KEEP_DAYS" -delete
echo "$(date '+%F %T') backup written: $file ($(du -h "$file" | cut -f1))"
