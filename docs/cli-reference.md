# CLI reference

Every `opensea` command and its options.

## Global options

```
--api-key <key>         OpenSea API key (or set OPENSEA_API_KEY env var; falls back to the saved key)
--chain <chain>         Default chain (default: ethereum)
--format <format>       Output format: json, table, or toon (default: json)
--base-url <url>        API base URL override (for testing against staging or proxies)
--timeout <ms>          Request timeout in milliseconds (default: 30000)
--verbose               Log request and response info to stderr
--fields <fields>       Comma-separated list of fields to include in output
--max-lines <lines>     Truncate output after N lines
--max-retries <n>       Max retries on 429/5xx, 0 to disable (default: 3)
--no-retry              Disable request retries
--auth-token <token>    Bearer token for wallet-authenticated endpoints (or set OPENSEA_AUTH_TOKEN)
--auth-base-url <url>   Auth server base URL
--no-auth-refresh       Do not refresh an expired or rejected stored wallet auth token
```

A `--chain` you pass reaches every subcommand that takes one (such as
`collections list`, `events by-account` or `drops deploy`), placed before or
after the subcommand. The `ethereum` default does not: without `--chain`, a
chain filter filters nothing and a command that needs a chain fails.
`events list` has no chain filter and refuses `--chain`; use
`events by-account --chain` or `events by-nft <chain>` instead.

## Authentication

```bash
opensea auth request-key [--save [--if-missing]]
opensea auth key-info
opensea whoami
opensea auth refresh
opensea auth wallet-link-nonce
opensea auth link-wallet [--chain-arch <EVM|SVM|BITCOIN>] [--chain-id <id>] [--domain <domain>] [--uri <uri>]
opensea auth unlink-wallet <wallet>
```

Wallet linking and unlinking require `write:wallets`. `link-wallet` obtains a single-use nonce and statement, signs them with the wallet being linked, and submits the request. For manual SIWX construction, `wallet-link-nonce` returns the statement and nonce to sign verbatim; the nonce expires after ten minutes and is bound to the authenticated account.

The API key comes from `--api-key`, then `OPENSEA_API_KEY`, then
`~/.opensea/api_key` (`OPENSEA_CONFIG_DIR` overrides the directory). An empty
value falls through to the next source. `auth request-key` prints a new
free-tier key. With `--save` it writes the key to that file (mode 0600) and
prints `saved_to` and the rest of the response in place of the key.
`--if-missing` skips the request when `OPENSEA_API_KEY` is set or a non-empty
key is already saved, and prints `status: "skipped"` with the reason. The
skill's `opensea-resolve-key.sh` reads and writes the same file.

Wallet auth tokens from `opensea login` or `opensea auth login` are
short-lived. When the stored token has expired, or a request made with it
returns 401, the CLI refreshes it once, prints a one-line notice to stderr, and
retries. It never refreshes a token passed with `--auth-token` or
`OPENSEA_AUTH_TOKEN`. It only refreshes against OpenSea's own servers, so any
`--auth-base-url`, or a `--base-url` other than the OpenSea API, turns refresh
off, as does `--no-auth-refresh`. `opensea auth refresh` refreshes on demand.

When the server refuses the refresh token (401 or 403 for a private-key login;
400, 401 or 403 for OAuth), the error says so, names the command to sign in
again (such as `opensea auth login --private-key --scopes <scopes>`), and exits
2. A failed automatic refresh before a request does not stop the request: it
goes out with the old token, and the refresh error is reported only if the
server answers 401.

`whoami` reads the local auth token and shows the wallet address, the wallets
the token resolves to, requested and granted scopes, any broader-scope warning,
the scope source, and expiry. `opensea whoami --diagnostic` adds the decoded
JWT claims and scope differences. Those claims are unverified,
provider-specific diagnostics, never authorization data.

The `linked_wallets` block says how many wallets the token covers, which tells
you whether a portfolio total built from it is complete. It comes from the
token's `linked_wallets` claim. The claim already includes the token's own
wallet, so that entry is marked `primary` rather than added again. `status`
tells a real count from an unknown one:

| `status` | Meaning |
|---|---|
| `listed` | The claim listed wallets. `count` and `wallets` are the full set. |
| `empty` | The claim was read and named no wallets. `count` is 0. |
| `claim_absent` | The token carries no `linked_wallets` claim, so the count is unknown. |
| `claim_unreadable` | The claim is present but is not a list, a `null` value included, so the count is unknown. |
| `token_unreadable` | The stored access token is not a readable JWT, so the count is unknown. |

The three unknown statuses carry a `message` and no `count`, so a token minted
without the claim never looks like a one-wallet account.

Everything `whoami` prints, the wallet address included, comes from the token
in `~/.opensea/auth.json` and is not checked against the server. It tells you
what your token says, not what you are authorized to do.

```json
{
  "address": "0x1111111111111111111111111111111111111111",
  "linked_wallets": {
    "status": "listed",
    "count": 2,
    "wallets": [
      { "address": "0x1111111111111111111111111111111111111111", "primary": true },
      { "address": "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU", "primary": false }
    ]
  }
}
```

## Login

```bash
opensea login [--scopes <scopes>] [--client-id <id>] [--device] [--no-browser]
opensea login --private-key --scopes <scopes>
opensea login --private-key <key> --scopes <scopes>
```

`login` gets a scoped access token and stores it in `~/.opensea/auth.json`.
By default it runs the OAuth 2.1 authorization-code flow in a browser.
`--device` suits headless environments, and `--no-browser` prints the
authorization URL. `--private-key` signs in with SIWE instead of OAuth, for
server-side agents. Set `OPENSEA_PRIVATE_KEY` and pass `--private-key` without a
value to keep the key out of shell history; passing the raw key as the option
value also works. Private-key login requires `--scopes`, so the agent's
capabilities are always explicit.

`OPENSEA_CONFIG_DIR` moves the auth store out of `~/.opensea`, for example to a
container's mounted volume, away from a shared home directory in CI, or to keep
a second set of credentials apart.

## Collections

