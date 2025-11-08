import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { paymentMiddleware } from 'x402-hono';
import type { FacilitatorConfig } from 'x402/types';
import type { Address } from 'viem';
import 'dotenv/config';

// Environment variables
const PORT = process.env.PORT || '3000';
const OLD_FAITHFUL_URL = process.env.OLD_FAITHFUL_URL || 'http://localhost:8888';

// Solana payment config
const WALLET_ADDRESS_SOLANA = process.env.WALLET_ADDRESS as Address | undefined;
const NETWORK_SOLANA = (process.env.NETWORK || 'solana-devnet') as 'solana-devnet' | 'solana';

// Base payment config
const WALLET_ADDRESS_BASE = process.env.WALLET_ADDRESS_BASE as Address | undefined;
const NETWORK_BASE = (process.env.NETWORK_BASE || 'base') as 'base' | 'base-sepolia';

const DEFAULT_PRICE = process.env.DEFAULT_PRICE || '0.01';
const FACILITATOR_URL = (process.env.FACILITATOR_URL || 'https://facilitator.payai.network') as `${string}://${string}`;

// Validate required environment variables
if (!WALLET_ADDRESS_SOLANA) {
  console.error('❌ WALLET_ADDRESS (Solana) environment variable is required');
  process.exit(1);
}

console.log('🚀 Starting Solana Historian');
console.log('📡 x402 Payment Proxy for Old Faithful');

const app = new Hono();

// PayAI facilitator configuration
const facilitator: FacilitatorConfig = {
  url: FACILITATOR_URL,
};

// Health check endpoint (no payment required)
app.get('/health', (c) => {
  return c.json({
    status: 'ok',
    service: 'solana-archive',
    version: '1.0.0',
    networks: {
      solana: NETWORK_SOLANA,
      base: NETWORK_BASE,
    },
  });
});

// Information endpoint (no payment required)
app.get('/', (c) => {
  return c.json({
    service: 'solana-archive - x402 Payment Proxy for Old Faithful',
    description: 'Query Solana historical blockchain data with micropayments',
    facilitator: FACILITATOR_URL,
    endpoints: {
      health: 'GET /health',
      query_solana: {
        endpoint: 'POST /query',
        description: 'Query Solana historical data (pay with Solana USDC)',
        network: NETWORK_SOLANA,
        payTo: WALLET_ADDRESS_SOLANA,
        price: '$0.01 USDC per query',
      },
      query_base: {
        endpoint: 'POST /query-base',
        description: 'Query Solana historical data (pay with Base USDC)',
        network: NETWORK_BASE,
        payTo: WALLET_ADDRESS_BASE,
        price: '$0.01 USDC per query',
      },
    },
    documentation: 'GET /query or /query-base for usage info',
  });
});

// Apply x402 payment middleware to /query endpoint (Solana payments)
// ONLY apply to POST requests, GET is for info/usage
app.use(
  '/query',
  paymentMiddleware(
    WALLET_ADDRESS_SOLANA,
    {
      'POST /query': {
        price: DEFAULT_PRICE,
        network: NETWORK_SOLANA,
        config: {
          discoverable: true,
          description: 'Query Solana historical blockchain data from Old Faithful archive (genesis to present)',
          mimeType: 'application/json',
          maxTimeoutSeconds: 60,
          inputSchema: {
            bodyFields: {
              method: {
                type: 'string',
                description: 'Solana RPC method to call',
                required: true,
                enum: ['getBlock', 'getTransaction', 'getSignaturesForAddress', 'getBlockTime', 'getVersion', 'getGenesisHash', 'getSlot', 'getFirstAvailableBlock']
              },
              slot: {
                type: 'number',
                description: 'Slot number (required for getBlock, getBlockTime)',
                required: false
              },
              signature: {
                type: 'string',
                description: 'Transaction signature (required for getTransaction)',
                required: false
              },
              address: {
                type: 'string',
                description: 'Wallet address (required for getSignaturesForAddress)',
                required: false
              },
              encoding: {
                type: 'string',
                description: 'Encoding format for response data',
                required: false,
                enum: ['json', 'jsonParsed', 'base58', 'base64']
              },
              limit: {
                type: 'number',
                description: 'Maximum number of results (for getSignaturesForAddress, default: 1000, max: 1000)',
                required: false,
                minimum: 1,
                maximum: 1000
              },
              before: {
                type: 'string',
                description: 'Start searching backwards from this transaction signature (for getSignaturesForAddress)',
                required: false
              },
              until: {
                type: 'string',
                description: 'Search until this transaction signature (for getSignaturesForAddress)',
                required: false
              },
              commitment: {
                type: 'string',
                description: 'Commitment level (historical data uses "finalized")',
                required: false,
                enum: ['finalized', 'confirmed']
              },
              maxSupportedTransactionVersion: {
                type: 'number',
                description: 'Max transaction version to return (0 for versioned transactions)',
                required: false,
                minimum: 0
              }
            }
          },
          outputSchema: {
            type: 'object',
            properties: {
              jsonrpc: { type: 'string', description: 'JSON-RPC version (2.0)' },
              id: { type: 'number', description: 'Request ID' },
              result: {
                type: 'object',
                description: 'Solana blockchain data (block, transaction, or metadata)'
              },
              error: {
                type: 'object',
                description: 'Error details if request failed',
                properties: {
                  code: { type: 'number' },
                  message: { type: 'string' }
                }
              }
            }
          }
        },
      },
    },
    facilitator
  )
);

