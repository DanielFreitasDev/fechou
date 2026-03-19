import { NextRequest } from 'next/server';
import { buscarSala, atualizarSala, buscarOpcoes, buscarVotos, buscarParticipantes } from '@/lib/db';
import { calcularResultado } from '@/lib/algoritmo';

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
  const { token } = body;

  if (token !== sala.criador_token) {
    return Response.json({ error: 'Apenas o criador pode encerrar a votação' }, { status: 403 });
  }

  if (sala.status !== 'aberta') {
    return Response.json({ error: 'Sala já encerrada' }, { status: 400 });
  }

  atualizarSala(codigo, { status: 'encerrada' });

  const opcoes = buscarOpcoes(sala.id);
  const votos = buscarVotos(sala.id);
  const participantes = buscarParticipantes(sala.id);
  const resultado = calcularResultado(opcoes, votos, participantes.length);

  return Response.json({ resultado });
}
