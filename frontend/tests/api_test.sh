#!/usr/bin/env bash
# Runs the inquiry API against a real, disposable MySQL database.
# Needs DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD; empties the inquiries table.
set -euo pipefail

work=$(mktemp -d)
cp -R "$(dirname "$0")/../public/api" "$work/api"
php "$(dirname "$0")/../scripts/write-config.php" "$work/api/config.php"
php -S 127.0.0.1:8099 -t "$work" 2>"$work/server.log" &
server=$!
trap 'kill $server; rm -rf "$work"' EXIT

url=http://127.0.0.1:8099/api/inquiries.php
query() { MYSQL_PWD=$DB_PASSWORD mysql --default-character-set=utf8mb4 -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" -N -e "$1" "$DB_NAME"; }
expect() { # name, wanted, actual
  [ "$2" = "$3" ] || { echo "FAIL $1: wanted '$2', got '$3'"; cat "$work/server.log"; exit 1; }
  echo "ok   $1"
}
post() { curl -s -o /dev/null -w '%{http_code}' -H 'Content-Type: application/json' -d "$1" "$url"; }

expect "health check" 200 "$(curl -s --retry 20 --retry-delay 1 --retry-connrefused -o /dev/null -w '%{http_code}' "$url")"
query "TRUNCATE inquiries"

expect "valid inquiry" 201 "$(post '{"name":"రవి O'"'"'Neil","mobile":"9876543210","electionLevel":"Assembly","state":"Telangana","district":"","message":"x"}')"
expect "row stored" "రవి O'Neil 9876543210 Pending" "$(query "SELECT CONCAT_WS(' ', name, mobile, status) FROM inquiries")"
expect "bad mobile" 400 "$(post '{"name":"A","mobile":"1234567890","electionLevel":"Assembly","state":"Delhi"}')"
expect "missing name" 400 "$(post '{"mobile":"9876543210","electionLevel":"Assembly","state":"Delhi"}')"
expect "wrong type" 400 "$(post '{"name":["A"],"mobile":"9876543210","electionLevel":"Assembly","state":"Delhi"}')"
expect "not JSON" 400 "$(post 'nope')"
expect "rejected ones not stored" 1 "$(query "SELECT COUNT(*) FROM inquiries")"
