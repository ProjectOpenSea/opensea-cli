# SDK reference

`@opensea/cli` also exports an SDK for TypeScript and JavaScript code.

## Setup

```typescript
import { OpenSeaCLI } from "@opensea/cli"

const client = new OpenSeaCLI({ apiKey: process.env.OPENSEA_API_KEY })
```

### Configuration

| Option | Type | Default | Description |
|---|---|---|---|
| `apiKey` | `string` | *required* | OpenSea API key |
| `baseUrl` | `string` | `https://api.opensea.io` | API base URL override |
| `chain` | `string` | `"ethereum"` | Default chain |
| `timeout` | `number` | `30000` | Request timeout in milliseconds |
| `verbose` | `boolean` | `false` | Log requests and responses to stderr |
| `maxRetries` | `number` | `0` | Retries on 429, and on 5xx for GET requests |
| `retryBaseDelay` | `number` | `1000` | Base backoff in milliseconds, doubled per retry |
| `authToken` | `string` | none | Wallet auth token for endpoints that need a scope |

## Profile

Profile writes require a wallet token with `write:profile`; public shelves require only an API key.

```typescript
const shelves = await client.profile.shelves("0x123")
await client.profile.settings({ displayName: "Alice" })
await client.profile.claimUsername({ username: "alice" })
await client.profile.setNftPfp({ chain: "ethereum", contractAddress: "0x123", tokenId: "1" })
await client.profile.clearNftPfp()
const upload = await client.profile.createImageUpload({ imageType: "profile_picture", contentType: "image/png" })
await client.profile.createShelf({ title: "Favorites", items: [{ chain: "ethereum", contract_address: "0x123", token_id: "1" }] })
await client.profile.reorderShelves({ shelf_ids: ["shelf-id"] })
await client.profile.updateShelf("shelf-id", { title: "New title" })
await client.profile.deleteShelf("shelf-id")
```

The image upload method returns an upload context, not the uploaded image.

## Collections

```typescript
const collection = await client.collections.get("mfers")

const { collections, next } = await client.collections.list({
  chain: "ethereum",
  limit: 10,
  orderBy: "seven_day_volume",
  creatorUsername: "some-user",
  includeHidden: false,
  next: "cursor_string",
})

const stats = await client.collections.stats("mfers")

const traits = await client.collections.traits("mfers")

const { floors } = await client.collections.traitFloors("mfers")

const { profiles } = await client.collections.pfpProfiles("mfers", {
  limit: 20,
})

const { collections: pfpRanking } = await client.collections.topPfp({
  limit: 10,
  chains: ["base", "ethereum"],
})
```

Collection editor operations require a wallet token with `write:collections`:

```typescript
await client.collections.modify("my-collection", { name: "New name" })
await client.collections.updateMetadata("my-collection", { hero: null })
await client.collections.setVisibility("my-collection", { hidden: false })
const upload = await client.collections.createImageUpload("my-collection", "profile_picture", "image/png")
```

## NFTs

The public pack-pulls endpoint uses `cursor` (not `next`) in its request; retain the same filters across pages.

```typescript
const pulls = await client.nfts.getPackPulls({ window: "week", category: ["cards"], limit: 10 })
if (pulls.next) {
  const page2 = await client.nfts.getPackPulls({ window: "week", category: ["cards"], limit: 10, cursor: pulls.next })
}
const keyInfo = await client.keyInfo.get()
```

```typescript
const { nft } = await client.nfts.get("ethereum", "0x123...", "1")

const { nfts, next } = await client.nfts.listByCollection("mfers", {
  limit: 10,
  next: "cursor_string",
})

const { nfts, next } = await client.nfts.listByContract("ethereum", "0x123...", {
  limit: 10,
})

const { nfts, next } = await client.nfts.listByAccount("ethereum", "0x123...", {
  limit: 10,
  collection: "mfers", // optional collection slug
})

const { nfts, next } = await client.nfts.listByGroup("trading_cards", {
  franchise: ["Pokemon"],
  grader: ["PSA", "CGC"],
  isListed: true,
  limit: 10,
})

const { facets } = await client.nfts.groupFacets("trading_cards", {
  facetTypes: ["grader"],
})

await client.nfts.refresh("ethereum", "0x123...", "1")
// Re-fetch from source instead of using cached item URLs.
await client.nfts.refresh("ethereum", "0x123...", "1", {
  ignoreCachedItemUrls: true,
})

const contract = await client.nfts.getContract("ethereum", "0x123...")
```

