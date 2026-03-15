// ChainMind Strategy Optimizer
// 查询链上数据，规划最优DeFi路径

const JUPITER_QUOTE_API = 'https://quote-api.jup.ag/v6/quote';
const JUPITER_PRICE_API = 'https://api.jup.ag/price/v2';

// 已知Token Mint地址
const TOKEN_MINTS = {
  SOL: 'So11111111111111111111111111111111111111112',
  USDC: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  USDT: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
  JUP: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
  BONK: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
  RAY: '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R',
  JTO: 'jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL',
  PYTH: 'HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3',
  mSOL: 'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So',
  bSOL: 'bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1'
};

// 模拟DeFi协议收益率数据（实际应从链上查询）
const YIELD_DATA = {
  marinade: { protocol: 'Marinade', type: 'liquid_staking', token: 'SOL', apy: 7.2, tvl: 1800000000, audited: true, risk: 'low' },
  jito: { protocol: 'Jito', type: 'liquid_staking', token: 'SOL', apy: 7.8, tvl: 2100000000, audited: true, risk: 'low' },
  marginfi_sol: { protocol: 'MarginFi', type: 'lending', token: 'SOL', apy: 3.5, tvl: 450000000, audited: true, risk: 'medium' },
  marginfi_usdc: { protocol: 'MarginFi', type: 'lending', token: 'USDC', apy: 8.2, tvl: 320000000, audited: true, risk: 'medium' },
  kamino_usdc: { protocol: 'Kamino', type: 'lending', token: 'USDC', apy: 9.1, tvl: 280000000, audited: true, risk: 'medium' },
  kamino_sol: { protocol: 'Kamino', type: 'lending', token: 'SOL', apy: 4.2, tvl: 210000000, audited: true, risk: 'medium' },
  raydium_sol_usdc: { protocol: 'Raydium', type: 'lp', token: 'SOL-USDC', apy: 12.5, tvl: 95000000, audited: true, risk: 'high' },
  orca_sol_usdc: { protocol: 'Orca', type: 'lp', token: 'SOL-USDC', apy: 11.8, tvl: 78000000, audited: true, risk: 'high' }
};

// 获取Jupiter报价
async function getJupiterQuote(inputMint, outputMint, amount) {
  const lamports = Math.floor(amount * 1e9);
  const url = `${JUPITER_QUOTE_API}?inputMint=${inputMint}&outputMint=${outputMint}&amount=${lamports}&slippageBps=50`;

  try {
    const resp = await fetch(url);
    if (!resp.ok) return null;
    const data = await resp.json();
    return {
      inputAmount: amount,
      outputAmount: parseInt(data.outAmount) / 1e6,
      priceImpact: parseFloat(data.priceImpactPct),
      route: data.routePlan?.map(r => r.swapInfo?.label).filter(Boolean).join(' → ') || 'direct',
      raw: data
    };
  } catch (e) {
    return null;
  }
}

// 获取Token价格
async function getTokenPrices(tokens) {
  const ids = tokens.map(t => TOKEN_MINTS[t]).filter(Boolean).join(',');
  try {
    const resp = await fetch(`${JUPITER_PRICE_API}?ids=${ids}`);
    if (!resp.ok) return {};
    const data = await resp.json();
    const prices = {};
    for (const [mint, info] of Object.entries(data.data || {})) {
      const symbol = Object.entries(TOKEN_MINTS).find(([, m]) => m === mint)?.[0];
      if (symbol) prices[symbol] = parseFloat(info.price);
    }
    return prices;
  } catch (e) {
    return {};
  }
}

// 策略：最优Swap路由
async function optimizeSwap(fromToken, toToken, amount) {
  const inputMint = TOKEN_MINTS[fromToken];
  const outputMint = TOKEN_MINTS[toToken];
  if (!inputMint || !outputMint) return { error: `未知Token: ${fromToken} 或 ${toToken}` };

  const quote = await getJupiterQuote(inputMint, outputMint, amount);
  if (!quote) return { error: '无法获取Jupiter报价' };

  return {
    strategy: 'swap',
    from: { token: fromToken, amount },
    to: { token: toToken, amount: quote.outputAmount },
    route: quote.route,
    priceImpact: quote.priceImpact,
    estimatedFee: 0.000005 // SOL tx fee
  };
}

