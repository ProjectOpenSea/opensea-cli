import { randomUUID } from "node:crypto"
import { uploadToContext } from "@opensea/sdk"
import { OpenSeaClient } from "./client.js"
import { checkHealth } from "./health.js"
import { pathSegment } from "./parse.js"
import {
  checkSavedSwapQuote,
  createSavedSwapQuote,
  parseSavedSwapQuote,
  type SavedSwapQuote,
  signSavedSwapQuote,
  verifySavedSwapQuoteMac,
} from "./saved-swap-quote.js"
import { swapQuoteParams } from "./swap-quote.js"
import type {
  AccountNftListResponse,
  AccountPackRipsQuery,
  AccountPackRipsResponse,
  AccountQuery,
  AccountResolveResponse,
  AccountResponse,
  AgentAccountStatusResponse,
  AgentProfileRelationshipsResponse,
  AgentRelationshipListResponse,
  AgentRelationshipMutationResponse,
  AgentRelationshipRemovalResponse,
  AgentRelationshipRole,
  ApiKeyInfoResponse,
  AssetEventsResponse,
  AssetMetadataResponse,
  BatchCollectionsRequest,
  BatchNftsRequest,
  BatchTokensRequest,
  BuildOfferRequest,
  BuildOfferResponse,
  CancelRequest,
  CancelResponse,
  Chain,
  ChainListResponse,
  ClaimAccountUsernameRequest,
  ClaimAccountUsernameResponse,
  ClearNftPfpResponse,
  ClosedPositionsResponse,
  CollectionBatchResponse,
  CollectionDetailedResponse,
  CollectionHoldersPaginatedResponse,
  CollectionImageType,
  CollectionNftQuery,
  CollectionOfferAggregatesPaginatedResponse,
  CollectionOfferAggregatesQuery,
  CollectionOrderBy,
  CollectionPageMetadataResponse,
  CollectionPaginatedResponse,
  CollectionPfpProfilesResponse,
  CollectionRaritySettingsResponse,
  CollectionRefreshResponse,
  CollectionStatsQuery,
  CollectionStatsResponse,
  CollectionTransactionResponse,
  CollectionTransactionsResponse,
  ContractResponse,
  CreateCancelOrderActionsRequest,
  CreateCancelOrderActionsResponse,
  CreateListingActionsRequest,
  CreateListingActionsResponse,
  CreateListingFulfillmentActionsRequest,
  CreateListingFulfillmentActionsResponse,
  CreateOfferActionsRequest,
  CreateOfferActionsResponse,
  CreateOfferFulfillmentActionsRequest,
  CreateOfferFulfillmentActionsResponse,
  CreateProfileShelfRequest,
  CreateSignalRequest,
  CreatorFeeEnforcementStatusResponse,
  CriteriaOfferRequest,
  CrossChainDropMintRequest,
  CrossChainDropMintResponse,
  CrossChainFulfillmentRequest,
  CrossChainFulfillmentResponse,
  DropDeployReceiptResponse,
  DropDeployRequest,
  DropDeployResponse,
  DropDetailedResponse,
  DropEligibilityResponse,
  DropItemResponse,
  DropItemsPaginatedResponse,
  DropMetadataUploadProgressResponse,
  DropMetadataUploadResponse,
  DropMintRequest,
  DropMintResponse,
  DropPaginatedResponse,
  DropTransactionResponse,
  EventType,
  FavoriteResponse,
  FloorPriceHistoryResponse,
  FulfillListingResponse,
  GetOrderResponse,
  GetTraitsResponse,
  GroupNftQuery,
  HealthResult,
  Listing,
  ListingFulfillmentDataRequest,
  ListingsResponse,
  ModifyCollectionRequest,
  ModifyCollectionResponse,
  NftAnalyticsResponse,
  NftBatchResponse,
  NftListResponse,
  NftPfpResponse,
  NftPositionsOptions,
  NftPositionsQuery,
  NftPositionsResponse,
  NftRefreshResponse,
  NftResponse,
  Offer,
  OfferFulfillmentDataRequest,
  OffersResponse,
  OhlcvResponse,
  OpenSeaClientConfig,
  OrderDurationLimitsOrderType,
  OrderDurationLimitsResponse,
  OwnersPaginatedResponse,
  PackPullsOptions,
  PackPullsResponse,
  PaymentToken,
  PerpetualFuturePaginatedResponse,
  PortfolioHistoryResponse,
  PortfolioStatsResponse,
  PositionTokenTransfersResponse,
  PrerevealDropItemResponse,
  PriceHistoryResponse,
  ProfileCollectionsResponse,
  ProfileRelationshipResponse,
  ProfileShelfActionResponse,
  ProfileShelfResponse,
  ProfileSocialMutationResponse,
  RegisteredToolResponse,
  RemoveSavedToolQuery,
  ReorderProfileShelvesRequest,
  RevertCollectionRaritySettingRequest,
  SaveDropEditsRequest,
  SaveDropItemMediaBatchRequest,
  SaveDropItemMediaResponse,
  SaveDropResponse,
  SavedToolActionResponse,
  SavedToolRequest,
  SavedToolResponse,
  SavedToolsPaginatedResponse,
  SavedToolsQuery,
  SavePrerevealDropItemRequest,
  SaveSelfMintDropItemRequest,
  SearchAssetType,
  SearchResponse,
  SelfMintDropItemResponse,
  SetCollectionPricingCurrencyResponse,
  SetCollectionRaritySettingRequest,
  SetCollectionVisibilityRequest,
  SetCollectionVisibilityResponse,
  SetNftPfpRequest,
  SignalMutationResponse,
  SignalResponse,
  SignalsResponse,
  SignedOrderRequest,
  SocialProfilePageResponse,
  SocialProfileQuery,
  StandardizedNftFacetsResponse,
  StandardizedNftListResponse,
  SwapExecuteRequest,
  SwapExecuteResponse,
  SwapQuoteOptions,
  SwapQuoteResponse,
  SweepCollectionRequest,
  SweepCollectionResponse,
  TokenAccountActivityPaginatedResponse,
  TokenActivityStatsResponse,
  TokenActivityStatsWindow,
  TokenBalancePaginatedResponse,
  TokenBalanceSortBy,
  TokenBatchResponse,
  TokenDetails,
  TokenGroupPaginatedResponse,
  TokenGroupResponse,
  TokenGroupsQuery,
  TokenHoldersResponse,
  TokenLiquidityPoolsResponse,
  TokenPaginatedResponse,
  TokenSwapActivityPaginatedResponse,
  ToolActivityPaginatedResponse,
  ToolListPaginatedResponse,
  ToolSearchPaginatedResponse,
  ToolUsageRequest,
  ToolUsageResponse,
  TopPfpCollectionsResponse,
  TraderLeaderboardOptions,
  TraderLeaderboardQuery,
  TraderLeaderboardResponse,
  TraitFilter,
  TraitFloorsResponse,
  TransactionReceiptRequest,
  TransactionReceiptResponse,
  TransferRequest,
  TransferResponse,
  UpdateCollectionMetadataRequest,
  UpdateCollectionMetadataResponse,
  UpdateDropItemRequest,
  UpdateProfileSettingsRequest,
  UpdateProfileSettingsResponse,
  UpdateProfileShelfRequest,
  UpdateSelfMintDropItemRequest,
  UploadContext,
  UploadDropItemMediaRequest,
  UploadProfileImageRequest,
  ValidateDropAllowlistRequest,
  ValidateDropAllowlistResponse,
  ValidateMetadataResponse,
  WalletLinkNonceResponse,
  WalletLinkRequest,
  WalletLinkResponse,
  WalletPnlResponse,
  WalletUnlinkResponse,
  WalletVisibilityResponse,
  WatchlistRequest,
} from "./types/index.js"
import type {
  EvmWalletAdapter,
  TransactionResult,
  WalletAdapter,
} from "./wallet/index.js"
import { requireEvmAdapter, resolveChainId } from "./wallet/index.js"

function encodeTraits(traits?: TraitFilter[]): string | undefined {
  if (!traits || traits.length === 0) return undefined
  return JSON.stringify(traits)
}

function convertToSmallestUnit(amount: string, decimals: number): string {
  const [whole = "0", frac = ""] = amount.split(".")
  if (frac.length > decimals) {
    throw new Error(
      `Too many decimal places (${frac.length}) for token with ${decimals} decimals`,
    )
  }
  const paddedFrac = frac.padEnd(decimals, "0")
  return (
    BigInt(whole) * BigInt(10) ** BigInt(decimals) +
    BigInt(paddedFrac)
  ).toString()
}

export async function resolveQuantity(
  client: OpenSeaClient,
  chain: string,
  tokenAddress: string,
  quantity: string,
): Promise<string> {
  if (/^\d+$/.test(quantity)) {
    return quantity
  }
  if (!/^\d+\.\d+$/.test(quantity)) {
    throw new Error(
      `Invalid quantity "${quantity}": must be an integer or decimal number`,
    )
  }
  const token = await client.get<TokenDetails>(
    `/api/v2/chain/${pathSegment(chain)}/token/${pathSegment(tokenAddress)}`,
  )
  return convertToSmallestUnit(quantity, token.decimals)
}

/** @internal Exported for testing only */
export { convertToSmallestUnit as _convertToSmallestUnit }

export class OpenSeaCLI {
  private client: OpenSeaClient

  readonly chains: ChainsAPI
  readonly keyInfo: KeyInfoAPI
  readonly collections: CollectionsAPI
  readonly drops: DropsAPI
  readonly nfts: NFTsAPI
  readonly listings: ListingsAPI
  readonly offers: OffersAPI
  readonly orders: OrdersAPI
  readonly events: EventsAPI
  readonly accounts: AccountsAPI
  readonly profile: ProfileAPI
  readonly agent: AgentAPI
  readonly tokens: TokensAPI
  readonly traders: TradersAPI
  readonly search: SearchAPI
  readonly signals: SignalsAPI
  readonly swaps: SwapsAPI
  readonly transactions: TransactionsAPI
  readonly assets: AssetsAPI
  readonly tools: ToolsAPI
  readonly health: HealthAPI

  constructor(config: OpenSeaClientConfig) {
    this.client = new OpenSeaClient(config)
    this.chains = new ChainsAPI(this.client)
    this.keyInfo = new KeyInfoAPI(this.client)
    this.collections = new CollectionsAPI(this.client)
    this.drops = new DropsAPI(this.client)
    this.nfts = new NFTsAPI(this.client)
    this.listings = new ListingsAPI(this.client)
    this.offers = new OffersAPI(this.client)
    this.orders = new OrdersAPI(this.client)
    this.events = new EventsAPI(this.client)
    this.accounts = new AccountsAPI(this.client)
    this.profile = new ProfileAPI(this.client)
    this.agent = new AgentAPI(this.client)
    this.tokens = new TokensAPI(this.client)
    this.traders = new TradersAPI(this.client)
    this.search = new SearchAPI(this.client)
    this.signals = new SignalsAPI(this.client)
    this.swaps = new SwapsAPI(this.client)
    this.transactions = new TransactionsAPI(this.client)
    this.assets = new AssetsAPI(this.client)
    this.tools = new ToolsAPI(this.client)
    this.health = new HealthAPI(this.client)
  }
}

class KeyInfoAPI {
  constructor(private client: OpenSeaClient) {}

  async get(): Promise<ApiKeyInfoResponse> {
    return this.client.get("/api/v2/auth/keys/info")
  }
}

class ChainsAPI {
  constructor(private client: OpenSeaClient) {}

  async list(): Promise<ChainListResponse> {
    return this.client.get("/api/v2/chains")
  }
}

export class CollectionsAPI {
  constructor(private client: OpenSeaClient) {}

