/** @format */

// PolicyManager.test.ts

import { describe, it, expect, beforeEach } from "vitest";
import { stringAsciiCV, uintCV } from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_POLICY = 101;
const ERR_ALREADY_ACTIVE = 102;
const ERR_INVALID_AMOUNT = 103;
const ERR_POLICY_EXPIRED = 104;
const ERR_INVALID_COVERAGE = 105;
const ERR_INVALID_DURATION = 106;

interface Policy {
  farmer: string;
  coverageType: string;
  premium: number;
  coverageAmount: number;
  status: string;
  createdAt: number;
  expiry: number;
  claimSubmitted: boolean;
}

interface PolicyFunds {
  balance: number;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class PolicyManagerMock {
  state: {
    policyCounter: number;
    premiumFeeRate: number;
    maxCoverageAmount: number;
    authorityContract: string | null;
    policies: Map<number, Policy>;
    policyFunds: Map<number, PolicyFunds>;
  } = {
    policyCounter: 0,
    premiumFeeRate: 1000,
    maxCoverageAmount: 1000000,
    authorityContract: null,
    policies: new Map(),
    policyFunds: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1FARMER";
  stxTransfers: Array<{ amount: number; from: string; to: string | null }> = [];
  farmerRegistry: Set<string> = new Set(["ST1FARMER"]);
  payoutContract: Map<number, { farmer: string; amount: number }> = new Map();
  claimsProcessor: Map<number, { policyId: number; coverageType: string }> =
    new Map();

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      policyCounter: 0,
      premiumFeeRate: 1000,
      maxCoverageAmount: 1000000,
      authorityContract: null,
      policies: new Map(),
      policyFunds: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1FARMER";
    this.farmerRegistry = new Set(["ST1FARMER"]);
    this.stxTransfers = [];
    this.payoutContract = new Map();
    this.claimsProcessor = new Map();
  }

  isRegistered(farmer: string): Result<boolean> {
    return { ok: true, value: this.farmerRegistry.has(farmer) };
  }

  setAuthorityContract(contractPrincipal: string): Result<boolean> {
    if (contractPrincipal === "SP000000000000000000002Q6VF78") {
      return { ok: false, value: false };
    }
    if (this.state.authorityContract !== null) {
      return { ok: false, value: false };
    }
    this.state.authorityContract = contractPrincipal;
    return { ok: true, value: true };
  }

  setPremiumFeeRate(newRate: number): Result<boolean> {
    if (!this.state.authorityContract || newRate <= 0) {
      return { ok: false, value: false };
    }
    this.state.premiumFeeRate = newRate;
    return { ok: true, value: true };
  }

  setMaxCoverageAmount(newMax: number): Result<boolean> {
    if (!this.state.authorityContract || newMax <= 0) {
      return { ok: false, value: false };
    }
    this.state.maxCoverageAmount = newMax;
    return { ok: true, value: true };
  }

  createPolicy(
    coverageType: string,
    premium: number,
    coverageAmount: number,
    duration: number
  ): Result<number> {
    if (!this.farmerRegistry.has(this.caller))
      return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (!["drought", "flood", "pest"].includes(coverageType))
      return { ok: false, value: ERR_INVALID_COVERAGE };
    if (premium <= 0 || coverageAmount <= 0)
      return { ok: false, value: ERR_INVALID_AMOUNT };
    if (duration <= 0) return { ok: false, value: ERR_INVALID_DURATION };
    if (coverageAmount > this.state.maxCoverageAmount)
      return { ok: false, value: ERR_INVALID_AMOUNT };
    if (!this.state.authorityContract)
      return { ok: false, value: ERR_NOT_AUTHORIZED };

    this.stxTransfers.push({
      amount: premium,
      from: this.caller,
      to: this.state.authorityContract,
    });
    const policyId = this.state.policyCounter;
    this.state.policies.set(policyId, {
      farmer: this.caller,
      coverageType,
      premium,
      coverageAmount,
      status: "active",
      createdAt: this.blockHeight,
      expiry: this.blockHeight + duration,
      claimSubmitted: false,
    });
    this.state.policyFunds.set(policyId, { balance: premium });
    this.state.policyCounter++;
    return { ok: true, value: policyId };
  }

  cancelPolicy(policyId: number): Result<boolean> {
    const policy = this.state.policies.get(policyId);
    if (!policy) return { ok: false, value: false };
    if (policy.farmer !== this.caller) return { ok: false, value: false };
    if (policy.status !== "active") return { ok: false, value: false };
    if (this.blockHeight >= policy.expiry) return { ok: false, value: false };
    if (policy.claimSubmitted) return { ok: false, value: false };

    this.state.policies.set(policyId, { ...policy, status: "canceled" });
    const funds = this.state.policyFunds.get(policyId);
    if (funds) {
      this.payoutContract.set(policyId, {
        farmer: this.caller,
        amount: funds.balance,
      });
      this.state.policyFunds.delete(policyId);
    }
    return { ok: true, value: true };
  }

  triggerClaim(policyId: number): Result<boolean> {
    const policy = this.state.policies.get(policyId);
    if (!policy) return { ok: false, value: false };
    if (policy.farmer !== this.caller) return { ok: false, value: false };
    if (policy.status !== "active") return { ok: false, value: false };
    if (this.blockHeight >= policy.expiry) return { ok: false, value: false };
    if (policy.claimSubmitted) return { ok: false, value: false };

    this.state.policies.set(policyId, { ...policy, claimSubmitted: true });
    this.claimsProcessor.set(policyId, {
      policyId,
      coverageType: policy.coverageType,
    });
    return { ok: true, value: true };
  }

  getPolicy(policyId: number): Policy | null {
    return this.state.policies.get(policyId) || null;
  }

  getPolicyFunds(policyId: number): PolicyFunds | null {
    return this.state.policyFunds.get(policyId) || null;
  }

  getPolicyCounter(): Result<number> {
    return { ok: true, value: this.state.policyCounter };
  }
}

describe("PolicyManager", () => {
  let contract: PolicyManagerMock;

  beforeEach(() => {
    contract = new PolicyManagerMock();
    contract.reset();
  });

  it("creates a policy successfully", () => {
    contract.setAuthorityContract("ST2AUTH");
    const result = contract.createPolicy("drought", 1000, 50000, 100);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);
    const policy = contract.getPolicy(0);
    expect(policy?.farmer).toBe("ST1FARMER");
    expect(policy?.coverageType).toBe("drought");
    expect(policy?.premium).toBe(1000);
    expect(policy?.coverageAmount).toBe(50000);
    expect(policy?.status).toBe("active");
    expect(policy?.createdAt).toBe(0);
    expect(policy?.expiry).toBe(100);
    expect(policy?.claimSubmitted).toBe(false);
    const funds = contract.getPolicyFunds(0);
    expect(funds?.balance).toBe(1000);
    expect(contract.stxTransfers).toEqual([
      { amount: 1000, from: "ST1FARMER", to: "ST2AUTH" },
    ]);
  });

  it("rejects policy creation with unregistered farmer", () => {
    contract.setAuthorityContract("ST2AUTH");
    contract.farmerRegistry = new Set();
    const result = contract.createPolicy("drought", 1000, 50000, 100);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("rejects invalid coverage type", () => {
    contract.setAuthorityContract("ST2AUTH");
    const result = contract.createPolicy("storm", 1000, 50000, 100);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_COVERAGE);
  });

  it("rejects invalid premium amount", () => {
    contract.setAuthorityContract("ST2AUTH");
    const result = contract.createPolicy("drought", 0, 50000, 100);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_AMOUNT);
  });

  it("rejects invalid duration", () => {
    contract.setAuthorityContract("ST2AUTH");
    const result = contract.createPolicy("drought", 1000, 50000, 0);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_DURATION);
  });

