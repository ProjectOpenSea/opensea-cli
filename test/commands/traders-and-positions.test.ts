import { afterEach, describe, expect, it, vi } from "vitest"
import { createProgram } from "../../src/program.js"
import { OpenSeaCLI } from "../../src/sdk.js"

afterEach(() => vi.restoreAllMocks())

describe("trader rankings and NFT positions", () => {
  it("passes trader window and cursor and forwards position filters and wallet auth", async () => {
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => new Response("{}", { status: 200 }))
    vi.spyOn(console, "log").mockImplementation(() => {})

    await createProgram().parseAsync(
      [
        "--api-key",
        "test",
        "traders",
        "list",
        "--timeframe",
        "one_day",
        "--next",
        "first+/=",
      ],
      { from: "user" },
    )
    await createProgram().parseAsync(
      [
        "--api-key",
        "test",
        "--auth-token",
        "test-wallet-token",
        "accounts",
        "nft-positions",
        "wallet/address",
        "--state",
        "CLOSED",
        "--chains",
        "ethereum, base",
        "--sort-by",
        "HIGHEST_PNL",
        "--limit",
        "4",
        "--next",
        "second+/=",
      ],
      { from: "user" },
    )

    const [traders, positions] = fetch.mock.calls.map(
      call => new URL(String(call[0])),
    )
    expect(traders.pathname).toBe("/api/v2/traders")
    expect(Object.fromEntries(traders.searchParams)).toEqual({
      timeframe: "one_day",
      limit: "50",
      cursor: "first+/=",
    })
    expect(positions.pathname).toBe(
      "/api/v2/account/wallet%2Faddress/nft_positions",
    )
    expect(positions.searchParams.getAll("chains")).toEqual([
      "ethereum",
      "base",
    ])
    expect(Object.fromEntries(positions.searchParams)).toMatchObject({
      state: "CLOSED",
      sort_by: "HIGHEST_PNL",
      limit: "4",
      cursor: "second+/=",
    })
    const headers = new Headers(fetch.mock.calls[1]?.[1]?.headers)
    expect(headers.get("authorization")).toBe("Bearer test-wallet-token")
    expect(headers.get("x-api-key")).toBe("test")
  })

  it.each([
    "0",
    "101",
    "-1",
    "1.5",
  ])("rejects invalid trader limit %s before requesting", async limit => {
    const fetch = vi.spyOn(globalThis, "fetch")
    await expect(
      createProgram().parseAsync(
        ["--api-key", "test", "traders", "list", "--limit", limit],
        { from: "user" },
      ),
    ).rejects.toThrow(/--limit/)
    expect(fetch).not.toHaveBeenCalled()
  })

  it.each(["1", "100"])("accepts trader limit %s", async limit => {
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("{}"))
    vi.spyOn(console, "log").mockImplementation(() => {})
    await createProgram().parseAsync(
      ["--api-key", "test", "traders", "list", "--limit", limit],
      { from: "user" },
    )
    expect(
      new URL(String(fetch.mock.calls[0][0])).searchParams.get("limit"),
    ).toBe(limit)
  })

  it("uses server defaults and sends programmatic position options on the wire", async () => {
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => new Response("{}", { status: 200 }))
    const cli = new OpenSeaCLI({
      apiKey: "test",
      authToken: "test-wallet-token",
    })
    await cli.traders.list()
    await cli.accounts.nftPositions("wallet", {
      state: "OPEN",
      chains: ["ethereum", "base"],
      sortBy: "OLDEST",
      limit: 2,
      next: "cursor+/=",
    })

    const [traders, positions] = fetch.mock.calls.map(
      call => new URL(String(call[0])),
    )
    expect(traders.pathname).toBe("/api/v2/traders")
    expect(traders.search).toBe("")
    expect(positions.pathname).toBe("/api/v2/account/wallet/nft_positions")
    expect(positions.searchParams.getAll("chains")).toEqual([
      "ethereum",
      "base",
    ])
    expect(Object.fromEntries(positions.searchParams)).toMatchObject({
      state: "OPEN",
      sort_by: "OLDEST",
      limit: "2",
      cursor: "cursor+/=",
    })
  })
})
