import { useState } from "react";
import {
  dadosReais,
  periodosReais,
} from "../../../js/integracao/avaliacoes.js";
import CardIndicadores from "../../../components/BemEstar/CardIndicadores/CardIndicadores.jsx";
import CardDistribuicao from "../../../components/BemEstar/CardDistribuicao/CardDistribuicao.jsx";
import CardPanoramaGeral from "../../../components/BemEstar/CardPanoramaGeral/CardPanoramaGeral.jsx";
import {
  obterSeriesDeExemplo,
  obterDatasDoGrafico,
  obterDistribuicao,
  obterIndicadores,
} from "../../../js/Rotas_BEM_ESTAR/rotas_BEM_ESTAR.js";
import { iconesBemEstar } from "../../../js/Rotas_BEM_ESTAR/iconesBemEstar.js";

import "./PanoramaGeral.css";

const filtrosDeSituacao = [
  { valor: "geral", rotulo: "Geral" },
  { valor: "bem", rotulo: "Bem", marcador: "var(--cor-bem)" },
  { valor: "regular", rotulo: "Regular", marcador: "var(--cor-regular)" },
  { valor: "atencao", rotulo: "Atenção", marcador: "var(--cor-atencao)" },
  { valor: "alerta", rotulo: "Alerta", marcador: "var(--cor-alerta-grafico)" },
];

function verificarSemRegistros(contagemReal, distribuicao) {
  if (typeof contagemReal === "number") return contagemReal === 0;
  if (Array.isArray(contagemReal)) return contagemReal.length === 0;
  if (contagemReal && typeof contagemReal === "object") {
    const valores = Object.values(contagemReal);
    return valores.length === 0 || valores.every((v) => Number(v) === 0);
  }
  if (!contagemReal) {
    const totalDistribuicao = distribuicao.reduce(
      (acc, item) =>
        acc + Number(item.valor ?? item.quantidade ?? item.total ?? 0),
      0,
    );
    return totalDistribuicao === 0;
  }
  return false;
}

function PanoramaGeral({ aoVerTurmas }) {
  const seriesDeExemplo = obterSeriesDeExemplo();
  const datasDoGrafico = obterDatasDoGrafico();
  const distribuicao = obterDistribuicao();
  const indicadores = obterIndicadores().map((item) => ({
    ...item,
    icone: <img src={iconesBemEstar[item.icone]} alt="" />,
  }));

  const [situacao, definirSituacao] = useState("geral");

  const contagemReal = dadosReais();
  const semRegistros = verificarSemRegistros(contagemReal, distribuicao);

  if (semRegistros) {
    return (
      <section className="panorama-vazio" aria-live="polite">
        <div className="panorama-vazio-icone" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path
              d="M4 18.5H20"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M6.5 14.5L10 11L13.5 13L17.5 8.5"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="17.5" cy="8.5" r="1.5" fill="currentColor" />
          </svg>
        </div>

        <h2 className="panorama-vazio-titulo">
          Nenhum registro de bem-estar ainda
        </h2>

        <p className="panorama-vazio-descricao">
          Assim que os estudantes enviarem suas primeiras avaliações, você
          poderá acompanhar aqui a evolução geral, a distribuição por situação e
          os indicadores da escola.
        </p>

        <div className="panorama-vazio-topicos" aria-hidden="true">
          <span>Evolução por período</span>
          <span>Distribuição por situação</span>
          <span>Indicadores gerais</span>
        </div>

        {aoVerTurmas && (
          <button
            type="button"
            className="panorama-vazio-botao"
            onClick={aoVerTurmas}
          >
            Ver turmas
          </button>
        )}
      </section>
    );
  }

  const seriesVisiveis =
    situacao === "geral"
      ? seriesDeExemplo
      : seriesDeExemplo.filter((serie) => serie.id === situacao);

  return (
    <div className="panorama-grade">
      <div className="panorama-coluna-principal">
        <CardPanoramaGeral
          filtrosDeSituacao={filtrosDeSituacao}
          situacao={situacao}
          definirSituacao={definirSituacao}
          seriesVisiveis={seriesVisiveis}
          datasDoGrafico={datasDoGrafico}
          dadosPorPeriodo={contagemReal ? periodosReais() : undefined}
          contagemReal={contagemReal}
        />

        <CardDistribuicao distribuicao={distribuicao} />
      </div>

      <CardIndicadores indicadores={indicadores} />
    </div>
  );
}

export default PanoramaGeral;
