import { NextRequest } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { criarSala, adicionarOpcoes, adicionarParticipante } from '@/lib/db';
import { gerarCodigo, gerarToken, formatarPrazo } from '@/lib/utils';
import { Sala, Opcao, Participante, FiltrosSala } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      criador_nome,
      filtros,
      opcoes,
      prazo_minutos = 15,
    } = body as {
      criador_nome: string;
      filtros: FiltrosSala;
      opcoes: { nome: string; descricao?: string; tags?: string[]; emoji?: string }[];
      prazo_minutos?: number;
    };

    if (!criador_nome || !opcoes || opcoes.length < 2) {
      return Response.json(
        { error: 'Nome do criador e pelo menos 2 opções são obrigatórios' },
        { status: 400 }
      );
    }

    const salaId = uuidv4();
    const codigo = gerarCodigo();
    const criadorToken = gerarToken();

    const sala: Sala = {
      id: salaId,
      codigo,
      categoria: 'comida',
      criador_nome: criador_nome,
      criador_token: criadorToken,
      filtros: filtros || { faixa_preco: 'tanto_faz', formato: 'tanto_faz', regiao: '', tipos_comida: [] },
      prazo: formatarPrazo(prazo_minutos),
      status: 'aberta',
      created_at: new Date().toISOString(),
    };

    criarSala(sala);

    const opcoesCompletas: Opcao[] = opcoes.map(
      (op: { nome: string; descricao?: string; tags?: string[]; emoji?: string }, idx: number) => ({
        id: uuidv4(),
        sala_id: salaId,
        nome: op.nome,
        descricao: op.descricao || '',
        tags: op.tags || [],
        emoji: op.emoji || '🍽️',
        ordem: idx,
      })
    );

    adicionarOpcoes(salaId, opcoesCompletas);

    // Criador entra automaticamente como participante
    const participante: Participante = {
      id: uuidv4(),
      sala_id: salaId,
      nome: criador_nome,
      avatar_emoji: '😎',
      token: criadorToken,
      created_at: new Date().toISOString(),
    };
    adicionarParticipante(participante);

    return Response.json({
      sala: { ...sala, criador_token: undefined },
      codigo,
      criador_token: criadorToken,
      opcoes: opcoesCompletas,
    });
  } catch {
    return Response.json({ error: 'Erro ao criar sala' }, { status: 500 });
  }
}
