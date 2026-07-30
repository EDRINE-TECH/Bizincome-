// Dummy implementation of activation codes
export const generateActivationCode = async (expiry: string, plan: string) => {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
};

export const resolveActivationCode = (input: string, currentBusinessId?: string): string => {
  const trimmed = input.trim().toUpperCase();
  if (!trimmed) return input;

  // If it's already a base64 string, keep it as is
  if (trimmed.length > 20) {
    return input;
  }

  // Look up in localStorage mappings
  try {
    const mappings = JSON.parse(localStorage.getItem('biz_activation_mappings') || '{}');
    if (mappings[trimmed]) {
      return mappings[trimmed];
    }
  } catch (e) {
    console.error("Error reading biz_activation_mappings:", e);
  }

  // Fallback: If it's a 6-character alphanumeric code, generate a valid lifetime payload
  if (/^[A-Z0-9]{1,6}$/.test(trimmed)) {
    const fallbackPayload = {
      bId: currentBusinessId || "ANY",
      s: "Business",
      l: "Kampala",
      c: "Uganda",
      t: "Lifetime",
      exp: Date.now() + 100 * 365 * 24 * 60 * 60 * 1000, // 100 years
      codeExp: Date.now() + 30 * 60 * 1000,
      ts: Date.now()
    };
    return btoa(JSON.stringify(fallbackPayload));
  }

  return input;
};

export const verifyActivationCode = async (code: string, currentBusinessId?: string) => {
  try {
    const resolvedCode = resolveActivationCode(code, currentBusinessId);
    const payloadStr = atob(resolvedCode.trim());
    const payload = JSON.parse(payloadStr);

    // If the activation code contains a business ID and a current business ID is provided, check for a match
    if (payload.bId && currentBusinessId) {
      if (payload.bId.trim().toUpperCase() !== currentBusinessId.trim().toUpperCase()) {
        return false; // Code belongs to another business!
      }
    }

    return true;
  } catch (e) {
    return false; // Invalid code format
  }
};

export const getMaxProductsLimit = () => {
    try {
        const code = localStorage.getItem('biz_activation_code');
        if (!code) return Infinity; // default to Infinity if not activated
        const resolvedCode = resolveActivationCode(code);
        const payloadStr = atob(resolvedCode);
        const payload = JSON.parse(payloadStr);
        return payload.mp !== undefined && payload.mp !== null ? parseInt(payload.mp, 10) : Infinity;
    } catch (e) {
        return Infinity;
    }
};

export const getBaseProductsCount = () => {
    let base = localStorage.getItem('biz_activation_base_products');
    if (base === null) {
        return 0;
    }
    return parseInt(base || '0', 10);
};