// 策略：最优收益
function optimizeYield(token, amount, riskLevel = 'any') {
  let candidates = Object.values(YIELD_DATA).filter(y => {
    if (token && y.token !== token && !y.token.includes(token)) return false;
    if (riskLevel === 'low' && y.risk !== 'low') return false;
    if (riskLevel === 'medium' && y.risk === 'high') return false;
    return true;
  });

  candidates.sort((a, b) => b.apy - a.apy);
  const best = candidates[0];

  if (!best) return { error: '未找到匹配的收益策略' };

  return {
    strategy: 'yield',
    protocol: best.protocol,
    type: best.type,
    token: best.token,
    apy: best.apy,
    tvl: best.tvl,
    risk: best.risk,
    amount,
    estimatedYearlyReturn: amount * (best.apy / 100),
    alternatives: candidates.slice(1, 4).map(c => ({
      protocol: c.protocol, apy: c.apy, risk: c.risk
    }))
  };
}

// 策略：分散投资
function optimizeDiversify(token, amount, targetCount = 3) {
  let candidates = Object.values(YIELD_DATA).filter(y => y.audited);
  candidates.sort((a, b) => b.apy - a.apy);

  // 按风险分散：低/中/高各选一个
  const selected = [];
  const riskBuckets = { low: [], medium: [], high: [] };
  candidates.forEach(c => riskBuckets[c.risk].push(c));

  for (const risk of ['low', 'medium', 'high']) {
    if (selected.length >= targetCount) break;
    if (riskBuckets[risk].length > 0) selected.push(riskBuckets[risk][0]);
  }

  // 补充到targetCount
  while (selected.length < targetCount && candidates.length > 0) {
    const next = candidates.find(c => !selected.includes(c));
    if (next) selected.push(next);
    else break;
  }

  const allocation = selected.map((s, i) => {
    const weight = i === 0 ? 0.5 : (0.5 / (selected.length - 1));
    return {
      protocol: s.protocol,
      type: s.type,
      token: s.token,
      apy: s.apy,
      risk: s.risk,
      allocation: weight,
      amount: amount * weight
    };
  });

  const weightedApy = allocation.reduce((sum, a) => sum + a.apy * a.allocation, 0);

  return {
    strategy: 'diversify',
    totalAmount: amount,
    allocations: allocation,
    weightedApy,
    estimatedYearlyReturn: amount * (weightedApy / 100)
  };
}

// 格式化策略结果
function formatStrategy(result) {
  const lines = [];

  if (result.error) {
    lines.push(`❌ ${result.error}`);
    return lines.join('\n');
  }

  if (result.strategy === 'swap') {
    lines.push(`💱 Swap策略`);
    lines.push(`   ${result.from.amount} ${result.from.token} → ${result.to.amount?.toFixed(4)} ${result.to.token}`);
    lines.push(`   路由: ${result.route}`);
    lines.push(`   价格影响: ${(result.priceImpact * 100).toFixed(3)}%`);
    lines.push(`   Gas费: ~${result.estimatedFee} SOL`);
  }

  else if (result.strategy === 'yield') {
    lines.push(`🌾 收益策略`);
    lines.push(`   推荐: ${result.protocol} (${result.type})`);
    lines.push(`   APY: ${result.apy}% | 风险: ${result.risk}`);
    lines.push(`   TVL: $${(result.tvl / 1e6).toFixed(0)}M`);
    lines.push(`   预估年收益: ${result.estimatedYearlyReturn.toFixed(2)} ${result.token}`);
    if (result.alternatives?.length > 0) {
      lines.push(`   备选:`);
      result.alternatives.forEach(a => {
        lines.push(`     - ${a.protocol}: ${a.apy}% (${a.risk})`);
      });
    }
  }

  else if (result.strategy === 'diversify') {
    lines.push(`🎯 分散投资策略`);
    lines.push(`   总额: ${result.totalAmount} SOL`);
    lines.push(`   加权APY: ${result.weightedApy.toFixed(1)}%`);
    lines.push(`   预估年收益: ${result.estimatedYearlyReturn.toFixed(2)} SOL`);
    lines.push(`   配置:`);
    result.allocations.forEach(a => {
      lines.push(`     ${(a.allocation * 100).toFixed(0)}% → ${a.protocol} (${a.type}) | ${a.apy}% APY | ${a.amount.toFixed(2)} SOL`);
    });
  }

  return lines.join('\n');
}

export {
  getJupiterQuote, getTokenPrices, optimizeSwap, optimizeYield,
  optimizeDiversify, formatStrategy, TOKEN_MINTS, YIELD_DATA
};
