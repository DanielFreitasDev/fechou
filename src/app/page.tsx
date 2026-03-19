'use client';

import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';

export default function Home() {
  const router = useRouter();

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
      <header className="px-6 py-4">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <h1 className="text-2xl font-black text-brand">fechou.</h1>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 pb-12">
        <motion.div
          className="max-w-lg mx-auto text-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="text-6xl mb-6">🍕</div>
          <h2 className="text-4xl font-black text-text leading-tight mb-4">
            Decisões de grupo<br />
            <span className="text-brand">sem enrolação.</span>
          </h2>
          <p className="text-lg text-text-muted mb-8 max-w-md mx-auto">
            Seu grupo decide em 1 minuto. Sem textão, sem briga,
            sem &quot;tanto faz&quot;. Cria a votação, manda o link e fechou!
          </p>

          <motion.button
            onClick={() => router.push('/criar')}
            className="bg-brand text-white text-lg font-bold px-8 py-4 rounded-2xl shadow-lg hover:bg-brand-dark transition-colors"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
          >
            Criar votação
          </motion.button>

          <p className="text-sm text-text-muted mt-4">
            Grátis, sem cadastro, sem frescura.
          </p>
        </motion.div>

        {/* How it works */}
        <motion.div
          className="max-w-lg mx-auto mt-16 w-full"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.5 }}
        >
          <h3 className="text-center text-sm font-bold uppercase tracking-wider text-text-muted mb-8">
            Como funciona
          </h3>
          <div className="grid grid-cols-1 gap-4">
            {[
              { emoji: '📝', title: 'Crie', desc: 'Monte as opções e defina os filtros' },
              { emoji: '🔗', title: 'Compartilhe', desc: 'Mande o link no grupo' },
              { emoji: '🗳️', title: 'Votem', desc: 'Cada um vota em segundos' },
              { emoji: '🎉', title: 'Fechou!', desc: 'Resultado automático e justo' },
            ].map((step, i) => (
              <motion.div
                key={i}
                className="flex items-center gap-4 bg-bg-card rounded-xl p-4 border border-border"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 + i * 0.1 }}
              >
                <span className="text-3xl">{step.emoji}</span>
                <div>
                  <p className="font-bold text-text">{step.title}</p>
                  <p className="text-sm text-text-muted">{step.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="px-6 py-6 text-center">
        <p className="text-xs text-text-muted">
          feito com carinho para grupos indecisos
        </p>
      </footer>
    </div>
  );
}