  async get(slug: string): Promise<CollectionDetailedResponse> {
    return this.client.get<CollectionDetailedResponse>(
      `/api/v2/collections/${pathSegment(slug)}`,
    )
  }

  async list(options?: {
    chain?: Chain
    limit?: number
    next?: string
    orderBy?: CollectionOrderBy
    creatorUsername?: string
    includeHidden?: boolean
  }): Promise<CollectionPaginatedResponse> {
    return this.client.get("/api/v2/collections", {
      chain: options?.chain,
      limit: options?.limit,
      next: options?.next,
      order_by: options?.orderBy,
      creator_username: options?.creatorUsername,
      include_hidden: options?.includeHidden,
    })
  }

  async stats(
    slug: string,
    options?: { volumeTimeframe?: CollectionStatsQuery["volume_timeframe"] },
  ): Promise<CollectionStatsResponse> {
    return this.client.get<CollectionStatsResponse>(
      `/api/v2/collections/${pathSegment(slug)}/stats`,
      options && { volume_timeframe: options.volumeTimeframe },
    )
  }

  async traits(slug: string): Promise<GetTraitsResponse> {
    return this.client.get<GetTraitsResponse>(
      `/api/v2/traits/${pathSegment(slug)}`,
    )
  }

  /** Floor price per text trait value with at least one active listing. */
  async traitFloors(slug: string): Promise<TraitFloorsResponse> {
    return this.client.get(`/api/v2/traits/${pathSegment(slug)}/floors`)
  }

  async pfpProfiles(
    slug: string,
    options?: { limit?: number; next?: string },
  ): Promise<CollectionPfpProfilesResponse> {
    return this.client.get(
      `/api/v2/collections/${pathSegment(slug)}/pfp-profiles`,
      { limit: options?.limit, cursor: options?.next },
    )
  }

  /**
   * Collections ranked by verified NFT profile-picture wearer count. `limit`
   * (1-50) is required. `chain` and `chains` combine; omit both to rank
   * across every chain.
   */
  async topPfp(options: {
    limit: number
    chain?: Chain
    chains?: Chain[]
    categories?: string[]
    minFloorPriceUsd?: number
    maxFloorPriceUsd?: number
  }): Promise<TopPfpCollectionsResponse> {
    return this.client.get("/api/v2/pfp/top-collections", {
      limit: options.limit,
      chains: options.chain
        ? [options.chain, ...(options.chains ?? [])]
        : options.chains,
      categories: options.categories,
      min_floor_price_usd: options.minFloorPriceUsd,
      max_floor_price_usd: options.maxFloorPriceUsd,
    })
  }

  async trending(options?: {
    timeframe?: string
    chains?: string[]
    category?: string
    limit?: number
    next?: string
  }): Promise<CollectionPaginatedResponse> {
    return this.client.get("/api/v2/collections/trending", {
      timeframe: options?.timeframe,
      chains: options?.chains,
      category: options?.category,
      limit: options?.limit,
      cursor: options?.next,
    })
  }

  async top(options?: {
    sortBy?: string
    chains?: string[]
    category?: string
    limit?: number
    next?: string
  }): Promise<CollectionPaginatedResponse> {
    return this.client.get("/api/v2/collections/top", {
      sort_by: options?.sortBy,
      chains: options?.chains,
      category: options?.category,
      limit: options?.limit,
      cursor: options?.next,
    })
  }

  async batch(
    request: BatchCollectionsRequest,
  ): Promise<CollectionBatchResponse> {
    return this.client.post("/api/v2/collections/batch", request)
  }

  async offerAggregates(
    slug: string,
    options?: {
      limit?: number
      next?: string
      sortDirection?: "asc" | "desc"
      includeDepth?: CollectionOfferAggregatesQuery["include_depth"]
    },
  ): Promise<CollectionOfferAggregatesPaginatedResponse> {
    return this.client.get(
      `/api/v2/collections/${pathSegment(slug)}/offer_aggregates`,
      {
        limit: options?.limit,
        cursor: options?.next,
        sort_direction: options?.sortDirection,
        include_depth: options?.includeDepth,
      },
    )
  }

  async holders(
    slug: string,
    options?: {
      limit?: number
      next?: string
      sortDirection?: "asc" | "desc"
      ownedBy?: string
    },
  ): Promise<CollectionHoldersPaginatedResponse> {
    return this.client.get(`/api/v2/collections/${pathSegment(slug)}/holders`, {
      limit: options?.limit,
      cursor: options?.next,
      sort_direction: options?.sortDirection,
      owned_by: options?.ownedBy,
    })
  }

  async floorPrices(
    slug: string,
    options?: { timeframe?: string; resolution?: number },
  ): Promise<FloorPriceHistoryResponse> {
    return this.client.get(
      `/api/v2/collections/${pathSegment(slug)}/floor_prices`,
      {
        timeframe: options?.timeframe,
        resolution: options?.resolution,
      },
    )
  }

  async modify(
    slug: string,
    body: ModifyCollectionRequest,
  ): Promise<ModifyCollectionResponse> {
    return this.client.patch(`/api/v2/collections/${pathSegment(slug)}`, body)
  }

  async updateMetadata(
    slug: string,
    body: UpdateCollectionMetadataRequest,
  ): Promise<UpdateCollectionMetadataResponse> {
    return this.client.patch(
      `/api/v2/collections/${pathSegment(slug)}/metadata`,
      body,
    )
  }

  async setVisibility(
    slug: string,
    body: SetCollectionVisibilityRequest,
  ): Promise<SetCollectionVisibilityResponse> {
    return this.client.patch(
      `/api/v2/collections/${pathSegment(slug)}/visibility`,
      body,
    )
  }

  async createImageUpload(
    slug: string,
    imageType: CollectionImageType,
    contentType: string,
  ): Promise<UploadContext> {
    return this.client.post(
      `/api/v2/collections/${pathSegment(slug)}/images/${pathSegment(imageType)}?content_type=${encodeURIComponent(contentType)}`,
    )
  }

  /**
   * The collection page as saved: hero, about and overview, in the shape of
   * the `update-metadata` request body, plus the page's preview URL.
   */
  async pageMetadata(slug: string): Promise<CollectionPageMetadataResponse> {
    return this.client.get(`/api/v2/collections/${pathSegment(slug)}/metadata`)
  }

  /**
   * Request an upload context for an image or MP4 video on the collection
   * page. `placement` is one of hero_desktop, hero_mobile, about_preview,
   * about_section, overview, overview_background or team. Pass the token
   * from the upload in the metadata update as `{ image: { token } }` or
   * `{ video: { token } }`.
   */
  async createPageMediaUpload(
    slug: string,
    placement: string,
    contentType: string,
  ): Promise<UploadContext> {
    return this.client.post(
      `/api/v2/collections/${pathSegment(slug)}/media/${pathSegment(placement)}?content_type=${encodeURIComponent(contentType)}`,
    )
  }

  /**
   * Price secondary sales in the chain's USD stablecoin (USDG on Robinhood
   * Chain) or its native currency. `workflow_id` is null when the collection
   * is already priced that way.
   */
  async setPricingCurrency(
    slug: string,
    useStablecoin: boolean,
  ): Promise<SetCollectionPricingCurrencyResponse> {
    return this.client.post(
      `/api/v2/collections/${pathSegment(slug)}/pricing_currency`,
      { use_stablecoin: useStablecoin },
    )
  }

  /**
   * The effective rarity setting for the trait count and each trait with one,
   * and whether it comes from contract metadata or was set on OpenSea.
   */
  async raritySettings(
    slug: string,
  ): Promise<CollectionRaritySettingsResponse> {
    return this.client.get(
      `/api/v2/collections/${pathSegment(slug)}/rarity_settings`,
    )
  }

  /**
   * Set how one trait (`trait_type`) or the trait count (`trait_count: true`)
   * counts toward rarity. Rankings recompute shortly after.
   */
  async setRaritySetting(
    slug: string,
    body: SetCollectionRaritySettingRequest,
  ): Promise<CollectionRaritySettingsResponse> {
    return this.client.post(
      `/api/v2/collections/${pathSegment(slug)}/rarity_settings`,
      body,
    )
  }

  /**
   * Remove OpenSea's setting for one trait or the trait count, so the
   * contract metadata's setting (or default scoring) applies again.
   */
  async revertRaritySetting(
    slug: string,
    body: RevertCollectionRaritySettingRequest,
  ): Promise<CollectionRaritySettingsResponse> {
    return this.client.post(
      `/api/v2/collections/${pathSegment(slug)}/rarity_settings/revert`,
      body,
    )
  }

  async creatorFeeEnforcement(
    slug: string,
  ): Promise<CreatorFeeEnforcementStatusResponse> {
    return this.client.get(
      `/api/v2/collections/${pathSegment(slug)}/creator_fee_enforcement`,
    )
  }

  /**
   * Build the transactions that turn creator fee enforcement on or off. Send
   * them in order from each one's `from`, the contract's onchain owner. The
   * list is empty when the contract is already in the requested state.
   *
   * `allowEip7702Transfers` and `allowSmartWalletTransfers` also return the
   * Limit Break V5 policy update that lets EIP-7702 wallets, or any smart
   * contract wallet, send the collection's NFTs directly. The API ignores
   * them when `enabled` is false.
   */
  async buildCreatorFeeEnforcementTransactions(
    slug: string,
    enabled: boolean,
    options?: {
      allowEip7702Transfers?: boolean
      allowSmartWalletTransfers?: boolean
    },
  ): Promise<CollectionTransactionsResponse> {
    return this.client.post(
      `/api/v2/collections/${pathSegment(slug)}/creator_fee_enforcement`,
      {
        enabled,
        ...(options?.allowEip7702Transfers !== undefined && {
          allow_eip7702_transfers: options.allowEip7702Transfers,
        }),
        ...(options?.allowSmartWalletTransfers !== undefined && {
          allow_smart_wallet_transfers: options.allowSmartWalletTransfers,
        }),
      },
    )
  }

  /**
   * Sign and send collection transactions in order, one at a time. Refuses
   * the whole list before sending anything when the wallet is not every
   * transaction's `from`, since a transaction from any other address
   * reverts. `onSent` fires after each send, so a caller can report the
   * hashes already onchain when a later send fails.
   */
  async sendTransactions(
    txs: CollectionTransactionResponse[],
    wallet: WalletAdapter,
    callbacks?: {
      onSending?: (tx: { to: string; chain: string; chainId: number }) => void
      onSent?: (result: TransactionResult) => void
    },
  ): Promise<TransactionResult[]> {
    const evmWallet = requireEvmAdapter(wallet, "collection transactions")
    const address = (await evmWallet.getAddress()).toLowerCase()
    const foreign = txs.find(tx => tx.from.toLowerCase() !== address)
    if (foreign) {
      throw new Error(
        `Wallet ${address} is not the contract owner ${foreign.from}. The transaction must be sent from ${foreign.from}, or it reverts.`,
      )
    }
    const results: TransactionResult[] = []
    for (const tx of txs) {
      const result = await sendDropTransaction(evmWallet, tx, callbacks)
      callbacks?.onSent?.(result)
      results.push(result)
    }
    return results
  }

  /** Queue a refresh of the collection's metadata from its contract. */
  async refresh(slug: string): Promise<CollectionRefreshResponse> {
    return this.client.post(`/api/v2/collections/${pathSegment(slug)}/refresh`)
  }
}

/**
 * Send a drop transaction from `wallet`. Drop endpoints return `value` as
 * decimal or hex wei; the wallet gets decimal wei either way.
 */
function sendDropTransaction(
  wallet: EvmWalletAdapter,
  tx: { to: string; data: string; value: string; chain: string },
  callbacks?: {
    onSending?: (tx: { to: string; chain: string; chainId: number }) => void
  },
): Promise<TransactionResult> {
  let value: string
  try {
    value = BigInt(tx.value).toString()
  } catch {
    throw new Error(`Drop transaction has an invalid value: ${tx.value}`)
  }
  const chainId = resolveChainId(tx.chain)
  callbacks?.onSending?.({ to: tx.to, chain: tx.chain, chainId })
  return wallet.sendTransaction({ to: tx.to, data: tx.data, value, chainId })
}

