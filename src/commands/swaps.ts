import { writeFileSync } from "node:fs"
import { Command, Option } from "commander"
import type { OpenSeaClient } from "../client.js"
import type { OutputFormat } from "../output.js"
import { formatOutput, outputGet } from "../output.js"
import {
  parseFloatOption,
  parseIntOption,
  parseTokenIdOption,
  readJsonBodyOption,
} from "../parse.js"
import {
  checkSavedSwapQuote,
  DEFAULT_SAVED_QUOTE_MAX_AGE_SECONDS,
  noQuoteKeyError,
  parseSavedSwapQuote,
  type SavedSwapQuote,
  verifySavedSwapQuoteMac,
} from "../saved-swap-quote.js"
import { resolveQuantity, SwapsAPI } from "../sdk.js"
import { swapQuoteParams } from "../swap-quote.js"
import { loadOrCreateQuoteKey, readQuoteKey } from "../swap-quote-key.js"
import type { SwapQuoteOptions } from "../types/api.js"
import type { WalletProvider } from "../wallet/index.js"
import {
  createWalletForProvider,
  createWalletFromEnv,
  isEvmAdapter,
  WALLET_PROVIDERS,
  WrongChainTypeError,
} from "../wallet/index.js"

const SLIPPAGE_BPS_HELP =
  "Slippage tolerance in basis points (0 to 5000, 50 = 0.5%; default: 1)"
const SLIPPAGE_HELP =
  "Deprecated: use --slippage-bps. Slippage in percentage points (0 to 0.5, 0.15 = 0.15%)"

