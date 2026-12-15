import { afterEach, describe, expect, it, vi } from "vitest"
import { OpenSeaAPIError, OpenSeaClient } from "../src/client.js"
import { accountsCommand } from "../src/commands/accounts.js"
import { collectionsCommand } from "../src/commands/collections.js"
import { dropsCommand } from "../src/commands/drops.js"
import { tokensCommand } from "../src/commands/tokens.js"
import { toolsCommand } from "../src/commands/tools.js"
import { formatOutput } from "../src/output.js"
import { OpenSeaCLI } from "../src/sdk.js"
import type { Chain } from "../src/types/index.js"
import { mockFetchResponse, mockFetchTextResponse } from "./mocks.js"

describe("integration: OpenSeaClient + formatOutput", () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("fetches data and formats as JSON", async () => {
    const mockData = { name: "CoolCats", collection: "cool-cats" }
    mockFetchResponse(mockData)

    const client = new OpenSeaClient({ apiKey: "test-key" })
    const result = await client.get<{ name: string }>(
      "/api/v2/collections/cool-cats",
    )
    const output = formatOutput(result, "json")

    expect(JSON.parse(output)).toEqual(mockData)
  })

  it("fetches data and formats as table", async () => {
    const mockData = { name: "CoolCats", collection: "cool-cats" }
    mockFetchResponse(mockData)

    const client = new OpenSeaClient({ apiKey: "test-key" })
    const result = await client.get<{ name: string }>(
      "/api/v2/collections/cool-cats",
    )
    const output = formatOutput(result, "table")

    expect(output).toContain("name")
    expect(output).toContain("CoolCats")
  })

  it("handles API errors gracefully", async () => {
    mockFetchTextResponse('{"error": "unauthorized"}', 401)

    const client = new OpenSeaClient({ apiKey: "bad-key" })

    try {
      await client.get("/api/v2/collections/test")
      expect.fail("Should have thrown")
    } catch (err) {
      expect(err).toBeInstanceOf(OpenSeaAPIError)
      const apiErr = err as OpenSeaAPIError
      expect(apiErr.statusCode).toBe(401)
    }
  })
})