## Listings

```typescript
const { listings, next } = await client.listings.all("mfers", { limit: 10 })

const { listings, next } = await client.listings.best("mfers", { limit: 10 })

const listing = await client.listings.bestForNFT("mfers", "3490")

// In a collection that spans several contracts, name the token's contract.
const listingOnContract = await client.listings.bestForNFT("mfers", "3490", {
  contractAddress: "0x...",
})

// Submit an order you already signed; the body is sent unchanged.
const posted = await client.listings.post("ethereum", "seaport", signedOrder)

const fulfillment = await client.listings.fulfillmentData({
  listing: { hash: "0x...", chain: "ethereum", protocol_address: "0x..." },
  fulfiller: { address: "0x..." },
  include_optional_creator_fees: false,
})
```

## Offers

```typescript
const { offers, next } = await client.offers.all("mfers", { limit: 10 })

const { offers, next } = await client.offers.collection("mfers", { limit: 10 })

const offer = await client.offers.bestForNFT("mfers", "1")

// Every offer on one NFT. `contractAddress` is optional here and on
// bestForNFT, for collections that span several contracts.
const { offers, next } = await client.offers.byNFT("mfers", "1", {
  limit: 10,
  contractAddress: "0x...",
})

const { offers, next } = await client.offers.traits("mfers", {
  type: "background",
  value: "blue",
  limit: 10,
})

const offer = await client.offers.post("ethereum", "seaport", signedOrder)

const built = await client.offers.build(buildOfferRequest)
const criteriaOffer = await client.offers.postCriteria(signedCriteriaOffer)

// Build unsigned creation steps; this does not sign or submit an offer.
const { steps } = await client.offers.actions(createOfferActionsRequest)

const fulfillment = await client.offers.fulfillmentData(fulfillmentRequest)
```