```bash
opensea collections get <slug>
opensea collections batch [--slugs <comma-separated-slugs> | --body <json-file>]
opensea collections list [--chain <chain>] [--order-by <field>] [--creator <username>] [--include-hidden] [--limit <n>] [--next <cursor>]
opensea collections trending [--timeframe <window>] [--chains <list>] [--category <category>] [--limit <n>] [--next <cursor>]
opensea collections top [--sort-by <field>] [--chains <list>] [--category <category>] [--limit <n>] [--next <cursor>]
opensea collections stats <slug> [--volume-timeframe <window>]
opensea collections offer-aggregates <slug> [--include-depth] [--limit <n>] [--next <cursor>] [--sort-direction <asc|desc>]
opensea collections holders <slug> [--owned-by <address>] [--limit <n>] [--next <cursor>] [--sort-direction <asc|desc>]
opensea collections floor-prices <slug> [--timeframe <window>] [--resolution <count>]
opensea collections traits <slug>
opensea collections trait-floors <slug>
opensea collections pfp-profiles <slug> [--limit <n>] [--next <cursor>]
opensea collections top-pfp [--limit <n>] [--chain <chain>] [--chains <list>] [--categories <list>] [--min-floor-price-usd <usd>] [--max-floor-price-usd <usd>]
```

`--volume-timeframe` accepts `one_hour`, `one_day`, `seven_days`, `thirty_days`, or `one_year`; buckets are oldest first, with numeric Unix-seconds `time`, decimal-string `usd`, and `native` currency amounts. Absent buckets are omitted and the current bucket may be incomplete. `--include-depth` adds capped listing/offer buckets priced in their payment token, independently of offer pagination. Both expansions are opt-in.

Offer aggregates and holders require only an API key. Both default to 20 rows and descending sort; use `--limit` from 1 to 100 and pass the response's `next` to `--next`. Depth uses up to 50 price buckets per side and is independent of sorting as well as pagination. Floor history defaults to `one_day`; `--resolution` controls the number of points, and `floor-prices --help` lists the available windows.

`trait-floors` prints the floor price of each text trait value with at least
one active listing. `pfp-profiles` lists profiles whose profile picture is a
verified NFT from the collection; its `--limit` takes 1 to 100. `top-pfp`
ranks collections by that wearer count. Its `--limit` takes 1 to 50 (default 20),
and the minimum floor price must not exceed the maximum. `--chains` and
`--categories` take comma-separated values. `--chains` combines with `--chain`;
without either it ranks across every chain.

`--order-by` values: `created_date`, `one_day_change`, `seven_day_volume`, `seven_day_change`, `num_owners`, `market_cap`

### Managing a collection page

These need a wallet token with `write:collections` (`opensea auth login`)
from a collection editor. The exception is `creator-fee-enforcement`, which
reads public state with the API key alone.

```bash
opensea collections get-metadata <slug>
opensea collections modify <slug> --body <path>
opensea collections set-visibility <slug> --hidden <true|false>
opensea collections upload-image <slug> <profile_picture|banner_image> --content-type <mime>
opensea collections update-metadata <slug> --body <path>
opensea collections upload-page-media <slug> <placement> --content-type <mime> [--file <path>]
opensea collections set-pricing-currency <slug> --stablecoin <true|false>
opensea collections rarity-settings <slug>
opensea collections set-rarity-setting <slug> --mode <frequency|exclude|higher_is_rarer> (--trait-type <name> | --trait-count)
opensea collections revert-rarity-setting <slug> (--trait-type <name> | --trait-count)
opensea collections creator-fee-enforcement <slug>
opensea collections set-creator-fee-enforcement <slug> --enabled <true|false> [--allow-eip7702-transfers <true|false>] [--allow-smart-wallet-transfers <true|false>] [--send] [--wallet-provider <provider>]
opensea collections refresh <slug>
```

`modify` and `update-metadata` take snake_case JSON request bodies. `modify` changes only the fields you send. `set-visibility` requires the owner; hiding fails if more than one wallet holds minted tokens. `upload-image` returns a signed context, not a completed upload. Use the exact MIME type, submit the bytes with `opensea drops upload-file --context <path|-> --file <path>`, then pass its token as `logo_image_token` or `banner_image_token` to `modify`. Do not log or share the signed URL or fields.

`get-metadata` prints the saved page (hero, about, overview) in the shape of
the `update-metadata` body, plus the page's preview URL. To keep a saved image
or video in an update, send its url back as the token. A `mux_video` item has
no url; leave its field out instead.

`upload-page-media` takes a placement of `hero_desktop`, `hero_mobile`,
`about_preview`, `about_section`, `overview`, `overview_background` or `team`,
and any image type or `video/mp4` up to 50 MB. Without `--file` it prints the
upload context, for `opensea drops upload-file`. With `--file` it uploads the
file and prints `{"token": ...}`. Pass the token in `update-metadata` as
`{ "image": { "token": ... } }` or `{ "video": { "token": ... } }`, matching
the file's type:

```bash
token=$(opensea collections upload-page-media my-drop hero_desktop \
  --content-type video/mp4 --file hero.mp4 | jq -r .token)
```

`set-pricing-currency --stablecoin true` prices secondary sales in the chain's
USD stablecoin (USDG on Robinhood Chain), `false` in its native currency. The
response's `workflow_id` is null when nothing needed to change.

`rarity-settings` lists the rarity setting in effect for the trait count and
each trait that has one, with its `source`: `contract_metadata` when it comes
from the `rarity` object in the contract's `contractURI`, `site` when it was
set on OpenSea (site settings win). `set-rarity-setting` sets one trait
(`--trait-type`) or the number of traits (`--trait-count`) to `frequency`
(default scoring), `exclude` (not counted) or `higher_is_rarer` (numeric
traits). `revert-rarity-setting` removes the OpenSea setting so the contract's
setting or default scoring applies again. Both print the updated settings;
rankings recompute shortly after.

`set-creator-fee-enforcement` prints, in order, the transactions that set or
remove OpenSea's transfer validator. The list is empty when the contract is
already in that state. Each transaction's `from` is the contract's onchain
owner. With `--send` it signs and sends them in order with the configured EVM
wallet, writes each hash to stderr as it goes, and prints them all at the end.
It refuses before sending anything when the wallet is not every transaction's
`from`. `creator-fee-enforcement` shows whether enforcement is on and whether
the contract supports it.

On a contract that uses the Limit Break V5 transfer validator, direct sends from
EIP-7702 wallets and smart contract wallets are blocked by default.
`--allow-eip7702-transfers true` adds the policy update that lets EIP-7702
wallets (OpenSea embedded wallets, MetaMask Smart Accounts) send the
collection's NFTs directly. `--allow-smart-wallet-transfers true` opens direct
sends to any contract wallet, which includes NFT AMM pools whose swaps do not
pay creator earnings. When enforcement is already on, the transaction list holds
only that update. The API ignores both flags with `--enabled false`.

