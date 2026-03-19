import { NextRequest } from 'next/server';
import { buscarSala, buscarOpcoes, buscarParticipantes, buscarVotos, adicionarParticipante, atualizarSala } from '@/lib/db';
import { prazoExpirado } from '@/lib/utils';
import { calcularResultado } from '@/lib/algoritmo';
import { Participante } from '@/lib/types';
import { v4 as uuidv4 } from 'uuid';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ codigo: string }> }
) {
  const { codigo } = await params;
  const sala = buscarSala(codigo);

  if (!sala) {
    return Response.json({ error: 'Sala não encontrada' }, { status: 404 });
  }

  // Verificar se expirou
  if (sala.status === 'aberta' && prazoExpirado(sala.prazo)) {
    atualizarSala(codigo, { status: 'expirada' });
    sala.status = 'expirada';
  }

  const opcoes = buscarOpcoes(sala.id);
  const participantes = buscarParticipantes(sala.id);
  const votos = buscarVotos(sala.id);

  const token = request.nextUrl.searchParams.get('token');
  const participanteAtual = token
    ? participantes.find(p => p.token === token)
    : undefined;

  const votosParticipante = participanteAtual
    ? votos.filter(v => v.participante_id === participanteAtual.id)
    : [];

  // Se a sala está encerrada ou expirada, calcular resultado
  const resultado = sala.status !== 'aberta'
    ? calcularResultado(opcoes, votos, participantes.length)
    : undefined;

  const ehCriador = token === sala.criador_token;

  return Response.json({
    sala: { ...sala, criador_token: undefined },
    opcoes,
    participantes: participantes.map(p => ({
      id: p.id,
      nome: p.nome,
      avatar_emoji: p.avatar_emoji,
    })),
    total_participantes: participantes.length,
    total_votos_completos: contarVotosCompletos(votos, opcoes.length),
    participante_atual: participanteAtual ? {
      id: participanteAtual.id,
      nome: participanteAtual.nome,
      avatar_emoji: participanteAtual.avatar_emoji,
    } : undefined,
    votos_participante: votosParticipante,
    eh_criador: ehCriador,
    resultado,
  });
}

// POST para entrar na sala
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ codigo: string }> }
) {
  const { codigo } = await params;
  const sala = buscarSala(codigo);

  if (!sala) {
    return Response.json({ error: 'Sala não encontrada' }, { status: 404 });
  }

  const body = await request.json();
  const { nome, avatar_emoji, token } = body;

  if (!nome || !token) {
    return Response.json({ error: 'Nome e token são obrigatórios' }, { status: 400 });
  }

  const participante: Participante = {
    id: uuidv4(),
    sala_id: sala.id,
    nome,
    avatar_emoji: avatar_emoji || '😎',
    token,
    created_at: new Date().toISOString(),
  };

  const result = adicionarParticipante(participante);

  return Response.json({
    participante: {
      id: result.id,
      nome: result.nome,
      avatar_emoji: result.avatar_emoji,
    },
  });
}

function contarVotosCompletos(votos: { participante_id: string }[], totalOpcoes: number): number {
  const porParticipante = new Map<string, number>();
  for (const v of votos) {
    porParticipante.set(v.participante_id, (porParticipante.get(v.participante_id) || 0) + 1);
  }
  let completos = 0;
  for (const count of porParticipante.values()) {
    if (count >= totalOpcoes) completos++;
  }
  return completos;
}
