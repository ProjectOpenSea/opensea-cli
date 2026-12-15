import { Command, Option } from "commander"
import type { OpenSeaClient } from "../client.js"
import type { OutputFormat } from "../output.js"
import { formatOutput, outputGet } from "../output.js"
import {
  addPaginationOptions,
  parseIntOption,
  pathSegment,
  readJsonBodyOption,
  requireChainOption,
  splitCommaSeparatedOption,
} from "../parse.js"
import type {
  AccountPackRipsQuery,
  FavoriteResponse,
  NftPositionsOptions,
  NftPositionsQuery,
  TokenBalanceSortBy,
  WalletVisibilityResponse,
  WatchlistRequest,
} from "../types/index.js"

export function accountsCommand(
  getClient: () => OpenSeaClient,
  getFormat: () => OutputFormat,
): Command {
  const cmd = new Command("accounts").description("Query accounts")

  cmd
    .command("get")
    .description("Get an account by address or username")
    .argument("<address>", "Wallet address or OpenSea username")
    .option(
      "--include <fields>",
      "Expand public account fields (wallets); do not cache expanded responses",
    )
    .action(async (address: string, options: { include?: string }) => {
      const client = getClient()
      await outputGet(
        client,
        getFormat(),
        `/api/v2/accounts/${pathSegment(address)}`,
        options.include === undefined
          ? undefined
          : { include: options.include.split(",") },
      )
    })

  cmd
    .command("make-private")
    .description("Make a registered wallet private (requires write:wallets)")
    .argument("<wallet>", "Registered wallet address")
    .action(async (wallet: string) => {
      const client = getClient()
      const result = await client.put<WalletVisibilityResponse>(
        `/api/v2/accounts/wallets/${pathSegment(wallet)}/private`,
      )
      console.log(formatOutput(result, getFormat()))
    })

  cmd
    .command("make-public")
    .description("Make a registered wallet public (requires write:wallets)")
    .argument("<wallet>", "Registered wallet address")
    .action(async (wallet: string) => {
      const client = getClient()
      const result = await client.delete<WalletVisibilityResponse>(
        `/api/v2/accounts/wallets/${pathSegment(wallet)}/private`,
      )
      console.log(formatOutput(result, getFormat()))
    })

  cmd
    .command("agent-relationships")
    .description("Get public agent ownership relationships for a profile")
    .argument("<address_or_username>", "Wallet address or OpenSea username")
    .action(async (addressOrUsername: string) => {
      const client = getClient()
      await outputGet(
        client,
        getFormat(),
        `/api/v2/accounts/${pathSegment(addressOrUsername)}/agent-relationships`,
      )
    })

  cmd
    .command("tokens")
    .description("Get token balances for an account")
    .argument("<address>", "Wallet address")
    .option("--chains <chains>", "Comma-separated list of chains to filter by")
    .option("--limit <limit>", "Number of results", "20")
    .option(
      "--sort-by <field>",
      "Sort by field (usd_value, market_cap, one_day_volume, price, one_day_price_change, seven_day_price_change)",
    )
    .option("--sort-direction <dir>", "Sort direction (asc, desc)")
    .option("--next <cursor>", "Pagination cursor")
    .option("--no-spam-filter", "Disable spam token filtering")
    .action(
      async (
        address: string,
        options: {
          chains?: string
          limit: string
          sortBy?: string
          sortDirection?: string
          next?: string
          spamFilter: boolean
        },
      ) => {
        const client = getClient()
        await outputGet(
          client,
          getFormat(),
          `/api/v2/account/${pathSegment(address)}/tokens`,
          {
            chains: options.chains
              ?.split(",")
              .map(value => value.trim())
              .filter(Boolean),
            limit: parseIntOption(options.limit, "--limit"),
            sort_by: options.sortBy as TokenBalanceSortBy | undefined,
            sort_direction: options.sortDirection,
            cursor: options.next,
            disable_spam_filtering: options.spamFilter ? undefined : true,
          },
        )
      },
    )

  cmd
    .command("resolve")
    .description(
      "Resolve an ENS name, OpenSea username, or wallet address to canonical account info",
    )
    .argument(
      "<identifier>",
      "ENS name (e.g. vitalik.eth), OpenSea username, or wallet address",
    )
    .action(async (identifier: string) => {
      const client = getClient()
      await outputGet(
        client,
        getFormat(),
        `/api/v2/accounts/resolve/${pathSegment(identifier)}`,
      )
    })

  cmd
    .command("portfolio")
    .description("Get portfolio stats (net worth, P&L) for an account")
    .argument("<address>", "Wallet address")
    .option("--timeframe <window>", "P&L window (HOUR, DAY, WEEK, MONTH)")
    .option(
      "--chains <chains>",
      "Comma-separated chains to restrict the portfolio to (default: all supported chains)",
    )
    .action(
      async (
        address: string,
        options: { timeframe?: string; chains?: string },
      ) => {
        const client = getClient()
        await outputGet(
          client,
          getFormat(),
          `/api/v2/account/${pathSegment(address)}/portfolio`,
          {
            timeframe: options.timeframe,
            chains: splitCommaSeparatedOption(options.chains),
          },
        )
      },
    )

  cmd
    .command("portfolio-history")
    .description("Get portfolio net-worth history for an account")
    .argument("<address>", "Wallet address")
    .option("--timeframe <window>", "History window (HOUR, DAY, WEEK, MONTH)")
    .action(async (address: string, options: { timeframe?: string }) => {
      const client = getClient()
      await outputGet(
        client,
        getFormat(),
        `/api/v2/account/${pathSegment(address)}/portfolio/history`,
        { timeframe: options.timeframe },
      )
    })

  cmd
    .command("offers")
    .description("Get active offers made by an account")
    .argument("<address>", "Wallet address")
    .option("--after <cursor>", "Pagination cursor")
    .option("--limit <limit>", "Number of results", "20")
    .option(
      "--collection-slugs <slugs>",
      "Comma-separated collection slugs to filter by",
    )
    .option("--chains <chains>", "Comma-separated chains to filter by")
    .addOption(
      new Option("--sort-by <field>", "Sort by field").choices([
        "START_TIME",
        "END_TIME",
      ]),
    )
    .addOption(
      new Option("--sort-direction <dir>", "Sort direction").choices([
        "asc",
        "desc",
      ]),
    )
    .action(
      async (
        address: string,
        options: {
          after?: string
          limit: string
          collectionSlugs?: string
          chains?: string
          sortBy?: string
          sortDirection?: string
        },
      ) => {
        const client = getClient()
        await outputGet(
          client,
          getFormat(),
          `/api/v2/account/${pathSegment(address)}/offers`,
          {
            after: options.after,
            limit: parseIntOption(options.limit, "--limit"),
            collection_slugs: options.collectionSlugs
              ?.split(",")
              .map(value => value.trim())
              .filter(Boolean),
            chains: options.chains
              ?.split(",")
              .map(value => value.trim())
              .filter(Boolean),
            sort_by: options.sortBy,
            sort_direction: options.sortDirection,
          },
        )
      },
    )

  cmd
    .command("offers-received")
    .description("Get offers received by an account")
    .argument("<address>", "Wallet address")
    .option("--after <cursor>", "Pagination cursor")
    .option("--limit <limit>", "Number of results", "20")
    .option(
      "--collection-slugs <slugs>",
      "Comma-separated collection slugs to filter by",
    )
    .option("--chains <chains>", "Comma-separated chains to filter by")
    .addOption(
      new Option("--sort-by <field>", "Sort by field").choices([
        "START_TIME",
        "TOP_ASSET_OFFER",
      ]),
    )
    .addOption(
      new Option("--sort-direction <dir>", "Sort direction").choices([
        "asc",
        "desc",
      ]),
    )
    .action(
      async (
        address: string,
        options: {
          after?: string
          limit: string
          collectionSlugs?: string
          chains?: string
          sortBy?: string
          sortDirection?: string
        },
      ) => {
        const client = getClient()
        await outputGet(
          client,
          getFormat(),
          `/api/v2/account/${pathSegment(address)}/offers_received`,
          {
            after: options.after,
            limit: parseIntOption(options.limit, "--limit"),
            collection_slugs: options.collectionSlugs
              ?.split(",")
              .map(value => value.trim())
              .filter(Boolean),
            chains: options.chains
              ?.split(",")
              .map(value => value.trim())
              .filter(Boolean),
            sort_by: options.sortBy,
            sort_direction: options.sortDirection,
          },
        )
      },
    )

  cmd
    .command("listings")
    .description("Get active listings for an account")
    .argument("<address>", "Wallet address")
    .option("--after <cursor>", "Pagination cursor")
    .option("--limit <limit>", "Number of results", "20")
    .option(
      "--collection-slugs <slugs>",
      "Comma-separated collection slugs to filter by",
    )
    .option("--chains <chains>", "Comma-separated chains to filter by")
    .addOption(
      new Option("--sort-by <field>", "Sort by field").choices([
        "START_TIME",
        "END_TIME",
      ]),
    )
    .addOption(
      new Option("--sort-direction <dir>", "Sort direction").choices([
        "asc",
        "desc",
      ]),
    )
    .action(
      async (
        address: string,
        options: {
          after?: string
          limit: string
          collectionSlugs?: string
          chains?: string
          sortBy?: string
          sortDirection?: string
        },
      ) => {
        const client = getClient()
        await outputGet(
          client,
          getFormat(),
          `/api/v2/account/${pathSegment(address)}/listings`,
          {
            after: options.after,
            limit: parseIntOption(options.limit, "--limit"),
            collection_slugs: options.collectionSlugs
              ?.split(",")
              .map(value => value.trim())
              .filter(Boolean),
            chains: options.chains
              ?.split(",")
              .map(value => value.trim())
              .filter(Boolean),
            sort_by: options.sortBy,
            sort_direction: options.sortDirection,
          },
        )
      },
    )

  cmd
    .command("favorites")
    .description("Get items favorited by an account (requires read:favorites)")
    .argument("<address>", "Wallet address")
    .option("--after <cursor>", "Pagination cursor")
    .option("--limit <limit>", "Number of results", "20")
    .addOption(
      new Option("--sort-by <field>", "Sort by field").choices([
        "CREATED_DATE",
        "PRICE",
        "RARITY",
        "LISTING_CREATED_DATE",
        "LAST_SALE",
      ]),
    )
    .addOption(
      new Option("--sort-direction <dir>", "Sort direction").choices([
        "asc",
        "desc",
      ]),
    )
    .option("--chains <chains>", "Comma-separated chains to filter by")
    .action(
      async (
        address: string,
        options: {
          after?: string
          limit: string
          sortBy?: string
          sortDirection?: string
          chains?: string
        },
      ) => {
        const client = getClient()
        await outputGet(
          client,
          getFormat(),
          `/api/v2/account/${pathSegment(address)}/favorites`,
          {
            after: options.after,
            limit: parseIntOption(options.limit, "--limit"),
            sort_by: options.sortBy,
            sort_direction: options.sortDirection,
            chains: splitCommaSeparatedOption(options.chains),
          },
        )
      },
    )

  cmd
    .command("collections")
    .description("Get collections owned by an account")
    .argument("<address>", "Wallet address")
    .option("--after <cursor>", "Pagination cursor")
    .option("--limit <limit>", "Number of results", "20")
    .option("--chains <chains>", "Comma-separated chains to filter by")
    .action(
      async (
        address: string,
        options: {
          after?: string
          limit: string
          chains?: string
        },
      ) => {
        const client = getClient()
        await outputGet(
          client,
          getFormat(),
          `/api/v2/account/${pathSegment(address)}/collections`,
          {
            after: options.after,
            limit: parseIntOption(options.limit, "--limit"),
            chains: splitCommaSeparatedOption(options.chains),
          },
        )
      },
    )

  cmd
    .command("pnl")
    .description("Get aggregated trading P&L (realized + unrealized)")
    .argument("<address>", "Wallet address")
    .action(async (address: string) => {
      const client = getClient()
      await outputGet(
        client,
        getFormat(),
        `/api/v2/account/${pathSegment(address)}/pnl`,
      )
    })

  addPaginationOptions(
    cmd
      .command("pack-rips")
      .description(
        "Get pack rip history for an owned wallet (requires read:packs)",
      )
      .argument(
        "<address>",
        "Wallet address belonging to the authenticated account",
      )
      .addOption(
        new Option(
          "--outcome <outcome>",
          "Filter by sell-back outcome",
        ).choices(["all", "sold_back", "not_sold_back"]),
      )
      .option(
        "--category <categories>",
        "Comma-separated pack categories (maximum 10)",
      ),
    "Number of results (1-50)",
    "50",
  ).action(
    async (
      address: string,
      options: {
        outcome?: string
        category?: string
        limit: string
        next?: string
      },
    ) => {
      const limit = parseIntOption(options.limit, "--limit")
      if (limit < 1 || limit > 50)
        throw new Error("--limit must be between 1 and 50")
      const category = options.category?.split(",").map(value => value.trim())
      if (category && (category.length > 10 || category.some(value => !value)))
        throw new Error("--category must contain 1 to 10 non-empty categories")
      await outputGet(
        getClient(),
        getFormat(),
        `/api/v2/account/${pathSegment(address)}/pack_rips`,
        {
          outcome: options.outcome,
          category,
          limit,
          cursor: options.next,
        } satisfies AccountPackRipsQuery,
      )
    },
  )

  addPaginationOptions(
    cmd
      .command("nft-positions")
      .description("Get open and closed NFT positions (requires wallet login)")
      .argument("<address>", "Wallet address")
      .addOption(
        new Option("--state <state>", "Filter by position state").choices([
          "OPEN",
          "CLOSED",
        ]),
      )
      .option("--chains <chains>", "Comma-separated chain slugs")
      .addOption(
        new Option("--sort-by <field>", "Sort positions").choices([
          "RECENT",
          "OLDEST",
          "HIGHEST_PNL",
          "LOWEST_PNL",
        ]),
      ),
    "Number of results (max 100)",
    "50",
  ).action(
    async (
      address: string,
      options: Omit<NftPositionsOptions, "chains" | "limit"> & {
        chains?: string
        limit: string
      },
    ) => {
      await outputGet(
        getClient(),
        getFormat(),
        `/api/v2/account/${pathSegment(address)}/nft_positions`,
        {
          state: options.state,
          chains: options.chains
            ?.split(",")
            .map(chain => chain.trim()) as NftPositionsQuery["chains"],
          sort_by: options.sortBy,
          limit: parseIntOption(options.limit, "--limit"),
          cursor: options.next,
        } satisfies NftPositionsQuery,
      )
    },
  )

  addPaginationOptions(
    cmd
      .command("closed-positions")
      .description("Get closed (realized) trading positions for an account")
      .argument("<address>", "Wallet address")
      .option("--sort-by <field>", "Sort by field"),
  ).action(
    async (
      address: string,
      options: { sortBy?: string; limit: string; next?: string },
    ) => {
      const client = getClient()
      await outputGet(
        client,
        getFormat(),
        `/api/v2/account/${pathSegment(address)}/pnl/closed-positions`,
        {
          sort_by: options.sortBy,
          limit: parseIntOption(options.limit, "--limit"),
          next: options.next,
        },
      )
    },
  )

  addPaginationOptions(
    cmd
      .command("token-transfers")
      .description(
        "Get the token transfers contributing to a wallet's position in a currency",
      )
      .argument("<address>", "Wallet address")
      .requiredOption(
        "--contract-address <address>",
        "Contract address of the currency",
      )
      // Required, but checked in the action: see requireChainOption.
      .option("--chain <chain>", "Chain the currency lives on (required)"),
  ).action(
    async (
      address: string,
      options: {
        contractAddress: string
        chain?: string
        limit: string
        next?: string
      },
      command: Command,
    ) => {
      const chain = requireChainOption(options.chain, command)
      const client = getClient()
      await outputGet(
        client,
        getFormat(),
        `/api/v2/account/${pathSegment(address)}/pnl/token-transfers`,
        {
          contract_address: options.contractAddress,
          chain,
          limit: parseIntOption(options.limit, "--limit"),
          next: options.next,
        },
      )
    },
  )

  cmd
    .command("relationship")
    .description(
      "Get the authenticated wallet's follow/watch relationship with an account (wallet auth required)",
    )
    .argument("<address_or_username>", "Wallet address or OpenSea username")
    .action(async (addressOrUsername: string) => {
      const client = getClient()
      await outputGet(
        client,
        getFormat(),
        `/api/v2/accounts/${pathSegment(addressOrUsername)}/relationship`,
      )
    })

  addPaginationOptions(
    cmd
      .command("followers")
      .description("List an account's followers")
      .argument("<address_or_username>", "Wallet address or OpenSea username"),
  ).action(
    async (
      addressOrUsername: string,
      options: { limit: string; next?: string },
    ) => {
      const limit = parseIntOption(options.limit, "--limit")
      if (limit < 1 || limit > 100) {
        throw new Error("--limit must be between 1 and 100")
      }
      const client = getClient()
      await outputGet(
        client,
        getFormat(),
        `/api/v2/accounts/${pathSegment(addressOrUsername)}/followers`,
        {
          limit,
          cursor: options.next,
        },
      )
    },
  )

  addPaginationOptions(
    cmd
      .command("following")
      .description("List the accounts an account is following")
      .argument("<address_or_username>", "Wallet address or OpenSea username"),
  ).action(
    async (
      addressOrUsername: string,
      options: { limit: string; next?: string },
    ) => {
      const limit = parseIntOption(options.limit, "--limit")
      if (limit < 1 || limit > 100) {
        throw new Error("--limit must be between 1 and 100")
      }
      const client = getClient()
      await outputGet(
        client,
        getFormat(),
        `/api/v2/accounts/${pathSegment(addressOrUsername)}/following`,
        {
          limit,
          cursor: options.next,
        },
      )
    },
  )

  cmd
    .command("follow")
    .description("Follow an account as the authenticated wallet")
    .argument("<address_or_username>", "Wallet address or OpenSea username")
    .action(async (addressOrUsername: string) => {
      const client = getClient()
      const result = await client.post(
        `/api/v2/accounts/${pathSegment(addressOrUsername)}/follow`,
      )
      console.log(formatOutput(result, getFormat()))
    })

  cmd
    .command("unfollow")
    .description("Unfollow an account as the authenticated wallet")
    .argument("<address_or_username>", "Wallet address or OpenSea username")
    .action(async (addressOrUsername: string) => {
      const client = getClient()
      const result = await client.delete(
        `/api/v2/accounts/${pathSegment(addressOrUsername)}/follow`,
      )
      console.log(formatOutput(result, getFormat()))
    })

  cmd
    .command("watch")
    .description("Watch an account as the authenticated wallet")
    .argument("<address_or_username>", "Wallet address or OpenSea username")
    .action(async (addressOrUsername: string) => {
      const client = getClient()
      const result = await client.post(
        `/api/v2/accounts/${pathSegment(addressOrUsername)}/watch`,
      )
      console.log(formatOutput(result, getFormat()))
    })

  cmd
    .command("unwatch")
    .description("Unwatch an account as the authenticated wallet")
    .argument("<address_or_username>", "Wallet address or OpenSea username")
    .action(async (addressOrUsername: string) => {
      const client = getClient()
      const result = await client.delete(
        `/api/v2/accounts/${pathSegment(addressOrUsername)}/watch`,
      )
      console.log(formatOutput(result, getFormat()))
    })

  cmd
    .command("token-watchlist")
    .description(
      "Get the authenticated wallet's token watchlist (wallet auth required)",
    )
    .argument("<address>", "Wallet address")
    .action(async (address: string) => {
      const client = getClient()
      await outputGet(
        client,
        getFormat(),
        `/api/v2/account/${pathSegment(address)}/token_watchlist`,
      )
    })

  cmd
    .command("perpetual-watchlist")
    .description(
      "Get the authenticated wallet's perpetual watchlist (wallet auth required)",
    )
    .argument("<address>", "Wallet address")
    .action(async (address: string) => {
      const client = getClient()
      await outputGet(
        client,
        getFormat(),
        `/api/v2/account/${pathSegment(address)}/perpetual_watchlist`,
      )
    })

  cmd
    .command("watchlist-add")
    .description(
      "Add an item, collection, or token to the authenticated wallet's watchlist",
    )
    .requiredOption(
      "--body <path>",
      "Path to JSON file with the WatchlistRequest body",
    )
    .action(async (options: { body: string }) => {
      const client = getClient()
      const request = readJsonBodyOption<WatchlistRequest>(
        options.body,
        "--body",
      )
      const result = await client.post<FavoriteResponse>(
        "/api/v2/watchlist",
        request,
      )
      console.log(formatOutput(result, getFormat()))
    })

  cmd
    .command("watchlist-remove")
    .description("Remove an entry from the authenticated wallet's watchlist")
    .requiredOption(
      "--body <path>",
      "Path to JSON file with the WatchlistRequest body",
    )
    .action(async (options: { body: string }) => {
      const client = getClient()
      const request = readJsonBodyOption<WatchlistRequest>(
        options.body,
        "--body",
      )
      const result = await client.delete<FavoriteResponse>(
        "/api/v2/watchlist",
        request,
      )
      console.log(formatOutput(result, getFormat()))
    })

  return cmd
}
