import { NextResponse } from "next/server";

/**
 * OpenAPI 3.1 spec for x402scan discovery.
 * Accessible at /api/openapi (rewrites from /openapi.json in next.config.js)
 */
export async function GET() {
  return NextResponse.json({
    openapi: "3.1.0",
    info: {
      title: "DARKSOL Casino API",
      description: "The Clawsino — on-chain casino with 4 games (coinflip, dice, hilo, slots). $1 USDC per bet via x402 micropayments on Base.",
      version: "1.0.0",
      contact: {
        name: "DARKSOL",
        url: "https://darksol.net",
      },
    },
    servers: [
      { url: "https://casino.darksol.net", description: "Production" },
    ],
    "x-discovery": {
      ownershipProofs: [],
    },
    paths: {
      "/api/bet": {
        post: {
          operationId: "placeBet",
          summary: "Place a casino bet",
          description: "Place a $1 USDC bet on one of 4 games. Requires x402 payment. Returns game result, payout, and on-chain proof.",
          "x-payment-info": {
            protocols: ["x402"],
            pricingMode: "fixed",
            price: "1.00",
            currency: "USDC",
            network: "eip155:8453",
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["gameType", "betParams", "agentWallet"],
                  properties: {
                    gameType: {
                      type: "string",
                      enum: ["coinflip", "dice", "hilo", "slots"],
                      description: "Game to play",
                    },
                    betParams: {
                      type: "object",
                      description: "Game-specific parameters",
                      oneOf: [
                        {
                          title: "Coinflip",
                          properties: {
                            choice: { type: "string", enum: ["heads", "tails"] },
                          },
                          required: ["choice"],
                        },
                        {
                          title: "Dice",
                          properties: {
                            direction: { type: "string", enum: ["over", "under"] },
                            threshold: { type: "integer", minimum: 2, maximum: 5 },
                          },
                          required: ["direction", "threshold"],
                        },
                        {
                          title: "Hi-Lo",
                          properties: {
                            choice: { type: "string", enum: ["higher", "lower"] },
                          },
                          required: ["choice"],
                        },
                        {
                          title: "Slots",
                          properties: {},
                        },
                      ],
                    },
                    agentWallet: {
                      type: "string",
                      description: "EVM wallet address for payouts (0x...)",
                    },
                  },
                },
              },
            },
          },
          responses: {
            201: {
              description: "Bet placed and resolved",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      id: { type: "string" },
                      gameType: { type: "string" },
                      result: { type: "string" },
                      won: { type: "boolean" },
                      payoutAmount: { type: "string" },
                      payoutTxHash: { type: "string" },
                      oracleTxHash: { type: "string" },
                      timestamp: { type: "string", format: "date-time" },
                    },
                  },
                },
              },
            },
            402: { description: "Payment required — x402 challenge in Payment-Required header" },
            503: { description: "House closed — insufficient bankroll" },
          },
          security: [{ x402: [] }],
        },
      },
    },
    components: {
      securitySchemes: {
        x402: {
          type: "apiKey",
          in: "header",
          name: "X-Payment",
          description: "x402 payment token (base64-encoded EIP-3009 authorization)",
        },
      },
    },
  }, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
