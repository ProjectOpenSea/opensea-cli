import { afterEach, describe, expect, it, vi } from "vitest"
import { accountsCommand } from "../../src/commands/accounts.js"
import { collectionsCommand } from "../../src/commands/collections.js"
import { nftsCommand } from "../../src/commands/nfts.js"
import { OpenSeaCLI } from "../../src/sdk.js"
import { createCommandTestContext } from "../mocks.js"

afterEach(() => vi.restoreAllMocks())

describe("existing REST discovery options", () => {
  it("parses collection NFT filter flags without dropping false or zero", async () => {
    const ctx = createCommandTestContext()
    ctx.mockClient.get.mockResolvedValue({ nfts: [] })
    const ranges = '[{"traitType":"Level","min":0,"max":10}]'
    await nftsCommand(ctx.getClient, ctx.getFormat).parseAsync(
      [
        "list-by-collection",
        "cards",
        "--is-listed",
        "false",
        "--price-min",
        "0",
        "--price-max",
        "2.5",
        "--rarity-min",
        "1",
        "--rarity-max",
        "50",
        "--sort-by",
        "rarity",
        "--sort-direction",
        "asc",
        "--numeric-traits",
        ranges,
      ],
      { from: "user" },
    )
    expect(ctx.mockClient.get).toHaveBeenCalledWith(
      "/api/v2/collection/cards/nfts",
      expect.objectContaining({
        is_listed: false,
        price_min: 0,
        price_max: 2.5,
        rarity_min: 1,
        rarity_max: 50,
        sort_by: "rarity",
        sort_direction: "asc",
        numeric_traits: ranges,
      }),
    )
  })

  it("rejects malformed boolean and numeric filter flags before requesting data", async () => {
    const ctx = createCommandTestContext()
    for (const [flag, value] of [
      ["--is-listed", "maybe"],
      ["--price-min", "NaN"],
      ["--rarity-min", "1.5"],
    ]) {
      await expect(
        nftsCommand(ctx.getClient, ctx.getFormat).parseAsync(
          ["list-by-collection", "cards", flag, value],
          { from: "user" },
        ),
      ).rejects.toThrow()
    }
    expect(ctx.mockClient.get).not.toHaveBeenCalled()
  })

  it("forwards optional history, depth, catalog and public wallet expansion", async () => {
    const ctx = createCommandTestContext()
    ctx.mockClient.get.mockResolvedValue({})
    await collectionsCommand(ctx.getClient, ctx.getFormat).parseAsync(
      ["stats", "cards", "--volume-timeframe", "seven_days"],
      { from: "user" },
    )
    await collectionsCommand(ctx.getClient, ctx.getFormat).parseAsync(
      ["offer-aggregates", "cards", "--include-depth"],
      { from: "user" },
    )
    await nftsCommand(ctx.getClient, ctx.getFormat).parseAsync(
      ["list-by-group", "trading_cards", "--include-catalog"],
      { from: "user" },
    )
    await accountsCommand(ctx.getClient, ctx.getFormat).parseAsync(
      ["get", "MixedCaseWallet", "--include", "wallets"],
      { from: "user" },
    )
    expect(ctx.mockClient.get.mock.calls.map(c => c[1])).toMatchObject([
      { volume_timeframe: "seven_days" },
      { include_depth: true },
      { include_catalog: true },
      { include: ["wallets"] },
    ])
    expect(ctx.mockClient.get.mock.calls[3][0]).toBe(
      "/api/v2/accounts/MixedCaseWallet",
    )
  })

  it("programmatic client uses the same wire parameters and preserves defaults", async () => {
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => new Response("{}", { status: 200 }))
    const api = new OpenSeaCLI({ apiKey: "test" })
    await api.nfts.listByCollection("cards", {
      isListed: false,
      priceMin: 0,
      numericTraits: "[]",
      sortBy: "price",
      sortDirection: "asc",
    })
    await api.collections.stats("cards", { volumeTimeframe: "one_day" })
    await api.collections.offerAggregates("cards", { includeDepth: true })
    await api.nfts.listByGroup("trading_cards", { includeCatalog: true })
    await api.accounts.get("MixedCaseWallet", { include: ["wallets"] })
    const params = fetch.mock.calls.map(c =>
      Object.fromEntries(new URL(String(c[0])).searchParams),
    )
    expect(params).toEqual([
      {
        is_listed: "false",
        price_min: "0",
        numeric_traits: "[]",
        sort_by: "price",
        sort_direction: "asc",
      },
      { volume_timeframe: "one_day" },
      { include_depth: "true" },
      { include_catalog: "true" },
      { include: "wallets" },
    ])
    await api.collections.stats("cards")
    await api.accounts.get("MixedCaseWallet")
    for (const call of fetch.mock.calls.slice(5))
      expect(new URL(String(call[0])).search).toBe("")
  })

  it("per-NFT order reads put contract_address on the wire only when set", async () => {
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => new Response("{}", { status: 200 }))
    const api = new OpenSeaCLI({ apiKey: "test" })
    const contractAddress = "0x0000000000000000000000000000000000000abc"
    await api.offers.byNFT("cards", "7", { contractAddress })
    await api.offers.bestForNFT("cards", "7", { contractAddress })
    await api.listings.bestForNFT("cards", "7", { contractAddress })
    await api.offers.byNFT("cards", "7")
    await api.offers.bestForNFT("cards", "7")
    await api.listings.bestForNFT("cards", "7")
    const params = fetch.mock.calls.map(c => new URL(String(c[0])).searchParams)
    for (const sent of params.slice(0, 3))
      expect(sent.get("contract_address")).toBe(contractAddress)
    for (const sent of params.slice(3))
      expect(sent.has("contract_address")).toBe(false)
  })

  it("programmatic client sends the remaining parity params only when set", async () => {
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => new Response("{}", { status: 200 }))
    const api = new OpenSeaCLI({ apiKey: "test" })
    const window = { after: 1700000000, before: 1700086400 }
    await api.events.byAccount("0xabc", window)
    await api.events.byCollection("cards", window)
    await api.events.byNFT("ethereum", "0xc", "1", window)
    await api.accounts.portfolio("0xabc", { chains: ["ethereum", "base"] })
    await api.nfts.listByAccount("ethereum", "0xabc", { collection: "cards" })
    await api.nfts.refresh("ethereum", "0xc", "1", {
      ignoreCachedItemUrls: true,
    })
    await api.drops.mint("drop", { minter: "0xm", skipBalanceCheck: true })
    await api.collections.buildCreatorFeeEnforcementTransactions(
      "cards",
      true,
      { allowEip7702Transfers: true, allowSmartWalletTransfers: false },
    )
    const sent = fetch.mock.calls.map(c => ({
      query: Object.fromEntries(new URL(String(c[0])).searchParams),
      body: c[1]?.body ? JSON.parse(String(c[1].body)) : undefined,
    }))
    expect(sent.map(s => s.query)).toEqual([
      { after: "1700000000", before: "1700086400" },
      { after: "1700000000", before: "1700086400" },
      { after: "1700000000", before: "1700086400" },
      { chains: "base" },
      { collection: "cards" },
      { ignoreCachedItemUrls: "true" },
      {},
      {},
    ])
    expect(
      new URL(String(fetch.mock.calls[3][0])).searchParams.getAll("chains"),
    ).toEqual(["ethereum", "base"])
    expect(sent[6].body).toEqual({
      minter: "0xm",
      quantity: 1,
      skip_balance_check: true,
    })
    expect(sent[7].body).toEqual({
      enabled: true,
      allow_eip7702_transfers: true,
      allow_smart_wallet_transfers: false,
    })

    fetch.mockClear()
    await api.events.byAccount("0xabc")
    await api.events.byCollection("cards")
    await api.events.byNFT("ethereum", "0xc", "1")
    await api.accounts.portfolio("0xabc")
    await api.nfts.listByAccount("ethereum", "0xabc")
    await api.nfts.refresh("ethereum", "0xc", "1")
    await api.drops.mint("drop", { minter: "0xm" })
    await api.collections.buildCreatorFeeEnforcementTransactions("cards", true)
    for (const call of fetch.mock.calls)
      expect(new URL(String(call[0])).search).toBe("")
    const bodies = fetch.mock.calls.map(c =>
      c[1]?.body ? JSON.parse(String(c[1].body)) : undefined,
    )
    expect(bodies[6]).toEqual({ minter: "0xm", quantity: 1 })
    expect(bodies[7]).toEqual({ enabled: true })
  })
})