  it("cancels a policy successfully", () => {
    contract.setAuthorityContract("ST2AUTH");
    contract.createPolicy("drought", 1000, 50000, 100);
    const result = contract.cancelPolicy(0);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const policy = contract.getPolicy(0);
    expect(policy?.status).toBe("canceled");
    expect(contract.payoutContract.get(0)).toEqual({
      farmer: "ST1FARMER",
      amount: 1000,
    });
    expect(contract.getPolicyFunds(0)).toBe(null);
  });

  it("rejects cancel by non-farmer", () => {
    contract.setAuthorityContract("ST2AUTH");
    contract.createPolicy("drought", 1000, 50000, 100);
    contract.caller = "ST2OTHER";
    const result = contract.cancelPolicy(0);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("triggers a claim successfully", () => {
    contract.setAuthorityContract("ST2AUTH");
    contract.createPolicy("drought", 1000, 50000, 100);
    const result = contract.triggerClaim(0);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const policy = contract.getPolicy(0);
    expect(policy?.claimSubmitted).toBe(true);
    expect(contract.claimsProcessor.get(0)).toEqual({
      policyId: 0,
      coverageType: "drought",
    });
  });

  it("rejects claim for expired policy", () => {
    contract.setAuthorityContract("ST2AUTH");
    contract.createPolicy("drought", 1000, 50000, 100);
    contract.blockHeight = 101;
    const result = contract.triggerClaim(0);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("sets premium fee rate successfully", () => {
    contract.setAuthorityContract("ST2AUTH");
    const result = contract.setPremiumFeeRate(2000);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.premiumFeeRate).toBe(2000);
  });
});
