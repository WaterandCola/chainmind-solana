// ChainMind Execution Test
// 测试devnet上的交易构建和模拟

import { getBalance, executeStrategy, formatExecution } from './execution/engine.mjs';
import { parseIntentLocal, formatIntent } from './intent/parser.mjs';
import { optimizeYield, optimizeDiversify, formatStrategy } from './strategy/optimizer.mjs';

async function main() {
  console.log('🧪 ChainMind Execution Engine Test\n');

  // 1. 检查钱包余额
  console.log('=== 钱包状态 ===');
  const bal = await getBalance('devnet');
  if (bal.error) {
    console.log(`❌ ${bal.error}`);
    return;
  }
  console.log(`地址: ${bal.address}`);
  console.log(`余额: ${bal.balance} SOL (${bal.network})`);

  // 2. 测试完整流程：意图 → 策略 → 执行计划
  console.log('\n=== 完整流程测试 ===');

  const testCases = [
    "质押2 SOL到Jito",
    "把5 SOL分散投资到3个协议"
  ];

  for (const input of testCases) {
    console.log(`\n📝 "${input}"`);

    // 解析意图
    const parsed = parseIntentLocal(input);
    console.log(formatIntent(parsed));

    // 生成策略
    let strategy;
    if (parsed.intent === 'stake') {
      strategy = optimizeYield(parsed.params.fromToken, parsed.params.amount, 'low');
    } else if (parsed.intent === 'diversify') {
      strategy = optimizeDiversify('SOL', parsed.params.amount, parsed.params.targetCount || 3);
    }

    if (strategy) {
      console.log(formatStrategy(strategy));

      // 生成执行计划 + 模拟
      console.log('\n⏳ 生成执行计划...');
      const exec = await executeStrategy(strategy, { simulate: true, network: 'devnet' });
      console.log(formatExecution(exec));
    }
  }

  console.log('\n✅ 测试完成');
}

main().catch(console.error);