/** Poll interval and timeout for the drop wait helpers, validated. */
function pollTiming(options?: { intervalMs?: number; timeoutMs?: number }): {
  intervalMs: number
  timeoutMs: number
} {
  const intervalMs = options?.intervalMs ?? 5_000
  const timeoutMs = options?.timeoutMs ?? 600_000
  if (!Number.isFinite(intervalMs) || intervalMs <= 0) {
    throw new RangeError(
      `intervalMs must be a positive number, got ${intervalMs}`,
    )
  }
  if (!Number.isFinite(timeoutMs) || timeoutMs < 0) {
    throw new RangeError(
      `timeoutMs must be a non-negative number, got ${timeoutMs}`,
    )
  }
  return { intervalMs, timeoutMs }
}

/** Most filenames one `createItemMediaUpload` request takes. */
const ITEM_MEDIA_UPLOAD_CHUNK_SIZE = 50
/** Most filenames one `saveItemMediaBatch` request takes. */
const ITEM_MEDIA_BATCH_MAX_FILES = 15_000

/**
 * A file for `DropsAPI.uploadItemMedia`. `data` may be a function, called
 * only when that file is uploaded, so a large drop is never held in memory at
 * once.
 */
export interface DropUploadFile {
  /** Name the file is uploaded and saved under, such as `1.png`. */
  filename: string
  data: Blob | (() => Blob | Promise<Blob>)
}

export interface UploadItemMediaResult {
  /** The batch the files were uploaded in and saved from. */
  upload_batch_id: string
  /** Number of items saved. */
  item_count: number
  success: boolean
}

/**
 * Run `task` for indexes 0 to `count - 1`, at most `concurrency` at a time.
 * The first failure stops new tasks from starting and is rethrown once the
 * running ones settle.
 */
async function runWithConcurrency(
  count: number,
  concurrency: number,
  task: (index: number) => Promise<void>,
): Promise<void> {
  let next = 0
  let failure: { error: unknown } | undefined
  const worker = async () => {
    while (!failure && next < count) {
      const index = next++
      try {
        await task(index)
      } catch (error) {
        failure ??= { error }
      }
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(concurrency, count) }, worker),
  )
  if (failure) throw failure.error
}

export class DropsAPI {
  constructor(private client: OpenSeaClient) {}

  async list(options?: {
    type?: string
    chains?: string[]
    limit?: number
    next?: string
  }): Promise<DropPaginatedResponse> {
    return this.client.get("/api/v2/drops", {
      type: options?.type,
      chains: options?.chains,
      limit: options?.limit,
      cursor: options?.next,
    })
  }

  async get(slug: string): Promise<DropDetailedResponse> {
    return this.client.get(`/api/v2/drops/${pathSegment(slug)}`)
  }

  async eligibility(slug: string): Promise<DropEligibilityResponse> {
    return this.client.get(`/api/v2/drops/${pathSegment(slug)}/eligibility`)
  }

  /** Stages replace the complete draft set; include every stage to retain. */
  async saveEdits(
    slug: string,
    request: SaveDropEditsRequest,
  ): Promise<SaveDropResponse> {
    return this.client.post(`/api/v2/drops/${pathSegment(slug)}`, request)
  }

  async createAllowlistUpload(slug: string): Promise<UploadContext> {
    return this.client.post(`/api/v2/drops/${pathSegment(slug)}/allowlist`)
  }

  async validateAllowlist(
    slug: string,
    request: ValidateDropAllowlistRequest,
  ): Promise<ValidateDropAllowlistResponse> {
    return this.client.post(
      `/api/v2/drops/${pathSegment(slug)}/allowlist/validate`,
      request,
    )
  }

  async savePrerevealItem(
    slug: string,
    request: SavePrerevealDropItemRequest,
  ): Promise<PrerevealDropItemResponse> {
    return this.client.post(
      `/api/v2/drops/${pathSegment(slug)}/prereveal-item`,
      request,
    )
  }

  async saveItem(
    slug: string,
    request: SaveSelfMintDropItemRequest,
  ): Promise<SelfMintDropItemResponse> {
    return this.client.post(`/api/v2/drops/${pathSegment(slug)}/items`, request)
  }

  async updateSelfMintItem(
    slug: string,
    tokenId: string,
    request: UpdateSelfMintDropItemRequest,
  ): Promise<SelfMintDropItemResponse> {
    return this.client.put(
      `/api/v2/drops/${pathSegment(slug)}/items/${pathSegment(tokenId)}`,
      request,
    )
  }

  async updateItem(
    slug: string,
    tokenId: string,
    request: UpdateDropItemRequest,
  ): Promise<DropItemResponse> {
    return this.client.patch(
      `/api/v2/drops/${pathSegment(slug)}/items/${pathSegment(tokenId)}`,
      request,
    )
  }

  /** The drop's saved items, including a draft's, one page at a time. */
  async items(
    slug: string,
    options?: { limit?: number; next?: string },
  ): Promise<DropItemsPaginatedResponse> {
    return this.client.get(`/api/v2/drops/${pathSegment(slug)}/items`, {
      limit: options?.limit,
      next: options?.next,
    })
  }

  /**
   * Build a mint transaction. `tokenId` names the token to mint on an
   * ERC-1155 drop, which mints one token per request; omit it for an ERC-721
   * drop, which assigns token IDs onchain. `skipBalanceCheck` builds the
   * transaction even when the minter cannot pay for it yet.
   */
  async mint(
    slug: string,
    options: {
      minter: string
      quantity?: number
      tokenId?: string
      skipBalanceCheck?: DropMintRequest["skip_balance_check"]
      expectedStageUuid?: DropMintRequest["expected_stage_uuid"]
      maxMintPrice?: DropMintRequest["max_mint_price"]
    },
  ): Promise<DropMintResponse> {
    return this.client.post(`/api/v2/drops/${pathSegment(slug)}/mint`, {
      minter: options.minter,
      quantity: options.quantity ?? 1,
      ...(options.tokenId !== undefined && { token_id: options.tokenId }),
      ...(options.skipBalanceCheck !== undefined && {
        skip_balance_check: options.skipBalanceCheck,
      }),
      ...(options.expectedStageUuid !== undefined && {
        expected_stage_uuid: options.expectedStageUuid,
      }),
      ...(options.maxMintPrice !== undefined && {
        max_mint_price: options.maxMintPrice,
      }),
    })
  }

  /**
   * Build ordered transactions for paying on one chain and minting on
   * another. Submit them in order, then poll `transactions.receipt` with the
   * returned `receipt_request` until the status is terminal.
   */
  async crossChainMint(
    slug: string,
    request: CrossChainDropMintRequest,
  ): Promise<CrossChainDropMintResponse> {
    return this.client.post(
      `/api/v2/drops/${pathSegment(slug)}/cross_chain_mint`,
      request,
    )
  }

  async deploy(request: DropDeployRequest): Promise<DropDeployResponse> {
    return this.client.post("/api/v2/drops/deploy", request)
  }

  async deployReceipt(
    chain: Chain,
    txHash: string,
  ): Promise<DropDeployReceiptResponse> {
    return this.client.get(
      `/api/v2/drops/deploy/${pathSegment(chain)}/${pathSegment(txHash)}/receipt`,
    )
  }

  /**
   * Sign and send a deploy transaction built by `deploy`. `sender` is the
   * `sender` the deploy was requested for; a wallet with any other address is
   * refused, since the API built the deploy for that address. The deploy
   * response carries `value` as hex wei, and it is passed to the wallet as
   * decimal wei like every other drop transaction.
   */
  async sendDeployTransaction(
    tx: DropDeployResponse,
    sender: string,
    wallet: WalletAdapter,
    callbacks?: {
      onSending?: (tx: { to: string; chain: string; chainId: number }) => void
    },
  ): Promise<TransactionResult> {
    const evmWallet = requireEvmAdapter(wallet, "drop deploy")
    const address = await evmWallet.getAddress()
    if (address.toLowerCase() !== sender.toLowerCase()) {
      throw new Error(
        `Wallet ${address} is not the deploy sender ${sender}. The deploy was built for ${sender}; send it from that wallet, or request a new deploy with the wallet's address as sender.`,
      )
    }
    const { to } = tx
    if (to === null) {
      throw new Error(
        "This deploy is a contract-creation transaction with no `to` address, which the wallet adapters cannot send yet. Run without --send and broadcast it with no `to` from your own wallet, or deploy with token_type erc721_clone.",
      )
    }
    return sendDropTransaction(evmWallet, { ...tx, to }, callbacks)
  }

  /**
   * Sign and send a mint transaction built by `mint`. Any EVM wallet can send
   * it: the request's `minter` receives the tokens, whoever pays.
   */
  async sendMintTransaction(
    tx: DropMintResponse,
    wallet: WalletAdapter,
    callbacks?: {
      onSending?: (tx: { to: string; chain: string; chainId: number }) => void
    },
  ): Promise<TransactionResult> {
    const evmWallet = requireEvmAdapter(wallet, "drop mint")
    return sendDropTransaction(evmWallet, tx, callbacks)
  }

  /**
   * Poll a deploy receipt until it reports a collection slug or a `failed`
   * status, and return that receipt. A `success` receipt without a slug keeps
   * polling, since the collection can materialize after the contract lands.
   * Throws when `timeoutMs` passes first.
   */
  async waitForDeployReceipt(
    chain: Chain,
    txHash: string,
    options?: {
      intervalMs?: number
      timeoutMs?: number
      onProgress?: (receipt: DropDeployReceiptResponse) => void
    },
  ): Promise<DropDeployReceiptResponse> {
    const { intervalMs, timeoutMs } = pollTiming(options)
    const deadline = Date.now() + timeoutMs
    for (;;) {
      const receipt = await this.deployReceipt(chain, txHash)
      options?.onProgress?.(receipt)
      if (receipt.status === "failed" || receipt.collection_slug) {
        return receipt
      }
      const remainingMs = deadline - Date.now()
      if (remainingMs <= 0) {
        const detail = receipt.contract_address
          ? `the contract is at ${receipt.contract_address} but its collection slug has not appeared yet`
          : `its status is still ${receipt.status}`
        throw new Error(
          `Timed out after ${timeoutMs}ms waiting for deploy ${txHash}; ${detail}`,
        )
      }
      await new Promise(resolve =>
        setTimeout(resolve, Math.min(intervalMs, remainingMs)),
      )
    }
  }

  /**
   * Build the transaction that publishes the drop's saved draft onchain. Send
   * it from `from`, the contract's onchain owner, with `sendTransaction`.
   */
  async buildPublishTransaction(
    slug: string,
  ): Promise<DropTransactionResponse> {
    return this.client.post(`/api/v2/drops/${pathSegment(slug)}/publish`)
  }

  async buildUnpublishTransaction(
    slug: string,
  ): Promise<DropTransactionResponse> {
    return this.client.post(`/api/v2/drops/${pathSegment(slug)}/unpublish`)
  }

  /**
   * Sign and send a publish or unpublish transaction. Refuses a wallet whose
   * address is not the transaction's `from`: the API sets `from` to the
   * contract's onchain owner, and a transaction from any other address
   * reverts.
   */
  async sendTransaction(
    tx: DropTransactionResponse,
    wallet: WalletAdapter,
    callbacks?: {
      onSending?: (tx: { to: string; chain: string; chainId: number }) => void
    },
  ): Promise<TransactionResult> {
    const evmWallet = requireEvmAdapter(wallet, "drop transactions")
    const address = await evmWallet.getAddress()
    if (address.toLowerCase() !== tx.from.toLowerCase()) {
      throw new Error(
        `Wallet ${address} is not the contract owner ${tx.from}. The transaction must be sent from ${tx.from}, or it reverts.`,
      )
    }
    return sendDropTransaction(evmWallet, tx, callbacks)
  }