`refresh` queues a metadata refresh from the contract's `contractURI()`. Page
content the contract does not set is kept.

## NFTs

`opensea nfts pack-pulls [--window day|week|month|all] [--pack-id <id>] [--category <category> ...] [--limit <1-24>] [--cursor <cursor>]` returns recent public pack pulls. Use the response's `next` as `--cursor` and keep filters unchanged between pages. `--category` is repeatable up to 10 times; the default limit is 24.

```bash
opensea nfts get <chain> <contract> <token-id>
opensea nfts collection <chain> <contract> <token-id>
opensea nfts metadata <chain> <contract> <token-id>
opensea nfts list-by-collection <slug> [--limit <n>] [--next <cursor>] [--traits <json>] [--has-agent-binding <true|false>] [--is-listed <true|false>] [--price-min <price>] [--price-max <price>] [--rarity-min <rank>] [--rarity-max <rank>] [--sort-by <field>] [--sort-direction <dir>] [--numeric-traits <json>]
opensea nfts list-by-contract <chain> <contract> [--limit <n>] [--next <cursor>]
opensea nfts list-by-account <chain> <address> [--limit <n>] [--next <cursor>] [--include-auto-hidden] [--collection <slug>]
opensea nfts list-by-group <group> [--include-catalog] [--franchise <v>] [--grader <v>] [--grade <v>] [--subject <v>] [--year <v>] [--set <v>] [--language <v>] [--edition <v>] [--product-type <v>] [--collection-slug <slug>] [--query <text>] [--is-listed <true|false>] [--min-estimated-value-usd <usd>] [--max-estimated-value-usd <usd>] [--sort-by <field>] [--sort-direction <dir>] [--limit <n>] [--next <cursor>]
opensea nfts group-facets <group> [--facet-type <type>] [--collection-slug <slug>] [attribute filters]
opensea nfts refresh <chain> <contract> <token-id> [--ignore-cache]
opensea nfts validate-metadata <chain> <contract> <token-id> [--ignore-cache]
opensea nfts batch --body <path>
opensea nfts owners <chain> <contract> <token-id> [--limit <n>] [--next <cursor>]
opensea nfts analytics <chain> <contract> <token-id>
opensea nfts contract <chain> <address>
```

Collection filters use listing prices in payment-token units without conversion, and integer rarity ranks. Rarity sorting uses the site ordering: desc shows the rarest first. Numeric ranges use a JSON array such as `[{"traitType":"Level","min":1,"max":10}]`; they require complete indexed traits and a page limit of at most 100. Keep filters and sort unchanged while following a cursor. `--include-catalog` requests optional natural set/card/printing identities. They are omitted before unrestricted public launch or when no identity is available. The flag does not bypass lab gating.

`--include-auto-hidden` also returns NFTs that were hidden automatically because a third party minted or sent them to the account. NFTs the holder hid stay hidden, and NFTs removed for policy violations are never returned.

`list-by-group` searches every collection in a group, such as `trading_cards`, by normalized attributes. The attribute flags, `--collection-slug` and `--facet-type` are repeatable: repeated values of one flag are ORed, and different flags are ANDed. `group-facets` lists the values and their counts.

```bash
opensea nfts group-facets trading_cards --facet-type grader --franchise Pokemon
opensea nfts list-by-group trading_cards --franchise Pokemon --grader PSA --grader CGC --grade 10 --is-listed true --sort-by price --sort-direction asc
```

## Listings

```bash
opensea listings all <collection> [--limit <n>] [--next <cursor>] [--maker <address>] [--include-private-listings]
opensea listings best <collection> [--limit <n>] [--next <cursor>] [--traits <json>] [--include-private-listings]
opensea listings best-for-nft <collection> <token-id> [--include-private-listings] [--contract-address <address>]
opensea listings actions --body <request.json> [--dry-run | --send [--yes --expect-plan <digest>] [--wallet-provider <provider>] [--rpc-url <url>] [--allow-unlimited-approval]]
opensea listings fulfillment-actions --body <request.json> [--dry-run | --send ...]
opensea listings sweep --collection <slug> --max-items <n> --max-price-per-item <amount> --buyer <address> --payment-chain <chain> --payment-token <address> [--recipient <address>] [--dry-run | --send ...]
opensea listings cross-chain-fulfill --hashes <h1,h2> --listing-chain <chain> --protocol-address <address> --fulfiller <address> --payment-chain <chain> --payment-token <address> [--recipient <address>] [--dry-run | --send ...]
opensea listings cross-chain-fulfill --body <request.json>
opensea listings post <chain> --body <signed-order.json> [--protocol seaport]
opensea listings fulfillment-data --body <request.json>
```

Use `cross-chain-fulfill --body` to send API-shaped JSON when listings need separate `chain` or `protocol_address` values, or to pass a fulfiller address without CLI chain-specific formatting. The request contains `listings` (each with `hash`, `chain`, and `protocol_address`), `fulfiller.address`, `payment` (`chain` and `token_address`), and optional `recipient` (nullable). The API validates supported combinations. `--body` only prints unsigned transactions and cannot be combined with request flags, `--dry-run`, or `--send`.

For a sweep paid in the listing currency, pass `--max-price-per-item` as a positive decimal token amount: use `0.05` for 0.05 ETH, not `50000000000000000` wei. This filters per-item listing prices, not total spend. If the funding token or chain differs from the listing currency, do not rely on the flag to cap the amount debited in the funding token. Review the quoted payment and fees before signing; use `--dry-run` for routes the CLI can execute.

## Offers

```bash
opensea offers all <collection> [--limit <n>] [--next <cursor>] [--maker <address>]
opensea offers collection <collection> [--limit <n>] [--next <cursor>]
opensea offers by-nft <collection> <token-id> [--limit <n>] [--next <cursor>] [--contract-address <address>]
opensea offers best-for-nft <collection> <token-id> [--contract-address <address>]
opensea offers traits <collection> [--type <type>] [--value <value>] [--mode <STRING|NUMERIC|MULTI>] [--float-value <n>] [--int-value <n>] [--min-value <n>] [--max-value <n>] [--traits <json>] [--limit <n>] [--next <cursor>]
opensea offers actions --body <request.json> [--dry-run | --send ...]
opensea offers fulfillment-actions --body <request.json> [--dry-run | --send ...]
opensea offers post <chain> --body <signed-order.json> [--protocol seaport]
opensea offers build --body <request.json>
opensea offers post-criteria --body <signed-criteria-offer.json>
opensea offers fulfillment-data --body <request.json>
```

