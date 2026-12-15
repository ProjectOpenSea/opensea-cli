import { Command, Option } from "commander"
import type { OpenSeaClient } from "../client.js"
import type { OutputFormat } from "../output.js"
import { outputGet } from "../output.js"
import {
  addChainOption,
  addPaginationOptions,
  addTraitsOption,
  parseIntOption,
  parseTraitsOption,
  pathSegment,
} from "../parse.js"

function splitList(value?: string): string[] | undefined {
  return value
    ?.split(",")
    .map(item => item.trim())
    .filter(Boolean)
}

function addTimeRangeOptions(cmd: Command): Command {
  return cmd
    .option("--after <timestamp>", "Filter events after this Unix timestamp")
    .option("--before <timestamp>", "Filter events before this Unix timestamp")
}

function timeRangeParams(options: { after?: string; before?: string }): {
  after?: number
  before?: number
} {
  return {
    after: options.after ? parseIntOption(options.after, "--after") : undefined,
    before: options.before
      ? parseIntOption(options.before, "--before")
      : undefined,
  }
}

export function eventsCommand(
  getClient: () => OpenSeaClient,
  getFormat: () => OutputFormat,
): Command {
  const cmd = new Command("events").description("Query marketplace events")

  addPaginationOptions(
    addTimeRangeOptions(
      cmd
        .command("list")
        .description("List events")
        .option(
          "--event-type <type>",
          "Comma-separated event types (sale, transfer, mint, listing, offer, trait_offer, collection_offer)",
        ),
    )
      // GET /api/v2/events has no chain filter. The option stays declared,
      // hidden, so a --chain in either position reaches this action and is
      // refused rather than silently returning events from every chain.
      .addOption(new Option("--chain <chain>").hideHelp()),
  ).action(
    async (
      options: {
        eventType?: string
        after?: string
        before?: string
        chain?: string
        limit: string
        next?: string
      },
      command: Command,
    ) => {
      if (options.chain !== undefined) {
        command.error(
          "error: events list cannot filter by chain, because the events endpoint has no chain filter. Use 'opensea events by-account <address> --chain <chain>' or 'opensea events by-nft <chain> <contract> <token-id>' instead.",
          { code: "opensea.unsupportedChainFilter" },
        )
      }
      const client = getClient()
      await outputGet(client, getFormat(), "/api/v2/events", {
        event_type: splitList(options.eventType),
        ...timeRangeParams(options),
        limit: parseIntOption(options.limit, "--limit"),
        next: options.next,
      })
    },
  )

  addPaginationOptions(
    addChainOption(
      addTimeRangeOptions(
        cmd
          .command("by-account")
          .description("Get events for an account")
          .argument("<address>", "Account address")
          .option("--event-type <type>", "Comma-separated event types")
          .option(
            "--collection <slug>",
            "Only show events for this collection",
          ),
      ),
    ),
  ).action(
    async (
      address: string,
      options: {
        eventType?: string
        collection?: string
        chain?: string
        after?: string
        before?: string
        limit: string
        next?: string
      },
    ) => {
      const client = getClient()
      await outputGet(
        client,
        getFormat(),
        `/api/v2/events/accounts/${pathSegment(address)}`,
        {
          event_type: splitList(options.eventType),
          collection: options.collection,
          chain: options.chain,
          ...timeRangeParams(options),
          limit: parseIntOption(options.limit, "--limit"),
          next: options.next,
        },
      )
    },
  )

  addTraitsOption(
    addPaginationOptions(
      addTimeRangeOptions(
        cmd
          .command("by-collection")
          .description("Get events for a collection")
          .argument("<slug>", "Collection slug")
          .option("--event-type <type>", "Comma-separated event types"),
      ),
    ),
  ).action(
    async (
      slug: string,
      options: {
        eventType?: string
        after?: string
        before?: string
        limit: string
        next?: string
        traits?: string
      },
    ) => {
      const client = getClient()
      await outputGet(
        client,
        getFormat(),
        `/api/v2/events/collection/${pathSegment(slug)}`,
        {
          event_type: splitList(options.eventType),
          ...timeRangeParams(options),
          limit: parseIntOption(options.limit, "--limit"),
          next: options.next,
          traits: options.traits
            ? parseTraitsOption(options.traits)
            : undefined,
        },
      )
    },
  )

  addPaginationOptions(
    addTimeRangeOptions(
      cmd
        .command("by-nft")
        .description("Get events for a specific NFT")
        .argument("<chain>", "Chain")
        .argument("<contract>", "Contract address")
        .argument("<token-id>", "Token ID")
        .option("--event-type <type>", "Comma-separated event types"),
    ),
  ).action(
    async (
      chain: string,
      contract: string,
      tokenId: string,
      options: {
        eventType?: string
        after?: string
        before?: string
        limit: string
        next?: string
      },
    ) => {
      const client = getClient()
      await outputGet(
        client,
        getFormat(),
        `/api/v2/events/chain/${pathSegment(chain)}/contract/${pathSegment(contract)}/nfts/${pathSegment(tokenId)}`,
        {
          event_type: splitList(options.eventType),
          ...timeRangeParams(options),
          limit: parseIntOption(options.limit, "--limit"),
          next: options.next,
        },
      )
    },
  )

  return cmd
}
