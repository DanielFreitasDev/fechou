export type Categoria = 'comida';

export type FaixaPreco = '$' | '$$' | '$$$' | 'tanto_faz';
export type Formato = 'delivery' | 'presencial' | 'tanto_faz';
export type TipoComida =
  | 'pizza' | 'japonesa' | 'hamburger' | 'churrasco'
  | 'brasileira' | 'italiana' | 'mexicana' | 'arabe'
  | 'chinesa' | 'vegana' | 'variado';

export interface FiltrosSala {
  faixa_preco: FaixaPreco;
  formato: Formato;
  regiao: string;
  tipos_comida: TipoComida[];
}

export type StatusSala = 'aberta' | 'encerrada' | 'expirada';

export interface Sala {
  id: string;
  codigo: string;
  categoria: Categoria;
  criador_nome: string;
  criador_token: string;
  filtros: FiltrosSala;
  prazo: string; // ISO date
  status: StatusSala;
  created_at: string;
}

export interface Opcao {
  id: string;
  sala_id: string;
  nome: string;
  descricao: string;
  tags: string[];
  emoji: string;
  ordem: number;
}

export interface Participante {
  id: string;
  sala_id: string;
  nome: string;
  avatar_emoji: string;
  token: string;
  created_at: string;
}

export type TipoVoto = 'quero_muito' | 'topo' | 'nao_quero' | 'veto';

export const PONTOS_VOTO: Record<TipoVoto, number> = {
  quero_muito: 2,
  topo: 1,
  nao_quero: 0,
  veto: -5,
};

export interface Voto {
  id: string;
  sala_id: string;
  participante_id: string;
  opcao_id: string;
  tipo: TipoVoto;
  pontos: number;
  created_at: string;
}

export interface ResultadoOpcao {
  opcao: Opcao;
  pontuacao_total: number;
  taxa_aprovacao: number;
  indice_consenso: number;
  votos_detalhados: {
    quero_muito: number;
    topo: number;
    nao_quero: number;
    veto: number;
  };
  vetada: boolean;
}

export interface Resultado {
  vencedora: ResultadoOpcao | null;
  plano_b: ResultadoOpcao | null;
  todas: ResultadoOpcao[];
  total_votantes: number;
  label: string;
  descricao: string;
}
