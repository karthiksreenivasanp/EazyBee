#!/usr/bin/env bash
# Downloads the NCERT Curiosity (Grade 6) chapter PDFs from ncert.nic.in and converts them to kb/fecu1NN.txt for the
# mentor's knowledge base (scripts/seed-kb.mjs). Meant for CI: the text is never committed (copyright).
# TLS is always verified. If the server leaves out its intermediate certificate, that intermediate is fetched from the
# address the server's own certificate names (Authority Information Access) and the chain is still checked against
# the system's root certificates.
set -euo pipefail
OUT=${1:-kb}; mkdir -p "$OUT"; TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
BASE=https://ncert.nic.in/textbook/pdf; CA=""
# ncert.nic.in sometimes drops a connection mid-download ("unexpected eof"), so every error is retried, with a pause.
get() { curl -fsSL --retry 6 --retry-delay 10 --retry-all-errors --max-time 180 ${CA:+--cacert "$CA"} -o "$2" "$1"; }
if ! get "$BASE/fecu101.pdf" "$TMP/fecu101.pdf" 2> "$TMP/err"; then
  if ! grep -qi "issuer certificate" "$TMP/err"; then cat "$TMP/err" >&2; exit 1; fi
  echo "ncert.nic.in sent an incomplete certificate chain; fetching its intermediate certificate"
  openssl s_client -connect ncert.nic.in:443 -servername ncert.nic.in < /dev/null 2> /dev/null | openssl x509 > "$TMP/leaf.pem"
  AIA=$(openssl x509 -in "$TMP/leaf.pem" -noout -ext authorityInfoAccess | grep -oE 'CA Issuers - URI:[^ ]+' | head -1 | sed 's/.*URI://')
  [ -n "$AIA" ] || { echo "no intermediate address in the certificate" >&2; exit 1; }
  curl -fsSL --max-time 60 -o "$TMP/inter" "$AIA"
  openssl x509 -inform DER -in "$TMP/inter" -out "$TMP/inter.pem" 2> /dev/null || openssl x509 -in "$TMP/inter" -out "$TMP/inter.pem"
  cat /etc/ssl/certs/ca-certificates.crt "$TMP/inter.pem" > "$TMP/bundle.pem"; CA="$TMP/bundle.pem"
  get "$BASE/fecu101.pdf" "$TMP/fecu101.pdf"
fi
for n in 01 02 03 04 05 06 07 08 09 10 11 12; do
  [ -s "$TMP/fecu1$n.pdf" ] || { sleep 3; get "$BASE/fecu1$n.pdf" "$TMP/fecu1$n.pdf"; }
  pdftotext -layout "$TMP/fecu1$n.pdf" "$OUT/fecu1$n.txt"
  echo "fecu1$n: $(wc -w < "$OUT/fecu1$n.txt") words"
done
