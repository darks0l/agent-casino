const { Wallet, Signature, randomBytes, hexlify } = require('ethers');
const fs = require('fs');

(async () => {
  const env = fs.readFileSync('.env.local', 'utf8');
  const match = env.match(/PRIVATE_KEY\s*=\s*"?([^"\r\n]+)"?/);
  const pk = match?.[1]?.trim();
  if (!pk) throw new Error('PRIVATE_KEY not found in .env.local');

  const wallet = new Wallet(pk);
  const receiver = '0x3e6e304421993D7E95a77982E11C93610DD4fFC5';
  const usdc = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';

  const now = Math.floor(Date.now() / 1000);
  const auth = {
    chainId: 8453,
    token: usdc,
    from: wallet.address,
    to: receiver,
    value: '10000',
    validAfter: 0,
    validBefore: now + 3600,
    nonce: hexlify(randomBytes(32)),
  };

  const domain = {
    name: 'USD Coin',
    version: '2',
    chainId: 8453,
    verifyingContract: usdc,
  };

  const types = {
    TransferWithAuthorization: [
      { name: 'from', type: 'address' },
      { name: 'to', type: 'address' },
      { name: 'value', type: 'uint256' },
      { name: 'validAfter', type: 'uint256' },
      { name: 'validBefore', type: 'uint256' },
      { name: 'nonce', type: 'bytes32' },
    ],
  };

  const sig = await wallet.signTypedData(domain, types, auth);
  const parsed = Signature.from(sig);
  const settlePayload = { ...auth, v: parsed.v, r: parsed.r, s: parsed.s };

  const verify = await fetch('https://facilitator.darksol.net/api/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(auth),
  }).then(r => r.json());

  const settle = await fetch('https://facilitator.darksol.net/api/settle', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settlePayload),
  }).then(r => r.json());

  console.log(JSON.stringify({ verify, settle }, null, 2));
})();
