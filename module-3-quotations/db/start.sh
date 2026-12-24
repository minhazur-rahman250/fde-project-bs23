#!/bin/sh
# Makes the database's own certificate on the first start, then starts PostgreSQL as usual.
# The key stays in a volume that only the database has; the certificate is shared.
set -eu
if [ ! -f /tls-key/server.key ]; then
  openssl req -x509 -newkey rsa:2048 -nodes -days 3650 -subj '/CN=db' \
    -addext 'subjectAltName=DNS:db,DNS:localhost,IP:127.0.0.1' \
    -keyout /tls-key/server.key -out /tls-cert/server.crt 2>/dev/null
  chown postgres /tls-key/server.key
  chmod 600 /tls-key/server.key
  chmod 644 /tls-cert/server.crt
fi
exec docker-entrypoint.sh postgres \
  -c ssl=on -c ssl_cert_file=/tls-cert/server.crt -c ssl_key_file=/tls-key/server.key \
  -c hba_file=/etc/postgresql/pg_hba.conf \
  -c log_error_verbosity=terse -c log_min_error_statement=panic