// Apply x402 payment middleware to /query-base endpoint (Base payments)
// ONLY apply to POST requests, GET is for info/usage
app.use(
  '/query-base',
  paymentMiddleware(
    WALLET_ADDRESS_BASE,
    {
      'POST /query-base': {
        price: DEFAULT_PRICE,
        network: NETWORK_BASE,
        config: {
          discoverable: true,
          description: 'Query Solana historical blockchain data from Old Faithful archive (pay with Base USDC)',
          mimeType: 'application/json',
          maxTimeoutSeconds: 60,
          inputSchema: {
            bodyFields: {
              method: {
                type: 'string',
                description: 'Solana RPC method to call',
                required: true,
                enum: ['getBlock', 'getTransaction', 'getSignaturesForAddress', 'getBlockTime', 'getVersion', 'getGenesisHash', 'getSlot', 'getFirstAvailableBlock']
              },
              slot: {
                type: 'number',
                description: 'Slot number (required for getBlock, getBlockTime)',
                required: false
              },
              signature: {
                type: 'string',
                description: 'Transaction signature (required for getTransaction)',
                required: false
              },
              address: {
                type: 'string',
                description: 'Wallet address (required for getSignaturesForAddress)',
                required: false
              },
              encoding: {
                type: 'string',
                description: 'Encoding format for response data',
                required: false,
                enum: ['json', 'jsonParsed', 'base58', 'base64']
              },
              limit: {
                type: 'number',
                description: 'Maximum number of results (for getSignaturesForAddress)',
                required: false,
                minimum: 1,
                maximum: 1000
              },
              before: {
                type: 'string',
                description: 'Start searching backwards from this transaction signature',
                required: false
              },
              until: {
                type: 'string',
                description: 'Search until this transaction signature',
                required: false
              },
              commitment: {
                type: 'string',
                description: 'Commitment level',
                required: false,
                enum: ['finalized', 'confirmed']
              },
              maxSupportedTransactionVersion: {
                type: 'number',
                description: 'Max transaction version to return',
                required: false,
                minimum: 0
              }
            }
          },
          outputSchema: {
            type: 'object',
            properties: {
              jsonrpc: { type: 'string' },
              id: { type: 'number' },
              result: { type: 'object' },
              error: { type: 'object' }
            }
          }
        },
      },
    },
    facilitator
  )
);