The paginated `listings all`, `listings best`, `offers all`, `offers collection`, `offers by-nft`, and `offers traits` commands accept `--limit` from 1 to 200 (default 20). `offers collection` returns collection-wide offers; use `offers all` to include item and trait offers. `offers traits <collection> --mode NUMERIC` discovers all numeric trait offers without specifying a trait; `STRING` and `MULTI` work the same way for their categories.

`--contract-address` on `listings best-for-nft`, `offers by-nft` and `offers best-for-nft` names the token's contract. Pass it for a collection that spans several contracts, where the same token ID can exist on more than one of them; without it the API can return a different contract's token.

`listings post`, `offers post` and `offers post-criteria` submit an order you already signed. They do not build or sign anything: they send the JSON file as the request body and print the API response. `offers build` returns the unsigned parameters for a collection or trait offer; sign them yourself and submit the result with `offers post-criteria`.

`fulfillment-actions` takes API-shaped JSON: `listing` or `offer` (with `hash`, `chain`, and `protocol_address`) and `fulfiller.address`. Both accept `consideration` (`asset_contract_address` and `token_id`), integer `units_to_fill`, and `include_optional_creator_fees`. Only listing fulfillment accepts `recipient`. An API key is sufficient to build the steps.

## Orders

```bash
opensea orders get <chain> <protocol_address> <order_hash>
opensea orders duration-limits <order_type>
opensea orders cancel <chain> <protocol_address> <order_hash> [--body <request.json>]
opensea orders cancel-actions <chain> <protocol_address> <order_identifier> --body <request.json> [--dry-run | --send ...]
```

`orders duration-limits` prints the minimum, maximum and preset durations in seconds for `item_offer`, `collection_offer`, `trait_offer` or `listing`: the range to choose an expiration from. Order creation runs its own duration checks, so these are selection bounds rather than exact rejection thresholds. These are the EVM (Seaport) rules.

### Signing and sending marketplace steps

Without a flag, the action commands above print the API's steps. `--dry-run` checks every step and prints what `--send` would do: items, prices in human units, fees and recipients, seller proceeds or NFT recipient, the native `value` of each transaction, every `to` address, and warnings. `--send` runs the steps with the configured EVM wallet: it sends approvals and Seaport calls in order, signs a listing or offer as EIP-712 and posts it, and prints each transaction hash and posted order.

On a terminal, `--send` prints the plan and asks `Sign and send N steps? [y/N]` before the first signature or broadcast. Without a terminal it refuses unless `--yes` and `--expect-plan <digest>` are both passed. `--yes` also skips the prompt, so an agent should pass these only after the user approves the `--dry-run` summary. `--send` with `--dry-run` is refused.

`--dry-run` prints `Plan digest: <hex>` and includes it as `plan_digest`. It is a SHA-256 over a JSON array with one entry per step, in order. A transaction contributes its chain id, `to`, full calldata after approval lowering, native value, and an approval's spender and amount. In the calldata of an order whose zone is OpenSea's SignedZone on that chain, the 8-byte expiration and 64-byte signature in `extraData`, which the zone issues fresh on every fetch, are zeroed; this applies only to the SIP-6 version 0x00 layout, whose embedded fulfiller must be the account or the step is refused. Any other zone or layout is hashed as is. An order signature contributes the EIP-712 domain's chainId and verifyingContract, the offerer, every offer and consideration item's type, token, identifier, start and end amounts and, for consideration, recipient, and the order type, zone, zone hash and conduit key; its salt, start and end times and counter, which change on every fetch, are left out. Fetching the same trade again gives the same digest. `--send --expect-plan <digest>` refuses before using the wallet when the fresh plan's digest differs.

Both refuse, before anything is signed:

- a transaction that is not a Seaport fulfillment call (or `cancel`) on its chain's Seaport, or an `approve`/`setApprovalForAll` of Seaport or that chain's OpenSea conduit sent to the contract the step names
- an order whose EIP-712 domain or types are not Seaport's
- a listing or offer whose NFT, quantity, currency, total, fees (more than 11% to anyone but the offerer) or end time differ from the request
- a step on a chain other than the one the request names (for `cross-chain-fulfill`, any chain but the listing and payment chains)
- a `cancel` whose orders, by Seaport order hash, are not exactly the requested order
- chains `@opensea/sdk` does not know

The API builds every ERC-20 approval for max uint256 and emits one only when the wallet's allowance does not cover the order. `--send` and `--dry-run` lower it to exactly what the plan spends in that token: an offer's amount plus every buy's payment, or for `cross-chain-fulfill` the listings' own price in the payment token (refused when it cannot be loaded). That still raises the allowance and never lowers what other open orders rely on. Both refuse an approval for a token the plan does not spend. `--allow-unlimited-approval` sends the API's approval unchanged. `--rpc-url` (or the wallet's own RPC URL) makes `--send` wait for each transaction to confirm before sending the next.

Listing and offer fulfillment only run steps for the requested side of the trade, and won't run an approval-only response. The recipient shown in the plan comes from the request; it is not verified from Seaport calldata. Check the actual recipient and amounts before sending. For cross-chain fulfillment, the CLI only sends Seaport calls and payment-token approvals, not bridge or swap routes.

The API can build action steps on EVM chains and Solana, but `--dry-run` and `--send` handle EVM only. On Solana, keep base58 address casing, use `svm_order.id` as the order identifier, and pass the order's returned protocol address through unchanged.

## Drops

```bash
opensea drops list [--type <type>] [--chains <chains>] [--limit <n>] [--next <cursor>]
opensea drops get <slug>
opensea drops items <slug> [--limit <n>] [--next <cursor>]
opensea drops eligibility <slug>
opensea drops mint <slug> --minter <address> [--quantity <n>] [--token-id <id>] [--expected-stage-uuid <uuid>] [--max-mint-price <wei>] [--skip-balance-check] [--send] [--wallet-provider <provider>]
opensea drops cross-chain-mint <slug> --payer <address> --minter <address> --payment-chain <chain> --payment-token <address> [--quantity <n>] [--token-id <id>] [--expected-stage-uuid <uuid>] [--max-mint-price <wei>]
```

