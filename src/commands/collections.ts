import { readFileSync } from "node:fs"
import { basename } from "node:path"
import { uploadToContext } from "@opensea/sdk"
import { Argument, Command, Option } from "commander"
import type { OpenSeaClient } from "../client.js"
import type { OutputFormat } from "../output.js"
import { formatOutput, outputGet } from "../output.js"
import {
  addChainOption,
  addPaginationOptions,
  parseBooleanOption,
  parseFloatOption,
  parseIntOption,
  pathSegment,
  readJsonBodyOption,
  splitCommaSeparatedOption,
} from "../parse.js"
import { CollectionsAPI } from "../sdk.js"
import type {
  BatchCollectionsRequest,
  Chain,
  CollectionBatchResponse,
  CollectionImageType,
  CollectionOrderBy,
  ModifyCollectionRequest,
  RevertCollectionRaritySettingRequest,
  SetCollectionRaritySettingRequest,
  UpdateCollectionMetadataRequest,
} from "../types/index.js"
import { WALLET_PROVIDERS } from "../wallet/index.js"
import { openEvmWallet } from "./drops.js"

const PAGE_MEDIA_PLACEMENTS = [
  "hero_desktop",
  "hero_mobile",
  "about_preview",
  "about_section",
  "overview",
  "overview_background",
  "team",
]

const COLLECTION_IMAGE_TYPES = [
  "profile_picture",
  "banner_image",
] satisfies CollectionImageType[]

const FLOOR_PRICE_TIMEFRAMES = [
  "one_minute",
  "five_minutes",
  "fifteen_minutes",
  "one_hour",
  "one_day",
  "seven_days",
  "thirty_days",
  "one_year",
  "all_time",
]

function parseAnalyticsLimit(value: string): number {
  const limit = parseIntOption(value, "--limit")
  if (limit < 1 || limit > 100) {
    throw new Error("--limit must be between 1 and 100")
  }
  return limit
}

const RARITY_MODES = ["frequency", "exclude", "higher_is_rarer"] as const
type RarityMode = SetCollectionRaritySettingRequest["mode"]

function rarityTarget(options: {
  traitType?: string
  traitCount?: boolean
}): RevertCollectionRaritySettingRequest {
  if ((options.traitType == null) === !options.traitCount) {
    throw new Error("Pass exactly one of --trait-type or --trait-count")
  }
  return options.traitCount
    ? { trait_count: true }
    : { trait_type: options.traitType }
}

