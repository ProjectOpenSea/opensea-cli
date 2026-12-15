import { Command, Option } from "commander"
import type { OpenSeaClient } from "../client.js"
import type { OutputFormat } from "../output.js"
import { outputGet } from "../output.js"
import { addPaginationOptions, parseIntOption } from "../parse.js"
import type {
  TraderLeaderboardOptions,
  TraderLeaderboardQuery,
} from "../types/index.js"

export function tradersCommand(
  getClient: () => OpenSeaClient,
  getFormat: () => OutputFormat,
): Command {
  const cmd = new Command("traders").description(
    "Query OpenSea trader rankings",
  )

  addPaginationOptions(
    cmd
      .command("list")
      .description("Rank public traders by P&L from OpenSea token trades")
      .addOption(
        new Option(
          "--timeframe <window>",
          "Ranking window (default: seven_days)",
        ).choices(["one_day", "seven_days", "thirty_days"]),
      ),
    "Number of results (max 100)",
    "50",
  ).action(
    async (
      options: Omit<TraderLeaderboardOptions, "limit"> & { limit: string },
    ) => {
      const limit = parseIntOption(options.limit, "--limit")
      if (limit < 1 || limit > 100) {
        throw new Error("--limit must be between 1 and 100")
      }
      await outputGet(getClient(), getFormat(), "/api/v2/traders", {
        timeframe: options.timeframe,
        limit,
        cursor: options.next,
      } satisfies TraderLeaderboardQuery)
    },
  )

  return cmd
}
