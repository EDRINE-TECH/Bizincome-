import bcrypt from 'bcryptjs';

export const hashPin = (pin: string): string => {
  const salt = bcrypt.genSaltSync(10);
  return bcrypt.hashSync(pin, salt);
};

export const verifyPin = (pin: string, hash: string): boolean => {
  return bcrypt.compareSync(pin, hash);
};