`items` lists the drop's saved items, including a draft's, and needs a wallet
token with `write:drops` from a collection editor.

`get` returns each stage's `max_token_supply_for_stage`: on an ERC-721 drop, the collection's total minted at which an allowlist stage stops, or null when the stage has no cap. `eligibility` needs a wallet token with `read:eligibility` and returns, per stage, whether the wallet is eligible and, on ERC-721 drops, `mints_remaining`: how many more it can mint there given its past mints, the drop's remaining supply and the stage's cap. It does not check the stage's time window.

`--token-id` names the token to mint on an ERC-1155 drop, which mints one token per request, and must be omitted on an ERC-721 drop. `mint` prints a ready-to-sign transaction. With `--send`, the configured EVM
wallet signs, sends and pays for it, and the command prints the hash, chain,
sending wallet and minter. The wallet need not be the minter: `--minter`
receives the tokens either way. The API refuses with a 422 when the minter
cannot cover the price and gas. `--skip-balance-check` builds the same
transaction anyway, for a wallet you will fund before submitting; an
underfunded transaction then fails when submitted.

Both mint commands accept `--expected-stage-uuid` to require the intended stage and `--max-mint-price` to cap the total mint price in the drop chain's native-token wei, excluding gas and cross-chain fees. The API returns 409 if either condition is violated.

`cross-chain-mint` returns ordered transactions plus `receipt_request`. Submit
the transactions in order, save `receipt_request` unchanged to a JSON file, and
poll it with `transactions receipt` until the status is terminal.

A paid allowlist stage whose OpenSea fee is below the drop's minimum cannot be minted until its creator publishes the stage again; `mint` and `cross-chain-mint` then fail with code `STAGE_FEE_BELOW_FLOOR`, which the error output includes in `codes`.

### Deploying a drop contract

```bash
opensea drops deploy --chain <chain> --name <name> --symbol <symbol> --drop-type <type> --token-type <type> --sender <address> [--send] [--wallet-provider <provider>]
opensea drops deploy-receipt <chain> <tx-hash> [--wait] [--interval <seconds>] [--wait-timeout <seconds>]
```

`deploy` prints a ready-to-sign deploy transaction. `--chain` is required and
never defaults to `ethereum`. With `--send` it signs and sends the transaction
with the configured EVM wallet, which must be the `--sender` address, and
prints the hash and chain to pass to `deploy-receipt`. `--send` cannot send an
`erc721_standard` deploy, which is a contract-creation transaction with a null
`to`; print it without `--send` and broadcast it from your own wallet.

`deploy-receipt --wait` polls every `--interval` seconds (default 5) until the
receipt has a `collection_slug` or its status is `failed`, for at most
`--wait-timeout` seconds (default 600). A `success` receipt without a slug keeps
polling, since the collection can appear after the contract lands. It exits 1
on `failed` or a timeout.

### Publishing a drop

These need a wallet token with `write:drops` (`opensea auth login`).

```bash
opensea drops save-edits <slug> --body <path>
opensea drops create-allowlist-upload <slug>
opensea drops validate-allowlist <slug> --body <path>
opensea drops save-prereveal-item <slug> --body <path>
opensea drops save-item <slug> --body <path>
opensea drops update-self-mint-item <slug> <token_id> --body <path>
opensea drops update-item <slug> <token_id> --body <path>
opensea drops publish <slug> [--send] [--wallet-provider <provider>]
opensea drops unpublish <slug> [--send] [--wallet-provider <provider>]
opensea drops upload-metadata-ipfs <slug> [--wait] [--interval <seconds>] [--wait-timeout <seconds>]
opensea drops metadata-ipfs-status <slug> <workflow-execution-id>
opensea drops create-manifest-upload <slug>
opensea drops upload-file --context <path|-> --file <path> [--index <n>]
opensea drops upload-items <slug> <dir> [--manifest <path>] [--concurrency <n>]
opensea drops create-item-media-upload <slug> --body <path> [--upload-batch-id <uuid>]
opensea drops save-item-media-batch <slug> (--body <path> | --upload-batch-id <uuid> --dir <path>)
```

`save-edits` saves a draft, not the live drop. Its `stages` array replaces the
entire stage set rather than merging: include every stage to retain, using its
existing UUID exactly as returned by the API. Omitting a stage deletes it from
the draft. Publish separately to apply the draft onchain.

`publish` and `unpublish` print a ready-to-sign transaction. With `--send`
they sign and send it with the configured EVM wallet and print the hash. The
transaction's `from` is the contract's onchain owner and any other sender
reverts, so `--send` refuses a wallet with a different address.

`upload-metadata-ipfs --wait` polls every `--interval` seconds (default 5)
until the status is no longer `running`, for at most `--wait-timeout` seconds
(default 600). It exits 1 on `failed`, `not_found` or a timeout.

`upload-file` performs the storage upload an upload context describes (from
`create-manifest-upload`, `create-item-media-upload` or
`create-allowlist-upload`) and prints `{"token": ...}`. It takes one context;
for the array `create-item-media-upload` returns, pass `--index <n>` or pipe in
one element:

```bash
opensea drops create-manifest-upload my-drop \
  | opensea drops upload-file --context - --file manifest.csv
opensea drops create-item-media-upload my-drop --body filenames.json \
  | jq '.[0]' | opensea drops upload-file --context - --file 1.png
```

The upload URL and fields are short-lived credentials, so don't save the
context anywhere shared. `upload-file` refuses a context whose `url` is not
HTTPS.

`upload-items` saves a folder of item media as the drop's items, replacing any
it already has. It generates one upload batch id, requests upload contexts 50
files at a time with that id, uploads each chunk (`--concurrency` files at
once, default 4), then saves the whole batch by filename. With `--manifest` it
uploads the manifest CSV first, and the save takes token ids and metadata from
it. Without one, items are numbered 1 to n in natural filename order, so
`2.png` comes before `10.png`. Hidden files, subfolders and `.csv` files are
skipped. A symlink fails the command before anything is sent, because item
media is published on a public CDN. Progress goes to stderr, and the result is
`{"upload_batch_id": ..., "item_count": ..., "success": true}`:

```bash
opensea drops upload-items my-drop ./media --manifest manifest.csv
```

If every file uploads but the save fails (say the manifest names a file that
is not in the folder), fix the cause and save the same batch again without
re-uploading:

```bash
opensea drops save-item-media-batch my-drop --upload-batch-id <uuid> --dir ./media
```

To run the steps yourself, pass one `--upload-batch-id` (a UUID you generate
per set of files) to every `create-item-media-upload` request, upload each
context with `upload-file`, then run `save-item-media-batch` with a body of
`{"upload_batch_id": "<uuid>", "filenames": [...]}` (up to 15,000 filenames).

## Transactions

```bash
opensea transactions receipt --request <receipt-request.json>
```

## Asset transfers

```bash
opensea assets transfer --body <request.json>
```

Use a JSON object with `from_address`, `to_address`, and `assets`. Each asset requires `chain`, `contract`, `token_id`, and `quantity`; quantities are strings in raw units (`"1"` for ERC-721). The command uses an API key and prints ordered unsigned `steps`, which may include approvals. It does not sign or submit them.

## Events

```bash
opensea events list [--event-type <type>] [--after <timestamp>] [--before <timestamp>] [--limit <n>] [--next <cursor>]
opensea events by-account <address> [--event-type <type>] [--collection <slug>] [--chain <chain>] [--after <timestamp>] [--before <timestamp>] [--limit <n>] [--next <cursor>]
opensea events by-collection <slug> [--event-type <type>] [--after <timestamp>] [--before <timestamp>] [--limit <n>] [--next <cursor>]
opensea events by-nft <chain> <contract> <token-id> [--event-type <type>] [--after <timestamp>] [--before <timestamp>] [--limit <n>] [--next <cursor>]
```

`--event-type` accepts a comma-separated list, for example `sale,transfer`. Collection events also accept `--traits` with a JSON array of trait filters.

Event types: `sale`, `transfer`, `mint`, `listing`, `offer`, `trait_offer`, `collection_offer` ([details](events.md))

`by-account --collection` takes a collection slug and returns a 404 for an unknown slug. Sale events include `marketplace` (for example `opensea` or `blur`).

## Chains

```bash
opensea chains list
```

## Tools

```bash
opensea tools list [--sort-by <sort>] [--type <type>] [--source <source>] [--limit <n>] [--next <cursor>]
opensea tools search [--query <text>] [--registry-chain <chain>] [--tags <tags>] [--access-type <type>] [--creator <address>] [--source <source>] [--collection <slug>] [--include-details <bool>] [--sort-by <sort>] [--limit <n>] [--next <cursor>]
opensea tools get <registry_chain> <registry_addr> <tool_id>
opensea tools activity <registry_chain> <registry_addr> <tool_id> [--include-creator-payments] [--limit <n>] [--offset <offset>]
opensea tools report-usage --request <file>
opensea tools saved list [--toolkit-name <name>] [--limit <n>] [--next <cursor>]
opensea tools saved save <registry_chain> <registry_addr> <tool_id> [--toolkit-name <name>]
opensea tools saved remove <registry_chain> <registry_addr> <tool_id> [--toolkit-name <name>]
```

Saved-tool commands require wallet authentication: listing uses `read:tools`;
saving and removing use `write:tools`. Tool activity uses offset pagination,
while tool and saved-tool lists use `--next` cursors. Programmatic callers can
use `client.tools.listSaved`, `client.tools.save`, and `client.tools.removeSaved`
with the API's snake_case query and request fields.

## Search

```bash
opensea search <query> [--types <types>] [--chains <chains>] [--limit <n>]
```

`--types` values (comma-separated): `collection`, `nft`, `token`, `account`. The API defaults to `collection,token` when omitted. `--limit` defaults to 20 and has a maximum of 50.

## Tokens

```bash
opensea tokens trending [--chains <chains>] [--sort-by <field>] [--sort-direction <asc|desc>] [--limit <n>] [--next <cursor>]
opensea tokens top [--chains <chains>] [--sort-by <field>] [--sort-direction <asc|desc>] [--limit <n>] [--next <cursor>]
opensea tokens get <chain> <address>
opensea tokens payment-token <chain> <address>
opensea tokens batch --body <path>
opensea tokens price-history <chain> <address> --start-time <iso8601> [--end-time <iso8601>] [--bucket-size <size>]
opensea tokens ohlcv <chain> <address> --start-time <iso8601> --bucket-size <size> [--end-time <iso8601>] [--fill-time-window]
opensea tokens activity <chain> <address> [--limit <n>] [--next <cursor>]
opensea tokens activity-stats <chain> <address> [--windows <windows>]
opensea tokens account-activity <address> [--chains <chains>] [--tokens <tokens>] [--type <types>] [--limit <n>] [--next <cursor>]
opensea tokens holders <chain> <address> [--limit <n>] [--next <cursor>] [--sort-by <field>] [--sort-direction <asc|desc>]
opensea tokens liquidity-pools <chain> <address> [--limit <n>]
opensea token-groups list [--limit <n>] [--next <cursor>]
opensea token-groups get <slug>
```

Account token activity accepts a `--limit` from 1 to 50.

`tokens batch` expects a JSON object with a `contracts` array of `{ "chain": "ethereum", "address": "0x..." }` objects. Tokens not found by the API are silently omitted from the result.

The holders command accepts sorting flags, but the public API spec does not document them; their server behavior is unverified.

`--windows` takes a comma-separated list of `5m`, `1h`, `4h` and `24h`, with no spaces and at most 32 characters.
Without it, the API returns every available materialized window.

## Trader rankings

```bash
opensea traders list [--timeframe <one_day|seven_days|thirty_days>] [--limit <1-100>] [--next <cursor>]
```

Ranks the top 200 public OpenSea accounts by token P&L from OpenSea trades.
The default window is seven days. Pages can be short or empty when profiles
are no longer public. Follow the returned `next` cursor while it is present.

## Profile

```bash
opensea profile shelves <address>
opensea profile settings --body <json-file>
opensea profile claim-username <username>
opensea profile upload-image --body <json-file>
opensea profile set-nft-pfp <contract_address> <token_id> <chain>
opensea profile clear-nft-pfp
opensea profile create-shelf --body <json-file>
opensea profile reorder-shelves --body <json-file>
opensea profile update-shelf <shelf_id> --body <json-file>
opensea profile delete-shelf <shelf_id>
```