`client.listings.fulfillmentActions(request)` and `client.offers.fulfillmentActions(request)` take the wire-format JSON described in the [CLI reference](cli-reference.md#offers) and return ordered unsigned `steps`. `client.listings.crossChainFulfillmentData({ listings, fulfillerAddress, paymentChain, paymentTokenAddress, recipient })` returns ordered `transactions`, including `gas_limit` and structured `svm` data when provided. Each element in `listings` takes `hash`, `chain`, and `protocolAddress`.

## Orders

```typescript
const { order } = await client.orders.get("ethereum", "0x...", "0x...")

// Minimum, maximum and preset durations in seconds for an EVM order type
const limits = await client.orders.durationLimits("item_offer")

// Cancel a SignedZone order offchain with wallet auth.
// Previously issued fulfillment signatures can fill until the returned timestamp.
const cancelled = await client.orders.cancel("ethereum", "0x...", "0x...")
```

## Drops and cross-chain minting

```typescript
// skipBalanceCheck builds the transaction for a minter you will fund before
// submitting, instead of the API refusing it with a 422.
const tx = await client.drops.mint("my-drop", {
  minter: "0x1111111111111111111111111111111111111111",
  quantity: 1,
  skipBalanceCheck: true,
  expectedStageUuid: "stage-uuid",
  maxMintPrice: "10000000000000000", // total price in native-token wei, excluding gas
})

const mint = await client.drops.crossChainMint("pyro-on-ape", {
  payer: "0x1111111111111111111111111111111111111111",
  minter: "0x1111111111111111111111111111111111111111",
  quantity: 1,
  payment: {
    chain: "base",
    token_address: "0x0000000000000000000000000000000000000000",
  },
})

// Submit mint.transactions in order, then poll the exact returned request.
const receipt = await client.transactions.receipt(mint.receipt_request)
```

Publishing needs a wallet token with `write:drops`. `sendTransaction` refuses a
wallet that is not the transaction's `from`, which is the contract's onchain owner.

```typescript
import { createWalletFromEnv, OpenSeaCLI, uploadToContext } from "@opensea/cli"

const creator = new OpenSeaCLI({
  apiKey: process.env.OPENSEA_API_KEY,
  authToken: process.env.OPENSEA_AUTH_TOKEN,
})

const tx = await creator.drops.buildPublishTransaction("my-drop")
const { hash } = await creator.drops.sendTransaction(tx, createWalletFromEnv())

const { workflow_execution_id } =
  await creator.drops.uploadMetadataToIpfs("my-drop")
const final = await creator.drops.waitForMetadataIpfs(
  "my-drop",
  workflow_execution_id,
)

const context = await creator.drops.createManifestUpload("my-drop")
await uploadToContext(context, new Blob([csvBytes]), {
  filename: "manifest.csv",
})
```

The same client exposes `saveEdits`, `createAllowlistUpload`, `validateAllowlist`,
`savePrerevealItem`, `saveItem`, `updateSelfMintItem` and `updateItem` on
`creator.drops`. These take the generated API request shapes; `saveEdits` replaces
the complete stage set. `creator.drops.eligibility(slug)` requires
`read:eligibility` instead of `write:drops`.

`uploadItemMedia` saves a set of media files as the drop's items, replacing any
it already has. It puts every file in one upload batch (a new UUID unless you
pass `uploadBatchId`), requests upload contexts 50 files at a time, uploads each
chunk before requesting the next, then saves the batch by filename with
`saveItemMediaBatch`. Without a manifest, items are numbered 1 to n in the order
of `files`. A file's `data` can be a function, so a large drop is read one file
at a time:

```typescript
import { readFile } from "node:fs/promises"

const result = await creator.drops.uploadItemMedia(
  "my-drop",
  ["1.png", "2.png"].map(filename => ({
    filename,
    data: async () =>
      new Blob([new Uint8Array(await readFile(`media/${filename}`))]),
  })),
  {
    manifest: { filename: "manifest.csv", data: new Blob([csvBytes]) },
    onProgress: ({ uploaded, total }) => console.error(`${uploaded}/${total}`),
  },
)
// { upload_batch_id: "...", item_count: 2, success: true }
```

To run the steps yourself, pass one `upload_batch_id` to every
`createItemMediaUpload` call, upload each context with `uploadToContext`, then
call `saveItemMediaBatch("my-drop", { upload_batch_id, filenames })`.

`client.assets.transfer(request)` builds unsigned transfer and approval `steps` from the [asset transfer request body](cli-reference.md#asset-transfers). These helpers use an API key; they do not require a wallet scope, sign, or submit transactions.

## Events

```typescript
const { asset_events, next } = await client.events.list({
  eventType: "sale",
  after: 1700000000,
  before: 1700100000,
  limit: 10,
})

const { asset_events, next } = await client.events.byAccount("0x123...", {
  eventType: "transfer",
  chain: "ethereum",
  collection: "pudgypenguins", // optional collection slug
  limit: 10,
})

const { asset_events, next } = await client.events.byCollection("mfers", {
  eventType: "sale",
  after: 1700000000, // Unix seconds; byAccount and byNFT take these too
  before: 1700100000,
  limit: 10,
})

const { asset_events, next } = await client.events.byNFT(
  "ethereum",
  "0x123...",
  "1",
  { eventType: "sale", limit: 10 },
)
```

`events.list` has no chain filter. For events on one chain, use `byAccount`
with `chain`, or `byNFT`.

## Saved tools

Configure `authToken` with the API key. Listing needs `read:tools`; saving and
removing need `write:tools`. Request and query fields use the API's snake_case.

```typescript
const page = await client.tools.listSaved({ toolkit_name: "research", limit: 20 })
const tool = { registry_chain: "8453", registry_addr: "0x123...", tool_id: "1", toolkit_name: "research" }
await client.tools.save(tool)
await client.tools.removeSaved(tool)
```

## Accounts

Wallet linking requires `write:wallets`. `walletLinkNonce()` returns a single-use nonce and statement to sign verbatim within ten minutes; submit the signed wire-format SIWX body with `linkWallet(body)`. Use `unlinkWallet(address)` to unlink a wallet.

```typescript
// Requires read:packs and an address belonging to the authenticated account.
const rips = await client.accounts.packRips("0x123", { category: ["cards"], limit: 50 })
```

Keep filters unchanged when following the returned cursor.

Social reads require `read:social`; follow and watch changes require `write:social`:

```typescript
const relationship = await client.accounts.relationship("alice")
const followers = await client.accounts.followers("alice", { limit: 20, cursor: "cursor" })
const following = await client.accounts.following("alice")
await client.accounts.follow("alice")
await client.accounts.unfollow("alice")
await client.accounts.watch("alice")
await client.accounts.unwatch("alice")
```

Watchlist reads require `read:favorites`; writes require `write:favorites`:

```typescript
const tokens = await client.accounts.tokenWatchlist("0x123...")
const perpetuals = await client.accounts.perpetualWatchlist("0x123...")
const entry = { type: "COLLECTION" as const, slug: "mfers" }
await client.accounts.addWatchlistEntry(entry)
await client.accounts.removeWatchlistEntry(entry)
```

```typescript
const account = await client.accounts.get("0x123...")

const portfolio = await client.accounts.portfolio("0x123...", {
  timeframe: "WEEK",
  chains: ["ethereum", "base"], // optional; all supported chains by default
})
```

Portfolio history takes `timeframe`, not `chains`. Profile offers, received offers,
listings, and favorites can return a `null` `next` cursor. Favorites return summary
NFTs; use an NFT detail lookup for fields such as `owners`.

NFT positions require `authToken` with the API key in `OpenSeaCLI` configuration.

```typescript
const { positions, next: nextPositionPage } = await client.accounts.nftPositions("0x123...", {
  state: "OPEN",
  chains: ["base"],
  sortBy: "RECENT",
  limit: 10,
})
```

The response follows the REST contract. Unknown cost basis and valuation
remain null, and the server marks the response `no-store`.

## Agent accounts

An agent is an account, not a flag on a wallet. Ownership is a relationship
between two accounts that both sides confirm. Naming an account as your agent
grants it nothing, and OpenSea does not verify the claim.

```typescript
// Requires write:wallets.
const declared = await client.agent.declare() // { is_agent, changed }
const proposal = await client.agent.propose("0xowner...", "AGENT")
const confirmed = await client.agent.confirm("0xagent...", "OWNER")
const revoked = await client.agent.revoke("0xowner...", "AGENT") // { removed }
// Confirm and revoke can instead target the account ID returned by the API.
await client.agent.confirm({ accountId: "account-id" }, "OWNER")
await client.agent.revoke({ accountId: "account-id" }, "AGENT")
const withdrawn = await client.agent.withdraw()

// Requires read:wallets, not write:wallets.
const { relationships } = await client.agent.list()

// Public read, API key only.
const publicView = await client.agent.profile("imatestagent123")
```

The role argument is the caller's own side: `"AGENT"` means "I am an agent and
the counterparty owns me". Proposing a relationship that is already awaiting
you confirms it, so a client that cannot tell who moved first can call
`propose`. `changed` and `created` are false when the call was a no-op, so a
retry can be told apart from a real change.

Log in with both scopes or `agent.list()` returns 403:

```typescript
// opensea login --private-key --scopes read:wallets,write:wallets
```

## Tokens

```typescript
const groups = await client.tokens.groups({ limit: 10, cursor: "cursor_string" })
const group = await client.tokens.group("ethereum")
```

```typescript
const { tokens, next } = await client.tokens.trending({
  chains: ["base", "ethereum"],
  limit: 10,
  next: "cursor_string",
})

const { tokens, next } = await client.tokens.top({
  chains: ["base"],
  limit: 10,
})

const tokenDetails = await client.tokens.get("base", "0x123...")

const paymentToken = await client.tokens.paymentToken("base", "0x123...")

const activity = await client.tokens.activityStats(
  "base",
  "0x4200000000000000000000000000000000000006",
  { windows: ["1h", "24h"] },
)
```

`activityStats` returns the REST response shape, including `computed_at`,
`volume_usd` and `average_trade_usd`. A requested window with no swaps is left
out of `windows`.

## Trader rankings

```typescript
const { traders, next: nextTraderPage } = await client.traders.list({
  timeframe: "one_day",
  limit: 10,
})
```

Ranks public accounts by P&L from OpenSea token trades. P&L values are decimal
strings. Follow `nextTraderPage` when present, even on a short page.

## Search

Search calls `/api/v2/search`. Results are ranked by relevance, and each has a `type` (`collection`, `nft`, `token` or `account`) plus the matching object. Search is not paginated; use `limit` to set the result count (max 50).

```typescript
const { results } = await client.search.query("mfers", {
  assetTypes: ["collection", "nft"],
  chains: ["ethereum"],
  limit: 10,
})

// Each result has a type and the matching object
for (const result of results) {
  switch (result.type) {
    case "collection":
      console.log(result.collection?.name)
      break
    case "nft":
      console.log(result.nft?.name)
      break
    case "token":
      console.log(result.token?.symbol)
      break
    case "account":
      console.log(result.account?.username)
      break
  }
}
```

## Signals

```typescript
const signal = await client.signals.get("sig_v1_...")

const { signals, next } = await client.signals.list({
  collection: "doodles-official",
  limit: 50,
})

const { signals: itemSignals } = await client.signals.list({
  chain: "base",
  contract: "0x123...",
  tokenId: "42",
})
```

Pick one subject per call: `chain` and `contract` for a currency, plus `tokenId` for an NFT, or
`collection` alone. A page can be empty while `next` is set, so pass `next` back until it is null.

`create` and `delete` need an `authToken` with the `write:posts` scope. `create` takes the snake_case
request body and is not idempotent: a retry after an unknown outcome can post twice.

```typescript
const writer = new OpenSeaCLI({
  apiKey: process.env.OPENSEA_API_KEY,
  authToken: process.env.OPENSEA_AUTH_TOKEN,
})

const { signal_id } = await writer.signals.create({
  text: "Floor looks thin",
  collection: "doodles-official",
})

await writer.signals.delete(signal_id)
```

## Swaps

```typescript
const { quote, transactions } = await client.swaps.quote({
  fromChain: "base",
  fromAddress: "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913",
  toChain: "base",
  toAddress: "0x3ec2156d4c0a9cbdab4a016633b7bcf6a8d68ea2",
  quantity: "1000000",
  address: "0x21130e908bba2d41b63fbca7caa131285b8724f8",
  slippageBps: 50, // 0.5%
  recipient: "0x...",
})
```

`swaps.execute(options, wallet)` quotes and sends in one call. Its options take
`singleTransactionOnly: true` to refuse a route that needs more than one
transaction, as `quote` does.

## Error handling

API errors throw `OpenSeaAPIError`:

```typescript
import { OpenSeaCLI, OpenSeaAPIError } from "@opensea/cli"

const client = new OpenSeaCLI({ apiKey: process.env.OPENSEA_API_KEY })

try {
  const collection = await client.collections.get("nonexistent")
} catch (error) {
  if (error instanceof OpenSeaAPIError) {
    console.error(error.statusCode)    // e.g. 404
    console.error(error.responseBody)  // raw response body
    console.error(error.path)          // e.g. "/api/v2/collections/nonexistent"
    console.error(error.codes)         // e.g. ["NOT_FOUND"]
  }
}
```

`codes` holds one stable upper-case code per message in the body's `errors`, in the same order.
Branch on it rather than on the message text. An error with no specific code carries the generic
code for its status, such as `VALIDATION_ERROR`, `UNAUTHORIZED`, `NOT_FOUND`, `RATE_LIMITED`,
`TEMPORARILY_UNAVAILABLE` or `INTERNAL_ERROR`. Order creation returns the rejection reason, such as
`BASIC_ITEM_OFFER_MIN_OUTBID_INCREMENT`. `codes` is undefined when the body has none, as on swap
route errors and 405 responses.

## Exports

| Export | Description |
|---|---|
| `OpenSeaCLI` | SDK class with a property per API domain |
| `OpenSeaClient` | Low-level HTTP client |
| `OpenSeaAPIError` | Error class thrown on API failures |
| API response types (e.g. `Collection`) | TypeScript types for API responses |
