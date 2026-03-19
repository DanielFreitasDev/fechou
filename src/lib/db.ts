// In-memory database for MVP (replace with Supabase later)
import { Sala, Opcao, Participante, Voto } from './types';

interface DB {
  salas: Map<string, Sala>;
  opcoes: Map<string, Opcao[]>;
  participantes: Map<string, Participante[]>;
  votos: Map<string, Voto[]>;
}

const db: DB = {
  salas: new Map(),
  opcoes: new Map(),
  participantes: new Map(),
  votos: new Map(),
};

// Salas
export function criarSala(sala: Sala): Sala {
  db.salas.set(sala.codigo, sala);
  db.opcoes.set(sala.id, []);
  db.participantes.set(sala.id, []);
  db.votos.set(sala.id, []);
  return sala;
}

export function buscarSala(codigo: string): Sala | undefined {
  return db.salas.get(codigo);
}

export function atualizarSala(codigo: string, updates: Partial<Sala>): Sala | undefined {
  const sala = db.salas.get(codigo);
  if (!sala) return undefined;
  const updated = { ...sala, ...updates };
  db.salas.set(codigo, updated);
  return updated;
}

// Opcoes
export function adicionarOpcoes(salaId: string, opcoes: Opcao[]): void {
  db.opcoes.set(salaId, opcoes);
}

export function buscarOpcoes(salaId: string): Opcao[] {
  return db.opcoes.get(salaId) || [];
}

// Participantes
export function adicionarParticipante(participante: Participante): Participante {
  const lista = db.participantes.get(participante.sala_id) || [];
  const existente = lista.find(p => p.token === participante.token);
  if (existente) return existente;
  lista.push(participante);
  db.participantes.set(participante.sala_id, lista);
  return participante;
}

export function buscarParticipantes(salaId: string): Participante[] {
  return db.participantes.get(salaId) || [];
}

export function buscarParticipantePorToken(salaId: string, token: string): Participante | undefined {
  const lista = db.participantes.get(salaId) || [];
  return lista.find(p => p.token === token);
}

// Votos
export function registrarVoto(voto: Voto): Voto {
  const lista = db.votos.get(voto.sala_id) || [];
  const idx = lista.findIndex(
    v => v.participante_id === voto.participante_id && v.opcao_id === voto.opcao_id
  );
  if (idx >= 0) {
    lista[idx] = voto;
  } else {
    lista.push(voto);
  }
  db.votos.set(voto.sala_id, lista);
  return voto;
}

export function buscarVotos(salaId: string): Voto[] {
  return db.votos.get(salaId) || [];
}

export function buscarVotosPorParticipante(salaId: string, participanteId: string): Voto[] {
  const lista = db.votos.get(salaId) || [];
  return lista.filter(v => v.participante_id === participanteId);
}
