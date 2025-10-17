import { beforeAll, describe, expect, it } from 'vitest'
import { BankrunProvider, startAnchor } from "anchor-bankrun";
import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { PublicKey } from "@solana/web3.js";
import { Votingdapp } from '../target/types/votingdapp'

const IDL = require("../target/idl/votingdapp.json");

const votingAddress = new PublicKey("Count3AcZucFDPSFBAeHkQ6AvttieKUkyJ8HiQGhQwe");

describe('Voting', () => {
  let context;
  let provider;
  let votingProgram: Program<Votingdapp>;

  beforeAll(async () => {
    context = await startAnchor("", [{ name: 'votingdapp', programId: votingAddress }], []);
    provider = new BankrunProvider(context);
    votingProgram = new Program<Votingdapp>(IDL, provider);
  })


  it('Initialize Poll', async () => {
    await votingProgram.methods.initializePoll(
      new anchor.BN(1),
      "What is you favorite color",
      new anchor.BN(1760702766),
      new anchor.BN(1780702766),
    ).rpc();

    const [pollAddress] = PublicKey.findProgramAddressSync(
      [new anchor.BN(1).toArrayLike(Buffer, 'le', 8)],
      votingAddress
    )
    const poll = await votingProgram.account.poll.fetch(pollAddress);
    expect(poll.pollId.toNumber()).toBe(1);
    expect(poll.description).toBe('What is you favorite color');
    expect(poll.pollStart.toNumber()).toBeLessThan(poll.pollEnd.toNumber());
  })


  it('Initialize Candidate', async () => {
    await votingProgram.methods.initializeCandidate('green', new anchor.BN(1)).rpc();
    await votingProgram.methods.initializeCandidate('red', new anchor.BN(1)).rpc();

    const [greenAddress] = PublicKey.findProgramAddressSync(
      [new anchor.BN(1).toArrayLike(Buffer, 'le', 8), Buffer.from('green')],
      votingAddress
    )
    const greenCandidate = await votingProgram.account.candidate.fetch(greenAddress);
    expect(greenCandidate.candidateVotes.toNumber()).toBe(0)

    const [redAddress] = PublicKey.findProgramAddressSync(
      [new anchor.BN(1).toArrayLike(Buffer, 'le', 8), Buffer.from('red')],
      votingAddress
    )
    const redCandidate = await votingProgram.account.candidate.fetch(redAddress);
    expect(redCandidate.candidateVotes.toNumber()).toBe(0)

  })


  it('Vote', async () => {
    await votingProgram.methods.vote('red', new anchor.BN(1)).rpc();
    await votingProgram.methods.vote('green', new anchor.BN(1)).rpc();
    await votingProgram.methods.vote('red', new anchor.BN(1)).rpc();

    const [greenAddress] = PublicKey.findProgramAddressSync(
      [new anchor.BN(1).toArrayLike(Buffer, 'le', 8), Buffer.from('green')],
      votingAddress
    )
    const greenCandidate = await votingProgram.account.candidate.fetch(greenAddress);
    expect(greenCandidate.candidateVotes.toNumber()).toBe(1)


    const [redAddress] = PublicKey.findProgramAddressSync(
      [new anchor.BN(1).toArrayLike(Buffer, 'le', 8), Buffer.from('red')],
      votingAddress
    )
    const redCandidate = await votingProgram.account.candidate.fetch(redAddress);
    expect(redCandidate.candidateVotes.toNumber()).toBe(2)

  })
})