`shelves` lists any wallet's profile shelves and needs only an API key. The other
commands require a wallet token with `write:profile`. JSON files use the API's
request fields; image uploads return an upload context, not an uploaded image.

## Signals

```bash
opensea signals get <signal_id>
opensea signals list --chain <chain> --contract <address> [--token-id <id>] [--limit <limit>] [--next <cursor>]
opensea signals list --collection <slug> [--limit <limit>] [--next <cursor>]
opensea signals create --text <text> (--chain <chain> --contract <address> [--token-id <id>] | --collection <slug>) [--author-address <address>]
opensea signals delete <signal_id>
```

A signal is a public post about one subject: a currency (`--chain` and `--contract`), an NFT (add
`--token-id`, a decimal on EVM chains and the mint address on Solana), or a collection
(`--collection` alone). `get` and `list` need only an API key. `list` returns newest first and can
return an empty page with a `next` cursor, so keep passing `--next` until `next` is null. Signal IDs
are opaque `sig_v1_...` strings; pass them back unchanged.

`create` and `delete` need a wallet token with the `write:posts` scope:

```bash
export OPENSEA_PRIVATE_KEY="..."
opensea login --private-key --scopes write:posts
opensea signals create --text "Floor looks thin" --collection doodles-official
opensea signals delete sig_v1_...
```

`--author-address` defaults to the wallet the token signed in with. `create` is not idempotent:
retrying after an unknown outcome can post twice once the per-subject cooldown passes, and a post
inside the cooldown returns 422. `delete` returns 404 for a signal that is missing, already deleted
or owned by another account. Signals cannot be edited.

## Swaps

```bash
opensea swaps multi-asset-quote --request <file>
opensea swaps quote --from-chain <chain> --from-address <address> --to-chain <chain> --to-address <address> --quantity <quantity> --address <address> [--slippage-bps <bps>] [--recipient <recipient>] [--out <file>]
opensea swaps execute --quote <file> [--max-age <seconds>] [--wallet-provider <provider>] [--dry-run]
opensea swaps execute --from-chain <chain> --from-address <address> --to-chain <chain> --to-address <address> --quantity <quantity> [--slippage-bps <bps>] [--recipient <recipient>] [--wallet-provider <provider>] [--dry-run]
```

`multi-asset-quote` posts a JSON request with `address`, `from_assets`, and `to_assets` to obtain unsigned transactions. Each asset requires `chain`, `contract`, and `amount` in smallest units; use `"0"` for a market-rate output amount. Optional request fields include `slippage_bps`, `recipient`, `transaction_format`, `single_transaction_only`, Solana compute and tip controls, and `swap_provider`. The command does not sign or submit the transactions. Inspect the returned terms and obtain explicit approval before signing or submitting them.

Quote options also include:

| Option | Meaning |
| --- | --- |
| `--single-transaction-only` | Require a route that fits in one transaction |
| `--transaction-format instructions\|serialized\|serialized_v1` | Choose Solana instructions (default), unsigned base64 v0 bytes, or unsigned base64 v1 bytes (same-chain swaps without compute or tip overrides, for a signer that supports v1) |
| `--compute-unit-limit <units>` | Set the Solana compute unit limit |
| `--compute-unit-price-micro-lamports <amount>` | Set the Solana compute unit price as a decimal integer string |
| `--jito-tip-lamports <amount>` | Set the canonical Jito tip as a decimal integer string |
| `--swap-provider jupiter` | Require Jupiter for a one-to-one, same-chain Solana swap |

Compute and tip controls apply to self-funded unsigned Solana v0 swaps. A price of zero disables the
priority fee. A tip of zero requests a route that can run without a canonical tip or bundle. A
positive tip requires Jito bundle submission and is incompatible with `--single-transaction-only`.
The Jupiter selector leaves the downstream venues and program IDs to Jupiter. If Jupiter cannot
build the route, the API returns an error.

These controls reach the API in both direct output and `--out` mode. The API validates combinations
and supported routes. Raw route quantities and marketplace-fee amounts remain decimal strings.
`min_to_quantity` is the provider-reported minimum when available. Verify the onchain floor independently.
`marketplace_fee_transfer` identifies the OpenSea transfer when reported.

Solana serialized output is unsigned. An external Solana signer must sign the returned message
without rebuilding it and submit before `last_valid_block_height`. Respect `requires_jito_bundle`.
Both `swaps execute` forms support EVM transactions only; saving a Solana quote does not enable
Solana execution through the CLI.

`quote --out` saves the quote with its request and fetch time, plus a `mac` (HMAC-SHA256 under a
key the CLI creates once at `${OPENSEA_CONFIG_DIR:-~/.opensea}/quote-key`, mode 0600).
`execute --quote` prints every call, then signs exactly that quote's transactions without
re-quoting. It refuses:

- a file whose `mac` is missing or does not verify under this machine's quote key (anything that
  can read the key can also sign a file, so keep it private)
- a quote older than `--max-age` (default 120 seconds)
- a quote built for an address other than the signing wallet
- a quote with a transaction on a chain other than its `from_chain`

`execute` without `--quote` fetches a fresh quote and signs it, so only `--slippage-bps` bounds how far it can drift
from a quote shown earlier.

`--slippage-bps` sets the slippage tolerance in basis points, from 0 to 5000 (50 = 0.5%). Without it the API uses 1 bp.

## Accounts