describe("integration: OpenSeaCLI SDK", () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("forwards token batch contracts and preserves the response", async () => {
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(
          JSON.stringify({ tokens: [{ address: "0xabc", usd_price: "1" }] }),
        ),
      )
    const sdk = new OpenSeaCLI({ apiKey: "test-key" })
    const contracts = [
      { chain: "ethereum", address: "0xabc" },
      { chain: "base", address: "missing" },
    ]
    const response = await sdk.tokens.batch({ contracts })
    expect(new URL(String(fetch.mock.calls[0][0])).pathname).toBe(
      "/api/v2/tokens/batch",
    )
    expect(JSON.parse(String(fetch.mock.calls[0][1]?.body))).toEqual({
      contracts,
    })
    expect(response.tokens).toEqual([{ address: "0xabc", usd_price: "1" }])
  })

  it("sends offchain cancellation with wallet auth and the exact signature field", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(
          JSON.stringify({ last_signature_issued_valid_until: "0" }),
        ),
      )
    const sdk = new OpenSeaCLI({
      apiKey: "test-key",
      authToken: "wallet-token",
    })
    await sdk.orders.cancel("base", "protocol/1", "hash/1", {
      offererSignature: "0xsigned",
    })
    const [url, options] = fetchSpy.mock.calls[0]
    expect(new URL(String(url)).pathname).toBe(
      "/api/v2/orders/chain/base/protocol/protocol%2F1/hash%2F1/cancel",
    )
    expect(options?.method).toBe("POST")
    expect(new Headers(options?.headers).get("authorization")).toBe(
      "Bearer wallet-token",
    )
    expect(JSON.parse(String(options?.body))).toEqual({
      offererSignature: "0xsigned",
    })
  })

  it("sends wallet linking operations with bearer auth and verbatim SIWX fields", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(
      async () =>
        new Response(
          JSON.stringify({
            nonce: "nonce",
            statement: "statement",
            linkedWalletAddress: "0xabc",
          }),
        ),
    )
    const sdk = new OpenSeaCLI({
      apiKey: "test-key",
      authToken: "wallet-token",
    })
    const nonce = await sdk.accounts.walletLinkNonce()
    const body = {
      chainArch: "EVM",
      message: { chainId: "1", issuedAt: "now" },
      signature: "0xsig",
    }
    await sdk.accounts.linkWallet(body)
    await sdk.accounts.unlinkWallet("wallet/1")
    const calls = vi.mocked(fetch).mock.calls
    expect(nonce).toMatchObject({ nonce: "nonce", statement: "statement" })
    expect(calls.map(call => new URL(String(call[0])).pathname)).toEqual([
      "/api/v2/accounts/wallets/siwx/nonce",
      "/api/v2/accounts/wallets/siwx",
      "/api/v2/accounts/wallets/wallet%2F1",
    ])
    expect(calls.map(call => call[1]?.method)).toEqual([
      "POST",
      "POST",
      "DELETE",
    ])
    expect(JSON.parse(String(calls[1][1]?.body))).toEqual(body)
    for (const call of calls)
      expect(new Headers(call[1]?.headers).get("authorization")).toBe(
        "Bearer wallet-token",
      )
  })

  it("serializes pack rip categories and wallet auth", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(
      async () => new Response(JSON.stringify({ rips: [] })),
    )
    vi.spyOn(console, "log").mockImplementation(() => {})
    const client = new OpenSeaClient({
      apiKey: "test-key",
      authToken: "wallet-token",
    })
    await accountsCommand(
      () => client,
      () => "json",
    ).parseAsync(
      [
        "pack-rips",
        "user/1",
        "--category",
        "cards & art,toys",
        "--next",
        "a+/=&b",
      ],
      { from: "user" },
    )
    const call = vi.mocked(fetch).mock.calls[0]
    const url = new URL(String(call[0]))
    expect(url.pathname).toBe("/api/v2/account/user%2F1/pack_rips")
    expect(url.searchParams.getAll("category")).toEqual(["cards & art", "toys"])
    expect(url.searchParams.get("cursor")).toBe("a+/=&b")
    expect(new Headers(call[1]?.headers).get("authorization")).toBe(
      "Bearer wallet-token",
    )
  })

  it.each([
    ["offers", "profileOffers"],
    ["offers-received", "profileOffersReceived"],
    ["listings", "profileListings"],
  ] as const)("serializes account %s filters as repeated parameters", async (command, method) => {
    vi.spyOn(globalThis, "fetch").mockImplementation(
      async () =>
        new Response(JSON.stringify({ offers: [], listings: [] }), {
          status: 200,
        }),
    )
    vi.spyOn(console, "log").mockImplementation(() => {})
    const sdk = new OpenSeaCLI({ apiKey: "test-key" })
    await sdk.accounts[method]("0xabc", {
      collectionSlugs: ["art & nft", "other/2"],
      chains: ["ethereum", "base"],
    })
    const client = new OpenSeaClient({ apiKey: "test-key" })
    await accountsCommand(
      () => client,
      () => "json",
    ).parseAsync(
      [
        command,
        "0xabc",
        "--collection-slugs",
        "art & nft, other/2",
        "--chains",
        "ethereum,base",
      ],
      { from: "user" },
    )
    expect(fetch).toHaveBeenCalledTimes(2)
    for (const call of vi.mocked(fetch).mock.calls) {
      const url = new URL(String(call[0]))
      expect(url.searchParams.getAll("collection_slugs")).toEqual([
        "art & nft",
        "other/2",
      ])
      expect(url.searchParams.getAll("chains")).toEqual(["ethereum", "base"])
    }
  })

  const chainFilters: [
    string,
    (sdk: OpenSeaCLI, chains: Chain[]) => Promise<unknown>,
    typeof accountsCommand,
    string[],
  ][] = [
    [
      "/collections/trending",
      (sdk, chains) => sdk.collections.trending({ chains }),
      collectionsCommand,
      ["trending"],
    ],
    [
      "/collections/top",
      (sdk, chains) => sdk.collections.top({ chains }),
      collectionsCommand,
      ["top"],
    ],
    [
      "/drops",
      (sdk, chains) => sdk.drops.list({ chains }),
      dropsCommand,
      ["list"],
    ],
    [
      "/account/0xabc/portfolio",
      (sdk, chains) => sdk.accounts.portfolio("0xabc", { chains }),
      accountsCommand,
      ["portfolio", "0xabc"],
    ],
    [
      "/account/0xabc/favorites",
      (sdk, chains) => sdk.accounts.profileFavorites("0xabc", { chains }),
      accountsCommand,
      ["favorites", "0xabc"],
    ],
    [
      "/account/0xabc/collections",
      (sdk, chains) => sdk.accounts.profileCollections("0xabc", { chains }),
      accountsCommand,
      ["collections", "0xabc"],
    ],
  ]

  it.each(
    chainFilters,
  )("repeats chains on %s and omits empty filters", async (path, call, command, args) => {
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => new Response("{}"))
    vi.spyOn(console, "log").mockImplementation(() => {})
    const sdk = new OpenSeaCLI({ apiKey: "test" })
    const client = new OpenSeaClient({ apiKey: "test" })
    await call(sdk, ["ethereum", "base"])
    await command(
      () => client,
      () => "json",
    ).parseAsync([...args, "--chains", "ethereum, base"], { from: "user" })
    await call(sdk, [])
    await command(
      () => client,
      () => "json",
    ).parseAsync([...args, "--chains", " , "], { from: "user" })
    const urls = fetch.mock.calls.map(([url]) => new URL(String(url)))
    expect(urls.map(url => url.pathname)).toEqual(
      Array(4).fill(`/api/v2${path}`),
    )
    expect(urls.map(url => url.searchParams.getAll("chains"))).toEqual([
      ["ethereum", "base"],
      ["ethereum", "base"],
      [],
      [],
    ])
  })

  it("repeats the combined top-pfp chains and categories and omits empty filters", async () => {
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => new Response("{}"))
    vi.spyOn(console, "log").mockImplementation(() => {})
    const sdk = new OpenSeaCLI({ apiKey: "test" })
    const client = new OpenSeaClient({ apiKey: "test" })
    await sdk.collections.topPfp({
      limit: 20,
      chain: "base",
      chains: ["ethereum", "shape"],
      categories: ["art", "pfps"],
    })
    await collectionsCommand(
      () => client,
      () => "json",
    ).parseAsync(
      [
        "top-pfp",
        "--chain",
        "base",
        "--chains",
        "ethereum, shape",
        "--categories",
        "art, pfps",
      ],
      { from: "user" },
    )
    await sdk.collections.topPfp({ limit: 20, chains: [], categories: [] })
    const urls = fetch.mock.calls.map(([url]) => new URL(String(url)))
    expect(urls.map(url => url.pathname)).toEqual(
      Array(3).fill("/api/v2/pfp/top-collections"),
    )
    expect(urls.map(url => url.searchParams.getAll("chains"))).toEqual([
      ["base", "ethereum", "shape"],
      ["base", "ethereum", "shape"],
      [],
    ])
    expect(urls.map(url => url.searchParams.getAll("categories"))).toEqual([
      ["art", "pfps"],
      ["art", "pfps"],
      [],
    ])
  })

  it.each([
    "trending",
    "top",
  ] as const)("serializes %s chain filters in the SDK and command", async method => {
    vi.spyOn(globalThis, "fetch").mockImplementation(
      async () => new Response(JSON.stringify({ tokens: [], next: null })),
    )
    vi.spyOn(console, "log").mockImplementation(() => {})
    const sdk = new OpenSeaCLI({ apiKey: "test-key" })
    const result = await sdk.tokens[method]({ chains: ["ethereum", "base"] })
    expect(result.next).toBeNull()
    const client = new OpenSeaClient({ apiKey: "test-key" })
    await tokensCommand(
      () => client,
      () => "json",
    ).parseAsync([method, "--chains", "ethereum, base"], { from: "user" })
    expect(fetch).toHaveBeenCalledTimes(2)
    for (const call of vi.mocked(fetch).mock.calls) {
      expect(new URL(String(call[0])).searchParams.getAll("chains")).toEqual([
        "ethereum",
        "base",
      ])
    }
  })

  it("serializes account token chains separately in the command and SDK", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(
      async () =>
        new Response(JSON.stringify({ token_balances: [], next: null })),
    )
    vi.spyOn(console, "log").mockImplementation(() => {})
    const sdk = new OpenSeaCLI({ apiKey: "test-key" })
    await sdk.accounts.tokens("0xabc", {
      chains: ["ethereum", "base"],
      sortBy: "usd_value",
    })
    const client = new OpenSeaClient({ apiKey: "test-key" })
    await accountsCommand(
      () => client,
      () => "json",
    ).parseAsync(
      [
        "tokens",
        "0xabc",
        "--chains",
        "ethereum, base",
        "--sort-by",
        "usd_value",
      ],
      { from: "user" },
    )
    expect(fetch).toHaveBeenCalledTimes(2)
    for (const call of vi.mocked(fetch).mock.calls) {
      const params = new URL(String(call[0])).searchParams
      expect(params.getAll("chains")).toEqual(["ethereum", "base"])
      expect(params.get("sort_by")).toBe("usd_value")
    }
  })

  it("serializes SDK tool search tags separately", async () => {
    mockFetchResponse({ results: [], next: null })
    const sdk = new OpenSeaCLI({ apiKey: "test-key" })
    await sdk.tools.search({ tags: ["nft & art", "defi/2"] })
    expect(fetch).toHaveBeenCalledTimes(1)
    const url = new URL(String(vi.mocked(fetch).mock.calls[0][0]))
    expect(url.searchParams.getAll("tags")).toEqual(["nft & art", "defi/2"])
  })

  it("serializes command tool search tags separately", async () => {
    mockFetchResponse({ results: [], next: null })
    vi.spyOn(console, "log").mockImplementation(() => {})
    const client = new OpenSeaClient({ apiKey: "test-key" })
    await toolsCommand(
      () => client,
      () => "json",
    ).parseAsync(["search", "--tags", "nft & art, defi/2"], { from: "user" })
    expect(fetch).toHaveBeenCalledTimes(1)
    const url = new URL(String(vi.mocked(fetch).mock.calls[0][0]))
    expect(url.searchParams.getAll("tags")).toEqual(["nft & art", "defi/2"])
  })

  it("SDK collections.get fetches and returns data", async () => {
    const mockData = { name: "TestCollection" }
    mockFetchResponse(mockData)

    const sdk = new OpenSeaCLI({ apiKey: "test-key" })
    const result = await sdk.collections.get("test")

    expect(result).toEqual(mockData)
    const calledUrl = vi.mocked(fetch).mock.calls[0][0] as string
    expect(calledUrl).toContain("/api/v2/collections/test")
  })

  it("SDK nfts.get fetches and returns data", async () => {
    const mockData = { nft: { identifier: "1" } }
    mockFetchResponse(mockData)

    const sdk = new OpenSeaCLI({ apiKey: "test-key" })
    const result = await sdk.nfts.get("ethereum", "0xabc", "1")

    expect(result).toEqual(mockData)
  })

  it("SDK listings.all fetches paginated data", async () => {
    const mockData = { listings: [{ order_hash: "abc" }], next: "cursor1" }
    mockFetchResponse(mockData)

    const sdk = new OpenSeaCLI({ apiKey: "test-key" })
    const result = await sdk.listings.all("slug", { limit: 5 })

    expect(result.listings).toHaveLength(1)
    expect(result.next).toBe("cursor1")
  })

  it("SDK profile methods preserve wire body, response, auth, and shelf ID", async () => {
    const response = { title: "Favorites" }
    mockFetchResponse(response)
    const sdk = new OpenSeaCLI({ apiKey: "test-key", authToken: "test-token" })
    const body = {
      title: "Favorites",
      items: [
        {
          item: { chain: "ethereum", contract_address: "0xabc", token_id: "1" },
        },
      ],
    }
    expect(await sdk.profile.updateShelf("a/b", body)).toEqual(response)
    const [url, options] = vi.mocked(fetch).mock.calls[0]
    expect(url).toBe("https://api.opensea.io/api/v2/profile/shelves/a%2Fb")
    expect(options?.method).toBe("PATCH")
    expect(JSON.parse(options?.body as string)).toEqual(body)
    expect((options?.headers as Record<string, string>).Authorization).toBe(
      "Bearer test-token",
    )
  })

  it("SDK search serializes array filters as repeated query parameters", async () => {
    mockFetchResponse({ results: [] })
    const sdk = new OpenSeaCLI({ apiKey: "test-key" })
    await sdk.search.query("ape & cat", {
      chains: ["ethereum", "base"],
      assetTypes: ["collection", "nft"],
    })
    const url = new URL(vi.mocked(fetch).mock.calls[0][0] as string)
    expect(url.searchParams.get("query")).toBe("ape & cat")
    expect(url.searchParams.getAll("chains")).toEqual(["ethereum", "base"])
    expect(url.searchParams.getAll("asset_types")).toEqual([
      "collection",
      "nft",
    ])
  })

  it("SDK accounts.get fetches account", async () => {
    const mockData = { address: "0xabc", username: "user1" }
    mockFetchResponse(mockData)

    const sdk = new OpenSeaCLI({ apiKey: "test-key" })
    const result = await sdk.accounts.get("0xabc")

    expect(result).toEqual(mockData)
  })

  it("SDK with custom baseUrl sends requests to correct host", async () => {
    mockFetchResponse({})

    const sdk = new OpenSeaCLI({
      apiKey: "test-key",
      baseUrl: "https://custom.api.io",
    })
    await sdk.collections.get("test")

    const calledUrl = vi.mocked(fetch).mock.calls[0][0] as string
    expect(calledUrl.startsWith("https://custom.api.io/")).toBe(true)
  })
})