  /** Start uploading the drop's item media and metadata to IPFS. */
  async uploadMetadataToIpfs(
    slug: string,
  ): Promise<DropMetadataUploadResponse> {
    return this.client.post(`/api/v2/drops/${pathSegment(slug)}/metadata/ipfs`)
  }

  async getMetadataIpfsProgress(
    slug: string,
    workflowExecutionId: string,
  ): Promise<DropMetadataUploadProgressResponse> {
    return this.client.get(
      `/api/v2/drops/${pathSegment(slug)}/metadata/ipfs/${pathSegment(workflowExecutionId)}`,
    )
  }

  /**
   * Poll an IPFS metadata upload until its status is no longer `running`, and
   * return that final progress. Throws when `timeoutMs` passes first.
   */
  async waitForMetadataIpfs(
    slug: string,
    workflowExecutionId: string,
    options?: {
      intervalMs?: number
      timeoutMs?: number
      onProgress?: (progress: DropMetadataUploadProgressResponse) => void
    },
  ): Promise<DropMetadataUploadProgressResponse> {
    const { intervalMs, timeoutMs } = pollTiming(options)
    const deadline = Date.now() + timeoutMs
    for (;;) {
      const progress = await this.getMetadataIpfsProgress(
        slug,
        workflowExecutionId,
      )
      options?.onProgress?.(progress)
      if (progress.status !== "running") return progress
      const remainingMs = deadline - Date.now()
      if (remainingMs <= 0) {
        throw new Error(
          `Timed out after ${timeoutMs}ms waiting for IPFS upload ${workflowExecutionId}; it is still running`,
        )
      }
      await new Promise(resolve =>
        setTimeout(resolve, Math.min(intervalMs, remainingMs)),
      )
    }
  }

  /**
   * Request an upload context for the drop's metadata manifest CSV. Upload
   * the file with `uploadToContext`; the token is not passed to a later call.
   */
  async createManifestUpload(slug: string): Promise<UploadContext> {
    return this.client.post(`/api/v2/drops/${pathSegment(slug)}/items/manifest`)
  }

  /**
   * Request upload contexts for up to 50 item media files, one per filename
   * in the same order. To save the items in bulk, pass the same
   * `upload_batch_id` on every request for one set of files, then save them
   * with `saveItemMediaBatch`. `uploadItemMedia` does all of this.
   */
  async createItemMediaUpload(
    slug: string,
    request: UploadDropItemMediaRequest,
  ): Promise<UploadContext[]> {
    return this.client.post(
      `/api/v2/drops/${pathSegment(slug)}/items/media`,
      request,
    )
  }

  /**
   * Save the drop's items from files uploaded with one `upload_batch_id`,
   * naming them by filename (up to 15,000). Each save replaces the drop's
   * items. A manifest uploaded with `createManifestUpload` supplies token ids
   * and metadata; without one, items are numbered 1 to n in the order of
   * `filenames`.
   */
  async saveItemMediaBatch(
    slug: string,
    request: SaveDropItemMediaBatchRequest,
  ): Promise<SaveDropItemMediaResponse> {
    return this.client.post(
      `/api/v2/drops/${pathSegment(slug)}/items/media/save-batch`,
      request,
    )
  }

  /**
   * Upload a set of item media files and save them as the drop's items, in
   * one upload batch. It uses `uploadBatchId`, or a new UUID, on every upload
   * request, requests upload contexts 50 files at a time and uploads each
   * chunk before requesting the next (the contexts are short-lived), then
   * saves every file by filename with `saveItemMediaBatch`. With `manifest`,
   * the manifest CSV is uploaded first so the save reads it; without one,
   * items are numbered 1 to n in the order of `files`.
   *
   * Filenames must be unique, and the API's filename rules apply (see
   * `UploadDropItemMediaRequest`). The save replaces the drop's items.
   */
  async uploadItemMedia(
    slug: string,
    files: DropUploadFile[],
    options?: {
      uploadBatchId?: string
      manifest?: DropUploadFile
      /** Storage uploads to run at once. Defaults to 4. */
      concurrency?: number
      onProgress?: (progress: { uploaded: number; total: number }) => void
      signal?: AbortSignal
    },
  ): Promise<UploadItemMediaResult> {
    const concurrency = options?.concurrency ?? 4
    if (!Number.isInteger(concurrency) || concurrency < 1) {
      throw new RangeError(
        `concurrency must be a positive integer, got ${concurrency}`,
      )
    }
    if (files.length === 0) {
      throw new Error("No item media files to upload")
    }
    if (files.length > ITEM_MEDIA_BATCH_MAX_FILES) {
      throw new Error(
        `A batch save takes at most ${ITEM_MEDIA_BATCH_MAX_FILES} files, got ${files.length}`,
      )
    }
    const filenames = files.map(file => file.filename)
    const seen = new Set<string>()
    const duplicates = new Set<string>()
    for (const name of filenames) {
      if (seen.has(name)) duplicates.add(name)
      seen.add(name)
    }
    if (duplicates.size > 0) {
      throw new Error(
        `Filenames must be unique; listed more than once: ${[...duplicates].join(", ")}`,
      )
    }

    const uploadBatchId = options?.uploadBatchId ?? randomUUID()
    const signal = options?.signal
    const readData = async (file: DropUploadFile) =>
      typeof file.data === "function" ? await file.data() : file.data

    if (options?.manifest) {
      const context = await this.createManifestUpload(slug)
      await uploadToContext(context, await readData(options.manifest), {
        filename: options.manifest.filename,
        signal,
      })
    }

    let uploaded = 0
    for (
      let start = 0;
      start < files.length;
      start += ITEM_MEDIA_UPLOAD_CHUNK_SIZE
    ) {
      signal?.throwIfAborted()
      const chunk = files.slice(start, start + ITEM_MEDIA_UPLOAD_CHUNK_SIZE)
      const contexts = await this.createItemMediaUpload(slug, {
        filenames: chunk.map(file => file.filename),
        upload_batch_id: uploadBatchId,
      })
      if (!Array.isArray(contexts) || contexts.length !== chunk.length) {
        throw new Error(
          `Expected ${chunk.length} upload contexts, got ${Array.isArray(contexts) ? contexts.length : typeof contexts}`,
        )
      }
      await runWithConcurrency(chunk.length, concurrency, async index => {
        const file = chunk[index] as DropUploadFile
        try {
          await uploadToContext(
            contexts[index] as UploadContext,
            await readData(file),
            { filename: file.filename, signal },
          )
        } catch (error) {
          throw new Error(
            `Uploading ${file.filename} failed: ${(error as Error).message}`,
            { cause: error },
          )
        }
        uploaded++
        options?.onProgress?.({ uploaded, total: files.length })
      })
    }

    signal?.throwIfAborted()
    const saved = await this.saveItemMediaBatch(slug, {
      upload_batch_id: uploadBatchId,
      filenames,
    })
    return {
      upload_batch_id: uploadBatchId,
      item_count: filenames.length,
      success: saved.success,
    }
  }
}

/** Normalized-attribute filters shared by the collection group endpoints. */
export interface NftGroupFacetFilters {
  franchise?: string[]
  grader?: string[]
  grade?: string[]
  subject?: string[]
  year?: string[]
  set?: string[]
  language?: string[]
  edition?: string[]
  productType?: string[]
}

function groupFacetFilterParams(
  filters?: NftGroupFacetFilters,
): Record<string, string[] | undefined> {
  return {
    franchise: filters?.franchise,
    grader: filters?.grader,
    grade: filters?.grade,
    subject: filters?.subject,
    year: filters?.year,
    set: filters?.set,
    language: filters?.language,
    edition: filters?.edition,
    product_type: filters?.productType,
  }
}

class NFTsAPI {
  constructor(private client: OpenSeaClient) {}

  async getPackPulls(
    options: PackPullsOptions = {},
  ): Promise<PackPullsResponse> {
    return this.client.get("/api/v2/packs/pulls", {
      window: options.window,
      pack_id: options.packId,
      category: options.category,
      limit: options.limit,
      cursor: options.cursor,
    })
  }

  async get(
    chain: Chain,
    address: string,
    identifier: string,
  ): Promise<NftResponse> {
    return this.client.get(
      `/api/v2/chain/${pathSegment(chain)}/contract/${pathSegment(address)}/nfts/${pathSegment(identifier)}`,
    )
  }

  async listByCollection(
    slug: string,
    options?: {
      limit?: number
      next?: string
      traits?: TraitFilter[]
      hasAgentBinding?: boolean
      isListed?: CollectionNftQuery["is_listed"]
      priceMin?: CollectionNftQuery["price_min"]
      priceMax?: CollectionNftQuery["price_max"]
      rarityMin?: CollectionNftQuery["rarity_min"]
      rarityMax?: CollectionNftQuery["rarity_max"]
      sortBy?: CollectionNftQuery["sort_by"]
      sortDirection?: CollectionNftQuery["sort_direction"]
      numericTraits?: CollectionNftQuery["numeric_traits"]
    },
  ): Promise<NftListResponse> {
    return this.client.get(`/api/v2/collection/${pathSegment(slug)}/nfts`, {
      limit: options?.limit,
      next: options?.next,
      traits: encodeTraits(options?.traits),
      has_agent_binding: options?.hasAgentBinding,
      is_listed: options?.isListed,
      price_min: options?.priceMin,
      price_max: options?.priceMax,
      rarity_min: options?.rarityMin,
      rarity_max: options?.rarityMax,
      sort_by: options?.sortBy,
      sort_direction: options?.sortDirection,
      numeric_traits: options?.numericTraits,
    })
  }

  async listByContract(
    chain: Chain,
    address: string,
    options?: { limit?: number; next?: string },
  ): Promise<NftListResponse> {
    return this.client.get(
      `/api/v2/chain/${pathSegment(chain)}/contract/${pathSegment(address)}/nfts`,
      {
        limit: options?.limit,
        next: options?.next,
      },
    )
  }

  /**
   * List an account's NFTs. `includeAutoHidden` also returns NFTs hidden
   * automatically because a third party minted or sent them to the account.
   * NFTs the holder hid themselves stay out of the response, and NFTs removed
   * for policy violations are not returned either.
   */
  async listByAccount(
    chain: Chain,
    address: string,
    options?: {
      limit?: number
      next?: string
      includeAutoHidden?: boolean
      collection?: string
    },
  ): Promise<AccountNftListResponse> {
    return this.client.get(
      `/api/v2/chain/${pathSegment(chain)}/account/${pathSegment(address)}/nfts`,
      {
        limit: options?.limit,
        next: options?.next,
        collection: options?.collection,
        // Param keys go out verbatim, so spell the wire name here.
        include_auto_hidden: options?.includeAutoHidden,
      },
    )
  }

  /**
   * Search NFTs across every collection in a group, such as `trading_cards`,
   * by normalized attributes. Facet filters are sent as repeated parameters
   * and match any of their values; separate filters are AND-combined.
   */
  async listByGroup(
    group: string,
    options?: NftGroupFacetFilters & {
      includeCatalog?: GroupNftQuery["include_catalog"]
      collectionSlugs?: string[]
      query?: string
      isListed?: boolean
      minEstimatedValueUsd?: number
      maxEstimatedValueUsd?: number
      sortBy?: string
      sortDirection?: "asc" | "desc"
      limit?: number
      next?: string
    },
  ): Promise<StandardizedNftListResponse> {
    return this.client.get(`/api/v2/nfts/group/${pathSegment(group)}`, {
      include_catalog: options?.includeCatalog,
      collection_slugs: options?.collectionSlugs,
      query: options?.query,
      is_listed: options?.isListed,
      min_estimated_value_usd: options?.minEstimatedValueUsd,
      max_estimated_value_usd: options?.maxEstimatedValueUsd,
      sort_by: options?.sortBy,
      sort_direction: options?.sortDirection,
      limit: options?.limit,
      next: options?.next,
      ...groupFacetFilterParams(options),
    })
  }

