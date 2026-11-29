// Tipos compartilhados entre servidor e front.

export type AckError = { ok: false; error: string; code?: string; suggestion?: string };
export type Ack<T = object> = ({ ok: true } & T) | AckError;
