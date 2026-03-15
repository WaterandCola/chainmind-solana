// ChainMind - 主入口
// 支持命令行参数直接执行意图

import { parseIntentLocal, formatIntent } from './intent/parser.mjs';
import { optimizeSwap, optimizeYield, optimizeDiversify, formatStrategy, getTokenPrices } from './strategy/optimizer.mjs';
import { getBalance, executeStrategy, formatExecution } from './execution/engine.mjs';

async function processIntent(text, options = { execute: false, network: 'devnet' }) {
  const parsed = parseIntentLocal(text);
  console.log(formatIntent(parsed));

  let strategy = null;

  switch (parsed.intent) {
    case 'swap':
      if (parsed.params.fromToken && parsed.params.toToken) {
        strategy = await optimizeSwap(parsed.params.fromToken, parsed.params.toToken, parsed.params.amount || 1);
      } else {
        console.log('💡 请指定源Token和目标Token，例如: "swap 10 SOL to USDC"');
      }
      break;

    case 'stake':
      strategy = optimizeYield(parsed.params.fromToken || 'SOL', parsed.params.amount || 1, 'low');
      break;

    case 'yield_farm':
      strategy = optimizeYield(
        parsed.params.fromToken || 'SOL',
        parsed.params.amount || 1,
        parsed.params.riskLevel || 'any'
      );
      break;

    case 'diversify':
      strategy = optimizeDiversify('SOL', parsed.params.amount || 10, parsed.params.targetCount || 3);
      break;

    case 'portfolio_check': {
      const bal = await getBalance(options.network);
      if (!bal.error) {
        console.log(`\n💼 钱包: ${bal.address}`);
        console.log(`💰 余额: ${bal.balance} SOL (${bal.network})`);
      }
      const prices = await getTokenPrices(['SOL', 'USDC', 'JUP', 'BONK', 'JTO', 'PYTH']);
      if (Object.keys(prices).length > 0) {
        console.log('\n📊 当前价格:');
        for (const [token, price] of Object.entries(prices)) {
          console.log(`   ${token}: $${price < 0.001 ? price.toFixed(10) : price.toFixed(4)}`);
        }
      }
      return;
    }

    case 'risk_assess':
      console.log('🛡️ 风险评估功能开发中...');
      return;

    default:
      console.log(parsed.suggestion || '💡 请描述您的DeFi操作意图');
      return;
  }

  if (strategy) {
    console.log('\n' + formatStrategy(strategy));

    if (options.execute) {
      console.log('\n⏳ 生成执行计划...');
      const exec = await executeStrategy(strategy, { simulate: true, network: options.network });
      console.log(formatExecution(exec));
    }
  }
}

async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.log('🧠 ChainMind v0.1 — AI Intent Solver for Solana DeFi');
    console.log('');
    console.log('用法: node src/index.mjs <意图>');
    console.log('');
    console.log('示例:');
    console.log('  node src/index.mjs "把10 SOL换成USDC"');
    console.log('  node src/index.mjs "质押5 SOL到Jito"');
    console.log('  node src/index.mjs "找最高收益的SOL策略"');
    console.log('  node src/index.mjs "把50 SOL分散投资到3个协议"');
    console.log('  node src/index.mjs "查看持仓"');
    console.log('');
    console.log('选项:');
    console.log('  --execute    生成执行计划并模拟');
    console.log('  --mainnet    使用主网（默认devnet）');
    return;
  }

  const execute = args.includes('--execute');
  const network = args.includes('--mainnet') ? 'mainnet' : 'devnet';
  const intent = args.filter(a => !a.startsWith('--')).join(' ');

  console.log(`🧠 ChainMind | ${network} | ${execute ? '执行模式' : '查询模式'}\n`);
  await processIntent(intent, { execute, network });
}

main().catch(console.error);
