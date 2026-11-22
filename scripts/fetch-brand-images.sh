#!/usr/bin/env bash
# One-off: copies the site images that lived on the Hercules image server into public/brand.
set -euo pipefail
cd "$(dirname "$0")/../public" && mkdir -p brand && cd brand
get() { [ -s "$2" ] || curl -fsSL "https://hercules-cdn.com/cdn-cgi/image/$1" -o "$2"; }
get "format=png/file_S1N8SPGozGbjVEU1G7qevNMK" favicon.png
get "w=1200,h=630,q=85,fit=cover,format=jpeg/file_cm0mAkiusSOPKJo0f0K6XyCn" og-image.jpg
get "q=90,format=jpeg/file_DQq9XOTmNL67GToJhDUD6tA2" founder.jpg
get "format=png/file_3BZ8PDnArLXh48ut56wVF3z0" bowo-logo.png
ls -la
