# 🧠 ChainMind

**AI-Powered Intent Solver for Solana DeFi**

> Tell ChainMind what you want in plain language. It figures out the best way to do it.

## What is ChainMind?

ChainMind turns natural language into optimized DeFi operations on Solana. Instead of navigating multiple protocols, comparing rates, and executing transactions manually — just describe what you want.

```
"把100 SOL分散投资到3个协议"

→ 50% Jito (7.8% APY) + 25% Kamino (9.1%) + 25% Raydium (12.5%)
→ Weighted APY: 9.3%, Est. yearly return: 9.3 SOL
```

## Features

- 🗣️ **Natural Language Intent Parsing** — Chinese & English
- 📊 **Strategy Optimization** — Best yield, risk-aware diversification
- ⚡ **Execution Engine** — Transaction building with simulation on Solana devnet
- 🛡️ **Risk Assessment** — TVL, audit status, protocol risk scoring

## Supported Intents

| Intent | Example |
|--------|---------|
| Swap | "Swap 10 SOL to USDC" / "把10 SOL换成USDC" |
| Stake | "Stake 50 SOL on Jito" / "质押50 SOL到Jito" |
| Yield | "Find highest yield for SOL" / "找最高收益的SOL策略" |
| Diversify | "Spread 100 SOL across 3 protocols" / "分散投资到3个协议" |
| Portfolio | "Check my holdings" / "查看持仓" |

## Architecture

```
User Input (natural language)
    ↓
┌─────────────────┐
│  Intent Parser   │  NLP → structured DeFi instructions
└────────┬────────┘
         ↓
┌─────────────────┐
│ Strategy Engine  │  On-chain data → optimal path
└────────┬────────┘
         ↓
┌─────────────────┐
│ Execution Engine │  Build tx → simulate → execute
└─────────────────┘
```

## Quick Start

```bash
npm install
node src/index.mjs "质押5 SOL到Jito" --execute
node src/index.mjs "查看持仓"
node src/index.mjs "把50 SOL分散投资到3个协议" --execute
```

## Tech Stack

- **Runtime**: Node.js / ES Modules
- **Blockchain**: @solana/web3.js
- **Data**: Jupiter API, DeFiLlama
- **AI**: Rule-based NLP + LLM-ready architecture

## Protocols Integrated

| Protocol | Type | Token |
|----------|------|-------|
| Jito | Liquid Staking | SOL → JitoSOL |
| Marinade | Liquid Staking | SOL → mSOL |
| Kamino | Lending | SOL, USDC |
| MarginFi | Lending | SOL, USDC |
| Raydium | LP/DEX | SOL-USDC |
| Orca | LP/DEX | SOL-USDC |
| Jupiter | Aggregator | Any swap |

## License

MIT