  /**
   * Get each normalized attribute's values in a collection group with the
   * number of matching NFTs. Each facet is narrowed by the other types'
   * filters, so it keeps listing all of its own values.
   */
  async groupFacets(
    group: string,
    options?: NftGroupFacetFilters & {
      facetTypes?: string[]
      collectionSlugs?: string[]
    },
  ): Promise<StandardizedNftFacetsResponse> {
    return this.client.get(`/api/v2/nfts/group/${pathSegment(group)}/facets`, {
      facet_types: options?.facetTypes,
      collection_slugs: options?.collectionSlugs,
      ...groupFacetFilterParams(options),
    })
  }

  async refresh(
    chain: Chain,
    address: string,
    identifier: string,
    options?: { ignoreCachedItemUrls?: boolean },
  ): Promise<NftRefreshResponse> {
    const params: Record<string, unknown> = {}
    if (options?.ignoreCachedItemUrls !== undefined) {
      params.ignoreCachedItemUrls = options.ignoreCachedItemUrls
    }
    return this.client.post(
      `/api/v2/chain/${pathSegment(chain)}/contract/${pathSegment(address)}/nfts/${pathSegment(identifier)}/refresh`,
      undefined,
      params,
    )
  }

  async getContract(chain: Chain, address: string): Promise<ContractResponse> {
    return this.client.get(
      `/api/v2/chain/${pathSegment(chain)}/contract/${pathSegment(address)}`,
    )
  }

  async validateMetadata(
    chain: Chain,
    address: string,
    identifier: string,
    options?: { ignoreCachedItemUrls?: boolean },
  ): Promise<ValidateMetadataResponse> {
    const params: Record<string, unknown> = {}
    if (options?.ignoreCachedItemUrls) {
      params.ignoreCachedItemUrls = true
    }
    return this.client.post(
      `/api/v2/chain/${pathSegment(chain)}/contract/${pathSegment(address)}/nfts/${pathSegment(identifier)}/validate-metadata`,
      undefined,
      params,
    )
  }

  async getCollection(
    chain: Chain,
    address: string,
    identifier: string,
  ): Promise<CollectionDetailedResponse> {
    return this.client.get(
      `/api/v2/chain/${pathSegment(chain)}/contract/${pathSegment(address)}/nfts/${pathSegment(identifier)}/collection`,
    )
  }

  async getMetadata(
    chain: Chain,
    address: string,
    tokenId: string,
  ): Promise<AssetMetadataResponse> {
    return this.client.get(
      `/api/v2/metadata/${pathSegment(chain)}/${pathSegment(address)}/${pathSegment(tokenId)}`,
    )
  }

  async batch(request: BatchNftsRequest): Promise<NftBatchResponse> {
    return this.client.post("/api/v2/nfts/batch", request)
  }

  async owners(
    chain: Chain,
    address: string,
    identifier: string,
    options?: { limit?: number; next?: string },
  ): Promise<OwnersPaginatedResponse> {
    return this.client.get(
      `/api/v2/chain/${pathSegment(chain)}/contract/${pathSegment(address)}/nfts/${pathSegment(identifier)}/owners`,
      { limit: options?.limit, next: options?.next },
    )
  }

  async analytics(
    chain: Chain,
    address: string,
    identifier: string,
  ): Promise<NftAnalyticsResponse> {
    return this.client.get(
      `/api/v2/chain/${pathSegment(chain)}/contract/${pathSegment(address)}/nfts/${pathSegment(identifier)}/analytics`,
    )
  }
}

class ListingsAPI {
  constructor(private client: OpenSeaClient) {}

  async all(
    collectionSlug: string,
    options?: {
      limit?: number
      next?: string
      maker?: string
      includePrivateListings?: boolean
    },
  ): Promise<ListingsResponse> {
    return this.client.get(
      `/api/v2/listings/collection/${pathSegment(collectionSlug)}/all`,
      {
        limit: options?.limit,
        next: options?.next,
        maker: options?.maker,
        include_private_listings: options?.includePrivateListings,
      },
    )
  }

  async best(
    collectionSlug: string,
    options?: {
      limit?: number
      next?: string
      traits?: TraitFilter[]
      includePrivateListings?: boolean
    },
  ): Promise<ListingsResponse> {
    return this.client.get(
      `/api/v2/listings/collection/${pathSegment(collectionSlug)}/best`,
      {
        limit: options?.limit,
        next: options?.next,
        traits: encodeTraits(options?.traits),
        include_private_listings: options?.includePrivateListings,
      },
    )
  }

  async bestForNFT(
    collectionSlug: string,
    tokenId: string,
    options?: { includePrivateListings?: boolean; contractAddress?: string },
  ): Promise<Listing> {
    return this.client.get(
      `/api/v2/listings/collection/${pathSegment(collectionSlug)}/nfts/${pathSegment(tokenId)}/best`,
      {
        include_private_listings: options?.includePrivateListings,
        contract_address: options?.contractAddress,
      },
    )
  }

  async sweep(
    request: SweepCollectionRequest,
  ): Promise<SweepCollectionResponse> {
    return this.client.post("/api/v2/listings/sweep", request)
  }

  async crossChainFulfillmentData(options: {
    listings: Array<{
      hash: string
      chain: string
      protocolAddress: string
    }>
    fulfillerAddress: string
    paymentChain: string
    paymentTokenAddress: string
    recipient?: CrossChainFulfillmentRequest["recipient"]
  }): Promise<CrossChainFulfillmentResponse> {
    const body: CrossChainFulfillmentRequest = {
      listings: options.listings.map(l => ({
        hash: l.hash,
        chain: l.chain,
        protocol_address: l.protocolAddress,
      })),
      fulfiller: { address: options.fulfillerAddress },
      payment: {
        chain: options.paymentChain,
        token_address: options.paymentTokenAddress,
      },
    }
    if (options.recipient !== undefined) {
      body.recipient = options.recipient
    }
    return this.client.post(
      "/api/v2/listings/cross_chain_fulfillment_data",
      body,
    )
  }

  async actions(
    request: CreateListingActionsRequest,
  ): Promise<CreateListingActionsResponse> {
    return this.client.post("/api/v2/listings/actions", request)
  }

  async fulfillmentActions(
    request: CreateListingFulfillmentActionsRequest,
  ): Promise<CreateListingFulfillmentActionsResponse> {
    return this.client.post("/api/v2/listings/fulfillment/actions", request)
  }

  async post(
    chain: string,
    protocol: string,
    request: SignedOrderRequest,
  ): Promise<Listing> {
    return this.client.post(
      `/api/v2/orders/${pathSegment(chain)}/${pathSegment(protocol)}/listings`,
      request,
    )
  }

  async fulfillmentData(
    request: ListingFulfillmentDataRequest,
  ): Promise<FulfillListingResponse> {
    return this.client.post("/api/v2/listings/fulfillment_data", request)
  }
}

class OffersAPI {
  constructor(private client: OpenSeaClient) {}

  async all(
    collectionSlug: string,
    options?: { limit?: number; next?: string; maker?: string },
  ): Promise<OffersResponse> {
    return this.client.get(
      `/api/v2/offers/collection/${pathSegment(collectionSlug)}/all`,
      {
        limit: options?.limit,
        next: options?.next,
        maker: options?.maker,
      },
    )
  }

  async collection(
    collectionSlug: string,
    options?: { limit?: number; next?: string },
  ): Promise<OffersResponse> {
    return this.client.get(
      `/api/v2/offers/collection/${pathSegment(collectionSlug)}`,
      {
        limit: options?.limit,
        next: options?.next,
      },
    )
  }

  async byNFT(
    collectionSlug: string,
    tokenId: string,
    options?: { limit?: number; next?: string; contractAddress?: string },
  ): Promise<OffersResponse> {
    return this.client.get(
      `/api/v2/offers/collection/${pathSegment(collectionSlug)}/nfts/${pathSegment(tokenId)}`,
      {
        limit: options?.limit,
        next: options?.next,
        contract_address: options?.contractAddress,
      },
    )
  }

  async bestForNFT(
    collectionSlug: string,
    tokenId: string,
    options?: { contractAddress?: string },
  ): Promise<Offer> {
    return this.client.get(
      `/api/v2/offers/collection/${pathSegment(collectionSlug)}/nfts/${pathSegment(tokenId)}/best`,
      { contract_address: options?.contractAddress },
    )
  }

  async traits(
    collectionSlug: string,
    options: {
      type?: string
      value?: string
      mode?: "STRING" | "NUMERIC" | "MULTI"
      floatValue?: number
      intValue?: number
      minValue?: number
      maxValue?: number
      traits?: TraitFilter[]
      limit?: number
      next?: string
    },
  ): Promise<OffersResponse> {
    return this.client.get(
      `/api/v2/offers/collection/${pathSegment(collectionSlug)}/traits`,
      {
        type: options.type,
        value: options.value,
        mode: options.mode,
        float_value: options.floatValue,
        int_value: options.intValue,
        min_value: options.minValue,
        max_value: options.maxValue,
        traits: encodeTraits(options.traits),
        limit: options.limit,
        next: options.next,
      },
    )
  }

  async actions(
    request: CreateOfferActionsRequest,
  ): Promise<CreateOfferActionsResponse> {
    return this.client.post("/api/v2/offers/actions", request)
  }

  async fulfillmentActions(
    request: CreateOfferFulfillmentActionsRequest,
  ): Promise<CreateOfferFulfillmentActionsResponse> {
    return this.client.post("/api/v2/offers/fulfillment/actions", request)
  }

  async post(
    chain: string,
    protocol: string,
    request: SignedOrderRequest,
  ): Promise<Offer> {
    return this.client.post(
      `/api/v2/orders/${pathSegment(chain)}/${pathSegment(protocol)}/offers`,
      request,
    )
  }

  async build(request: BuildOfferRequest): Promise<BuildOfferResponse> {
    return this.client.post("/api/v2/offers/build", request)
  }

  async postCriteria(request: CriteriaOfferRequest): Promise<Offer> {
    return this.client.post("/api/v2/offers", request)
  }

  async fulfillmentData(
    request: OfferFulfillmentDataRequest,
  ): Promise<FulfillListingResponse> {
    return this.client.post("/api/v2/offers/fulfillment_data", request)
  }
}

class OrdersAPI {
  constructor(private client: OpenSeaClient) {}

  async get(
    chain: string,
    protocolAddress: string,
    orderHash: string,
  ): Promise<GetOrderResponse> {
    return this.client.get(
      `/api/v2/orders/chain/${pathSegment(chain)}/protocol/${pathSegment(protocolAddress)}/${pathSegment(orderHash)}`,
    )
  }

  /**
   * How long an order of the given type may last, in seconds, and the
   * standard duration presets. These are the Seaport (EVM) rules.
   */
  async durationLimits(
    orderType: OrderDurationLimitsOrderType,
  ): Promise<OrderDurationLimitsResponse> {
    return this.client.get("/api/v2/orders/duration_limits", {
      order_type: orderType,
    })
  }

  /** Cancel a SignedZone order offchain, optionally supplying an offerer signature. */
  async cancel(
    chain: string,
    protocolAddress: string,
    orderHash: string,
    request?: CancelRequest,
  ): Promise<CancelResponse> {
    return this.client.post(
      `/api/v2/orders/chain/${pathSegment(chain)}/protocol/${pathSegment(protocolAddress)}/${pathSegment(orderHash)}/cancel`,
      request,
    )
  }

