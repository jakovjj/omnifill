import { createHash } from 'node:crypto';

// The sessions table holds this, never the token itself.
export const storedToken = token => `h1:${createHash('sha256').update(token).digest('hex')}`;
