# Solana Historian

**x402 Hackathon Submission - Triton One Bounty**

A lightweight payment proxy that adds x402 micropayment functionality to Old Faithful, enabling sustainable pay-per-query access to Solana's complete blockchain history.

## Problem

Old Faithful provides free access to all of Solana's history (875+ epochs), but sustainable monetization remains a challenge. Traditional RPC subscriptions don't fit AI agents or sporadic data consumers.

## Solution

Solana Historian sits in front of Old Faithful as a payment gateway, requiring x402 micropayments for each query. No modifications to Old Faithful needed - just point clients to this proxy instead.

### How It Works

```
Client (with x402 payment) → Solana Historian → Old Faithful → Historical Data
```

1. Client sends JSON-RPC request with `X-PAYMENT` header
2. PayAI Network facilitator verifies Solana USDC payment (gasless)
3. Proxy forwards request to Old Faithful
4. Historical data returned to client

## Key Features

- **Solana-native payments**: USDC on Solana (or Base as fallback)
- **PayAI facilitator**: Gasless verification, no smart contracts to deploy
- **Pay-per-query**: $0.01 USDC per query (configurable)
- **Zero infrastructure changes**: Works with existing Old Faithful deployments
- **AI agent ready**: Compatible with autonomous payment flows
- **Multi-network**: Supports Solana mainnet/devnet and Base mainnet/Sepolia

## Supported RPC Methods

All standard Old Faithful methods:
- `getBlock` - Block data by slot
- `getTransaction` - Transaction by signature
- `getSignaturesForAddress` - Address transaction history
- `getBlockTime`, `getVersion`, `getGenesisHash`, `getSlot`, `getFirstAvailableBlock`

## Quick Start

### Installation

```bash
npm install
cp .env.example .env
# Edit .env with your wallet address
```

### Configuration

```env
WALLET_ADDRESS=your_solana_wallet_address
NETWORK=solana
OLD_FAITHFUL_URL=http://localhost:8888
DEFAULT_PRICE=0.01  # 0.01 USDC
```

### Run

```bash
# Development
npm run dev

# Production
npm run build && npm start
```

### Usage Example

```typescript
import { wrapFetchWithPayment } from 'x402-fetch';
import { privateKeyToAccount } from 'viem/accounts';

const account = privateKeyToAccount('0x...');
const paymentFetch = wrapFetchWithPayment(fetch, account, BigInt(10000000));

const response = await paymentFetch('http://localhost:3000/query', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    method: 'getBlock',
    slot: 100000,
    encoding: 'json'
  })
});

const data = await response.json();
```

## Why This Wins

1. **Minimal friction**: Existing Old Faithful users add one environment variable to enable payments
2. **Sustainable revenue**: Operators monetize historical data without subscriptions
3. **Solana-first**: Uses native Solana USDC, not wrapped tokens or bridges
4. **Production ready**: TypeScript, tested with PayAI Network facilitator
5. **Scales globally**: Works with any Old Faithful deployment (local, Railway, cloud)

## Architecture

**Stack**: TypeScript, Hono web framework, x402-hono middleware, PayAI Network facilitator

**Payment Flow**: Client → x402 payment header → PayAI verification → Old Faithful query → Response

**Networks**: Solana (mainnet/devnet) for primary payments, Base (mainnet/Sepolia) for EVM compatibility

## Deployment

Works anywhere Node.js runs:
- Railway / Render / Fly.io
- AWS / GCP / Azure
- Docker containers
- Local development

Point your `OLD_FAITHFUL_URL` to any Old Faithful instance and start accepting payments.

## Resources

- [Old Faithful](https://docs.old-faithful.net) - Solana's complete blockchain history
- [x402 Protocol](https://x402.org) - HTTP payment standard
- [PayAI Network](https://payai.network) - Gasless facilitator for x402

## License

MIT