  async cancelActions(
    chain: string,
    protocolAddress: string,
    orderIdentifier: string,
    request: CreateCancelOrderActionsRequest,
  ): Promise<CreateCancelOrderActionsResponse> {
    return this.client.post(
      `/api/v2/orders/chain/${pathSegment(chain)}/protocol/${pathSegment(protocolAddress)}/${pathSegment(orderIdentifier)}/cancel/actions`,
      request,
    )
  }
}

class EventsAPI {
  constructor(private client: OpenSeaClient) {}

  async list(options?: {
    eventType?: EventType | EventType[]
    after?: number
    before?: number
    limit?: number
    next?: string
  }): Promise<AssetEventsResponse> {
    return this.client.get("/api/v2/events", {
      event_type: options?.eventType,
      after: options?.after,
      before: options?.before,
      limit: options?.limit,
      next: options?.next,
    })
  }

  async byAccount(
    address: string,
    options?: {
      eventType?: EventType | EventType[]
      collection?: string
      after?: number
      before?: number
      limit?: number
      next?: string
      chain?: Chain
    },
  ): Promise<AssetEventsResponse> {
    return this.client.get(`/api/v2/events/accounts/${pathSegment(address)}`, {
      event_type: options?.eventType,
      collection: options?.collection,
      after: options?.after,
      before: options?.before,
      limit: options?.limit,
      next: options?.next,
      chain: options?.chain,
    })
  }

  async byCollection(
    collectionSlug: string,
    options?: {
      eventType?: EventType | EventType[]
      after?: number
      before?: number
      limit?: number
      next?: string
      traits?: TraitFilter[]
    },
  ): Promise<AssetEventsResponse> {
    return this.client.get(
      `/api/v2/events/collection/${pathSegment(collectionSlug)}`,
      {
        event_type: options?.eventType,
        after: options?.after,
        before: options?.before,
        limit: options?.limit,
        next: options?.next,
        traits: encodeTraits(options?.traits),
      },
    )
  }

  async byNFT(
    chain: Chain,
    address: string,
    identifier: string,
    options?: {
      eventType?: EventType | EventType[]
      after?: number
      before?: number
      limit?: number
      next?: string
    },
  ): Promise<AssetEventsResponse> {
    return this.client.get(
      `/api/v2/events/chain/${pathSegment(chain)}/contract/${pathSegment(address)}/nfts/${pathSegment(identifier)}`,
      {
        event_type: options?.eventType,
        after: options?.after,
        before: options?.before,
        limit: options?.limit,
        next: options?.next,
      },
    )
  }
}

class AccountsAPI {
  constructor(private client: OpenSeaClient) {}

  /** Requires write:wallets. The nonce and statement must be signed verbatim. */
  async walletLinkNonce(): Promise<WalletLinkNonceResponse> {
    return this.client.post("/api/v2/accounts/wallets/siwx/nonce")
  }

  /** Requires write:wallets. Send the signed SIWX request in its wire format. */
  async linkWallet(body: WalletLinkRequest): Promise<WalletLinkResponse> {
    return this.client.post("/api/v2/accounts/wallets/siwx", body)
  }

  /** Requires write:wallets. */
  async unlinkWallet(wallet: string): Promise<WalletUnlinkResponse> {
    return this.client.delete(`/api/v2/accounts/wallets/${pathSegment(wallet)}`)
  }

  async get(address: string, options?: AccountQuery): Promise<AccountResponse> {
    return this.client.get(`/api/v2/accounts/${pathSegment(address)}`, options)
  }

  /** Requires the read:social scope. */
  async relationship(
    addressOrUsername: string,
  ): Promise<ProfileRelationshipResponse> {
    return this.client.get(
      `/api/v2/accounts/${pathSegment(addressOrUsername)}/relationship`,
    )
  }

  /** Requires the read:social scope. */
  async followers(
    addressOrUsername: string,
    query?: SocialProfileQuery,
  ): Promise<SocialProfilePageResponse> {
    return this.client.get(
      `/api/v2/accounts/${pathSegment(addressOrUsername)}/followers`,
      query,
    )
  }

  /** Requires the read:social scope. */
  async following(
    addressOrUsername: string,
    query?: SocialProfileQuery,
  ): Promise<SocialProfilePageResponse> {
    return this.client.get(
      `/api/v2/accounts/${pathSegment(addressOrUsername)}/following`,
      query,
    )
  }

  /** Requires the write:social scope. */
  async follow(
    addressOrUsername: string,
  ): Promise<ProfileSocialMutationResponse> {
    return this.client.post(
      `/api/v2/accounts/${pathSegment(addressOrUsername)}/follow`,
    )
  }

  /** Requires the write:social scope. */
  async unfollow(
    addressOrUsername: string,
  ): Promise<ProfileSocialMutationResponse> {
    return this.client.delete(
      `/api/v2/accounts/${pathSegment(addressOrUsername)}/follow`,
    )
  }

  /** Requires the write:social scope. */
  async watch(
    addressOrUsername: string,
  ): Promise<ProfileSocialMutationResponse> {
    return this.client.post(
      `/api/v2/accounts/${pathSegment(addressOrUsername)}/watch`,
    )
  }

  /** Requires the write:social scope. */
  async unwatch(
    addressOrUsername: string,
  ): Promise<ProfileSocialMutationResponse> {
    return this.client.delete(
      `/api/v2/accounts/${pathSegment(addressOrUsername)}/watch`,
    )
  }

  async makePrivate(wallet: string): Promise<WalletVisibilityResponse> {
    return this.client.put(
      `/api/v2/accounts/wallets/${pathSegment(wallet)}/private`,
    )
  }

  async makePublic(wallet: string): Promise<WalletVisibilityResponse> {
    return this.client.delete(
      `/api/v2/accounts/wallets/${pathSegment(wallet)}/private`,
    )
  }

  async agentRelationships(
    addressOrUsername: string,
  ): Promise<AgentProfileRelationshipsResponse> {
    return this.client.get(
      `/api/v2/accounts/${pathSegment(addressOrUsername)}/agent-relationships`,
    )
  }

  async tokens(
    address: string,
    options?: {
      chains?: string[]
      limit?: number
      sortBy?: TokenBalanceSortBy
      sortDirection?: "asc" | "desc"
      disableSpamFiltering?: boolean
      next?: string
    },
  ): Promise<TokenBalancePaginatedResponse> {
    return this.client.get(`/api/v2/account/${pathSegment(address)}/tokens`, {
      chains: options?.chains,
      limit: options?.limit,
      sort_by: options?.sortBy,
      sort_direction: options?.sortDirection,
      disable_spam_filtering: options?.disableSpamFiltering,
      cursor: options?.next,
    })
  }

  async resolve(identifier: string): Promise<AccountResolveResponse> {
    return this.client.get(
      `/api/v2/accounts/resolve/${pathSegment(identifier)}`,
    )
  }

  async portfolio(
    address: string,
    options?: {
      timeframe?: "HOUR" | "DAY" | "WEEK" | "MONTH"
      chains?: Chain[]
    },
  ): Promise<PortfolioStatsResponse> {
    return this.client.get(
      `/api/v2/account/${pathSegment(address)}/portfolio`,
      {
        timeframe: options?.timeframe,
        chains: options?.chains,
      },
    )
  }

  async portfolioHistory(
    address: string,
    options?: { timeframe?: "HOUR" | "DAY" | "WEEK" | "MONTH" },
  ): Promise<PortfolioHistoryResponse> {
    return this.client.get(
      `/api/v2/account/${pathSegment(address)}/portfolio/history`,
      {
        timeframe: options?.timeframe,
      },
    )
  }

  async pnl(address: string): Promise<WalletPnlResponse> {
    return this.client.get(`/api/v2/account/${pathSegment(address)}/pnl`)
  }

  /** Read pack rip history for an owned wallet using read:packs. */
  async packRips(
    address: string,
    options?: AccountPackRipsQuery,
  ): Promise<AccountPackRipsResponse> {
    return this.client.get(
      `/api/v2/account/${pathSegment(address)}/pack_rips`,
      options,
    )
  }

  /** Fetch NFT positions using an API key and a wallet identity token. */
  async nftPositions(
    address: string,
    options?: NftPositionsOptions,
  ): Promise<NftPositionsResponse> {
    return this.client.get(
      `/api/v2/account/${pathSegment(address)}/nft_positions`,
      {
        state: options?.state,
        chains: options?.chains,
        sort_by: options?.sortBy,
        limit: options?.limit,
        cursor: options?.next,
      } satisfies NftPositionsQuery,
    )
  }

  async closedPositions(
    address: string,
    options?: { sortBy?: string; limit?: number; next?: string },
  ): Promise<ClosedPositionsResponse> {
    return this.client.get(
      `/api/v2/account/${pathSegment(address)}/pnl/closed-positions`,
      {
        sort_by: options?.sortBy,
        limit: options?.limit,
        next: options?.next,
      },
    )
  }

  async tokenTransfers(
    address: string,
    options: {
      contractAddress: string
      chain: string
      limit?: number
      next?: string
    },
  ): Promise<PositionTokenTransfersResponse> {
    return this.client.get(
      `/api/v2/account/${pathSegment(address)}/pnl/token-transfers`,
      {
        contract_address: options.contractAddress,
        chain: options.chain,
        limit: options.limit,
        next: options.next,
      },
    )
  }

  async profileOffers(
    address: string,
    options?: {
      after?: string
      limit?: number
      collectionSlugs?: string[]
      chains?: string[]
      sortBy?: string
      sortDirection?: "asc" | "desc"
    },
  ): Promise<OffersResponse> {
    return this.client.get(`/api/v2/account/${pathSegment(address)}/offers`, {
      after: options?.after,
      limit: options?.limit,
      collection_slugs: options?.collectionSlugs,
      chains: options?.chains,
      sort_by: options?.sortBy,
      sort_direction: options?.sortDirection,
    })
  }

  async profileOffersReceived(
    address: string,
    options?: {
      after?: string
      limit?: number
      collectionSlugs?: string[]
      chains?: string[]
      sortBy?: string
      sortDirection?: "asc" | "desc"
    },
  ): Promise<OffersResponse> {
    return this.client.get(
      `/api/v2/account/${pathSegment(address)}/offers_received`,
      {
        after: options?.after,
        limit: options?.limit,
        collection_slugs: options?.collectionSlugs,
        chains: options?.chains,
        sort_by: options?.sortBy,
        sort_direction: options?.sortDirection,
      },
    )
  }

  async profileListings(
    address: string,
    options?: {
      after?: string
      limit?: number
      collectionSlugs?: string[]
      chains?: string[]
      sortBy?: string
      sortDirection?: "asc" | "desc"
    },
  ): Promise<ListingsResponse> {
    return this.client.get(`/api/v2/account/${pathSegment(address)}/listings`, {
      after: options?.after,
      limit: options?.limit,
      collection_slugs: options?.collectionSlugs,
      chains: options?.chains,
      sort_by: options?.sortBy,
      sort_direction: options?.sortDirection,
    })
  }

  async tokenWatchlist(address: string): Promise<TokenPaginatedResponse> {
    return this.client.get(
      `/api/v2/account/${pathSegment(address)}/token_watchlist`,
    )
  }

  async perpetualWatchlist(
    address: string,
  ): Promise<PerpetualFuturePaginatedResponse> {
    return this.client.get(
      `/api/v2/account/${pathSegment(address)}/perpetual_watchlist`,
    )
  }

  async addWatchlistEntry(body: WatchlistRequest): Promise<FavoriteResponse> {
    return this.client.post("/api/v2/watchlist", body)
  }

  async removeWatchlistEntry(
    body: WatchlistRequest,
  ): Promise<FavoriteResponse> {
    return this.client.delete("/api/v2/watchlist", body)
  }

