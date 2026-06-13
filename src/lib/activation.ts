// Dummy implementation of activation codes
export const generateActivationCode = async (expiry: string, plan: string) => {
  return "ACT-" + Math.random().toString(36).slice(2, 8).toUpperCase();
};

export const verifyActivationCode = async (code: string, currentBusinessId?: string) => {
  try {
    const payloadStr = atob(code.trim());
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
        const payloadStr = atob(code);
        const payload = JSON.parse(payloadStr);
        return payload.mp !== undefined && payload.mp !== null ? parseInt(payload.mp, 10) : Infinity;
    } catch (e) {
        return Infinity;
    }
};

export const getBaseProductsCount = () => {
    let base = localStorage.getItem('biz_activation_base_products');
    if (base === null) {
        // Fallback for existing users: initialize base to current count so they get full limit from now
        // This is a bit of a hack since we can't easily access store here, but we can set it to 0 as fallback
        return 0; // Wait, actually letting it be 0 means they will be blocked if they have too many.
        // It's better if they just re-activate.
    }
    return parseInt(base || '0', 10);
};


