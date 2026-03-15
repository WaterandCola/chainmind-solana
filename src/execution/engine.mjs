// ChainMind Execution Engine
// 构建并执行Solana交易

import { Connection, PublicKey, Transaction, SystemProgram, LAMPORTS_PER_SOL, Keypair } from '@solana/web3.js';
import { readFileSync } from 'fs';
import { homedir } from 'os';

const DEVNET_RPC = 'https://api.devnet.solana.com';
const MAINNET_RPC = 'https://api.mainnet-beta.solana.com';

// 加载钱包
function loadWallet() {
  try {
    // 尝试多个路径
    const paths = [
      `${homedir()}/.config/solana/taizi-wallet.json`,
      `${homedir()}/.config/solana/id.json`
    ];
    for (const keyPath of paths) {
      try {
        const secretKey = JSON.parse(readFileSync(keyPath, 'utf-8'));
        return Keypair.fromSecretKey(Uint8Array.from(secretKey));
      } catch (_) { continue; }
    }
    return null;
  } catch (e) {
    return null;
  }
}

// 获取余额
async function getBalance(network = 'devnet') {
  const rpc = network === 'mainnet' ? MAINNET_RPC : DEVNET_RPC;
  const conn = new Connection(rpc, 'confirmed');
  const wallet = loadWallet();
  if (!wallet) return { error: '无法加载钱包' };

  const balance = await conn.getBalance(wallet.publicKey);
  return {
    address: wallet.publicKey.toBase58(),
    balance: balance / LAMPORTS_PER_SOL,
    network
  };
}

// 构建SOL转账交易（不执行）
function buildTransferTx(fromPubkey, toPubkey, amountSOL) {
  const tx = new Transaction().add(
    SystemProgram.transfer({
      fromPubkey: new PublicKey(fromPubkey),
      toPubkey: new PublicKey(toPubkey),
      lamports: Math.floor(amountSOL * LAMPORTS_PER_SOL)
    })
  );
  return tx;
}

// 模拟交易（不实际发送）
async function simulateTransaction(tx, network = 'devnet') {
  const rpc = network === 'mainnet' ? MAINNET_RPC : DEVNET_RPC;
  const conn = new Connection(rpc, 'confirmed');
  const wallet = loadWallet();
  if (!wallet) return { error: '无法加载钱包' };

  tx.feePayer = wallet.publicKey;
  tx.recentBlockhash = (await conn.getLatestBlockhash()).blockhash;

  try {
    const sim = await conn.simulateTransaction(tx);
    return {
      success: sim.value.err === null,
      logs: sim.value.logs,
      unitsConsumed: sim.value.unitsConsumed,
      error: sim.value.err
    };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

// 执行交易（真实发送）
async function executeTransaction(tx, network = 'devnet') {
  const rpc = network === 'mainnet' ? MAINNET_RPC : DEVNET_RPC;
  const conn = new Connection(rpc, 'confirmed');
  const wallet = loadWallet();
  if (!wallet) return { error: '无法加载钱包' };

  tx.feePayer = wallet.publicKey;
  tx.recentBlockhash = (await conn.getLatestBlockhash()).blockhash;
  tx.sign(wallet);

  try {
    const sig = await conn.sendRawTransaction(tx.serialize());
    await conn.confirmTransaction(sig, 'confirmed');
    return {
      success: true,
      signature: sig,
      explorer: `https://explorer.solana.com/tx/${sig}?cluster=${network}`
    };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

// 执行策略（将策略结果转为交易）
async function executeStrategy(strategy, options = { simulate: true, network: 'devnet' }) {
  const wallet = loadWallet();
  if (!wallet) return { error: '无法加载钱包' };

  const results = [];

  if (strategy.strategy === 'swap') {
    // Swap需要Jupiter API构建交易，这里先返回计划
    results.push({
      step: 1,
      action: `Swap ${strategy.from.amount} ${strategy.from.token} → ${strategy.to.token}`,
      status: 'planned',
      note: '需要Jupiter Swap API构建交易'
    });
  }

  else if (strategy.strategy === 'yield' || strategy.strategy === 'stake') {
    results.push({
      step: 1,
      action: `Deposit ${strategy.amount || 'N/A'} to ${strategy.protocol}`,
      status: 'planned',
      note: `预期APY: ${strategy.apy}%`
    });
  }

  else if (strategy.strategy === 'diversify') {
    for (let i = 0; i < strategy.allocations.length; i++) {
      const alloc = strategy.allocations[i];
      results.push({
        step: i + 1,
        action: `Deposit ${alloc.amount.toFixed(2)} SOL to ${alloc.protocol} (${alloc.type})`,
        status: 'planned',
        note: `${(alloc.allocation * 100).toFixed(0)}% allocation, ${alloc.apy}% APY`
      });
    }
  }

  // 如果是模拟模式，构建一个简单的自转账来验证钱包可用
  if (options.simulate) {
    const testTx = buildTransferTx(
      wallet.publicKey.toBase58(),
      wallet.publicKey.toBase58(),
      0.001
    );
    const simResult = await simulateTransaction(testTx, options.network);
    results.push({
      step: 'verify',
      action: '钱包验证（模拟自转账0.001 SOL）',
      status: simResult.success ? 'ok' : 'failed',
      detail: simResult
    });
  }

  return { steps: results, wallet: wallet.publicKey.toBase58() };
}

// 格式化执行结果
function formatExecution(result) {
  const lines = [];
  if (result.error) {
    lines.push(`❌ ${result.error}`);
    return lines.join('\n');
  }

  lines.push(`⚡ 执行计划 | 钱包: ${result.wallet.slice(0, 8)}...`);
  for (const step of result.steps) {
    const icon = step.status === 'ok' ? '✅' : step.status === 'failed' ? '❌' : '📋';
    lines.push(`   ${icon} Step ${step.step}: ${step.action}`);
    if (step.note) lines.push(`      ${step.note}`);
  }
  return lines.join('\n');
}

export {
  loadWallet, getBalance, buildTransferTx, simulateTransaction,
  executeTransaction, executeStrategy, formatExecution
};