export function collectionsCommand(
  getClient: () => OpenSeaClient,
  getFormat: () => OutputFormat,
): Command {
  const cmd = new Command("collections").description(
    "Manage and query NFT collections",
  )

  cmd
    .command("get")
    .description("Get a single collection by slug")
    .argument("<slug>", "Collection slug")
    .action(async (slug: string) => {
      const client = getClient()
      await outputGet(
        client,
        getFormat(),
        `/api/v2/collections/${pathSegment(slug)}`,
      )
    })

  addPaginationOptions(
    addChainOption(cmd.command("list").description("List collections"))
      .option(
        "--order-by <orderBy>",
        "Order by field (created_date, one_day_change, seven_day_volume, seven_day_change, num_owners, market_cap)",
      )
      .option("--creator <username>", "Filter by creator username")
      .option("--include-hidden", "Include hidden collections"),
  ).action(
    async (options: {
      chain?: string
      orderBy?: string
      creator?: string
      includeHidden?: boolean
      limit: string
      next?: string
    }) => {
      const client = getClient()
      await outputGet(client, getFormat(), "/api/v2/collections", {
        chain: options.chain as Chain | undefined,
        order_by: options.orderBy as CollectionOrderBy | undefined,
        creator_username: options.creator,
        include_hidden: options.includeHidden,
        limit: parseIntOption(options.limit, "--limit"),
        next: options.next,
      })
    },
  )

  cmd
    .command("stats")
    .description("Get collection stats")
    .argument("<slug>", "Collection slug")
    .option(
      "--volume-timeframe <window>",
      "Include volume history (one_hour, one_day, seven_days, thirty_days, one_year)",
    )
    .action(async (slug: string, options: { volumeTimeframe?: string }) => {
      const client = getClient()
      await outputGet(
        client,
        getFormat(),
        `/api/v2/collections/${pathSegment(slug)}/stats`,
        options.volumeTimeframe === undefined
          ? undefined
          : { volume_timeframe: options.volumeTimeframe },
      )
    })

  cmd
    .command("traits")
    .description("Get collection traits")
    .argument("<slug>", "Collection slug")
    .action(async (slug: string) => {
      const client = getClient()
      await outputGet(
        client,
        getFormat(),
        `/api/v2/traits/${pathSegment(slug)}`,
      )
    })

  cmd
    .command("trait-floors")
    .description(
      "Get the floor price of each text trait value with an active listing",
    )
    .argument("<slug>", "Collection slug")
    .action(async (slug: string) => {
      const client = getClient()
      await outputGet(
        client,
        getFormat(),
        `/api/v2/traits/${pathSegment(slug)}/floors`,
      )
    })

  addPaginationOptions(
    cmd
      .command("pfp-profiles")
      .description(
        "Get profiles wearing a verified NFT from the collection as their profile picture",
      )
      .argument("<slug>", "Collection slug"),
    "Number of results (max 100)",
  ).action(async (slug: string, options: { limit: string; next?: string }) => {
    const limit = parseIntOption(options.limit, "--limit")
    if (limit < 1 || limit > 100)
      throw new Error("--limit must be between 1 and 100")
    const client = getClient()
    await outputGet(
      client,
      getFormat(),
      `/api/v2/collections/${pathSegment(slug)}/pfp-profiles`,
      {
        limit,
        cursor: options.next,
      },
    )
  })

  addChainOption(
    cmd
      .command("top-pfp")
      .description(
        "Get collections ranked by how many accounts wear one of their verified NFTs as a profile picture",
      )
      .option("--limit <limit>", "Number of collections (1-50)", "20")
      .option(
        "--chains <chains>",
        "Comma-separated chains whose wearers count (combined with --chain)",
      )
      .option(
        "--categories <categories>",
        "Comma-separated categories to rank (e.g. art,gaming,pfps)",
      )
      .option(
        "--min-floor-price-usd <usd>",
        "Minimum floor price in USD, inclusive",
      )
      .option(
        "--max-floor-price-usd <usd>",
        "Maximum floor price in USD, inclusive",
      ),
  ).action(
    async (options: {
      limit: string
      chain?: string
      chains?: string
      categories?: string
      minFloorPriceUsd?: string
      maxFloorPriceUsd?: string
    }) => {
      const limit = parseIntOption(options.limit, "--limit")
      if (limit < 1 || limit > 50)
        throw new Error("--limit must be between 1 and 50")
      const minFloor =
        options.minFloorPriceUsd !== undefined
          ? parseFloatOption(options.minFloorPriceUsd, "--min-floor-price-usd")
          : undefined
      const maxFloor =
        options.maxFloorPriceUsd !== undefined
          ? parseFloatOption(options.maxFloorPriceUsd, "--max-floor-price-usd")
          : undefined
      if (
        minFloor !== undefined &&
        maxFloor !== undefined &&
        minFloor > maxFloor
      ) {
        throw new Error(
          "--min-floor-price-usd must not exceed --max-floor-price-usd",
        )
      }
      const chains = splitCommaSeparatedOption(options.chains)
      const client = getClient()
      await outputGet(client, getFormat(), "/api/v2/pfp/top-collections", {
        limit,
        chains: options.chain ? [options.chain, ...(chains ?? [])] : chains,
        categories: splitCommaSeparatedOption(options.categories),
        min_floor_price_usd: minFloor,
        max_floor_price_usd: maxFloor,
      })
    },
  )

  addPaginationOptions(
    cmd
      .command("trending")
      .description("Get trending collections by sales activity")
      .option(
        "--timeframe <timeframe>",
        "Time window (one_minute, five_minutes, fifteen_minutes, one_hour, one_day, seven_days, thirty_days, one_year, all_time)",
        "one_day",
      )
      .option(
        "--chains <chains>",
        "Comma-separated list of chains to filter by",
      )
      .option(
        "--category <category>",
        "Category (e.g. art, gaming, memberships, music, pfps, photography, domain-names, virtual-worlds, sports-collectibles, physical-collectibles)",
      ),
    "Number of results (max 100)",
  ).action(
    async (options: {
      timeframe: string
      chains?: string
      category?: string
      limit: string
      next?: string
    }) => {
      const client = getClient()
      await outputGet(client, getFormat(), "/api/v2/collections/trending", {
        timeframe: options.timeframe,
        chains: splitCommaSeparatedOption(options.chains),
        category: options.category,
        limit: parseIntOption(options.limit, "--limit"),
        cursor: options.next,
      })
    },
  )

  addPaginationOptions(
    cmd
      .command("top")
      .description(
        "Get top collections ranked by volume, sales, or floor price",
      )
      .option(
        "--sort-by <field>",
        "Sort by (one_day_volume, seven_days_volume, thirty_days_volume, floor_price, one_day_sales, seven_days_sales, thirty_days_sales, total_volume, total_sales)",
        "one_day_volume",
      )
      .option(
        "--chains <chains>",
        "Comma-separated list of chains to filter by",
      )
      .option(
        "--category <category>",
        "Category (e.g. art, gaming, memberships, music, pfps, photography, domain-names, virtual-worlds, sports-collectibles, physical-collectibles)",
      ),
    "Number of results (max 100)",
    "50",
  ).action(
    async (options: {
      sortBy: string
      chains?: string
      category?: string
      limit: string
      next?: string
    }) => {
      const client = getClient()
      await outputGet(client, getFormat(), "/api/v2/collections/top", {
        sort_by: options.sortBy,
        chains: splitCommaSeparatedOption(options.chains),
        category: options.category,
        limit: parseIntOption(options.limit, "--limit"),
        cursor: options.next,
      })
    },
  )

  cmd
    .command("batch")
    .description("Get multiple collections in one request by slug")
    .option(
      "--slugs <slugs>",
      "Comma-separated collection slugs (or use --body for JSON)",
    )
    .option(
      "--body <path>",
      "Path to JSON file with the batch request body (overrides --slugs)",
    )
    .action(async (options: { slugs?: string; body?: string }) => {
      const client = getClient()
      let request: BatchCollectionsRequest
      if (options.body) {
        request = readJsonBodyOption<BatchCollectionsRequest>(
          options.body,
          "--body",
        )
      } else if (options.slugs) {
        request = { slugs: options.slugs.split(",") }
      } else {
        throw new Error("Pass --slugs or --body")
      }
      const result = await client.post<CollectionBatchResponse>(
        "/api/v2/collections/batch",
        request,
      )
      console.log(formatOutput(result, getFormat()))
    })

  addPaginationOptions(
    cmd
      .command("offer-aggregates")
      .description("Get top offers for a collection grouped by price level")
      .argument("<slug>", "Collection slug")
      .option(
        "--include-depth",
        "Include capped two-sided listing and offer depth",
      ),
    "Number of results (max 100)",
  )
    .addOption(
      new Option("--sort-direction <dir>", "Sort direction").choices([
        "asc",
        "desc",
      ]),
    )
    .action(
      async (
        slug: string,
        options: {
          limit: string
          next?: string
          sortDirection?: string
          includeDepth?: boolean
        },
      ) => {
        const limit = parseAnalyticsLimit(options.limit)
        await outputGet(
          getClient(),
          getFormat(),
          `/api/v2/collections/${pathSegment(slug)}/offer_aggregates`,
          {
            include_depth: options.includeDepth,
            limit,
            cursor: options.next,
            sort_direction: options.sortDirection,
          },
        )
      },
    )

  addPaginationOptions(
    cmd
      .command("holders")
      .description("Get holders of a collection")
      .argument("<slug>", "Collection slug"),
    "Number of results (max 100)",
  )
    .addOption(
      new Option("--sort-direction <dir>", "Sort direction").choices([
        "asc",
        "desc",
      ]),
    )
    .option("--owned-by <address>", "Filter to a single owner address")
    .action(
      async (
        slug: string,
        options: {
          limit: string
          next?: string
          sortDirection?: string
          ownedBy?: string
        },
      ) => {
        const limit = parseAnalyticsLimit(options.limit)
        await outputGet(
          getClient(),
          getFormat(),
          `/api/v2/collections/${pathSegment(slug)}/holders`,
          {
            limit,
            cursor: options.next,
            sort_direction: options.sortDirection,
            owned_by: options.ownedBy,
          },
        )
      },
    )

  cmd
    .command("floor-prices")
    .description("Get a collection's floor-price history")
    .argument("<slug>", "Collection slug")
    .addOption(
      new Option(
        "--timeframe <window>",
        "Time window (API default: one_day)",
      ).choices(FLOOR_PRICE_TIMEFRAMES),
    )
    .option("--resolution <count>", "Number of data points to return")
    .action(
      async (
        slug: string,
        options: { timeframe?: string; resolution?: string },
      ) => {
        const client = getClient()
        await outputGet(
          client,
          getFormat(),
          `/api/v2/collections/${pathSegment(slug)}/floor_prices`,
          {
            timeframe: options.timeframe,
            resolution:
              options.resolution === undefined
                ? undefined
                : parseIntOption(options.resolution, "--resolution"),
          },
        )
      },
    )

  cmd
    .command("modify")
    .description(
      "Edit a collection's settings (requires a collection editor wallet token with write:collections)",
    )
    .argument("<slug>", "Collection slug")
    .requiredOption(
      "--body <path>",
      "Path to a JSON object with snake_case API fields; only supplied fields change",
    )
    .action(async (slug: string, options: { body: string }) => {
      const request = readJsonBodyOption<ModifyCollectionRequest>(
        options.body,
        "--body",
      )
      const result = await new CollectionsAPI(getClient()).modify(slug, request)
      console.log(formatOutput(result, getFormat()))
    })

  cmd
    .command("update-metadata")
    .description(
      "Update a collection page (requires a collection editor wallet token with write:collections)",
    )
    .argument("<slug>", "Collection slug")
    .requiredOption(
      "--body <path>",
      "Path to a JSON object with snake_case API fields; sending overview replaces all modules",
    )
    .action(async (slug: string, options: { body: string }) => {
      const request = readJsonBodyOption<UpdateCollectionMetadataRequest>(
        options.body,
        "--body",
      )
      const result = await new CollectionsAPI(getClient()).updateMetadata(
        slug,
        request,
      )
      console.log(formatOutput(result, getFormat()))
    })

  cmd
    .command("get-metadata")
    .description(
      "Get a collection's saved page (hero, about, overview) in the update-metadata body shape, with its preview URL",
    )
    .argument("<slug>", "Collection slug")
    .action(async (slug: string) => {
      const collections = new CollectionsAPI(getClient())
      const result = await collections.pageMetadata(slug)
      console.log(formatOutput(result, getFormat()))
    })

  cmd
    .command("set-visibility")
    .description(
      "Show or hide a collection (requires the owner wallet token with write:collections)",
    )
    .argument("<slug>", "Collection slug")
    .requiredOption(
      "--hidden <boolean>",
      "Whether the collection should be hidden (true or false)",
    )
    .action(async (slug: string, options: { hidden: string }) => {
      const hidden = parseBooleanOption(options.hidden, "--hidden")
      const result = await new CollectionsAPI(getClient()).setVisibility(slug, {
        hidden,
      })
      console.log(formatOutput(result, getFormat()))
    })

  cmd
    .command("upload-image")
    .description(
      "Request a presigned logo or banner upload (requires a wallet token with write:collections)",
    )
    .argument("<slug>", "Collection slug")
    .addArgument(
      new Argument(
        "<image_type>",
        "Image type (profile_picture is the logo)",
      ).choices(COLLECTION_IMAGE_TYPES),
    )
    .requiredOption(
      "--content-type <mime>",
      "Exact MIME type of the image bytes (e.g. image/png)",
    )
    .action(
      async (
        slug: string,
        imageType: CollectionImageType,
        options: { contentType: string },
      ) => {
        const result = await new CollectionsAPI(getClient()).createImageUpload(
          slug,
          imageType,
          options.contentType,
        )
        console.log(formatOutput(result, getFormat()))
      },
    )

  cmd
    .command("upload-page-media")
    .description(
      "Request an upload for a collection page image or MP4 video; with --file, upload it and print the token for update-metadata",
    )
    .argument("<slug>", "Collection slug")
    .argument(
      "<placement>",
      `Page placement (${PAGE_MEDIA_PLACEMENTS.join(", ")})`,
    )
    .requiredOption(
      "--content-type <mime>",
      "MIME type of the file (an image type, or video/mp4)",
    )
    .option("--file <path>", "Upload this file and print its token")
    .action(
      async (
        slug: string,
        placement: string,
        options: { contentType: string; file?: string },
      ) => {
        let bytes: Buffer | undefined
        if (options.file) {
          try {
            bytes = readFileSync(options.file)
          } catch (err) {
            throw new Error(
              `Could not read --file '${options.file}': ${(err as Error).message}`,
            )
          }
        }
        const collections = new CollectionsAPI(getClient())
        const context = await collections.createPageMediaUpload(
          slug,
          placement,
          options.contentType,
        )
        if (!bytes || !options.file) {
          console.log(formatOutput(context, getFormat()))
          return
        }
        const result = await uploadToContext(
          context,
          new Blob([new Uint8Array(bytes)], { type: options.contentType }),
          { filename: basename(options.file) },
        )
        console.log(formatOutput(result, getFormat()))
      },
    )

  cmd
    .command("set-pricing-currency")
    .description(
      "Price secondary sales in the chain's USD stablecoin (USDG on Robinhood Chain) or its native currency",
    )
    .argument("<slug>", "Collection slug")
    .requiredOption(
      "--stablecoin <boolean>",
      "true for the USD stablecoin, false for the native currency",
    )
    .action(async (slug: string, options: { stablecoin: string }) => {
      const useStablecoin = parseBooleanOption(
        options.stablecoin,
        "--stablecoin",
      )
      const collections = new CollectionsAPI(getClient())
      const result = await collections.setPricingCurrency(slug, useStablecoin)
      console.log(formatOutput(result, getFormat()))
    })

  cmd
    .command("rarity-settings")
    .description(
      "Get how the trait count and each trait count toward rarity, and where each setting comes from",
    )
    .argument("<slug>", "Collection slug")
    .action(async (slug: string) => {
      const collections = new CollectionsAPI(getClient())
      const result = await collections.raritySettings(slug)
      console.log(formatOutput(result, getFormat()))
    })

  cmd
    .command("set-rarity-setting")
    .description("Set how one trait, or the trait count, counts toward rarity")
    .argument("<slug>", "Collection slug")
    .requiredOption("--mode <mode>", `One of ${RARITY_MODES.join(", ")}`)
    .option("--trait-type <name>", "Trait type to set")
    .option("--trait-count", "Set the number-of-traits setting instead")
    .action(
      async (
        slug: string,
        options: { mode: string; traitType?: string; traitCount?: boolean },
      ) => {
        if (!(RARITY_MODES as readonly string[]).includes(options.mode)) {
          throw new Error(`--mode must be one of ${RARITY_MODES.join(", ")}`)
        }
        const collections = new CollectionsAPI(getClient())
        const result = await collections.setRaritySetting(slug, {
          ...rarityTarget(options),
          mode: options.mode as RarityMode,
        })
        console.log(formatOutput(result, getFormat()))
      },
    )

  cmd
    .command("revert-rarity-setting")
    .description(
      "Remove OpenSea's rarity setting for one trait or the trait count, so the contract metadata's setting or default scoring applies again",
    )
    .argument("<slug>", "Collection slug")
    .option("--trait-type <name>", "Trait type to revert")
    .option("--trait-count", "Revert the number-of-traits setting instead")
    .action(
      async (
        slug: string,
        options: { traitType?: string; traitCount?: boolean },
      ) => {
        const collections = new CollectionsAPI(getClient())
        const result = await collections.revertRaritySetting(
          slug,
          rarityTarget(options),
        )
        console.log(formatOutput(result, getFormat()))
      },
    )

  cmd
    .command("creator-fee-enforcement")
    .description(
      "Get whether creator fees are enforced onchain and whether the contract supports turning it on",
    )
    .argument("<slug>", "Collection slug")
    .action(async (slug: string) => {
      const collections = new CollectionsAPI(getClient())
      const result = await collections.creatorFeeEnforcement(slug)
      console.log(formatOutput(result, getFormat()))
    })

  cmd
    .command("set-creator-fee-enforcement")
    .description(
      "Build the transactions that turn creator fee enforcement on or off; with --send, sign and send them from the contract owner's wallet",
    )
    .argument("<slug>", "Collection slug")
    .requiredOption(
      "--enabled <boolean>",
      "true to enforce creator fees, false to stop",
    )
    .option(
      "--allow-eip7702-transfers <boolean>",
      "true to also let EIP-7702 wallets send the NFTs directly (Limit Break V5 validator only; ignored with --enabled false)",
    )
    .option(
      "--allow-smart-wallet-transfers <boolean>",
      "true to also let any smart contract wallet send the NFTs directly, including NFT AMM pools whose swaps skip creator earnings (Limit Break V5 validator only; ignored with --enabled false)",
    )
    .option(
      "--send",
      "Sign and send the transactions in order with the configured EVM wallet",
    )
    .option(
      "--wallet-provider <provider>",
      `Wallet provider to use with --send (${WALLET_PROVIDERS.join(", ")})`,
    )
    .action(
      async (
        slug: string,
        options: {
          enabled: string
          allowEip7702Transfers?: string
          allowSmartWalletTransfers?: string
          send?: boolean
          walletProvider?: string
        },
      ) => {
        const enabled = parseBooleanOption(options.enabled, "--enabled")
        const transferPolicy = {
          allowEip7702Transfers:
            options.allowEip7702Transfers === undefined
              ? undefined
              : parseBooleanOption(
                  options.allowEip7702Transfers,
                  "--allow-eip7702-transfers",
                ),
          allowSmartWalletTransfers:
            options.allowSmartWalletTransfers === undefined
              ? undefined
              : parseBooleanOption(
                  options.allowSmartWalletTransfers,
                  "--allow-smart-wallet-transfers",
                ),
        }
        const collections = new CollectionsAPI(getClient())
        const format = getFormat()
        if (!options.send) {
          const result =
            await collections.buildCreatorFeeEnforcementTransactions(
              slug,
              enabled,
              transferPolicy,
            )
          console.log(formatOutput(result, format))
          return
        }

        const { transactions } =
          await collections.buildCreatorFeeEnforcementTransactions(
            slug,
            enabled,
            transferPolicy,
          )
        if (transactions.length === 0) {
          console.error(
            `Creator fee enforcement is already ${enabled ? "on" : "off"}; nothing to send.`,
          )
          console.log(formatOutput({ hashes: [] }, format))
          return
        }
        const { wallet } = await openEvmWallet(
          options.walletProvider,
          "creator fee enforcement",
        )
        const results = await collections.sendTransactions(
          transactions,
          wallet,
          {
            onSending: sending =>
              console.error(
                `Sending creator fee enforcement transaction to ${sending.to} on chain ${sending.chain} (${sending.chainId})...`,
              ),
            onSent: sent => console.error(`Sent ${sent.hash}`),
          },
        )
        console.log(formatOutput({ hashes: results.map(r => r.hash) }, format))
      },
    )

  cmd
    .command("refresh")
    .description("Queue a refresh of a collection's metadata from its contract")
    .argument("<slug>", "Collection slug")
    .action(async (slug: string) => {
      const collections = new CollectionsAPI(getClient())
      const result = await collections.refresh(slug)
      console.log(formatOutput(result, getFormat()))
    })

  return cmd
}
