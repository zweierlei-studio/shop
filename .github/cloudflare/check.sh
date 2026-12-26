set -euo pipefail
test "$GITHUB_REPOSITORY" = zweierlei-studio/shop
test "$GITHUB_REF" = refs/heads/main
test "$(git rev-parse HEAD)" = "$GITHUB_SHA"
test "$(node --version)" = v22.22.3
git diff --quiet HEAD --
for f in .env .env.* .dev.vars .dev.vars.* .wrangler/deploy/config.json; do
  test ! -e "$f"
done
sha256sum -c - <<'HASHES'
ade64fcb45475612cb51e06bd7125318b8fda611960a57c8529724df15666fd4  wrangler.jsonc
d165bec8ae96fa0d16a91873ef817113988bfccf8887241c937113a157aa5768  cf-build.mjs
3a81ccabd55008a58605a422c82af84d22b7c6fddf3f1327d248b303a11b6ed3  .github/cloudflare/package.json
766ec9503a00d07510b3617a2b803f6b42c4e6d3973b502dfccc6215a2dd4d96  .github/cloudflare/package-lock.json
9993e5f93913bd41ebf21e827f5fbc8e64c5272a7c8edb0b37c109e6f6a3ed2f  .github/cloudflare/stop.cjs
HASHES
for f in assets/piece.js assets/shopify-storefront.js; do
  test -s "$f"
  if grep -qiE '__PUBLIC_STOREFRONT_VALUE__|X-Shopify-Access-Token|shpat_' "$f"; then exit 1; fi
done