// Query function that builds and sends JSON-RPC request
async function handleQuery(c: any) {
  try {
    const body = await c.req.json().catch(() => null);

    if (!body || !body.method) {
      return c.json({
        error: 'Invalid request',
        message: 'Request body must include "method" field',
        usage: 'GET /query for usage examples'
      }, 400);
    }

    const { method, slot, signature, address, encoding, limit, before, until, commitment, maxSupportedTransactionVersion } = body;

    // Convert string numbers to actual numbers (form data comes as strings)
    const slotNum = slot !== undefined ? Number(slot) : undefined;
    const limitNum = limit !== undefined ? Number(limit) : undefined;
    const maxVersionNum = maxSupportedTransactionVersion !== undefined ? Number(maxSupportedTransactionVersion) : undefined;

    // Build params array based on method
    let params: any[] = [];

    switch (method) {
      case 'getBlock':
        if (slotNum === undefined || isNaN(slotNum)) {
          return c.json({ error: 'getBlock requires "slot" parameter (number)' }, 400);
        }
        const blockConfig: any = {};
        if (encoding) blockConfig.encoding = encoding;
        if (maxVersionNum !== undefined) blockConfig.maxSupportedTransactionVersion = maxVersionNum;
        if (commitment) blockConfig.commitment = commitment;
        params = [slotNum, blockConfig];
        break;

      case 'getTransaction':
        if (!signature) {
          return c.json({ error: 'getTransaction requires "signature" parameter' }, 400);
        }
        const txConfig: any = {};
        if (encoding) txConfig.encoding = encoding;
        if (maxVersionNum !== undefined) txConfig.maxSupportedTransactionVersion = maxVersionNum;
        if (commitment) txConfig.commitment = commitment;
        params = [signature, txConfig];
        break;

      case 'getSignaturesForAddress':
        if (!address) {
          return c.json({ error: 'getSignaturesForAddress requires "address" parameter' }, 400);
        }
        const sigConfig: any = {};
        if (limitNum) sigConfig.limit = limitNum;
        if (before) sigConfig.before = before;
        if (until) sigConfig.until = until;
        if (commitment) sigConfig.commitment = commitment;
        params = [address, sigConfig];
        break;

      case 'getBlockTime':
        if (slotNum === undefined || isNaN(slotNum)) {
          return c.json({ error: 'getBlockTime requires "slot" parameter (number)' }, 400);
        }
        params = [slotNum];
        break;

      case 'getVersion':
      case 'getGenesisHash':
      case 'getSlot':
      case 'getFirstAvailableBlock':
        params = [];
        break;

      default:
        return c.json({
          error: 'Unsupported method',
          message: `Method "${method}" is not supported`,
          supportedMethods: ['getBlock', 'getTransaction', 'getSignaturesForAddress', 'getBlockTime', 'getVersion', 'getGenesisHash', 'getSlot', 'getFirstAvailableBlock']
        }, 400);
    }

    // Build JSON-RPC request
    const rpcRequest = {
      jsonrpc: '2.0',
      id: 1,
      method,
      params
    };

    console.log('🔄 Proxying to Old Faithful:', method, params);

    // Forward to Old Faithful
    const response = await fetch(OLD_FAITHFUL_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(rpcRequest),
    });

    if (!response.ok) {
      console.error('❌ Old Faithful error:', response.status);
      return c.json({
        jsonrpc: '2.0',
        error: {
          code: -32603,
          message: `Old Faithful error: ${response.statusText}`,
        },
        id: 1,
      }, 500);
    }

    const data = await response.json();
    console.log('✅ Query successful');

    return c.json(data);

  } catch (error) {
    console.error('❌ Error processing query:', error);
    return c.json({
      jsonrpc: '2.0',
      error: {
        code: -32603,
        message: 'Internal proxy error',
      },
      id: 1,
    }, 500);
  }
}

// GET /query - Show usage information
app.get('/query', (c) => {
  return c.json({
    endpoint: 'POST /query',
    description: 'Query Solana historical data from Old Faithful (genesis to present)',
    price: '$0.01 USDC on Solana',
    coverage: '875+ epochs (all of Solana history)',
    methods: {
      getBlock: {
        description: 'Get block data by slot number',
        required: ['method', 'slot'],
        optional: ['encoding', 'maxSupportedTransactionVersion', 'commitment'],
        example: {
          method: 'getBlock',
          slot: 100000,
          encoding: 'json',
          maxSupportedTransactionVersion: 0
        }
      },
      getTransaction: {
        description: 'Get transaction by signature',
        required: ['method', 'signature'],
        optional: ['encoding', 'maxSupportedTransactionVersion', 'commitment'],
        example: {
          method: 'getTransaction',
          signature: '5VERv8NMvzbJMEkV8xnrLkEaWRtSz9CosKDYjCJjBRnbJLgp8uirBgmQpjKhoR4tjF3ZpRzrFmBV6UjKdiSZkQUW',
          encoding: 'json'
        }
      },
      getSignaturesForAddress: {
        description: 'Get all transaction signatures for an address',
        required: ['method', 'address'],
        optional: ['limit', 'before', 'until', 'commitment'],
        example: {
          method: 'getSignaturesForAddress',
          address: 'Vote111111111111111111111111111111111111111',
          limit: 10
        }
      },
      getBlockTime: {
        description: 'Get block timestamp',
        required: ['method', 'slot'],
        example: { method: 'getBlockTime', slot: 100000 }
      },
      getVersion: {
        description: 'Get version information',
        required: ['method'],
        example: { method: 'getVersion' }
      }
    }
  });
});

app.get('/query-base', (c) => {
  return c.json({
    endpoint: 'POST /query-base',
    description: 'Query Solana historical data (pay with Base USDC)',
    price: '$0.01 USDC on Base',
    note: 'Same parameters as /query endpoint, but accepts Base network payments',
    usage: 'See GET /query for full parameter documentation'
  });
});

// POST handlers
app.post('/query', handleQuery);
app.post('/query-base', handleQuery);

// Start the server
console.log(`✅ Server ready on port ${PORT}\n`);

serve({
  fetch: app.fetch,
  port: Number(PORT),
});
