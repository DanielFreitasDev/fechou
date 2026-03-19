'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { EMOJIS_COMIDA } from '@/lib/utils';
import { FaixaPreco, Formato, TipoComida } from '@/lib/types';

const TIPOS_COMIDA: { valor: TipoComida; label: string }[] = [
  { valor: 'pizza', label: '🍕 Pizza' },
  { valor: 'japonesa', label: '🍣 Japonesa' },
  { valor: 'hamburger', label: '🍔 Hambúrguer' },
  { valor: 'churrasco', label: '🥩 Churrasco' },
  { valor: 'brasileira', label: '🍛 Brasileira' },
  { valor: 'italiana', label: '🍝 Italiana' },
  { valor: 'mexicana', label: '🌮 Mexicana' },
  { valor: 'arabe', label: '🧆 Árabe' },
  { valor: 'chinesa', label: '🥡 Chinesa' },
  { valor: 'vegana', label: '🥗 Vegana' },
  { valor: 'variado', label: '🍽️ Variado' },
];

const PRAZOS = [
  { valor: 5, label: '5 min' },
  { valor: 15, label: '15 min' },
  { valor: 30, label: '30 min' },
  { valor: 60, label: '1 hora' },
  { valor: 1440, label: '24 horas' },
];

interface OpcaoForm {
  nome: string;
  emoji: string;
}

