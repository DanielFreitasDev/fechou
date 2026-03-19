import { Opcao, Voto, Resultado, ResultadoOpcao, TipoVoto } from './types';

export function calcularResultado(
  opcoes: Opcao[],
  votos: Voto[],
  totalVotantes: number
): Resultado {
  if (totalVotantes === 0 || opcoes.length === 0) {
    return {
      vencedora: null,
      plano_b: null,
      todas: [],
      total_votantes: 0,
      label: 'Ninguém votou ainda',
      descricao: 'Aguardando votos...',
    };
  }

  const resultados: ResultadoOpcao[] = opcoes.map(opcao => {
    const votosOpcao = votos.filter(v => v.opcao_id === opcao.id);

    const detalhados = {
      quero_muito: votosOpcao.filter(v => v.tipo === 'quero_muito').length,
      topo: votosOpcao.filter(v => v.tipo === 'topo').length,
      nao_quero: votosOpcao.filter(v => v.tipo === 'nao_quero').length,
      veto: votosOpcao.filter(v => v.tipo === 'veto').length,
    };

    const vetada = detalhados.veto > 0;
    const pontuacao_total = votosOpcao.reduce((acc, v) => acc + v.pontos, 0);
    const aprovacoes = detalhados.quero_muito + detalhados.topo;
    const taxa_aprovacao = totalVotantes > 0 ? aprovacoes / totalVotantes : 0;

    // Consenso: baseado na variância dos votos
    const pontosArray = votosOpcao.map(v => v.pontos);
    const indice_consenso = calcularConsenso(pontosArray);

    return {
      opcao,
      pontuacao_total,
      taxa_aprovacao,
      indice_consenso,
      votos_detalhados: detalhados,
      vetada,
    };
  });

  // Ordenar: não-vetadas primeiro, depois por pontuação, depois por aprovação, depois por consenso
  resultados.sort((a, b) => {
    if (a.vetada !== b.vetada) return a.vetada ? 1 : -1;
    if (b.pontuacao_total !== a.pontuacao_total) return b.pontuacao_total - a.pontuacao_total;
    if (b.taxa_aprovacao !== a.taxa_aprovacao) return b.taxa_aprovacao - a.taxa_aprovacao;
    return b.indice_consenso - a.indice_consenso;
  });

  const naoVetadas = resultados.filter(r => !r.vetada);
  const vencedora = naoVetadas[0] || null;
  const plano_b = naoVetadas[1] || null;

  const { label, descricao } = gerarLabel(vencedora, plano_b, totalVotantes, resultados);

  return {
    vencedora,
    plano_b,
    todas: resultados,
    total_votantes: totalVotantes,
    label,
    descricao,
  };
}

function calcularConsenso(pontos: number[]): number {
  if (pontos.length <= 1) return 1;
  const media = pontos.reduce((a, b) => a + b, 0) / pontos.length;
  const variancia = pontos.reduce((acc, p) => acc + Math.pow(p - media, 2), 0) / pontos.length;
  const maxVariancia = 4; // max possível entre -5 e 2
  return Math.max(0, 1 - variancia / maxVariancia);
}

function gerarLabel(
  vencedora: ResultadoOpcao | null,
  plano_b: ResultadoOpcao | null,
  totalVotantes: number,
  todas: ResultadoOpcao[]
): { label: string; descricao: string } {
  if (!vencedora) {
    if (todas.every(r => r.vetada)) {
      return {
        label: 'Tudo vetado!',
        descricao: 'O grupo vetou todas as opções. Hora de pensar em alternativas!',
      };
    }
    return {
      label: 'Sem decisão',
      descricao: 'Não foi possível chegar a uma decisão.',
    };
  }

  // Todos votaram "quero muito"
  if (vencedora.votos_detalhados.quero_muito === totalVotantes) {
    return {
      label: 'Unânime! Milagre!',
      descricao: `Todo mundo quer muito ${vencedora.opcao.nome}. Isso é raro!`,
    };
  }

  // Consenso alto
  if (vencedora.taxa_aprovacao >= 0.85) {
    return {
      label: 'Consenso raro detectado!',
      descricao: `${Math.round(vencedora.taxa_aprovacao * 100)}% do grupo topou ${vencedora.opcao.nome}.`,
    };
  }

  if (vencedora.taxa_aprovacao >= 0.7) {
    return {
      label: 'Boa concordância!',
      descricao: `${Math.round(vencedora.taxa_aprovacao * 100)}% do grupo aprovou ${vencedora.opcao.nome}.`,
    };
  }

  // Vitória apertada
  if (plano_b && vencedora.pontuacao_total - plano_b.pontuacao_total <= 1) {
    return {
      label: 'Foi por pouco!',
      descricao: `${vencedora.opcao.nome} ganhou por quase nada de ${plano_b.opcao.nome}.`,
    };
  }

  // Grupo dividido
  if (vencedora.taxa_aprovacao < 0.5) {
    return {
      label: 'Grupo dividido',
      descricao: `Difícil consenso, mas ${vencedora.opcao.nome} foi a menos rejeitada.`,
    };
  }

  return {
    label: 'Decisão tomada!',
    descricao: `${vencedora.opcao.nome} foi a escolha do grupo.`,
  };
}
