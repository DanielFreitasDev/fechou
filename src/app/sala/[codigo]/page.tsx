'use client';

import { useState, useEffect, useCallback, use } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { tempoRestante, EMOJIS_AVATAR } from '@/lib/utils';
import { gerarToken } from '@/lib/utils';
import { Opcao, TipoVoto, Resultado } from '@/lib/types';

type Fase = 'entrar' | 'votar' | 'aguardar' | 'resultado';

interface SalaData {
  sala: {
    id: string;
    codigo: string;
    categoria: string;
    criador_nome: string;
    filtros: Record<string, unknown>;
    prazo: string;
    status: string;
  };
  opcoes: Opcao[];
  participantes: { id: string; nome: string; avatar_emoji: string }[];
  total_participantes: number;
  total_votos_completos: number;
  participante_atual?: { id: string; nome: string; avatar_emoji: string };
  votos_participante: { opcao_id: string; tipo: TipoVoto }[];
  eh_criador: boolean;
  resultado?: Resultado;
}

export default function SalaPage({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = use(params);
  const [dados, setDados] = useState<SalaData | null>(null);
  const [fase, setFase] = useState<Fase>('entrar');
  const [nome, setNome] = useState('');
  const [emoji, setEmoji] = useState('😎');
  const [token, setToken] = useState('');
  const [votosAtuais, setVotosAtuais] = useState<Map<string, TipoVoto>>(new Map());
  const [opcaoAtual, setOpcaoAtual] = useState(0);
  const [tempoStr, setTempoStr] = useState('');
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [copiado, setCopiado] = useState(false);

  const carregarSala = useCallback(async (tkn?: string) => {
    const tokenParam = tkn || token;
    try {
      const url = tokenParam
        ? `/api/salas/${codigo}?token=${tokenParam}`
        : `/api/salas/${codigo}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Sala não encontrada');
      const data: SalaData = await res.json();
      setDados(data);

      if (data.resultado || data.sala.status !== 'aberta') {
        setFase('resultado');
      } else if (data.participante_atual) {
        const jaVotou = data.votos_participante.length >= data.opcoes.length;
        if (jaVotou) {
          setFase('aguardar');
        } else {
          setFase('votar');
          // Restaurar votos parciais
          const map = new Map<string, TipoVoto>();
          data.votos_participante.forEach(v => map.set(v.opcao_id, v.tipo));
          setVotosAtuais(map);
          setOpcaoAtual(data.votos_participante.length);
        }
      }
      setLoading(false);
    } catch {
      setErro('Sala não encontrada');
      setLoading(false);
    }
  }, [codigo, token]);

  useEffect(() => {
    const savedToken = localStorage.getItem(`fechou_token_${codigo}`);
    const savedNome = localStorage.getItem('fechou_nome');
    if (savedToken) {
      setToken(savedToken);
      if (savedNome) setNome(savedNome);
      carregarSala(savedToken);
    } else {
      if (savedNome) setNome(savedNome);
      carregarSala();
    }
  }, [codigo, carregarSala]);

  // Timer
  useEffect(() => {
    if (!dados || dados.sala.status !== 'aberta') return;
    const interval = setInterval(() => {
      setTempoStr(tempoRestante(dados.sala.prazo));
    }, 1000);
    setTempoStr(tempoRestante(dados.sala.prazo));
    return () => clearInterval(interval);
  }, [dados]);

  // Polling
  useEffect(() => {
    if (fase !== 'aguardar' && fase !== 'votar') return;
    const interval = setInterval(() => carregarSala(), 3000);
    return () => clearInterval(interval);
  }, [fase, carregarSala]);

  const entrarNaSala = async () => {
    if (!nome.trim()) { setErro('Digite seu nome!'); return; }
    setErro('');
    const novoToken = token || gerarToken();
    try {
      const res = await fetch(`/api/salas/${codigo}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome: nome.trim(), avatar_emoji: emoji, token: novoToken }),
      });
      if (!res.ok) throw new Error('Erro ao entrar');

      setToken(novoToken);
      localStorage.setItem(`fechou_token_${codigo}`, novoToken);
      localStorage.setItem('fechou_nome', nome.trim());
      await carregarSala(novoToken);
      setFase('votar');
    } catch {
      setErro('Erro ao entrar na sala');
    }
  };

  const votar = async (tipo: TipoVoto) => {
    if (!dados) return;
    const opcao = dados.opcoes[opcaoAtual];
    if (!opcao) return;

    try {
      const res = await fetch(`/api/salas/${codigo}/votar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, opcao_id: opcao.id, tipo }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      const novos = new Map(votosAtuais);
      novos.set(opcao.id, tipo);
      setVotosAtuais(novos);

      if (opcaoAtual + 1 >= dados.opcoes.length) {
        if (data.todos_votaram) {
          // Carregar resultado
          await carregarSala();
        } else {
          setFase('aguardar');
        }
      } else {
        setOpcaoAtual(opcaoAtual + 1);
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro ao votar');
    }
  };

  const encerrarVotacao = async () => {
    try {
      const res = await fetch(`/api/salas/${codigo}/encerrar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      if (!res.ok) throw new Error('Erro ao encerrar');
      await carregarSala();
    } catch {
      setErro('Erro ao encerrar votação');
    }
  };

  const compartilharLink = async () => {
    const url = window.location.href;
    const texto = `🍕 Onde vamos comer? Vote aqui: ${url}`;
    if (navigator.share) {
      try { await navigator.share({ title: 'Fechou - Vote!', text: texto, url }); } catch { /* cancelled */ }
    } else {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    }
  };

  const compartilharResultado = async () => {
    if (!dados?.resultado?.vencedora) return;
    const r = dados.resultado;
    const texto = [
      `🏆 Decisão oficial: ${r.vencedora!.opcao.nome}`,
      `📊 ${Math.round(r.vencedora!.taxa_aprovacao * 100)}% do grupo aprovou`,
      r.plano_b ? `📋 Plano B: ${r.plano_b.opcao.nome}` : '',
      `💬 ${r.label}`,
      '',
      `Decidido com fechou. ✌️`,
    ].filter(Boolean).join('\n');

    if (navigator.share) {
      try { await navigator.share({ title: 'Fechou!', text: texto }); } catch { /* cancelled */ }
    } else {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div
          className="text-4xl"
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
        >
          🍕
        </motion.div>
      </div>
    );
  }

  if (erro && !dados) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6">
        <p className="text-xl font-bold text-danger mb-4">{erro}</p>
        <a href="/" className="text-brand font-semibold">Voltar ao início</a>
      </div>
    );
  }

  if (!dados) return null;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="px-6 py-4 border-b border-border">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <h1 className="text-xl font-black text-brand">fechou.</h1>
          {dados.sala.status === 'aberta' && (
            <span className="text-sm font-mono text-text-muted bg-bg-card px-3 py-1 rounded-full border border-border">
              {tempoStr}
            </span>
          )}
        </div>
      </header>

      <main className="flex-1 px-6 py-6">
        <div className="max-w-lg mx-auto">
          <AnimatePresence mode="wait">

            {/* FASE: ENTRAR */}
            {fase === 'entrar' && (
              <motion.div
                key="entrar"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="text-center"
              >
                <div className="text-5xl mb-4">🍕</div>
                <h2 className="text-2xl font-black mb-1">Onde vamos comer?</h2>
                <p className="text-text-muted mb-2">
                  <span className="font-semibold text-text">{dados.sala.criador_nome}</span> criou esta votação
                </p>
                <p className="text-sm text-text-muted mb-6">
                  {dados.opcoes.length} opções · {dados.total_participantes} participante{dados.total_participantes !== 1 ? 's' : ''}
                </p>

                {/* Escolher emoji */}
                <div className="mb-4">
                  <p className="text-sm font-semibold text-text mb-2">Escolha seu avatar</p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {EMOJIS_AVATAR.slice(0, 12).map(e => (
                      <button
                        key={e}
                        onClick={() => setEmoji(e)}
                        className={`text-2xl p-2 rounded-xl transition-all ${
                          emoji === e ? 'bg-brand/10 ring-2 ring-brand scale-110' : 'hover:bg-bg-card'
                        }`}
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  type="text"
                  value={nome}
                  onChange={e => setNome(e.target.value)}
                  placeholder="Seu nome"
                  className="w-full px-4 py-3 rounded-xl border border-border bg-bg-card text-text text-center focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand mb-4"
                  maxLength={30}
                  onKeyDown={e => e.key === 'Enter' && entrarNaSala()}
                />

                {erro && <p className="text-danger text-sm mb-3">{erro}</p>}

                <button
                  onClick={entrarNaSala}
                  className="w-full bg-brand text-white font-bold py-3.5 rounded-xl hover:bg-brand-dark transition-colors"
                >
                  Entrar e votar
                </button>
              </motion.div>
            )}

            {/* FASE: VOTAR */}
            {fase === 'votar' && dados.opcoes[opcaoAtual] && (
              <motion.div
                key={`votar-${opcaoAtual}`}
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
              >
                {/* Progresso */}
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-text-muted">
                    {opcaoAtual + 1} de {dados.opcoes.length}
                  </span>
                  <span className="text-sm text-text-muted">
                    {dados.total_participantes} participante{dados.total_participantes !== 1 ? 's' : ''}
                  </span>
                </div>
                <div className="flex gap-1 mb-8">
                  {dados.opcoes.map((_, i) => (
                    <div
                      key={i}
                      className={`h-1.5 flex-1 rounded-full transition-colors ${
                        i < opcaoAtual ? 'bg-success' : i === opcaoAtual ? 'bg-brand' : 'bg-border'
                      }`}
                    />
                  ))}
                </div>

                {/* Card da opção */}
                <motion.div
                  className="bg-bg-card border border-border rounded-2xl p-8 text-center mb-8 shadow-sm"
                  initial={{ scale: 0.95 }}
                  animate={{ scale: 1 }}
                >
                  <span className="text-5xl block mb-4">{dados.opcoes[opcaoAtual].emoji}</span>
                  <h3 className="text-2xl font-black text-text mb-2">
                    {dados.opcoes[opcaoAtual].nome}
                  </h3>
                  {dados.opcoes[opcaoAtual].descricao && (
                    <p className="text-text-muted">{dados.opcoes[opcaoAtual].descricao}</p>
                  )}
                </motion.div>

                {/* Botões de voto */}
                <div className="grid grid-cols-2 gap-3">
                  <motion.button
                    onClick={() => votar('quero_muito')}
                    className="bg-quero/10 border-2 border-quero text-quero font-bold py-4 rounded-xl hover:bg-quero/20 transition-colors"
                    whileTap={{ scale: 0.95 }}
                  >
                    <span className="text-2xl block mb-1">🔥</span>
                    Quero muito!
                  </motion.button>
                  <motion.button
                    onClick={() => votar('topo')}
                    className="bg-topo/10 border-2 border-topo text-topo font-bold py-4 rounded-xl hover:bg-topo/20 transition-colors"
                    whileTap={{ scale: 0.95 }}
                  >
                    <span className="text-2xl block mb-1">👍</span>
                    Topo
                  </motion.button>
                  <motion.button
                    onClick={() => votar('nao_quero')}
                    className="bg-naoquero/10 border-2 border-naoquero text-naoquero font-bold py-4 rounded-xl hover:bg-naoquero/20 transition-colors"
                    whileTap={{ scale: 0.95 }}
                  >
                    <span className="text-2xl block mb-1">👎</span>
                    Não quero
                  </motion.button>
                  <motion.button
                    onClick={() => votar('veto')}
                    className="bg-veto/10 border-2 border-veto text-veto font-bold py-4 rounded-xl hover:bg-veto/20 transition-colors"
                    whileTap={{ scale: 0.95 }}
                  >
                    <span className="text-2xl block mb-1">🚫</span>
                    Veto!
                  </motion.button>
                </div>

                {erro && <p className="text-danger text-sm mt-3 text-center">{erro}</p>}
              </motion.div>
            )}

            {/* FASE: AGUARDAR */}
            {fase === 'aguardar' && (
              <motion.div
                key="aguardar"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center"
              >
                <motion.div
                  className="text-6xl mb-4"
                  animate={{ y: [0, -10, 0] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                >
                  ⏳
                </motion.div>
                <h2 className="text-2xl font-black mb-2">Voto registrado!</h2>
                <p className="text-text-muted mb-6">
                  Aguardando o restante do grupo...
                </p>

                <div className="bg-bg-card border border-border rounded-xl p-4 mb-6">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-text-muted">Votos completos</span>
                    <span className="font-bold text-text">
                      {dados.total_votos_completos}/{dados.total_participantes}
                    </span>
                  </div>
                  <div className="w-full bg-border rounded-full h-3">
                    <div
                      className="bg-brand h-3 rounded-full transition-all"
                      style={{
                        width: `${dados.total_participantes > 0
                          ? (dados.total_votos_completos / dados.total_participantes) * 100
                          : 0}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Participantes */}
                <div className="flex flex-wrap gap-2 justify-center mb-6">
                  {dados.participantes.map(p => (
                    <span
                      key={p.id}
                      className="bg-bg-card border border-border rounded-full px-3 py-1 text-sm"
                    >
                      {p.avatar_emoji} {p.nome}
                    </span>
                  ))}
                </div>

                {/* Compartilhar */}
                <button
                  onClick={compartilharLink}
                  className="w-full bg-brand/10 text-brand font-bold py-3 rounded-xl hover:bg-brand/20 transition-colors mb-3"
                >
                  {copiado ? '✓ Link copiado!' : '🔗 Compartilhar link'}
                </button>

                {dados.eh_criador && (
                  <button
                    onClick={encerrarVotacao}
                    className="w-full bg-bg-card border border-border text-text-muted font-semibold py-3 rounded-xl hover:border-brand/30 transition-colors"
                  >
                    Encerrar votação agora
                  </button>
                )}
              </motion.div>
            )}

            {/* FASE: RESULTADO */}
            {fase === 'resultado' && dados.resultado && (
              <motion.div
                key="resultado"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', duration: 0.6 }}
              >
                {dados.resultado.vencedora ? (
                  <>
                    {/* Card principal */}
                    <div className="bg-bg-card border-2 border-brand rounded-2xl p-6 text-center mb-6 shadow-lg relative overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-b from-brand/5 to-transparent" />
                      <div className="relative">
                        <span className="text-sm font-bold uppercase tracking-wider text-brand">
                          {dados.resultado.label}
                        </span>
                        <div className="text-5xl my-4">{dados.resultado.vencedora.opcao.emoji}</div>
                        <h2 className="text-3xl font-black text-text mb-2">
                          {dados.resultado.vencedora.opcao.nome}
                        </h2>
                        <p className="text-text-muted mb-4">
                          {dados.resultado.descricao}
                        </p>

                        <div className="flex justify-center gap-6 text-sm">
                          <div>
                            <span className="block text-2xl font-black text-brand">
                              {Math.round(dados.resultado.vencedora.taxa_aprovacao * 100)}%
                            </span>
                            <span className="text-text-muted">aprovação</span>
                          </div>
                          <div>
                            <span className="block text-2xl font-black text-text">
                              {dados.resultado.vencedora.pontuacao_total}
                            </span>
                            <span className="text-text-muted">pontos</span>
                          </div>
                          <div>
                            <span className="block text-2xl font-black text-text">
                              {dados.resultado.total_votantes}
                            </span>
                            <span className="text-text-muted">votaram</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Plano B */}
                    {dados.resultado.plano_b && (
                      <div className="bg-bg-card border border-border rounded-xl p-4 mb-4 flex items-center gap-4">
                        <span className="text-3xl">{dados.resultado.plano_b.opcao.emoji}</span>
                        <div className="flex-1">
                          <p className="text-xs font-bold uppercase text-text-muted">Plano B</p>
                          <p className="font-bold text-text">{dados.resultado.plano_b.opcao.nome}</p>
                        </div>
                        <span className="text-sm text-text-muted">
                          {Math.round(dados.resultado.plano_b.taxa_aprovacao * 100)}%
                        </span>
                      </div>
                    )}

                    {/* Todas as opções */}
                    <div className="space-y-2 mb-6">
                      {dados.resultado.todas.map((r, i) => (
                        <div
                          key={r.opcao.id}
                          className={`flex items-center gap-3 p-3 rounded-xl ${
                            i === 0 ? 'bg-brand/5 border border-brand/20' :
                            r.vetada ? 'bg-danger/5 border border-danger/20 opacity-60' :
                            'bg-bg-card border border-border'
                          }`}
                        >
                          <span className="text-xl w-8 text-center">{r.opcao.emoji}</span>
                          <div className="flex-1 min-w-0">
                            <p className={`font-semibold truncate ${r.vetada ? 'line-through text-text-muted' : 'text-text'}`}>
                              {r.opcao.nome}
                            </p>
                            <div className="flex gap-2 text-xs text-text-muted">
                              <span>🔥{r.votos_detalhados.quero_muito}</span>
                              <span>👍{r.votos_detalhados.topo}</span>
                              <span>👎{r.votos_detalhados.nao_quero}</span>
                              {r.votos_detalhados.veto > 0 && (
                                <span className="text-danger">🚫{r.votos_detalhados.veto}</span>
                              )}
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-lg font-black text-text">{r.pontuacao_total}</span>
                            <span className="block text-xs text-text-muted">pts</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="text-center py-12">
                    <div className="text-5xl mb-4">🤷</div>
                    <h2 className="text-2xl font-black mb-2">{dados.resultado.label}</h2>
                    <p className="text-text-muted">{dados.resultado.descricao}</p>
                  </div>
                )}

                {/* Ações */}
                <div className="space-y-3">
                  <button
                    onClick={compartilharResultado}
                    className="w-full bg-brand text-white font-bold py-3.5 rounded-xl hover:bg-brand-dark transition-colors"
                  >
                    {copiado ? '✓ Copiado!' : '📤 Compartilhar resultado'}
                  </button>
                  <a
                    href="/criar"
                    className="block w-full text-center bg-bg-card border border-border text-text font-semibold py-3.5 rounded-xl hover:border-brand/30 transition-colors"
                  >
                    Criar nova votação
                  </a>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
