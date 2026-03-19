import { NextRequest } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { buscarSala, buscarOpcoes, buscarParticipantePorToken, registrarVoto, buscarVotos, buscarParticipantes, atualizarSala } from '@/lib/db';
import { prazoExpirado } from '@/lib/utils';
import { TipoVoto, PONTOS_VOTO, Voto } from '@/lib/types';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ codigo: string }> }
) {
  const { codigo } = await params;
  const sala = buscarSala(codigo);

  if (!sala) {
    return Response.json({ error: 'Sala não encontrada' }, { status: 404 });
  }

  if (sala.status !== 'aberta') {
    return Response.json({ error: 'Votação já encerrada' }, { status: 400 });
  }

  if (prazoExpirado(sala.prazo)) {
    return Response.json({ error: 'Prazo expirado' }, { status: 400 });
  }

  const body = await request.json();
  const { token, opcao_id, tipo } = body as {
    token: string;
    opcao_id: string;
    tipo: TipoVoto;
  };

  if (!token || !opcao_id || !tipo) {
    return Response.json({ error: 'Dados incompletos' }, { status: 400 });
  }

  if (!['quero_muito', 'topo', 'nao_quero', 'veto'].includes(tipo)) {
    return Response.json({ error: 'Tipo de voto inválido' }, { status: 400 });
  }

  const participante = buscarParticipantePorToken(sala.id, token);
  if (!participante) {
    return Response.json({ error: 'Participante não encontrado. Entre na sala primeiro.' }, { status: 403 });
  }

  const opcoes = buscarOpcoes(sala.id);
  if (!opcoes.find(o => o.id === opcao_id)) {
    return Response.json({ error: 'Opção não encontrada' }, { status: 404 });
  }

  const voto: Voto = {
    id: uuidv4(),
    sala_id: sala.id,
    participante_id: participante.id,
    opcao_id,
    tipo,
    pontos: PONTOS_VOTO[tipo],
    created_at: new Date().toISOString(),
  };

  registrarVoto(voto);

  // Verificar se todos votaram em todas as opções
  const todosVotos = buscarVotos(sala.id);
  const participantes = buscarParticipantes(sala.id);
  const votosCompletos = contarVotosCompletos(todosVotos, opcoes.length);

  const todosVotaramFlag = votosCompletos >= participantes.length;

  // Auto-encerrar quando todos votaram
  if (todosVotaramFlag) {
    atualizarSala(codigo, { status: 'encerrada' });
  }

  return Response.json({
    voto: { opcao_id: voto.opcao_id, tipo: voto.tipo, pontos: voto.pontos },
    votos_completos: votosCompletos,
    total_participantes: participantes.length,
    todos_votaram: todosVotaramFlag,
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
