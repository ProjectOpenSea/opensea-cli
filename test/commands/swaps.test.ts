import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { swapsCommand } from "../../src/commands/swaps.js"
import { type CommandTestContext, createCommandTestContext } from "../mocks.js"

describe("swapsCommand", () => {
  let ctx: CommandTestContext

  beforeEach(() => {
    ctx = createCommandTestContext()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("creates command with correct subcommands", () => {
    const cmd = swapsCommand(ctx.getClient, ctx.getFormat)
    expect(cmd.name()).toBe("swaps")
    const subcommands = cmd.commands.map(c => c.name())
    expect(subcommands).toContain("quote")
  })

  it("forwards Solana quote options and preserves exact integer strings", async () => {
    ctx.mockClient.get.mockResolvedValue({ quote: {}, transactions: [] })
    await swapsCommand(ctx.getClient, ctx.getFormat).parseAsync(
      [
        "quote",
        "--from-chain",
        "solana",
        "--to-chain",
        "solana",
        "--from-address",
        "native",
        "--to-address",
        "mint",
        "--quantity",
        "1000",
        "--address",
        "wallet",
        "--single-transaction-only",
        "--transaction-format",
        "serialized",
        "--compute-unit-limit",
        "400000",
        "--compute-unit-price-micro-lamports",
        "9007199254740993",
        "--jito-tip-lamports",
        "0",
        "--swap-provider",
        "jupiter",
      ],
      { from: "user" },
    )
    expect(ctx.mockClient.get).toHaveBeenCalledWith(
      "/api/v2/swap/quote",
      expect.objectContaining({
        single_transaction_only: true,
        transaction_format: "serialized",
        compute_unit_limit: 400000,
        compute_unit_price_micro_lamports: "9007199254740993",
        jito_tip_lamports: "0",
        swap_provider: "jupiter",
      }),
    )
  })

  it("quote accepts --transaction-format serialized_v1", async () => {
    ctx.mockClient.get.mockResolvedValue({ transactions: [] })
    await swapsCommand(ctx.getClient, ctx.getFormat).parseAsync(
      [
        "quote",
        "--from-chain",
        "solana",
        "--to-chain",
        "solana",
        "--from-address",
        "native",
        "--to-address",
        "mint",
        "--quantity",
        "1000",
        "--address",
        "wallet",
        "--transaction-format",
        "serialized_v1",
      ],
      { from: "user" },
    )
    expect(ctx.mockClient.get).toHaveBeenCalledWith(
      "/api/v2/swap/quote",
      expect.objectContaining({ transaction_format: "serialized_v1" }),
    )
  })

  it("quote subcommand passes all required options", async () => {
    ctx.mockClient.get.mockResolvedValue({ quote: {}, transactions: [] })

    const cmd = swapsCommand(ctx.getClient, ctx.getFormat)
    await cmd.parseAsync(
      [
        "quote",
        "--from-chain",
        "ethereum",
        "--from-address",
        "0xaaa",
        "--to-chain",
        "base",
        "--to-address",
        "0xbbb",
        "--quantity",
        "1000",
        "--address",
        "0xccc",
      ],
      { from: "user" },
    )

    expect(ctx.mockClient.get).toHaveBeenCalledWith(
      "/api/v2/swap/quote",
      expect.objectContaining({
        from_chain: "ethereum",
        from_address: "0xaaa",
        to_chain: "base",
        to_address: "0xbbb",
        quantity: "1000",
        address: "0xccc",
      }),
    )
  })

  it("quote subcommand passes an optional recipient", async () => {
    ctx.mockClient.get.mockResolvedValue({ quote: {}, transactions: [] })

    const cmd = swapsCommand(ctx.getClient, ctx.getFormat)
    await cmd.parseAsync(
      [
        "quote",
        "--from-chain",
        "ethereum",
        "--from-address",
        "0xaaa",
        "--to-chain",
        "base",
        "--to-address",
        "0xbbb",
        "--quantity",
        "1000",
        "--address",
        "0xccc",
        "--recipient",
        "0xddd",
      ],
      { from: "user" },
    )

    expect(ctx.mockClient.get).toHaveBeenCalledWith(
      "/api/v2/swap/quote",
      expect.objectContaining({
        recipient: "0xddd",
      }),
    )
  })

  it("quote subcommand sends --slippage-bps as an integer slippage_bps", async () => {
    ctx.mockClient.get.mockResolvedValue({ quote: {}, transactions: [] })

    const cmd = swapsCommand(ctx.getClient, ctx.getFormat)
    await cmd.parseAsync(
      [
        "quote",
        "--from-chain",
        "base",
        "--from-address",
        "0xaaa",
        "--to-chain",
        "base",
        "--to-address",
        "0xbbb",
        "--quantity",
        "1000",
        "--address",
        "0xccc",
        "--slippage-bps",
        "50",
      ],
      { from: "user" },
    )

    const params = ctx.mockClient.get.mock.calls[0][1]
    expect(params.slippage_bps).toBe(50)
    expect(params.slippage).toBeUndefined()
  })

  it("quote subcommand rejects a non-integer --slippage-bps before requesting", async () => {
    const cmd = swapsCommand(ctx.getClient, ctx.getFormat)
    cmd.exitOverride()
    cmd.commands.find(c => c.name() === "quote")?.exitOverride()

    await expect(
      cmd.parseAsync(
        [
          "quote",
          "--from-chain",
          "base",
          "--from-address",
          "0xaaa",
          "--to-chain",
          "base",
          "--to-address",
          "0xbbb",
          "--quantity",
          "1000",
          "--address",
          "0xccc",
          "--slippage-bps",
          "0.5",
        ],
        { from: "user" },
      ),
    ).rejects.toThrow('"0.5" is not an integer')
    expect(ctx.mockClient.get).not.toHaveBeenCalled()
  })

  it("quote subcommand rejects the removed percentage-point --slippage", async () => {
    const cmd = swapsCommand(ctx.getClient, ctx.getFormat)
    cmd.exitOverride()
    const quote = cmd.commands.find(c => c.name() === "quote")
    quote?.exitOverride()
    quote?.configureOutput({ writeErr: () => {} })

    await expect(
      cmd.parseAsync(
        [
          "quote",
          "--from-chain",
          "base",
          "--from-address",
          "0xaaa",
          "--to-chain",
          "base",
          "--to-address",
          "0xbbb",
          "--quantity",
          "1000",
          "--address",
          "0xccc",
          "--slippage",
          "0.5",
        ],
        { from: "user" },
      ),
    ).rejects.toThrow("unknown option '--slippage'")
    expect(ctx.mockClient.get).not.toHaveBeenCalled()
  })
})