  async profileFavorites(
    address: string,
    options?: {
      after?: string
      limit?: number
      sortBy?: string
      sortDirection?: "asc" | "desc"
      chains?: string[]
    },
  ): Promise<NftListResponse> {
    return this.client.get(
      `/api/v2/account/${pathSegment(address)}/favorites`,
      {
        after: options?.after,
        limit: options?.limit,
        sort_by: options?.sortBy,
        sort_direction: options?.sortDirection,
        chains: options?.chains,
      },
    )
  }

  async profileCollections(
    address: string,
    options?: {
      after?: string
      limit?: number
      chains?: string[]
    },
  ): Promise<ProfileCollectionsResponse> {
    return this.client.get(
      `/api/v2/account/${pathSegment(address)}/collections`,
      {
        after: options?.after,
        limit: options?.limit,
        chains: options?.chains,
      },
    )
  }
}

class ProfileAPI {
  constructor(private client: OpenSeaClient) {}

  settings(
    body: UpdateProfileSettingsRequest,
  ): Promise<UpdateProfileSettingsResponse> {
    return this.client.patch("/api/v2/profile", body)
  }

  claimUsername(
    body: ClaimAccountUsernameRequest,
  ): Promise<ClaimAccountUsernameResponse> {
    return this.client.post("/api/v2/profile/username", body)
  }

  createImageUpload(body: UploadProfileImageRequest): Promise<UploadContext> {
    return this.client.post("/api/v2/profile/images", body)
  }

  setNftPfp(body: SetNftPfpRequest): Promise<NftPfpResponse> {
    return this.client.post("/api/v2/profile/nft-pfp", body)
  }

  clearNftPfp(): Promise<ClearNftPfpResponse> {
    return this.client.delete("/api/v2/profile/nft-pfp")
  }

  shelves(address: string): Promise<ProfileShelfResponse[]> {
    return this.client.get("/api/v2/profile/shelves", { address })
  }

  createShelf(body: CreateProfileShelfRequest): Promise<ProfileShelfResponse> {
    return this.client.post("/api/v2/profile/shelves", body)
  }

  reorderShelves(
    body: ReorderProfileShelvesRequest,
  ): Promise<ProfileShelfActionResponse> {
    return this.client.patch("/api/v2/profile/shelves", body)
  }

  updateShelf(
    shelfId: string,
    body: UpdateProfileShelfRequest,
  ): Promise<ProfileShelfResponse> {
    return this.client.patch(
      `/api/v2/profile/shelves/${pathSegment(shelfId)}`,
      body,
    )
  }

  deleteShelf(shelfId: string): Promise<void> {
    return this.client.delete(`/api/v2/profile/shelves/${pathSegment(shelfId)}`)
  }
}

/**
 * Agent accounts and the two-sided ownership handshake.
 *
 * An agent is an account, not a flag on a wallet. Ownership is a relationship
 * between two accounts that both sides confirm. It is a declaration, not an
 * authorization: naming an account as your agent grants it no ability to act
 * for you. It is self-reported and OpenSea does not verify it.
 *
 * An agent can have no owner at all, and at most one confirmed owner. Either
 * side may withdraw or revoke at any time, which deletes the relationship.
 * Only confirmed relationships are public; a pending proposal is visible to
 * the two parties alone.
 *
 * The writes need the `write:wallets` scope and {@link AgentAPI.list} needs
 * `read:wallets`. Authenticate with both or the list call returns 403
 * "Insufficient permissions".
 */
class AgentAPI {
  constructor(private client: OpenSeaClient) {}

  /**
   * Declare the authenticated account an agent. `changed` is false when it
   * already was one.
   */
  async declare(): Promise<AgentAccountStatusResponse> {
    return this.client.put("/api/v2/accounts/agent")
  }

  /** Withdraw the authenticated account's agent declaration. */
  async withdraw(): Promise<AgentAccountStatusResponse> {
    return this.client.delete("/api/v2/accounts/agent")
  }

  /**
   * Propose a relationship. `callerRole` is the caller's own side: `AGENT`
   * means "I am an agent and this account owns me".
   *
   * Proposing something already awaiting you confirms it, so a client that
   * cannot tell who moved first can call this.
   */
  async propose(
    counterpartyAddress: string,
    callerRole: AgentRelationshipRole,
  ): Promise<AgentRelationshipMutationResponse> {
    return this.client.post("/api/v2/accounts/agent-relationships", {
      counterparty_address: counterpartyAddress,
      caller_role: callerRole,
    })
  }

  /** Confirm a relationship proposed to the authenticated account. */
  async confirm(
    counterparty: string | { accountId: string },
    callerRole: AgentRelationshipRole,
  ): Promise<AgentRelationshipMutationResponse> {
    return this.client.post("/api/v2/accounts/agent-relationships/confirm", {
      ...(typeof counterparty === "string"
        ? { counterparty_address: counterparty }
        : { counterparty_account_id: counterparty.accountId }),
      caller_role: callerRole,
    })
  }

  /**
   * Withdraw a proposal or revoke a confirmed relationship. `removed` is
   * false when no such relationship existed.
   *
   * Sent as query parameters rather than a body because fetch, OkHttp and
   * urllib all drop DELETE bodies by default and proxies may strip them.
   */
  async revoke(
    counterparty: string | { accountId: string },
    callerRole: AgentRelationshipRole,
  ): Promise<AgentRelationshipRemovalResponse> {
    return this.client.delete(
      "/api/v2/accounts/agent-relationships",
      undefined,
      {
        ...(typeof counterparty === "string"
          ? { counterparty_address: counterparty }
          : { counterparty_account_id: counterparty.accountId }),
        caller_role: callerRole,
      },
    )
  }

  /**
   * List the authenticated account's own relationships, including proposals
   * still awaiting either side. Requires `read:wallets`.
   */
  async list(): Promise<AgentRelationshipListResponse> {
    return this.client.get("/api/v2/accounts/agent-relationships")
  }

  /**
   * Public agent relationships for any profile. API key only, no wallet auth.
   * Shows confirmed relationships alone.
   */
  async profile(
    addressOrUsername: string,
  ): Promise<AgentProfileRelationshipsResponse> {
    return this.client.get(
      `/api/v2/accounts/${pathSegment(addressOrUsername)}/agent-relationships`,
    )
  }
}

class TradersAPI {
  constructor(private client: OpenSeaClient) {}

  /** Rank public traders by P&L from OpenSea token trades. */
  async list(
    options?: TraderLeaderboardOptions,
  ): Promise<TraderLeaderboardResponse> {
    return this.client.get("/api/v2/traders", {
      timeframe: options?.timeframe,
      limit: options?.limit,
      cursor: options?.next,
    } satisfies TraderLeaderboardQuery)
  }
}

class TokensAPI {
  constructor(private client: OpenSeaClient) {}

  async groups(
    options?: TokenGroupsQuery,
  ): Promise<TokenGroupPaginatedResponse> {
    return this.client.get("/api/v2/token-groups", options)
  }

  async group(slug: string): Promise<TokenGroupResponse> {
    return this.client.get(`/api/v2/token-groups/${pathSegment(slug)}`)
  }

  async trending(options?: {
    limit?: number
    chains?: string[]
    sortBy?: string
    sortDirection?: "asc" | "desc"
    next?: string
  }): Promise<TokenPaginatedResponse> {
    // The tokens API uses "cursor" as its query param instead of "next".
    // The SDK accepts "next" for consistency with all other endpoints.
    return this.client.get("/api/v2/tokens/trending", {
      limit: options?.limit,
      chains: options?.chains,
      sort_by: options?.sortBy,
      sort_direction: options?.sortDirection,
      cursor: options?.next,
    })
  }

  async top(options?: {
    limit?: number
    chains?: string[]
    sortBy?: string
    sortDirection?: "asc" | "desc"
    next?: string
  }): Promise<TokenPaginatedResponse> {
    // The tokens API uses "cursor" as its query param instead of "next".
    // The SDK accepts "next" for consistency with all other endpoints.
    return this.client.get("/api/v2/tokens/top", {
      limit: options?.limit,
      chains: options?.chains,
      sort_by: options?.sortBy,
      sort_direction: options?.sortDirection,
      cursor: options?.next,
    })
  }

  async get(chain: Chain, address: string): Promise<TokenDetails> {
    return this.client.get(
      `/api/v2/chain/${pathSegment(chain)}/token/${pathSegment(address)}`,
    )
  }

  async paymentToken(chain: Chain, address: string): Promise<PaymentToken> {
    return this.client.get(
      `/api/v2/chain/${pathSegment(chain)}/payment_token/${pathSegment(address)}`,
    )
  }

  async batch(request: BatchTokensRequest): Promise<TokenBatchResponse> {
    return this.client.post("/api/v2/tokens/batch", request)
  }

  async priceHistory(
    chain: Chain,
    address: string,
    options: {
      startTime: string
      endTime?: string
      bucketSize?: string
    },
  ): Promise<PriceHistoryResponse> {
    return this.client.get(
      `/api/v2/chain/${pathSegment(chain)}/token/${pathSegment(address)}/price_history`,
      {
        start_time: options.startTime,
        end_time: options.endTime,
        bucket_size: options.bucketSize,
      },
    )
  }

  async ohlcv(
    chain: Chain,
    address: string,
    options: {
      startTime: string
      bucketSize: string
      endTime?: string
      fillTimeWindow?: boolean
    },
  ): Promise<OhlcvResponse> {
    return this.client.get(
      `/api/v2/chain/${pathSegment(chain)}/token/${pathSegment(address)}/ohlcv`,
      {
        start_time: options.startTime,
        bucket_size: options.bucketSize,
        end_time: options.endTime,
        fill_time_window: options.fillTimeWindow,
      },
    )
  }

  async activity(
    chain: Chain,
    address: string,
    options?: { limit?: number; next?: string },
  ): Promise<TokenSwapActivityPaginatedResponse> {
    return this.client.get(
      `/api/v2/chain/${pathSegment(chain)}/token/${pathSegment(address)}/activity`,
      {
        limit: options?.limit,
        cursor: options?.next,
      },
    )
  }

  async activityStats(
    chain: Chain,
    address: string,
    options?: { windows?: TokenActivityStatsWindow[] },
  ): Promise<TokenActivityStatsResponse> {
    return this.client.get(
      `/api/v2/chain/${pathSegment(chain)}/token/${pathSegment(address)}/activity/stats`,
      { windows: options?.windows?.join(",") },
    )
  }

  async accountActivity(
    address: string,
    options?: {
      chains?: string[]
      tokens?: string[]
      type?: string[]
      limit?: number
      next?: string
    },
  ): Promise<TokenAccountActivityPaginatedResponse> {
    return this.client.get(
      `/api/v2/account/${pathSegment(address)}/token-activity`,
      {
        chains: options?.chains,
        tokens: options?.tokens,
        type: options?.type,
        limit: options?.limit,
        next: options?.next,
      },
    )
  }

  async holders(
    chain: Chain,
    address: string,
    options?: {
      limit?: number
      next?: string
      sortBy?: "QUANTITY"
      sortDirection?: "asc" | "desc"
    },
  ): Promise<TokenHoldersResponse> {
    return this.client.get(
      `/api/v2/chain/${pathSegment(chain)}/token/${pathSegment(address)}/holders`,
      {
        limit: options?.limit,
        cursor: options?.next,
        sort_by: options?.sortBy,
        sort_direction: options?.sortDirection,
      },
    )
  }

  async liquidityPools(
    chain: Chain,
    address: string,
    options?: { limit?: number },
  ): Promise<TokenLiquidityPoolsResponse> {
    return this.client.get(
      `/api/v2/chain/${pathSegment(chain)}/token/${pathSegment(address)}/liquidity-pools`,
      {
        limit: options?.limit,
      },
    )
  }
}

