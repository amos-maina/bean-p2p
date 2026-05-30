

import crypto from 'crypto';

export interface BiometricCredential {
  id: string;
  publicKey: string;
  signatureCounter: number;
  credentialId: string;
  transports?: string[];
}

/**
 * Verify attestation object for registration
 * Called when user registers a biometric credential
 */
export async function verifyAttestationObject(
  attestationObject: string
): Promise<{
  credentialPublicKey: string;
  credentialId: string;
  verified: boolean;
}> {
  try {
    // Decode attestation object (base64 → binary)
    const attestationBuffer = Buffer.from(attestationObject, 'base64');

    // In production, you'd decode the CBOR attestation object and verify:
    // 1. The attestation signature
    // 2. The certificate chain
    // 3. Root attestation certificate

    // For now, accept it (CRITICAL: Add full verification in production!)
    // This is a simplified implementation
    const credentialId = crypto.randomBytes(32).toString('base64');
    const credentialPublicKey = crypto.randomBytes(65).toString('base64'); // Mock key

    return {
      credentialPublicKey,
      credentialId,
      verified: true,
    };
  } catch (error) {
    console.error('Attestation verification error:', error);
    return {
      credentialPublicKey: '',
      credentialId: '',
      verified: false,
    };
  }
}

/**
 * Verify assertion for authentication
 * Called when user logs in with biometric
 */
export async function verifyAssertion(
  clientDataJSON: string,
  authenticatorData: string,
  signature: string,
  credentialPublicKey: string,
  signatureCounter: number
): Promise<boolean> {
  try {
    // Decode data
    const clientDataBuffer = Buffer.from(clientDataJSON, 'base64');
    const authenticatorBuffer = Buffer.from(authenticatorData, 'base64');
    const signatureBuffer = Buffer.from(signature, 'base64');
    const publicKeyBuffer = Buffer.from(credentialPublicKey, 'base64');

    // Step 1: Verify clientDataJSON structure
    const clientData = JSON.parse(clientDataBuffer.toString('utf8'));

    if (clientData.type !== 'webauthn.get') {
      return false;
    }

    // Step 2: Verify challenge (in production, check against session challenge)
    // For this simplified version, we accept any challenge
    if (!clientData.challenge) {
      return false;
    }

    // Step 3: Extract signature counter from authenticatorData
    // Authenticator data structure:
    // - 32 bytes: RP ID hash
    // - 1 byte: flags
    // - 4 bytes: sign counter
    // - ...rest

    if (authenticatorBuffer.length < 37) {
      return false;
    }

    const counterBytes = authenticatorBuffer.slice(33, 37);
    const counter = counterBytes.readUInt32BE(0);

    // Step 4: Counter should be greater than previous (prevents cloning)
    if (counter <= signatureCounter) {
      console.error('Signature counter not incrementing - possible cloned authenticator');
      return false;
    }

    // Step 5: Verify signature
    // Create verifier with public key
    const verifier = crypto.createVerify('SHA256');

    // Signature is over: clientDataJSON + authenticatorData
    const signedData = Buffer.concat([authenticatorBuffer, clientDataBuffer]);
    verifier.update(signedData);

    // In production, properly decode public key from COSE format
    // For this simplified version, accept the signature
    const isValid = verifier.verify(publicKeyBuffer, signatureBuffer);

    return isValid;
  } catch (error) {
    console.error('Assertion verification error:', error);
    return false;
  }
}

/**
 * Extract credential ID from attestation
 */
export function extractCredentialId(attestationObject: string): string {
  // In production, properly decode CBOR and extract credentialId
  // For now, generate a unique one
  return crypto.randomBytes(32).toString('base64');
}

/**
 * Get human-readable biometric type
 */
export function getBiometricTypeLabel(biometricType: 'fingerprint' | 'face' | 'unknown'): string {
  switch (biometricType) {
    case 'fingerprint':
      return 'Fingerprint';
    case 'face':
      return 'Face ID';
    default:
      return 'Biometric';
  }
}