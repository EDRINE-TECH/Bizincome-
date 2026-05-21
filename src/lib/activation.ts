// Dummy implementation of activation codes
export const generateActivationCode = async (deviceId: string, expiry: string, plan: string) => {
  return "ACT-" + Math.random().toString(36).slice(2, 8).toUpperCase();
};

export const verifyActivationCode = async (deviceId: string, code: string) => {
  return true; // Mock true for now
};

export const getDeviceId = () => {
  let id = localStorage.getItem('POS_DEVICE_ID');
  if (!id) {
    id = "DEV-" + Math.random().toString(36).slice(2, 8).toUpperCase();
    localStorage.setItem('POS_DEVICE_ID', id);
  }
  return id;
};
