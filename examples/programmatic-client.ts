import { OpenSeaAPIError, OpenSeaCLI } from "@opensea/cli"

// The CLI's commands are also available as a typed client. Full reference:
// docs/sdk.md.
const apiKey = process.env.OPENSEA_API_KEY
if (!apiKey) {
  throw new Error("Set OPENSEA_API_KEY")
}
const client = new OpenSeaCLI({ apiKey })

const collection = await client.collections.get("mfers")
const { nfts } = await client.nfts.listByCollection("mfers", { limit: 5 })
const { listings } = await client.listings.best("mfers", { limit: 10 })
const fulfillment = await client.listings.fulfillmentActions({
  listing: {
    hash: "<svm_order.id>",
    chain: "solana",
    protocol_address: "<protocol address>",
  },
  fulfiller: { address: "<buyer address>" },
  include_optional_creator_fees: false,
})
const { asset_events } = await client.events.byCollection("mfers", {
  eventType: "sale",
})
const { tokens } = await client.tokens.trending({ chains: ["base"], limit: 5 })
const activity = await client.tokens.activityStats(
  "base",
  "0x4200000000000000000000000000000000000006",
  { windows: ["1h", "24h"] },
)
const results = await client.search.query("mfers", {
  assetTypes: ["collection"],
  limit: 5,
})
const declared = await client.agent.declare()
const { relationships } = await client.agent.list()

console.log(collection, nfts, listings, fulfillment, asset_events, tokens)
console.log(activity, results, declared, relationships)

try {
  await client.collections.get("nonexistent")
} catch (error) {
  if (error instanceof OpenSeaAPIError) {
    console.error(error.statusCode) // e.g. 404
    console.error(error.responseBody) // raw API response
    console.error(error.path) // request path
    console.error(error.codes) // e.g. ["NOT_FOUND"]
  }
}