export function swapsCommand(
  getClient: () => OpenSeaClient,
  getFormat: () => OutputFormat,
): Command {
  const cmd = new Command("swaps").description(
    "Get swap quotes and execute token swaps",
  )

  cmd
    .command("quote")
    .description(
      "Get a quote for swapping tokens, including price details and executable transaction data",
    )
    .requiredOption("--from-chain <chain>", "Chain of the token to swap from")
    .requiredOption(
      "--from-address <address>",
      "Contract address of the token to swap from",
    )
    .requiredOption("--to-chain <chain>", "Chain of the token to swap to")
    .requiredOption(
      "--to-address <address>",
      "Contract address of the token to swap to",
    )
    .requiredOption(
      "--quantity <quantity>",
      "Amount to swap (decimals like 0.1 are auto-converted to smallest units)",
    )
    .requiredOption("--address <address>", "Wallet address executing the swap")
    .option("--slippage-bps <bps>", SLIPPAGE_BPS_HELP, value =>
      parseIntOption(value, "--slippage-bps"),
    )
    .option("--slippage <slippage>", SLIPPAGE_HELP)
    .option(
      "--recipient <recipient>",
      "Recipient address (defaults to sender address)",
    )
    .option(
      "--single-transaction-only",
      "Require an atomic single-transaction route",
    )
    .addOption(
      new Option(
        "--transaction-format <format>",
        "Solana transaction output format",
      ).choices(["instructions", "serialized"]),
    )
    .option(
      "--compute-unit-limit <units>",
      "Solana compute unit limit",
      value => parseIntOption(value, "--compute-unit-limit"),
    )
    .option(
      "--compute-unit-price-micro-lamports <amount>",
      "Solana compute unit price as a decimal integer string",
      value => parseTokenIdOption(value, "--compute-unit-price-micro-lamports"),
    )
    .option(
      "--jito-tip-lamports <amount>",
      "Solana Jito tip as a decimal integer string",
      value => parseTokenIdOption(value, "--jito-tip-lamports"),
    )
    .addOption(
      new Option(
        "--swap-provider <provider>",
        "Require a specific router for a same-chain Solana swap",
      ).choices(["jupiter"]),
    )
    .option(
      "--out <file>",
      "Also save the quote to <file> (CLI execution of saved quotes supports EVM only)",
    )
    .action(
      async (
        options: Omit<SwapQuoteOptions, "slippage"> & {
          slippage?: string
          out?: string
        },
      ) => {
        const client = getClient()
        const quantity = await resolveQuantity(
          client,
          options.fromChain,
          options.fromAddress,
          options.quantity,
        )
        const slippage = options.slippage
          ? parseFloatOption(options.slippage, "--slippage")
          : undefined
        if (options.out) {
          const saved = await new SwapsAPI(client).quoteForExecution(
            { ...options, quantity, slippage },
            { macKey: loadOrCreateQuoteKey() },
          )
          writeFileSync(options.out, `${JSON.stringify(saved, null, 2)}\n`)
          console.error(`Saved quote to ${options.out}`)
          console.log(formatOutput(saved.response, getFormat()))
          return
        }
        await outputGet(
          client,
          getFormat(),
          "/api/v2/swap/quote",
          swapQuoteParams({ ...options, quantity, slippage }),
        )
      },
    )

  cmd
    .command("execute")
    .description(
      "Get a swap quote and execute it onchain using a managed wallet, or execute a quote " +
        "saved with `swaps quote --out` (--quote). " +
        "Supports Privy (default), Turnkey, Fireblocks, and Bankr providers.",
    )
    .option(
      "--from-chain <chain>",
      "Chain of the token to swap from (required unless --quote)",
    )
    .option(
      "--from-address <address>",
      "Contract address of the token to swap from (required unless --quote)",
    )
    .option(
      "--to-chain <chain>",
      "Chain of the token to swap to (required unless --quote)",
    )
    .option(
      "--to-address <address>",
      "Contract address of the token to swap to (required unless --quote)",
    )
    .option(
      "--quantity <quantity>",
      "Amount to swap (decimals like 0.1 are auto-converted to smallest units; required unless --quote)",
    )
    .option("--slippage-bps <bps>", SLIPPAGE_BPS_HELP, value =>
      parseIntOption(value, "--slippage-bps"),
    )
    .option("--slippage <slippage>", SLIPPAGE_HELP)
    .option(
      "--recipient <recipient>",
      "Recipient address (defaults to wallet address)",
    )
    .option(
      "--quote <file>",
      "Execute exactly the transactions of a quote saved with `swaps quote --out`, without re-quoting",
    )
    .option(
      "--max-age <seconds>",
      `With --quote, refuse a quote older than this (default: ${DEFAULT_SAVED_QUOTE_MAX_AGE_SECONDS})`,
    )
    .option(
      "--wallet-provider <provider>",
      `Wallet provider to use (${WALLET_PROVIDERS.join(", ")})`,
    )
    .option("--dry-run", "Print quote and transaction details without signing")
    .action(async (options: ExecuteOptions) => {
      let savedQuote: SavedSwapQuote | undefined
      let macKey: Uint8Array | undefined
      if (options.quote) {
        savedQuote = readSavedQuote(options)
        macKey = readQuoteKey()
        if (!macKey) throw noQuoteKeyError()
        verifySavedSwapQuoteMac(savedQuote, macKey)
      } else requireQuoteOptions(options)
      const maxAgeSeconds = options.maxAge
        ? parseFloatOption(options.maxAge, "--max-age")
        : undefined

      const wallet = options.walletProvider
        ? createWalletForProvider(options.walletProvider as WalletProvider)
        : createWalletFromEnv()
      // Swap execution builds EVM transactions, so a Solana wallet cannot run it yet. The
      // factory returns whatever is configured, so this is where the mismatch surfaces.
      if (!isEvmAdapter(wallet)) {
        console.error(
          `Error: ${new WrongChainTypeError(wallet, "evm", "swap execution").message}`,
        )
        process.exit(1)
      }
      const address = await wallet.getAddress()
      console.error(`Using ${wallet.name} wallet: ${address}`)

      const client = getClient()
      const swaps = new SwapsAPI(client)
      const format = getFormat()
      const onSending = (tx: { to: string; chain: string; chainId: number }) =>
        console.error(
          `Sending transaction to ${tx.to} on chain ${tx.chain} (${tx.chainId})...`,
        )

      if (savedQuote) {
        // Refuse a stale or mismatched quote before printing its summary and
        // calldata, so a refused quote prints only the error. executeQuote
        // runs the same checks again right before it signs.
        checkSavedSwapQuote(savedQuote, {
          walletAddress: address,
          maxAgeSeconds,
        })
        console.error(describeSavedQuote(savedQuote))
        if (options.dryRun) {
          console.log(formatOutput(savedQuote.response, format))
          return
        }
        await swaps.executeQuote(savedQuote, wallet, {
          macKey,
          maxAgeSeconds,
          onSending,
          onSent: result =>
            console.log(formatOutput({ hash: result.hash }, format)),
        })
        return
      }

      const quoteOptions = options as ExecuteOptions & QuoteShape
      const quantity = await resolveQuantity(
        client,
        quoteOptions.fromChain,
        quoteOptions.fromAddress,
        quoteOptions.quantity,
      )
      const slippage = options.slippage
        ? parseFloatOption(options.slippage, "--slippage")
        : undefined

      if (options.dryRun) {
        const quote = await swaps.quote({
          ...quoteOptions,
          quantity,
          address,
          slippage,
        })
        console.log(formatOutput(quote, format))
        return
      }

      const results = await swaps.execute(
        {
          ...quoteOptions,
          quantity,
          address,
          slippage,
        },
        wallet,
        {
          onQuote: () =>
            console.error(
              `Quote: ${quoteOptions.quantity} on ${quoteOptions.fromChain} → ${quoteOptions.toChain}`,
            ),
          onSending,
          onSkipped: tx =>
            console.error(`Skipping transaction on ${tx.chain}: ${tx.reason}`),
        },
      )

      for (const result of results) {
        console.log(formatOutput({ hash: result.hash }, format))
      }
    })

  return cmd
}

