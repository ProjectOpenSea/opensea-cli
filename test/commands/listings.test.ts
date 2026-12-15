import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { listingsCommand } from "../../src/commands/listings.js"
import {
  type CommandTestContext,
  createCommandTestContext,
  requestedPaths,
  resolveAllRequests,
} from "../mocks.js"

function writeTempJson(data: unknown): string {
  const dir = mkdtempSync(join(tmpdir(), "cli-test-"))
  const file = join(dir, "body.json")
  writeFileSync(file, JSON.stringify(data))
  return file
}

describe("listingsCommand", () => {
  let ctx: CommandTestContext

  beforeEach(() => {
    ctx = createCommandTestContext()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("creates command with correct subcommands", () => {
    const cmd = listingsCommand(ctx.getClient, ctx.getFormat)
    expect(cmd.name()).toBe("listings")
    const subcommands = cmd.commands.map(c => c.name())
    expect(subcommands).toContain("all")
    expect(subcommands).toContain("best")
    expect(subcommands).toContain("best-for-nft")
    expect(subcommands).toContain("cross-chain-fulfill")
    expect(subcommands).toContain("actions")
    expect(subcommands).toContain("fulfillment-actions")
  })

  it.each([
    "0",
    "-1",
    "51",
    "1.5",
    "abc",
  ])("rejects sweep max-items %s before making a request", async value => {
    await expect(
      listingsCommand(ctx.getClient, ctx.getFormat).parseAsync(
        [
          "sweep",
          "--collection",
          "cats",
          "--max-items",
          value,
          "--max-price-per-item",
          "1",
          "--buyer",
          "0x1",
          "--payment-chain",
          "base",
          "--payment-token",
          "0x0",
        ],
        { from: "user" },
      ),
    ).rejects.toThrow("--max-items")
    expect(ctx.mockClient.post).not.toHaveBeenCalled()
  })

  it.each([1, 50])("forwards sweep max-items boundary %i", async value => {
    ctx.mockClient.post.mockResolvedValue({ steps: [] })
    await listingsCommand(ctx.getClient, ctx.getFormat).parseAsync(
      [
        "sweep",
        "--collection",
        "cats",
        "--max-items",
        String(value),
        "--max-price-per-item",
        "1",
        "--buyer",
        "0x1",
        "--payment-chain",
        "base",
        "--payment-token",
        "0x0",
      ],
      { from: "user" },
    )
    expect(ctx.mockClient.post).toHaveBeenCalledWith(
      "/api/v2/listings/sweep",
      expect.objectContaining({ max_items: value }),
    )
  })

  it.each([
    "all",
    "best",
  ])("validates pagination bounds for %s", async subcommand => {
    ctx.mockClient.get.mockResolvedValue({ listings: [] })
    for (const limit of ["0", "201"]) {
      const cmd = listingsCommand(ctx.getClient, ctx.getFormat)
      await expect(
        cmd.parseAsync([subcommand, "cool-cats", "--limit", limit], {
          from: "user",
        }),
      ).rejects.toThrow("--limit must be between 1 and 200")
      expect(ctx.mockClient.get).not.toHaveBeenCalled()
    }
    for (const limit of ["1", "200"]) {
      const cmd = listingsCommand(ctx.getClient, ctx.getFormat)
      await cmd.parseAsync([subcommand, "cool-cats", "--limit", limit], {
        from: "user",
      })
      expect(ctx.mockClient.get).toHaveBeenLastCalledWith(
        expect.any(String),
        expect.objectContaining({ limit: Number(limit) }),
      )
    }
  })

  it("all subcommand fetches all listings", async () => {
    ctx.mockClient.get.mockResolvedValue({ listings: [] })

    const cmd = listingsCommand(ctx.getClient, ctx.getFormat)
    await cmd.parseAsync(["all", "cool-cats", "--limit", "10"], {
      from: "user",
    })

    expect(ctx.mockClient.get).toHaveBeenCalledWith(
      "/api/v2/listings/collection/cool-cats/all",
      expect.objectContaining({ limit: 10 }),
    )
  })

  it("best subcommand fetches best listings", async () => {
    ctx.mockClient.get.mockResolvedValue({ listings: [] })

    const cmd = listingsCommand(ctx.getClient, ctx.getFormat)
    await cmd.parseAsync(["best", "cool-cats"], { from: "user" })

    expect(ctx.mockClient.get).toHaveBeenCalledWith(
      "/api/v2/listings/collection/cool-cats/best",
      expect.objectContaining({ limit: 20 }),
    )
  })

  it("best-for-nft subcommand fetches best listing for NFT", async () => {
    ctx.mockClient.get.mockResolvedValue({})

    const cmd = listingsCommand(ctx.getClient, ctx.getFormat)
    await cmd.parseAsync(["best-for-nft", "cool-cats", "123"], {
      from: "user",
    })

    expect(ctx.mockClient.get).toHaveBeenCalledWith(
      "/api/v2/listings/collection/cool-cats/nfts/123/best",
      { include_private_listings: undefined, contract_address: undefined },
    )
  })

  it("best-for-nft passes --contract-address", async () => {
    ctx.mockClient.get.mockResolvedValue({})
    const cmd = listingsCommand(ctx.getClient, ctx.getFormat)

    await cmd.parseAsync(
      ["best-for-nft", "cool-cats", "123", "--contract-address", "0xc0ffee"],
      { from: "user" },
    )

    expect(ctx.mockClient.get).toHaveBeenCalledWith(
      "/api/v2/listings/collection/cool-cats/nfts/123/best",
      { include_private_listings: undefined, contract_address: "0xc0ffee" },
    )
  })

  it("listing subcommands pass --include-private-listings", async () => {
    ctx.mockClient.get.mockResolvedValue({ listings: [] })
    const cmd = listingsCommand(ctx.getClient, ctx.getFormat)

    await cmd.parseAsync(
      ["all", "cool-cats", "--include-private-listings", "--maker", "0xabc"],
      { from: "user" },
    )
    await cmd.parseAsync(["best", "cool-cats", "--include-private-listings"], {
      from: "user",
    })
    await cmd.parseAsync(
      ["best-for-nft", "cool-cats", "123", "--include-private-listings"],
      { from: "user" },
    )

    expect(ctx.mockClient.get).toHaveBeenNthCalledWith(
      1,
      "/api/v2/listings/collection/cool-cats/all",
      expect.objectContaining({
        include_private_listings: true,
        maker: "0xabc",
      }),
    )
    expect(ctx.mockClient.get).toHaveBeenNthCalledWith(
      2,
      "/api/v2/listings/collection/cool-cats/best",
      expect.objectContaining({ include_private_listings: true }),
    )
    expect(ctx.mockClient.get).toHaveBeenNthCalledWith(
      3,
      "/api/v2/listings/collection/cool-cats/nfts/123/best",
      { include_private_listings: true },
    )
  })

  it("cross-chain-fulfill subcommand posts correct body", async () => {
    ctx.mockClient.post.mockResolvedValue({ transactions: [] })

    const cmd = listingsCommand(ctx.getClient, ctx.getFormat)
    await cmd.parseAsync(
      [
        "cross-chain-fulfill",
        "--hashes",
        "0xabc",
        "--listing-chain",
        "ethereum",
        "--protocol-address",
        "0x00000000000000ADc04C56Bf30aC9d3c0aAF14dC",
        "--fulfiller",
        "0x1234567890abcdef1234567890abcdef12345678",
        "--payment-chain",
        "base",
        "--payment-token",
        "0x0000000000000000000000000000000000000000",
      ],
      { from: "user" },
    )

    expect(ctx.mockClient.post).toHaveBeenCalledWith(
      "/api/v2/listings/cross_chain_fulfillment_data",
      {
        listings: [
          {
            hash: "0xabc",
            chain: "ethereum",
            protocol_address: "0x00000000000000ADc04C56Bf30aC9d3c0aAF14dC",
          },
        ],
        fulfiller: {
          address: "0x1234567890abcdef1234567890abcdef12345678",
        },
        payment: {
          chain: "base",
          token_address: "0x0000000000000000000000000000000000000000",
        },
      },
    )
  })

  it("cross-chain-fulfill --body builds but does not execute a full wire request", async () => {
    const body = {
      listings: [
        {
          chain: "ethereum",
          hash: "0xabc",
          protocol_address: "0xFirstProtocol",
        },
        { chain: "base", hash: "0xdef", protocol_address: "0xOtherProtocol" },
      ],
      fulfiller: { address: "Base58BuyerAddress" },
      payment: { chain: "solana", token_address: "CaseSensitiveMint" },
      recipient: null,
    }
    const response = {
      transactions: [
        {
          chain: "solana",
          data: "summary",
          svm: { from: "Base58BuyerAddress", instructions: [] },
        },
      ],
    }
    ctx.mockClient.post.mockResolvedValueOnce(response)
    const file = writeTempJson(body)
    try {
      await listingsCommand(ctx.getClient, ctx.getFormat).parseAsync(
        ["cross-chain-fulfill", "--body", file],
        { from: "user" },
      )
      expect(ctx.mockClient.post).toHaveBeenCalledExactlyOnceWith(
        "/api/v2/listings/cross_chain_fulfillment_data",
        body,
      )
      expect(ctx.mockClient.get).not.toHaveBeenCalled()
      expect(JSON.parse(String(ctx.consoleSpy.mock.calls[0][0]))).toEqual(
        response,
      )
    } finally {
      rmSync(join(file, ".."), { recursive: true, force: true })
    }
  })

  it.each([
    ["--send"],
    ["--dry-run"],
    ["--hashes", "0xabc"],
    ["--recipient", "other"],
  ])("rejects --body with %s before posting", async (...flags) => {
    const cmd = listingsCommand(ctx.getClient, ctx.getFormat)
    cmd.commands
      .find(c => c.name() === "cross-chain-fulfill")
      ?.exitOverride()
      .configureOutput({ writeErr: () => {} })
    await expect(
      cmd.parseAsync(
        ["cross-chain-fulfill", "--body", "unused.json", ...flags],
        { from: "user" },
      ),
    ).rejects.toThrow("cannot be used with option")
    expect(ctx.mockClient.post).not.toHaveBeenCalled()
  })

  it("requires the convenience flags when --body is absent", async () => {
    await expect(
      listingsCommand(ctx.getClient, ctx.getFormat).parseAsync(
        ["cross-chain-fulfill", "--hashes", "0xabc"],
        { from: "user" },
      ),
    ).rejects.toThrow("Pass --body <path> or all of --hashes")
    expect(ctx.mockClient.post).not.toHaveBeenCalled()
  })

  it("cross-chain-fulfill supports multiple hashes", async () => {
    ctx.mockClient.post.mockResolvedValue({ transactions: [] })

    const cmd = listingsCommand(ctx.getClient, ctx.getFormat)
    await cmd.parseAsync(
      [
        "cross-chain-fulfill",
        "--hashes",
        "0xabc,0xdef",
        "--listing-chain",
        "ethereum",
        "--protocol-address",
        "0x00000000000000ADc04C56Bf30aC9d3c0aAF14dC",
        "--fulfiller",
        "0x1234567890abcdef1234567890abcdef12345678",
        "--payment-chain",
        "base",
        "--payment-token",
        "0x0000000000000000000000000000000000000000",
      ],
      { from: "user" },
    )

    expect(ctx.mockClient.post).toHaveBeenCalledWith(
      "/api/v2/listings/cross_chain_fulfillment_data",
      expect.objectContaining({
        listings: [
          expect.objectContaining({ hash: "0xabc" }),
          expect.objectContaining({ hash: "0xdef" }),
        ],
      }),
    )
  })

  it("cross-chain-fulfill passes optional recipient", async () => {
    ctx.mockClient.post.mockResolvedValue({ transactions: [] })

    const cmd = listingsCommand(ctx.getClient, ctx.getFormat)
    await cmd.parseAsync(
      [
        "cross-chain-fulfill",
        "--hashes",
        "0xabc",
        "--listing-chain",
        "ethereum",
        "--protocol-address",
        "0x00000000000000ADc04C56Bf30aC9d3c0aAF14dC",
        "--fulfiller",
        "0x1234567890abcdef1234567890abcdef12345678",
        "--payment-chain",
        "base",
        "--payment-token",
        "0x0000000000000000000000000000000000000000",
        "--recipient",
        "0xrecipient",
      ],
      { from: "user" },
    )

    expect(ctx.mockClient.post).toHaveBeenCalledWith(
      "/api/v2/listings/cross_chain_fulfillment_data",
      expect.objectContaining({
        recipient: "0xrecipient",
      }),
    )
  })

  it("fulfillment-actions posts the request body", async () => {
    ctx.mockClient.post.mockResolvedValue({ steps: [] })
    const body = {
      listing: {
        hash: "solana-listing-id",
        chain: "solana",
        protocol_address: "AuctionHouseBase58Address",
      },
      fulfiller: { address: "BuyerBase58Address" },
      include_optional_creator_fees: false,
    }
    const file = writeTempJson(body)

    const cmd = listingsCommand(ctx.getClient, ctx.getFormat)
    try {
      await cmd.parseAsync(["fulfillment-actions", "--body", file], {
        from: "user",
      })
    } finally {
      rmSync(file, { force: true })
    }

    expect(ctx.mockClient.post).toHaveBeenCalledWith(
      "/api/v2/listings/fulfillment/actions",
      body,
    )
  })

  it("post submits the signed order unchanged to the chain and protocol listing endpoint", async () => {
    const response = { order_hash: "0xhash", chain: "base" }
    ctx.mockClient.post.mockResolvedValue(response)
    const body = {
      parameters: { offerer: "0xmaker", salt: "1", counter: "0" },
      signature: "0xsig",
      protocol_address: "0x0000000000000068f116a894984e2db1123eb395",
    }
    const file = writeTempJson(body)

    const cmd = listingsCommand(ctx.getClient, ctx.getFormat)
    try {
      await cmd.parseAsync(["post", "base", "--body", file], { from: "user" })
    } finally {
      rmSync(file, { force: true })
    }

    expect(ctx.mockClient.get).not.toHaveBeenCalled()
    expect(ctx.mockClient.post).toHaveBeenCalledWith(
      "/api/v2/orders/base/seaport/listings",
      body,
    )
    expect(ctx.consoleSpy).toHaveBeenCalledWith(
      JSON.stringify(response, null, 2),
    )
  })

  it("post encodes a chain or protocol containing a slash", async () => {
    ctx.mockClient.post.mockResolvedValue({})
    const file = writeTempJson({ signature: "0xsig" })

    const cmd = listingsCommand(ctx.getClient, ctx.getFormat)
    try {
      await cmd.parseAsync(
        [
          "post",
          "base/../../listings",
          "--protocol",
          "seaport/x",
          "--body",
          file,
        ],
        { from: "user" },
      )
    } finally {
      rmSync(file, { force: true })
    }

    expect(ctx.mockClient.post).toHaveBeenCalledWith(
      "/api/v2/orders/base%2F..%2F..%2Flistings/seaport%2Fx/listings",
      { signature: "0xsig" },
    )
  })

  it("post rejects a dot-segment chain without sending a request", async () => {
    const file = writeTempJson({ signature: "0xsig" })

    const cmd = listingsCommand(ctx.getClient, ctx.getFormat)
    try {
      await expect(
        cmd.parseAsync(["post", "..", "--body", file], { from: "user" }),
      ).rejects.toThrow('Invalid path segment: ".."')
    } finally {
      rmSync(file, { force: true })
    }

    expect(ctx.mockClient.post).not.toHaveBeenCalled()
  })

  it("fulfillment-data posts the request body unchanged and prints the response", async () => {
    const response = { protocol: "seaport1.6", fulfillment_data: {} }
    ctx.mockClient.post.mockResolvedValue(response)
    const body = {
      listing: {
        hash: "0xlisting",
        chain: "ethereum",
        protocol_address: "0x0000000000000068f116a894984e2db1123eb395",
      },
      fulfiller: { address: "0xbuyer" },
    }
    const file = writeTempJson(body)

    const cmd = listingsCommand(ctx.getClient, ctx.getFormat)
    try {
      await cmd.parseAsync(["fulfillment-data", "--body", file], {
        from: "user",
      })
    } finally {
      rmSync(file, { force: true })
    }

    expect(ctx.mockClient.get).not.toHaveBeenCalled()
    expect(ctx.mockClient.post).toHaveBeenCalledWith(
      "/api/v2/listings/fulfillment_data",
      body,
    )
    expect(ctx.consoleSpy).toHaveBeenCalledWith(
      JSON.stringify(response, null, 2),
    )
  })
})

describe("listingsCommand path arguments", () => {
  const BODY = "<body>"
  let ctx: CommandTestContext
  let body: string

  beforeEach(() => {
    ctx = createCommandTestContext()
    resolveAllRequests(ctx.mockClient)
    body = writeTempJson({})
  })

  afterEach(() => {
    rmSync(body, { force: true })
    vi.restoreAllMocks()
  })

  it.each<[string[], string]>([
    [["all", "cats/1"], "GET /api/v2/listings/collection/cats%2F1/all"],
    [["best", "cats/1"], "GET /api/v2/listings/collection/cats%2F1/best"],
    [
      ["best-for-nft", "cats/1", "7/2"],
      "GET /api/v2/listings/collection/cats%2F1/nfts/7%2F2/best",
    ],
    [
      ["post", "base/1", "--protocol", "seaport/2", "--body", BODY],
      "POST /api/v2/orders/base%2F1/seaport%2F2/listings",
    ],
  ])("%j encodes every path argument", async (argv, request) => {
    const cmd = listingsCommand(ctx.getClient, ctx.getFormat)
    await cmd.parseAsync(
      argv.map(arg => (arg === BODY ? body : arg)),
      { from: "user" },
    )
    expect(requestedPaths(ctx.mockClient)).toEqual([request])
  })

  it.each([".", ".."])("rejects %j before any request", async segment => {
    const cmd = listingsCommand(ctx.getClient, ctx.getFormat)
    await expect(
      cmd.parseAsync(["all", segment], { from: "user" }),
    ).rejects.toThrow(`Invalid path segment: "${segment}"`)
    expect(requestedPaths(ctx.mockClient)).toEqual([])
  })
})
