import { customAlphabet } from 'nanoid';

const nanoid = customAlphabet('ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789', 6);

export function gerarCodigo(): string {
  return nanoid();
}

export function gerarToken(): string {
  return customAlphabet('abcdefghijklmnopqrstuvwxyz0123456789', 32)();
}

export function formatarPrazo(minutos: number): string {
  const agora = new Date();
  agora.setMinutes(agora.getMinutes() + minutos);
  return agora.toISOString();
}

export function prazoExpirado(prazo: string): boolean {
  return new Date(prazo) < new Date();
}

export function tempoRestante(prazo: string): string {
  const diff = new Date(prazo).getTime() - Date.now();
  if (diff <= 0) return 'Encerrada';
  const min = Math.floor(diff / 60000);
  const seg = Math.floor((diff % 60000) / 1000);
  if (min > 60) {
    const h = Math.floor(min / 60);
    return `${h}h ${min % 60}min`;
  }
  if (min > 0) return `${min}min ${seg}s`;
  return `${seg}s`;
}

export const EMOJIS_AVATAR = [
  '😎', '🤠', '🧐', '🤓', '😺', '🦊', '🐸', '🦉',
  '🐙', '🦄', '🍕', '🌮', '🍔', '🍣', '🎯', '⚡',
  '🔥', '💜', '🌈', '🎸', '🎮', '🏄', '🚀', '👻',
];

export const EMOJIS_COMIDA: Record<string, string> = {
  pizza: '🍕',
  japonesa: '🍣',
  hamburger: '🍔',
  churrasco: '🥩',
  brasileira: '🍛',
  italiana: '🍝',
  mexicana: '🌮',
  arabe: '🧆',
  chinesa: '🥡',
  vegana: '🥗',
  variado: '🍽️',
};
