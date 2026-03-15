// ChainMind - AI-Powered Cross-Chain Intent Solver
// Demo: 展示意图解析 + 策略优化

import { parseIntentLocal, formatIntent } from './intent/parser.mjs';
import { optimizeSwap, optimizeYield, optimizeDiversify, formatStrategy, getTokenPrices } from './strategy/optimizer.mjs';

const DEMO_INTENTS = [
  "把10 SOL换成USDC",
  "Swap 5 SOL to JUP",
  "质押50 SOL到Jito",
  "找最高收益的SOL策略",
  "把100 SOL分散投资到3个协议",
  "查看我的持仓",
  "Buy 20 BONK",
  "低风险的USDC收益策略",
];

async function processIntent(text) {
  console.log(`\n${'═'.repeat(60)}`);
  console.log(`📝 用户输入: "${text}"`);
  console.log(`${'─'.repeat(60)}`);

  // Step 1: 解析意图
  const parsed = parseIntentLocal(text);
  console.log(formatIntent(parsed));
  console.log(`${'─'.repeat(60)}`);

  // Step 2: 执行策略
  if (parsed.intent === 'swap' && parsed.params.fromToken && parsed.params.toToken) {
    const amount = parsed.params.amount || 1;
    console.log(`⏳ 查询Jupiter最优路由...`);
    const strategy = await optimizeSwap(parsed.params.fromToken, parsed.params.toToken, amount);
    console.log(formatStrategy(strategy));
  }

  else if (parsed.intent === 'stake') {
    const amount = parsed.params.amount || 1;
    const strategy = optimizeYield(parsed.params.fromToken || 'SOL', amount, 'low');
    console.log(formatStrategy(strategy));
  }

  else if (parsed.intent === 'yield_farm') {
    const token = parsed.params.fromToken || 'SOL';
    const amount = parsed.params.amount || 1;
    const risk = parsed.params.riskLevel || 'any';
    const strategy = optimizeYield(token, amount, risk);
    console.log(formatStrategy(strategy));
  }

  else if (parsed.intent === 'diversify') {
    const amount = parsed.params.amount || 10;
    const count = parsed.params.targetCount || 3;
    const strategy = optimizeDiversify('SOL', amount, count);
    console.log(formatStrategy(strategy));
  }

  else if (parsed.intent === 'portfolio_check') {
    console.log(`📊 获取Token价格...`);
    const prices = await getTokenPrices(['SOL', 'USDC', 'JUP', 'BONK', 'JTO']);
    if (Object.keys(prices).length > 0) {
      console.log(`   当前价格:`);
      for (const [token, price] of Object.entries(prices)) {
        console.log(`   ${token}: $${price.toFixed(token === 'BONK' ? 8 : 4)}`);
      }
    } else {
      console.log(`   ⚠️ 无法获取价格数据`);
    }
  }

  else {
    console.log(`💡 暂不支持此意图，请尝试: swap / stake / yield / diversify / portfolio`);
  }
}

async function main() {
  console.log(`\n🧠 ChainMind v0.1 — AI-Powered Intent Solver for Solana DeFi`);
  console.log(`${'═'.repeat(60)}`);
  console.log(`支持意图: swap | stake | yield | diversify | portfolio | risk`);
  console.log(`支持语言: 中文 / English`);

  // 运行所有Demo意图
  for (const intent of DEMO_INTENTS) {
    await processIntent(intent);
  }

  console.log(`\n${'═'.repeat(60)}`);
  console.log(`✅ Demo完成。ChainMind已准备好为您服务。`);
}

main().catch(console.error);
