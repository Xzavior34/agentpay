import { NextRequest, NextResponse } from 'next/server';
import { Connection, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { getRpcEndpoint } from '@/lib/solana/config';
import { getSolBalance } from '@/lib/solana/balance';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { address, network = 'solana-devnet' } = await req.json();

    if (!address) {
      return NextResponse.json({ status: 400, error: 'Address required' }, { status: 400 });
    }

    let pubkey: PublicKey;
    try {
      pubkey = new PublicKey(address);
    } catch {
      return NextResponse.json({ status: 400, error: 'Invalid Solana address' }, { status: 400 });
    }

    const connection = new Connection(getRpcEndpoint(network), 'confirmed');

    const balanceBefore = await getSolBalance(pubkey, network, connection);

    let signature: string;
    try {
      signature = await connection.requestAirdrop(pubkey, 1 * LAMPORTS_PER_SOL);
      const latest = await connection.getLatestBlockhash('confirmed');
      await connection.confirmTransaction(
        { signature, blockhash: latest.blockhash, lastValidBlockHeight: latest.lastValidBlockHeight },
        'confirmed'
      );
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      return NextResponse.json(
        {
          status: 503,
          success: false,
          error: 'Airdrop Failed',
          message: `Solana Devnet airdrop failed (often rate-limited): ${message}`,
        },
        { status: 503 }
      );
    }

    const balanceAfter = await getSolBalance(pubkey, network, connection);
    const funded = balanceAfter > balanceBefore;

    if (!funded) {
      return NextResponse.json(
        {
          status: 503,
          success: false,
          error: 'Funding Not Verified',
          message: 'Airdrop submitted but on-chain balance did not increase. Try again in a moment.',
          signature,
          balanceBefore,
          balanceAfter,
        },
        { status: 503 }
      );
    }

    return NextResponse.json({
      status: 200,
      success: true,
      message: 'Devnet SOL airdrop confirmed and balance verified on-chain.',
      signature,
      address,
      balanceBefore,
      balanceAfter,
      network,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      {
        status: 500,
        error: 'Faucet Error',
        message,
      },
      { status: 500 }
    );
  }
}