class SearchAPI {
  constructor(private client: OpenSeaClient) {}

  async query(
    query: string,
    options?: {
      assetTypes?: SearchAssetType[]
      chains?: string[]
      limit?: number
    },
  ): Promise<SearchResponse> {
    return this.client.get<SearchResponse>("/api/v2/search", {
      query,
      asset_types: options?.assetTypes,
      chains: options?.chains,
      limit: options?.limit,
    })
  }
}

export class SwapsAPI {
  constructor(private client: OpenSeaClient) {}

  async quote(options: SwapQuoteOptions): Promise<SwapQuoteResponse> {
    return this.client.get("/api/v2/swap/quote", swapQuoteParams(options))
  }

  /**
   * Get a swap quote and execute all transactions using the provided wallet adapter.
   * Returns an array of transaction results (one per transaction in the quote).
   *
   * @param options - Swap parameters (chains, addresses, quantity, etc.)
   * @param wallet - Wallet adapter to sign and send transactions
   * @param callbacks - Optional callbacks for progress reporting and skipped txs
   */
  async execute(
    options: {
      fromChain: string
      fromAddress: string
      toChain: string
      toAddress: string
      quantity: string
      /** Slippage tolerance in basis points (0 to 5000, 50 = 0.5%). */
      slippageBps?: number
      recipient?: string
      address?: string
      singleTransactionOnly?: boolean
    },
    // The union, not `EvmWalletAdapter`: `createWalletFromEnv()` returns `WalletAdapter`, so
    // narrowing this parameter would stop `execute(opts, createWalletFromEnv())` compiling and
    // force every caller to narrow first. The method builds `to`/`data`/`value`/`chainId`
    // transactions and so needs an EVM wallet, which it checks below instead.
    wallet: WalletAdapter,
    callbacks?: {
      onQuote?: (quote: SwapQuoteResponse) => void
      onSending?: (tx: { to: string; chain: string; chainId: number }) => void
      onSkipped?: (tx: { chain: string; reason: string }) => void
    },
  ): Promise<TransactionResult[]> {
    // Rejects a Solana wallet here rather than failing later on a missing `sendTransaction`,
    // and before the quote request. Matches how the x402 scheme guards its own boundary.
    const evmWallet = requireEvmAdapter(wallet, "swap execution")

    const address = options.address ?? (await evmWallet.getAddress())
    const quote = await this.quote({ ...options, address })

    callbacks?.onQuote?.(quote)

    if (!quote.transactions || quote.transactions.length === 0) {
      throw new Error(
        "Swap quote returned zero transactions — the swap may not be available for these tokens/chains.",
      )
    }

    const results: TransactionResult[] = []

    for (const tx of quote.transactions) {
      if (!tx.to) {
        callbacks?.onSkipped?.({
          chain: tx.chain,
          reason: "missing 'to' address",
        })
        continue
      }
      const chainId = resolveChainId(tx.chain)
      callbacks?.onSending?.({ to: tx.to, chain: tx.chain, chainId })
      const result = await evmWallet.sendTransaction({
        to: tx.to,
        data: tx.data,
        value: tx.value ?? "0",
        chainId,
      })
      results.push(result)
    }

    if (results.length === 0) {
      throw new Error(
        "All swap transactions were skipped (no valid 'to' addresses). The quote may be malformed.",
      )
    }

    return results
  }

  /**
   * Get a quote wrapped with the request and the time it was fetched, for `executeQuote` to run
   * later. Serialize it with `JSON.stringify` to save it. With `macKey`, it also carries a `mac`
   * that `executeQuote({ macKey })` checks.
   */
  async quoteForExecution(
    options: SwapQuoteOptions,
    signing?: { macKey?: Uint8Array },
  ): Promise<SavedSwapQuote> {
    const response = await this.quote(options)
    const saved = createSavedSwapQuote(options, response)
    return signing?.macKey ? signSavedSwapQuote(saved, signing.macKey) : saved
  }

  /**
   * Sign and send exactly the transactions of a saved quote, in order, without re-quoting.
   *
   * Throws `SavedSwapQuoteError` before sending anything when the quote is malformed, older than
   * `maxAgeSeconds` (default 120), built for an address other than the wallet's, or carries a
   * transaction on a chain other than its `from_chain`. With `macKey`, it also refuses a quote
   * whose `mac` is missing or does not match. Without one, `saved` is trusted as given: pass a
   * key whenever the quote was read from a file rather than built by your own code.
   */
  async executeQuote(
    saved: SavedSwapQuote,
    wallet: WalletAdapter,
    options?: {
      macKey?: Uint8Array
      maxAgeSeconds?: number
      now?: Date
      onSending?: (tx: { to: string; chain: string; chainId: number }) => void
      /** Called after each send, so a later failure does not hide the hashes already sent. */
      onSent?: (result: TransactionResult) => void
    },
  ): Promise<TransactionResult[]> {
    const evmWallet = requireEvmAdapter(wallet, "swap execution")
    const quote = parseSavedSwapQuote(saved)
    if (options?.macKey) verifySavedSwapQuoteMac(quote, options.macKey)
    checkSavedSwapQuote(quote, {
      walletAddress: await evmWallet.getAddress(),
      maxAgeSeconds: options?.maxAgeSeconds,
      now: options?.now,
    })

    const results: TransactionResult[] = []
    for (const tx of quote.response.transactions) {
      // parseSavedSwapQuote guarantees `to` on every transaction.
      const to = tx.to as string
      const chainId = resolveChainId(tx.chain)
      options?.onSending?.({ to, chain: tx.chain, chainId })
      const result = await evmWallet.sendTransaction({
        to,
        data: tx.data,
        value: tx.value ?? "0",
        chainId,
      })
      results.push(result)
      options?.onSent?.(result)
    }
    return results
  }

  /**
   * Multi-asset swap: get executable transactions for token-to-token swaps with
   * arbitrary numbers of from/to assets. Returns the quote alongside the
   * transactions to sign and submit. POST /api/v2/swap/execute.
   */
  async executeMulti(
    request: SwapExecuteRequest,
  ): Promise<SwapExecuteResponse> {
    return this.client.post("/api/v2/swap/execute", request)
  }
}

export class TransactionsAPI {
  constructor(private client: OpenSeaClient) {}

  /**
   * Fetch the receipt/status for a submitted transaction. Works for all
   * transaction types: listing fulfillments, cross-chain buys and mints, sweeps,
   * offer fulfillments, and token swaps.
   */
  async receipt(
    request: TransactionReceiptRequest,
  ): Promise<TransactionReceiptResponse> {
    return this.client.post("/api/v2/transactions/receipt", request)
  }
}

export class AssetsAPI {
  constructor(private client: OpenSeaClient) {}

  /**
   * Build transactions to transfer NFTs or fungible tokens between wallets.
   * Returns an ordered list of transactions to submit onchain.
   */
  async transfer(request: TransferRequest): Promise<TransferResponse> {
    return this.client.post("/api/v2/assets/transfer", request)
  }
}

class ToolsAPI {
  constructor(private client: OpenSeaClient) {}

  /** List saved tools using wallet authentication with read:tools. */
  async listSaved(
    query?: SavedToolsQuery,
  ): Promise<SavedToolsPaginatedResponse> {
    return this.client.get("/api/v2/saved-tools", query)
  }

  /** Save a tool using wallet authentication with write:tools. */
  async save(request: SavedToolRequest): Promise<SavedToolResponse> {
    return this.client.post("/api/v2/saved-tools", request)
  }

  /** Remove a saved tool using wallet authentication with write:tools. */
  async removeSaved(
    query: RemoveSavedToolQuery,
  ): Promise<SavedToolActionResponse> {
    return this.client.delete("/api/v2/saved-tools", undefined, query)
  }

  async search(options?: {
    query?: string
    registryChain?: string
    tags?: string[]
    accessType?: string
    creator?: string
    source?: string
    collection?: string
    includeDetails?: boolean
    sortBy?: string
    limit?: number
    next?: string
  }): Promise<ToolSearchPaginatedResponse> {
    return this.client.get<ToolSearchPaginatedResponse>(
      "/api/v2/tools/search",
      {
        query: options?.query,
        registry_chain: options?.registryChain,
        tags: options?.tags,
        access_type: options?.accessType,
        creator: options?.creator,
        source: options?.source,
        collection: options?.collection,
        include_details: options?.includeDetails,
        sort_by: options?.sortBy,
        limit: options?.limit,
        cursor: options?.next,
      },
    )
  }

  async get(
    registryChain: string,
    registryAddr: string,
    toolId: string,
  ): Promise<RegisteredToolResponse> {
    return this.client.get<RegisteredToolResponse>(
      `/api/v2/tools/${pathSegment(registryChain)}/${pathSegment(registryAddr)}/${pathSegment(toolId)}`,
    )
  }

  async list(options?: {
    sortBy?: string
    type?: string
    source?: string
    limit?: number
    next?: string
  }): Promise<ToolListPaginatedResponse> {
    return this.client.get<ToolListPaginatedResponse>("/api/v2/tools", {
      sort_by: options?.sortBy,
      type: options?.type,
      source: options?.source,
      limit: options?.limit,
      cursor: options?.next,
    })
  }

  /**
   * Report a tool invocation. Metrics only: the response says whether the report was verified,
   * and nothing about the tool call itself depends on it.
   */
  async reportUsage(usage: ToolUsageRequest): Promise<ToolUsageResponse> {
    return this.client.post<ToolUsageResponse>("/api/v2/tools/usage", usage)
  }

  async activity(
    registryChain: string,
    registryAddr: string,
    toolId: string,
    options?: {
      includeCreatorPayments?: boolean
      limit?: number
      offset?: number
    },
  ): Promise<ToolActivityPaginatedResponse> {
    return this.client.get<ToolActivityPaginatedResponse>(
      `/api/v2/tools/${pathSegment(registryChain)}/${pathSegment(registryAddr)}/${pathSegment(toolId)}/activity`,
      {
        include_creator_payments: options?.includeCreatorPayments,
        limit: options?.limit,
        offset: options?.offset,
      },
    )
  }
}

class SignalsAPI {
  constructor(private client: OpenSeaClient) {}

  /** Get a public signal. `signalId` is the opaque `sig_v1_...` reference; pass it unchanged. */
  async get(signalId: string): Promise<SignalResponse> {
    return this.client.get<SignalResponse>(
      `/api/v2/signals/${pathSegment(signalId)}`,
    )
  }

  /**
   * List public signals about one subject, newest first: `chain` and `contract` for a currency,
   * plus `tokenId` for an item, or `collection` alone. A page can be empty while `next` is set,
   * so keep paging until `next` is null.
   */
  async list(options: {
    chain?: string
    contract?: string
    tokenId?: string
    collection?: string
    limit?: number
    next?: string
  }): Promise<SignalsResponse> {
    return this.client.get<SignalsResponse>("/api/v2/signals", {
      chain: options.chain,
      contract: options.contract,
      token_id: options.tokenId,
      collection: options.collection,
      limit: options.limit,
      cursor: options.next,
    })
  }

  /**
   * Post a signal as the auth token's account. Needs the `write:posts` scope. Not idempotent:
   * a retry after an unknown outcome can post twice once the per-subject cooldown has passed.
   */
  async create(request: CreateSignalRequest): Promise<SignalMutationResponse> {
    return this.client.post<SignalMutationResponse>("/api/v2/signals", request)
  }

  /** Delete a signal the auth token's account owns. Needs the `write:posts` scope. */
  async delete(signalId: string): Promise<void> {
    await this.client.delete(`/api/v2/signals/${pathSegment(signalId)}`)
  }
}

class HealthAPI {
  constructor(private client: OpenSeaClient) {}

  async check(): Promise<HealthResult> {
    return checkHealth(this.client)
  }
}
