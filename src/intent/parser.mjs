// ChainMind Intent Parser
// 将自然语言转换为结构化DeFi操作指令

const INTENT_TYPES = {
  SWAP: 'swap',
  STAKE: 'stake',
  LEND: 'lend',
  YIELD: 'yield_farm',
  DIVERSIFY: 'diversify',
  BRIDGE: 'bridge',
  PORTFOLIO: 'portfolio_check',
  RISK: 'risk_assess'
};

const TOKEN_ALIASES = {
  'sol': 'SOL', 'solana': 'SOL',
  'usdc': 'USDC', 'usdt': 'USDT',
  'jup': 'JUP', 'jupiter': 'JUP',
  'bonk': 'BONK',
  'ray': 'RAY', 'raydium': 'RAY',
  'jto': 'JTO', 'jito': 'JTO',
  'pyth': 'PYTH',
  'msol': 'mSOL', 'marinade': 'mSOL',
  'bsol': 'bSOL', 'blaze': 'bSOL',
  'eth': 'ETH', 'ethereum': 'ETH',
  'btc': 'BTC', 'bitcoin': 'BTC',
  'stable': 'USDC', 'stablecoin': 'USDC',
  'usdx': 'USDX'
};

const PROTOCOL_MAP = {
  'jupiter': { name: 'Jupiter', type: 'dex', url: 'https://jup.ag' },
  'raydium': { name: 'Raydium', type: 'dex', url: 'https://raydium.io' },
  'marinade': { name: 'Marinade', type: 'staking', url: 'https://marinade.finance' },
  'drift': { name: 'Drift', type: 'perps', url: 'https://drift.trade' },
  'marginfi': { name: 'MarginFi', type: 'lending', url: 'https://marginfi.com' },
  'kamino': { name: 'Kamino', type: 'lending', url: 'https://kamino.finance' },
  'jito': { name: 'Jito', type: 'staking', url: 'https://jito.network' },
  'orca': { name: 'Orca', type: 'dex', url: 'https://orca.so' }
};

// 规则引擎：快速解析常见意图模式（不需要LLM）
function parseIntentLocal(text) {
  const lower = text.toLowerCase().trim();
  const result = { raw: text, confidence: 0, intent: null, params: {} };

  // 提取数字
  const amountMatch = lower.match(/(\d+\.?\d*)\s*(sol|usdc|usdt|jup|bonk|ray|jto|pyth|eth|btc|msol|bsol)/i);
  if (amountMatch) {
    result.params.amount = parseFloat(amountMatch[1]);
    result.params.fromToken = TOKEN_ALIASES[amountMatch[2].toLowerCase()] || amountMatch[2].toUpperCase();
  }

  // 纯数字（默认SOL）
  if (!amountMatch) {
    const numMatch = lower.match(/(\d+\.?\d*)/);
    if (numMatch) {
      result.params.amount = parseFloat(numMatch[1]);
      result.params.fromToken = 'SOL';
    }
  }

  // SWAP意图
  if (/swap|换|兑换|convert|exchange|买|buy|sell|卖/.test(lower)) {
    result.intent = INTENT_TYPES.SWAP;
    result.confidence = 0.85;

    // "换成X" / "to X" / "into X"
    const toMatch = lower.match(/(?:to|成|为|into|换成)\s*(\w+)/i);
    if (toMatch) {
      const candidate = toMatch[1].toLowerCase();
      if (TOKEN_ALIASES[candidate]) {
        result.params.toToken = TOKEN_ALIASES[candidate];
      } else {
        result.params.toToken = candidate.toUpperCase();
      }
    }

    // "swap X to Y" 完整模式
    const swapMatch = lower.match(/(?:swap|换|兑换|convert)\s+.*?(?:to|成|为|into|换成)\s+(\w+)/i);
    if (swapMatch) {
      result.params.toToken = TOKEN_ALIASES[swapMatch[1].toLowerCase()] || swapMatch[1].toUpperCase();
    }

    // "buy X" / "买X" — toToken是买的东西，fromToken默认SOL
    const buyMatch = lower.match(/(?:buy|买)\s+(?:\d+\.?\d*\s*)?(\w+)/i);
    if (buyMatch) {
      const target = buyMatch[1].toLowerCase();
      // 如果匹配到的是数字后面的token名
      if (TOKEN_ALIASES[target]) {
        result.params.toToken = TOKEN_ALIASES[target];
      }
      if (!result.params.fromToken) result.params.fromToken = 'SOL';
    }
  }

  // STAKE意图
  else if (/stake|质押|staking|delegate/.test(lower)) {
    result.intent = INTENT_TYPES.STAKE;
    result.confidence = 0.85;
    if (!result.params.fromToken) result.params.fromToken = 'SOL';

    if (/marinade|msol/.test(lower)) result.params.protocol = 'marinade';
    else if (/jito|jto/.test(lower)) result.params.protocol = 'jito';
    else if (/blaze|bsol/.test(lower)) result.params.protocol = 'blaze';
  }

  // YIELD意图
  else if (/yield|收益|farm|farming|apy|apr|利息|earn/.test(lower)) {
    result.intent = INTENT_TYPES.YIELD;
    result.confidence = 0.8;
    if (/highest|最高|best|最好|max/.test(lower)) result.params.optimize = 'max_yield';
    if (/safe|安全|low.?risk|低风险/.test(lower)) result.params.riskLevel = 'low';
  }

  // DIVERSIFY意图
  else if (/diversif|分散|分配|spread|allocat|配置/.test(lower)) {
    result.intent = INTENT_TYPES.DIVERSIFY;
    result.confidence = 0.8;
    const countMatch = lower.match(/(\d+)\s*(?:个|种|protocols?|协议)/);
    if (countMatch) result.params.targetCount = parseInt(countMatch[1]);
  }

  // PORTFOLIO意图
  else if (/portfolio|持仓|余额|balance|资产|holdings/.test(lower)) {
    result.intent = INTENT_TYPES.PORTFOLIO;
    result.confidence = 0.9;
  }

  // RISK意图
  else if (/risk|风险|安全|audit|审计|rug/.test(lower)) {
    result.intent = INTENT_TYPES.RISK;
    result.confidence = 0.8;
  }

  // 未识别
  if (!result.intent) {
    result.intent = 'unknown';
    result.confidence = 0;
    result.suggestion = '请描述您想执行的DeFi操作，例如："把10 SOL换成USDC" 或 "质押50 SOL到Marinade"';
  }

  return result;
}

// 格式化解析结果
function formatIntent(parsed) {
  const lines = [];
  lines.push(`🧠 意图识别: ${parsed.intent} (置信度: ${(parsed.confidence * 100).toFixed(0)}%)`);

  if (parsed.params.amount) lines.push(`   💰 数量: ${parsed.params.amount} ${parsed.params.fromToken || ''}`);
  if (parsed.params.toToken) lines.push(`   🎯 目标: ${parsed.params.toToken}`);
  if (parsed.params.protocol) lines.push(`   📦 协议: ${parsed.params.protocol}`);
  if (parsed.params.optimize) lines.push(`   ⚡ 优化: ${parsed.params.optimize}`);
  if (parsed.params.riskLevel) lines.push(`   🛡️ 风险: ${parsed.params.riskLevel}`);
  if (parsed.params.targetCount) lines.push(`   🔢 目标数: ${parsed.params.targetCount}`);
  if (parsed.suggestion) lines.push(`   💡 ${parsed.suggestion}`);

  return lines.join('\n');
}

export { parseIntentLocal, formatIntent, INTENT_TYPES, TOKEN_ALIASES, PROTOCOL_MAP };
