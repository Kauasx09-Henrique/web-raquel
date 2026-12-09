import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Foto from '../components/Foto.jsx';
import { WhatsIcon } from '../components/Icones.jsx';
import { EASE, aoCarregar, aoRolar } from '../components/animacoes.js';
import { whatsapp } from '../config.js';
import './styles/home.css';

const fotoHero = '/fotos/hero-home.webp';

const DESTAQUES = [
    {
        id: 'reproducao',
        titulo: 'Fertilidade',
        texto: 'Planejamento reprodutivo, investigação e tratamento da infertilidade.',
    },
    {
        id: 'climaterio',
        titulo: 'Climatério e Menopausa',
        texto: 'Equilíbrio hormonal, bem-estar e qualidade de vida nessa nova fase.',
    },
    {
        id: 'cirurgia',
        titulo: 'Saúde Ginecológica e Cirurgias',
        texto: 'Prevenção, diagnóstico e tratamento, com opções cirúrgicas minimamente invasivas.',
    },
];

export default function Home() {
    return (
        <>
            <section className="hero" id="inicio">
                <motion.div
                    className="hero-foto"
                    initial={{ scale: 1.06 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 1.6, ease: EASE }}
                >
                    <Foto src={fotoHero} alt="Dra. Raquel Guimarães" posicao="50% 18%" prioridade />
                </motion.div>

                <div className="container hero-inner">
                    <div className="hero-copy">
                        <motion.p className="hero-areas" {...aoCarregar(0.1)}>
                            Ginecologia | Reprodução Humana | Cirurgia Ginecológica | Climatério
                        </motion.p>

                        <motion.h1 {...aoCarregar(0.2)}>
                            <span className="linha">Cuidado ginecológico </span>
                            <span className="linha">para <span className="destaque">cada fase</span> da vida </span>
                            <span className="linha destaque">da mulher.</span>
                        </motion.h1>

                        <motion.p className="hero-lead" {...aoCarregar(0.3)}>
                            Uma consulta individualizada, construída a partir da escuta, da avaliação clínica e da
                            ciência — para decidir com você o melhor caminho.
                        </motion.p>

                        <motion.div className="hero-acoes" {...aoCarregar(0.4)}>
                            <a className="btn btn-primary" href={whatsapp('início')} target="_blank" rel="noopener noreferrer">
                                <WhatsIcon size={17} />
                                Agendar consulta
                            </a>
                            <a className="btn btn-secondary" href="#sobre">
                                Conheça a Dra. Raquel
                            </a>
                        </motion.div>
                    </div>
                </div>

                <motion.div
                    className="hero-citacao"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 1, delay: 0.7, ease: EASE }}
                >
                    <p>Saúde da mulher em todas as fases da vida.</p>
                    <span className="hero-assinatura">Dra. Raquel Guimarães</span>
                </motion.div>
            </section>

            <section className="destaques" aria-label="Áreas de atuação">
                <div className="container destaques-grid">
                    {DESTAQUES.map(({ id, titulo, texto }, i) => (
                        <motion.article className="destaque-card" key={id} {...aoRolar(i * 0.08)}>
                            <span className="destaque-traco" aria-hidden="true" />
                            <h2 className="destaque-titulo">{titulo}</h2>
                            <p className="destaque-texto">{texto}</p>
                            <Link className="destaque-link" to={`/especialidades/${id}`}>
                                Saiba mais
                                <ArrowRight size={15} strokeWidth={2} />
                            </Link>
                        </motion.article>
                    ))}
                </div>
            </section>
        </>
    );
}