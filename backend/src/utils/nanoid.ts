import { randomBytes } from 'node:crypto';

export const generateId = (size = 21) => {
  return randomBytes(size)
    .toString('base64')
    .replace(/[+/]/g, '')
    .substring(0, size);
};
