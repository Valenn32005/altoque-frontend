export interface WalletResponse {
  readonly balance: number;
  readonly currency: string;
}

export function isWalletResponse(value: unknown): value is WalletResponse {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return typeof item.balance === 'number' && Number.isFinite(item.balance) && item.balance >= 0 &&
    typeof item.currency === 'string' && item.currency.length > 0;
}
