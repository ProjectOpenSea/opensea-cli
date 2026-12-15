import { Command } from "commander"
import type { OpenSeaClient } from "../client.js"
import type { OutputFormat } from "../output.js"
import { outputGet } from "../output.js"
import { addLimitOption, parseIntOption } from "../parse.js"

export function searchCommand(
  getClient: () => OpenSeaClient,
  getFormat: () => OutputFormat,
): Command {
  const cmd = new Command("search")
    .description("Search across collections, tokens, NFTs, and accounts")
    .argument("<query>", "Search query")
    .option(
      "--types <types>",
      "Filter by type (comma-separated: collection,nft,token,account)",
    )
    .option("--chains <chains>", "Filter by chains (comma-separated)")
  addLimitOption(cmd).action(
    async (
      query: string,
      options: {
        types?: string
        chains?: string
        limit: string
      },
    ) => {
      const limit = parseIntOption(options.limit, "--limit")
      if (limit > 50) throw new Error("--limit must not exceed 50")
      const params: Record<string, unknown> = { query, limit }
      if (options.types !== undefined) {
        const types = options.types.split(",")
        if (
          types.some(
            type => !["collection", "nft", "token", "account"].includes(type),
          )
        ) {
          throw new Error(
            "--types must contain collection, nft, token, or account",
          )
        }
        params.asset_types = types
      }
      if (options.chains) {
        params.chains = options.chains.split(",")
      }
      await outputGet(getClient(), getFormat(), "/api/v2/search", params)
    },
  )

  return cmd
}
