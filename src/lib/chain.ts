import { ethers } from "ethers";

const USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
const USDC_DECIMALS = 6;
const MIN_HOUSE_BALANCE_USDC = 2; // House must have >$2 to accept bets

const ERC20_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function transfer(address to, uint256 value) returns (bool)"
] as const;

const CLAWSINO_ABI = [
  "function placeBetForAgent(uint8 gameType, bytes betParams, address agentWallet) external returns (uint256 betId, bool won, uint256 payout, uint256 randomWord)",
  "function isHouseOpen() view returns (bool)",
  "function houseBalance() view returns (uint256)",
  "function bets(uint256) view returns (uint256 id, address agentWallet, uint8 gameType, bytes betParams, uint256 randomWord, bool settled, bool won, uint256 payout, uint256 timestamp)",
  "event BetSettled(uint256 indexed betId, address indexed agent, bool won, uint256 payout, uint256 randomWord)"
] as const;

function appendDataSuffix(callData: string, suffix?: string): string {
  if (!suffix) return callData;
  const clean = suffix.startsWith("0x") ? suffix.slice(2) : suffix;
  if (!/^[0-9a-fA-F]*$/.test(clean) || clean.length % 2 !== 0) {
    throw new Error("Invalid BASE_8021_SUFFIX hex");
  }
  return `${callData}${clean}`;
}

function getBase8021Suffix(): string {
  return process.env.BASE_8021_SUFFIX || process.env.BUILDER_CODE_SUFFIX || "";
}

export function getProvider() {
  const rpc = process.env.BASE_RPC_URL;
  if (!rpc) {
    throw new Error("BASE_RPC_URL is not configured.");
  }
  return new ethers.JsonRpcProvider(rpc);
}

export function getSigner() {
  const privateKey = process.env.PRIVATE_KEY;
  if (!privateKey) {
    throw new Error("PRIVATE_KEY is not configured.");
  }
  return new ethers.Wallet(privateKey, getProvider());
}

export function toPseudoTxHash(seed: string): string {
  return ethers.keccak256(ethers.toUtf8Bytes(seed));
}

export type OnChainBetResult = {
  txHash: string;
  betId?: string;
  onChainWon?: boolean;
  onChainPayout?: string;
  randomWord?: string;
};

function parseBetSettledFromReceipt(
  contract: ethers.Contract,
  receipt: ethers.TransactionReceipt | null
): Omit<OnChainBetResult, "txHash"> {
  if (!receipt) return {};

  for (const log of receipt.logs) {
    try {
      const parsed = contract.interface.parseLog(log);
      if (parsed?.name !== "BetSettled") continue;
      const [betId, , won, payout, randomWord] = parsed.args;
      return {
        betId: betId.toString(),
        onChainWon: won,
        onChainPayout: ethers.formatUnits(payout, USDC_DECIMALS),
        randomWord: randomWord.toString(),
      };
    } catch {
      // ignore unrelated logs
    }
  }

  return {};
}

export async function placeBetOnChain(
  gameType: number,
  betParamsEncoded: string,
  agentWallet: string
): Promise<OnChainBetResult> {
  const signer = getSigner();
  const contract = getClawsinoContract(signer);
  if (!contract) {
    throw new Error("HOUSE_CONTRACT_ADDRESS is not configured.");
  }

  try {
    const suffix = getBase8021Suffix();

    if (suffix) {
      const encoded = contract.interface.encodeFunctionData("placeBetForAgent", [
        gameType,
        betParamsEncoded,
        agentWallet,
      ]);
      const tx = await signer.sendTransaction({
        to: await contract.getAddress(),
        data: appendDataSuffix(encoded, suffix),
        gasLimit: 500000,
      });
      const receipt = await tx.wait();
      return {
        txHash: receipt?.hash ?? tx.hash,
        ...parseBetSettledFromReceipt(contract, receipt),
      };
    }

    const tx = await contract.placeBetForAgent(gameType, betParamsEncoded, agentWallet, { gasLimit: 500000 });
    const receipt = await tx.wait();
    return {
      txHash: receipt?.hash ?? tx.hash,
      ...parseBetSettledFromReceipt(contract, receipt),
    };
  } catch (err) {
    console.error("On-chain bet failed:", err);
    throw err instanceof Error ? err : new Error("On-chain bet failed");
  }
}

export async function sendPayoutTx(
  recipient: string,
  payoutUsdc: string,
  betId: string
): Promise<string> {
  if (Number(payoutUsdc) <= 0) {
    return toPseudoTxHash(`${betId}|payout|0`);
  }
  // In on-chain mode, payout happens in the contract transaction itself.
  return toPseudoTxHash(`${betId}|${recipient}|${payoutUsdc}|payout-record`);
}

export function getClawsinoContract(signerOrProvider?: ethers.Signer | ethers.Provider) {
  const addr = process.env.HOUSE_CONTRACT_ADDRESS;
  if (!addr || addr === "0x0000000000000000000000000000000000000000") return null;
  return new ethers.Contract(addr, CLAWSINO_ABI, signerOrProvider ?? getProvider());
}

export async function getHouseBalanceUsdc(): Promise<number> {
  try {
    const contract = getClawsinoContract();
    if (!contract) return 0;
    const balance = await contract.houseBalance();
    return Number(ethers.formatUnits(balance, USDC_DECIMALS));
  } catch {
    // Fallback: check USDC balance of contract address directly
    try {
      const addr = process.env.HOUSE_CONTRACT_ADDRESS!;
      const provider = getProvider();
      const usdc = new ethers.Contract(USDC_ADDRESS, ERC20_ABI, provider);
      const balance = await usdc.balanceOf(addr);
      return Number(ethers.formatUnits(balance, USDC_DECIMALS));
    } catch {
      return 0;
    }
  }
}

export async function isHouseOpen(): Promise<boolean> {
  const balance = await getHouseBalanceUsdc();
  return balance >= MIN_HOUSE_BALANCE_USDC;
}

export async function sendUsdcPayout(recipient: string, amountUsdc: number): Promise<string> {
  if (amountUsdc <= 0) return toPseudoTxHash(`nopayout|${recipient}`);

  const signer = getSigner();
  const usdc = new ethers.Contract(USDC_ADDRESS, ERC20_ABI, signer);
  const amount = ethers.parseUnits(amountUsdc.toFixed(USDC_DECIMALS), USDC_DECIMALS);
  const tx = await usdc.transfer(recipient, amount);
  const receipt = await tx.wait();
  return receipt?.hash ?? tx.hash;
}

export function toBasescanTxUrl(hash: string): string {
  const root = process.env.NEXT_PUBLIC_BASESCAN_URL || "https://basescan.org";
  return `${root}/tx/${hash}`;
}
