/** The homepage ticker strip, in display order. */
export const STRIP_SYMBOLS = ["NVDA", "SPY", "QQQ", "VIX"] as const;
/** Extra symbols prebuilt so they can be charted from the command palette. */
export const EXTRA_SYMBOLS = ["AAPL", "MSFT", "AMZN", "GOOGL", "META", "TSLA", "AMD"] as const;
export const MARKET_SYMBOLS: readonly string[] = [...STRIP_SYMBOLS, ...EXTRA_SYMBOLS];
export const DEFAULT_SYMBOL = "NVDA";