```bash
opensea accounts get <address_or_username> [--include wallets]
opensea accounts resolve <identifier>
opensea accounts tokens <address> [--chains <chains>] [--limit <n>] [--sort-by <field>] [--sort-direction <asc|desc>] [--next <cursor>] [--no-spam-filter]
opensea accounts relationship <address_or_username>
opensea accounts followers <address_or_username> [--limit <n>] [--next <cursor>]
opensea accounts following <address_or_username> [--limit <n>] [--next <cursor>]
opensea accounts follow <address_or_username>
opensea accounts unfollow <address_or_username>
opensea accounts watch <address_or_username>
opensea accounts unwatch <address_or_username>
opensea accounts token-watchlist <address>
opensea accounts perpetual-watchlist <address>
opensea accounts watchlist-add --body <path>
opensea accounts watchlist-remove --body <path>
opensea accounts portfolio <address> [--timeframe <HOUR|DAY|WEEK|MONTH>] [--chains <chains>]
opensea accounts portfolio-history <address> [--timeframe <HOUR|DAY|WEEK|MONTH>]
opensea accounts offers <address> [--after <cursor>] [--limit <n>] [--collection-slugs <slugs>] [--chains <chains>] [--sort-by <field>] [--sort-direction <asc|desc>]
opensea accounts offers-received <address> [--after <cursor>] [--limit <n>] [--collection-slugs <slugs>] [--chains <chains>] [--sort-by <field>] [--sort-direction <asc|desc>]
opensea accounts listings <address> [--after <cursor>] [--limit <n>] [--collection-slugs <slugs>] [--chains <chains>] [--sort-by <field>] [--sort-direction <asc|desc>]
opensea accounts favorites <address> [--after <cursor>] [--limit <n>] [--chains <chains>] [--sort-by <field>] [--sort-direction <asc|desc>]
opensea accounts collections <address> [--after <cursor>] [--limit <n>] [--chains <chains>]
opensea accounts pnl <address>
opensea accounts closed-positions <address> [--sort-by <field>] [--limit <n>] [--next <cursor>]
opensea accounts token-transfers <address> --contract-address <address> --chain <chain> [--limit <n>] [--next <cursor>]
opensea accounts pack-rips <address> [--outcome <all|sold_back|not_sold_back>] [--category <categories>] [--limit <n>] [--next <cursor>]
opensea accounts nft-positions <address> [--state <OPEN|CLOSED>] [--chains <chains>] [--sort-by <field>] [--limit <n>] [--next <cursor>]
```

Account offers, received offers, listings, favorites, and collections use `--after` for the next page. Chain and collection-slug filters are comma-separated. Offers and listings sort by `START_TIME` or `END_TIME`; received offers sort by `START_TIME` or `TOP_ASSET_OFFER`. Favorites sort by `CREATED_DATE`, `PRICE`, `RARITY`, `LISTING_CREATED_DATE`, or `LAST_SALE` and require a wallet token with `read:favorites`.

Pack rip history requires `read:packs` and an address belonging to the authenticated account. Categories are comma-separated (up to 10); limits are 1–50, default 50. Keep filters unchanged across pages.

The `wallets` expansion contains only public registered wallets. It is omitted by default and may be empty when requested. Do not cache expanded responses because wallet visibility can change. `resolve` accepts an ENS name, OpenSea username, or wallet address.

For account tokens, `--chains` accepts comma-separated chain identifiers. Sort fields are `usd_value`, `market_cap`, `one_day_volume`, `price`, `one_day_price_change`, and `seven_day_price_change`.

Social reads require `read:social`, and follow and watch changes require `write:social`. Followers and following accept limits from 1 to 100; `--next` passes the cursor returned by the previous page.

Watchlist reads require a wallet token with `read:favorites`; writes require `write:favorites`. `--body` reads a JSON `WatchlistRequest`, for example `{"type":"COLLECTION","slug":"mfers"}`.

NFT positions require an API key and a wallet identity token from
`opensea login`. The requested wallet can differ from the signed-in wallet
because the endpoint returns public onchain history for verified collections.
A valid wallet identity token needs no additional scope for this endpoint.
Responses use `Cache-Control: no-store`. Sort by `RECENT` (default), `OLDEST`,
`HIGHEST_PNL`, or `LOWEST_PNL`. Filters and sorts apply within the 1,000 most
recently opened episodes in the requested state. Page size caps the number
of returned rows. Processing cost depends on the wallet's inventory.

`mark-agent` and `remove-agent`, the old wallet-level agent flag, are gone.
An agent is now an account; use the `agent` commands below.

## Agent accounts

```bash
# The owner's side: "I ask an account to become my agent".
opensea agent add <identifier>
opensea agent accept <identifier>
opensea agent remove <identifier>

# The agent's side, and either side explicitly.
opensea agent declare
opensea agent withdraw
opensea agent propose <identifier> --role AGENT|OWNER
opensea agent confirm [identifier] [--account-id <id>] --role AGENT|OWNER
opensea agent revoke [identifier] [--account-id <id>] --role AGENT|OWNER

opensea agent list
opensea agent profile <address_or_username>
```

`<identifier>` is an OpenSea username, an ENS name, or a wallet address. The
API's `counterparty_address` field takes only an address and answers a username
with 400 "Invalid counterparty address", so the CLI first resolves the
identifier through `/api/v2/accounts/resolve`. An address skips the lookup.

`add`, `accept` and `remove` are `propose`, `confirm` and `revoke` with
`--role OWNER` fixed, since asking an account to become your agent is the
common case. An agent program holding a scoped token uses the generic verbs
with `--role AGENT`.

An agent is an account, not a flag on a wallet. Ownership is a relationship
between two accounts that both sides confirm. It is not:

- A sub-account. Declaring yourself an agent creates no new account type.
- Delegation. "X is my agent" gives X no ability to act for the owner.
- Verified. It is self-reported, and OpenSea does not check it.

An agent can have no owner, and at most one confirmed owner. Either side can
withdraw or revoke at any time, which deletes the relationship. Only confirmed
relationships are public; a pending proposal is visible only to the two
parties.

`--role` is the side *you* are on. `--role AGENT` means "I am an agent and the
counterparty owns me".

Writes need `write:wallets` and `agent list` needs `read:wallets`, so a client
that runs the whole handshake logs in with both:

```bash
opensea login --private-key --scopes read:wallets,write:wallets
```

With only `write:wallets`, `agent list` fails with 403 "Insufficient
permissions". `agent profile` is a public read and needs only an API key.

Proposing a relationship that is already awaiting you confirms it, so a client
that cannot tell who moved first can call `propose`:

```bash
# On the agent, declaring itself and asking the owner to confirm.
opensea agent declare
opensea agent propose ryanryanryanryan --role AGENT
opensea agent list   # status PENDING_OWNER, awaiting_confirmation_from OWNER

# On the owner. Either of these lands the same confirmed relationship.
opensea agent accept imatestagent123
opensea agent add imatestagent123
```

If the owner moves first, the relationship stays `PENDING_AGENT` until the
agent confirms:

```bash
opensea agent add imatestagent123          # on the owner
opensea agent confirm ryanryanryanryan --role AGENT   # on the agent
```

List commands paginate with `--next <cursor>`. `search` returns a flat list with no cursor. See [pagination.md](pagination.md).