type QuoteShape = {
  fromChain: string
  fromAddress: string
  toChain: string
  toAddress: string
  quantity: string
}

type ExecuteOptions = Partial<QuoteShape> & {
  slippage?: string
  slippageBps?: number
  recipient?: string
  quote?: string
  maxAge?: string
  walletProvider?: string
  dryRun?: boolean
}

const QUOTE_FLAGS = [
  ["fromChain", "--from-chain <chain>"],
  ["fromAddress", "--from-address <address>"],
  ["toChain", "--to-chain <chain>"],
  ["toAddress", "--to-address <address>"],
  ["quantity", "--quantity <quantity>"],
] as const

const QUOTE_SHAPING_FLAGS = [
  ...QUOTE_FLAGS,
  ["slippage", "--slippage <slippage>"],
  ["slippageBps", "--slippage-bps <bps>"],
  ["recipient", "--recipient <recipient>"],
] as const

function requireQuoteOptions(options: ExecuteOptions): void {
  if (options.maxAge !== undefined) {
    throw new Error("--max-age applies only with --quote")
  }
  const missing = QUOTE_FLAGS.filter(([key]) => options[key] === undefined)
  if (missing.length > 0) {
    throw new Error(
      `required option(s) not specified: ${missing.map(([, flag]) => flag).join(", ")} (or pass --quote <file>)`,
    )
  }
}

function readSavedQuote(options: ExecuteOptions): SavedSwapQuote {
  const conflicting = QUOTE_SHAPING_FLAGS.filter(
    ([key]) => options[key] !== undefined,
  )
  if (conflicting.length > 0) {
    throw new Error(
      `--quote cannot be combined with ${conflicting.map(([, flag]) => flag.split(" ")[0]).join(", ")}: the saved quote already fixes them`,
    )
  }
  return parseSavedSwapQuote(
    readJsonBodyOption(options.quote as string, "--quote"),
  )
}

function describeSavedQuote(saved: SavedSwapQuote): string {
  const { request, response } = saved
  const lines = [
    `Saved quote from ${saved.saved_at} for ${request.address}:`,
    `  ${request.quantity} smallest units of ${request.from_address} on ${request.from_chain} -> ${request.to_address} on ${request.to_chain}`,
    // The API fills total_price_usd from the tokens sent and total_cost_usd
    // from the tokens received, the reverse of what the OpenAPI field
    // descriptions say. Label by what the API returns.
    `  Sends about $${response.quote.total_price_usd}, receives about $${response.quote.total_cost_usd} (USD estimates), slippage ${describeSlippage(response.quote)}`,
  ]
  lines.push(
    `  Recipient: ${request.recipient ?? `${request.address} (the wallet)`}`,
  )
  lines.push(`  ${response.transactions.length} transaction(s) to sign:`)
  response.transactions.forEach((tx, i) => {
    lines.push(
      `  ${i + 1}. to ${tx.to} on ${tx.chain}, value ${tx.value ?? "0"}`,
      `     data ${tx.data}`,
    )
  })
  return lines.join("\n")
}

// Quotes saved before the API reported slippage_bps carry only percentage points.
function describeSlippage(quote: SavedSwapQuote["response"]["quote"]): string {
  return quote.slippage_bps === undefined
    ? `${quote.slippage_tolerance}%`
    : `${quote.slippage_bps} bps`
}
