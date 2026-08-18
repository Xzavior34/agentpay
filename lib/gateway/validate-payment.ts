import { PaymentRequirement } from './types';

/** Returns true if the payment requirement has passed its expiresAt timestamp. */
export function isRequirementExpired(requirement: PaymentRequirement, now: Date = new Date()): boolean {
  const expiresAt = new Date(requirement.expiresAt).getTime();
  if (Number.isNaN(expiresAt)) {
    return true;
  }
  return now.getTime() > expiresAt;
}

/** Boundary-inclusive: returns true when now equals expiresAt exactly (still valid at boundary). */
export function isRequirementValidAt(requirement: PaymentRequirement, at: Date): boolean {
  const expiresAt = new Date(requirement.expiresAt).getTime();
  if (Number.isNaN(expiresAt)) {
    return false;
  }
  return at.getTime() <= expiresAt;
}