export default function CriarSala() {
  const router = useRouter();
  const [etapa, setEtapa] = useState(1);
  const [nome, setNome] = useState('');
  const [faixaPreco, setFaixaPreco] = useState<FaixaPreco>('tanto_faz');
  const [formato, setFormato] = useState<Formato>('tanto_faz');
  const [regiao, setRegiao] = useState('');
  const [tiposComida, setTiposComida] = useState<TipoComida[]>([]);
  const [prazo, setPrazo] = useState(15);
  const [opcoes, setOpcoes] = useState<OpcaoForm[]>([
    { nome: '', emoji: '🍽️' },
    { nome: '', emoji: '🍽️' },
  ]);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  const toggleTipoComida = (tipo: TipoComida) => {
    setTiposComida(prev =>
      prev.includes(tipo) ? prev.filter(t => t !== tipo) : [...prev, tipo]
    );
  };

  const adicionarOpcao = () => {
    if (opcoes.length < 8) {
      setOpcoes([...opcoes, { nome: '', emoji: '🍽️' }]);
    }
  };

  const removerOpcao = (idx: number) => {
    if (opcoes.length > 2) {
      setOpcoes(opcoes.filter((_, i) => i !== idx));
    }
  };

  const atualizarOpcao = (idx: number, valor: string) => {
    const novas = [...opcoes];
    novas[idx] = { ...novas[idx], nome: valor };
    // Tentar adivinhar emoji
    const tipoMatch = TIPOS_COMIDA.find(t =>
      valor.toLowerCase().includes(t.valor.replace('hamburger', 'hambúrg').replace('japonesa', 'japon'))
    );
    if (tipoMatch) {
      novas[idx].emoji = EMOJIS_COMIDA[tipoMatch.valor] || '🍽️';
    }
    setOpcoes(novas);
  };

  const criarSala = async () => {
    const opcoesValidas = opcoes.filter(o => o.nome.trim());
    if (!nome.trim()) {
      setErro('Digite seu nome!');
      return;
    }
    if (opcoesValidas.length < 2) {
      setErro('Adicione pelo menos 2 opções!');
      return;
    }
    setErro('');
    setLoading(true);

    try {
      const res = await fetch('/api/salas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          criador_nome: nome.trim(),
          filtros: {
            faixa_preco: faixaPreco,
            formato,
            regiao,
            tipos_comida: tiposComida,
          },
          opcoes: opcoesValidas.map(o => ({
            nome: o.nome.trim(),
            emoji: o.emoji,
            tags: tiposComida,
          })),
          prazo_minutos: prazo,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      // Salvar token do criador
      localStorage.setItem(`fechou_token_${data.codigo}`, data.criador_token);
      localStorage.setItem(`fechou_nome`, nome.trim());

      router.push(`/sala/${data.codigo}`);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro ao criar sala');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="px-6 py-4">
        <div className="max-w-lg mx-auto flex items-center gap-3">
          <button onClick={() => router.push('/')} className="text-text-muted hover:text-text">
            ← voltar
          </button>
          <h1 className="text-xl font-black text-brand">fechou.</h1>
        </div>
      </header>

      <main className="flex-1 px-6 pb-8">
        <div className="max-w-lg mx-auto">
          {/* Progress */}
          <div className="flex gap-2 mb-8">
            {[1, 2, 3].map(e => (
              <div
                key={e}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  e <= etapa ? 'bg-brand' : 'bg-border'
                }`}
              />
            ))}
          </div>

          <AnimatePresence mode="wait">
            {etapa === 1 && (
              <motion.div
                key="etapa1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <h2 className="text-2xl font-black mb-1">Onde vamos comer?</h2>
                <p className="text-text-muted mb-6">Primeiro, uns filtros rápidos.</p>

                {/* Nome */}
                <label className="block mb-4">
                  <span className="text-sm font-semibold text-text">Seu nome</span>
                  <input
                    type="text"
                    value={nome}
                    onChange={e => setNome(e.target.value)}
                    placeholder="Como te chamam no grupo?"
                    className="mt-1 w-full px-4 py-3 rounded-xl border border-border bg-bg-card text-text focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                    maxLength={30}
                  />
                </label>

                {/* Faixa de preço */}
                <div className="mb-4">
                  <span className="text-sm font-semibold text-text">Orçamento</span>
                  <div className="flex gap-2 mt-2">
                    {(['$', '$$', '$$$', 'tanto_faz'] as FaixaPreco[]).map(fp => (
                      <button
                        key={fp}
                        onClick={() => setFaixaPreco(fp)}
                        className={`flex-1 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                          faixaPreco === fp
                            ? 'bg-brand text-white border-brand'
                            : 'bg-bg-card text-text-muted border-border hover:border-brand/30'
                        }`}
                      >
                        {fp === 'tanto_faz' ? 'Tanto faz' : fp}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Formato */}
                <div className="mb-4">
                  <span className="text-sm font-semibold text-text">Formato</span>
                  <div className="flex gap-2 mt-2">
                    {[
                      { v: 'delivery' as Formato, l: '🛵 Delivery' },
                      { v: 'presencial' as Formato, l: '🪑 Presencial' },
                      { v: 'tanto_faz' as Formato, l: 'Tanto faz' },
                    ].map(f => (
                      <button
                        key={f.v}
                        onClick={() => setFormato(f.v)}
                        className={`flex-1 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                          formato === f.v
                            ? 'bg-brand text-white border-brand'
                            : 'bg-bg-card text-text-muted border-border hover:border-brand/30'
                        }`}
                      >
                        {f.l}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Região */}
                <label className="block mb-6">
                  <span className="text-sm font-semibold text-text">Região (opcional)</span>
                  <input
                    type="text"
                    value={regiao}
                    onChange={e => setRegiao(e.target.value)}
                    placeholder="Ex: Centro, Zona Sul, Vila Madalena..."
                    className="mt-1 w-full px-4 py-3 rounded-xl border border-border bg-bg-card text-text focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                  />
                </label>

                <button
                  onClick={() => nome.trim() ? setEtapa(2) : setErro('Digite seu nome!')}
                  className="w-full bg-brand text-white font-bold py-3.5 rounded-xl hover:bg-brand-dark transition-colors"
                >
                  Continuar
                </button>
                {erro && <p className="text-danger text-sm mt-2 text-center">{erro}</p>}
              </motion.div>
            )}

            {etapa === 2 && (
              <motion.div
                key="etapa2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <h2 className="text-2xl font-black mb-1">Que tipo de comida?</h2>
                <p className="text-text-muted mb-6">Selecione os estilos (opcional).</p>

                <div className="grid grid-cols-2 gap-2 mb-6">
                  {TIPOS_COMIDA.map(tipo => (
                    <button
                      key={tipo.valor}
                      onClick={() => toggleTipoComida(tipo.valor)}
                      className={`py-3 px-4 rounded-xl text-sm font-semibold border text-left transition-all ${
                        tiposComida.includes(tipo.valor)
                          ? 'bg-brand text-white border-brand'
                          : 'bg-bg-card text-text border-border hover:border-brand/30'
                      }`}
                    >
                      {tipo.label}
                    </button>
                  ))}
                </div>

                <div className="mb-6">
                  <span className="text-sm font-semibold text-text">Prazo da votação</span>
                  <div className="flex gap-2 mt-2 flex-wrap">
                    {PRAZOS.map(p => (
                      <button
                        key={p.valor}
                        onClick={() => setPrazo(p.valor)}
                        className={`py-2 px-4 rounded-xl text-sm font-semibold border transition-all ${
                          prazo === p.valor
                            ? 'bg-brand text-white border-brand'
                            : 'bg-bg-card text-text-muted border-border hover:border-brand/30'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setEtapa(1)}
                    className="flex-1 py-3.5 rounded-xl border border-border font-semibold text-text-muted hover:bg-bg-card transition-colors"
                  >
                    Voltar
                  </button>
                  <button
                    onClick={() => setEtapa(3)}
                    className="flex-[2] bg-brand text-white font-bold py-3.5 rounded-xl hover:bg-brand-dark transition-colors"
                  >
                    Continuar
                  </button>
                </div>
              </motion.div>
            )}

            {etapa === 3 && (
              <motion.div
                key="etapa3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <h2 className="text-2xl font-black mb-1">Quais as opções?</h2>
                <p className="text-text-muted mb-6">
                  Adicione de 2 a 8 opções para o grupo votar.
                </p>

                <div className="space-y-3 mb-4">
                  {opcoes.map((op, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="text-2xl w-10 text-center">{op.emoji}</span>
                      <input
                        type="text"
                        value={op.nome}
                        onChange={e => atualizarOpcao(idx, e.target.value)}
                        placeholder={`Opção ${idx + 1} (ex: Pizza do Beco)`}
                        className="flex-1 px-4 py-3 rounded-xl border border-border bg-bg-card text-text focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                        maxLength={60}
                      />
                      {opcoes.length > 2 && (
                        <button
                          onClick={() => removerOpcao(idx)}
                          className="text-text-muted hover:text-danger p-2"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {opcoes.length < 8 && (
                  <button
                    onClick={adicionarOpcao}
                    className="w-full py-3 rounded-xl border-2 border-dashed border-border text-text-muted font-semibold hover:border-brand/30 hover:text-brand transition-colors mb-6"
                  >
                    + Adicionar opção
                  </button>
                )}

                {erro && <p className="text-danger text-sm mb-3 text-center">{erro}</p>}

                <div className="flex gap-3">
                  <button
                    onClick={() => setEtapa(2)}
                    className="flex-1 py-3.5 rounded-xl border border-border font-semibold text-text-muted hover:bg-bg-card transition-colors"
                  >
                    Voltar
                  </button>
                  <button
                    onClick={criarSala}
                    disabled={loading}
                    className="flex-[2] bg-brand text-white font-bold py-3.5 rounded-xl hover:bg-brand-dark transition-colors disabled:opacity-50"
                  >
                    {loading ? 'Criando...' : 'Criar votação 🚀'}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
