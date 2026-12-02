import { dadosReais } from "../../../js/integracao/avaliacoes.js";
import { obterTurmasIniciais } from "../../../js/Rotas_ACADEMICO/rotas_ACADEMICO.js";
import { useState, useEffect } from "react";
import CardFiltroTurmas from "../../../components/BemEstar/CardFiltroTurmas/CardFiltroTurmas.jsx";
import CardMetricaTurmas from "../../../components/BemEstar/CardMetricaTurmas/CardMetricaTurmas.jsx";
import Painel from "../../../components/BemEstar/Painel/Painel.jsx";
import {
  obterMetricas,
  carregarMetrica,
  obterCursos,
  obterDatasDoGrafico,
} from "../../../js/Rotas_BEM_ESTAR/rotas_BEM_ESTAR.js";
import { iconesBemEstar } from "../../../js/Rotas_BEM_ESTAR/iconesBemEstar.js";
import "./Turmas.css";

const abasDosFiltros = [
  { valor: "selecionados", rotulo: "Selecionados" },
  { valor: "pesquisar", rotulo: "Pesquisar" },
];

function Turmas() {
  const datasDoGrafico = obterDatasDoGrafico();
  const real = dadosReais();
  const cursos = real
    ? obterTurmasIniciais().map((t) => ({ ...t, turmas: 1 }))
    : obterCursos();

  const [metricaAtiva, definirMetricaAtiva] = useState("sobrecarga");
  const [abaDosFiltros, definirAbaDosFiltros] = useState("pesquisar");
  const [busca, definirBusca] = useState("");
  const [selecionados, definirSelecionados] = useState([]);

  const [periodo, definirPeriodo] = useState("30d");
  const [erro, definirErro] = useState("");
  useEffect(() => {
    let ativo = true;
    definirErro("");
    carregarMetrica(metricaAtiva, selecionados, periodo).catch((e) => {
      if (ativo) definirErro(e.message);
    });
    return () => {
      ativo = false;
    };
  }, [metricaAtiva, selecionados, periodo]);
  const metricas = obterMetricas(real ? selecionados : [], periodo).map(
    (item) => ({ ...item, icone: iconesBemEstar[item.icone] }),
  );
  const metrica =
    !real && selecionados.length
      ? null
      : (metricas.find((item) => item.valor === metricaAtiva) ?? metricas[0]);

  const cursosVisiveis = cursos.filter((curso) => {
    if (abaDosFiltros === "selecionados")
      return selecionados.includes(curso.id);
    return curso.nome.toLowerCase().includes(busca.trim().toLowerCase());
  });

  function alternarCurso(id) {
    definirSelecionados((atuais) =>
      atuais.includes(id)
        ? atuais.filter((item) => item !== id)
        : [...atuais, id],
    );
  }

  return (
    <div className="turmas-grade">
      {erro && <p role="alert">{erro}</p>}
      {metrica ? (
        <CardMetricaTurmas
          metricas={metricas}
          metricaAtiva={metricaAtiva}
          definirMetricaAtiva={definirMetricaAtiva}
          metrica={metrica}
          datasDoGrafico={datasDoGrafico}
          periodo={periodo}
          definirPeriodo={definirPeriodo}
        />
      ) : (
        <Painel className="turmas-painel-vazio">
          <p>
            {selecionados.length
              ? "Não há avaliações detalhadas para os cursos selecionados."
              : "Ainda não há avaliações de bem-estar nesta conta."}
          </p>
        </Painel>
      )}

      <CardFiltroTurmas
        abasDosFiltros={abasDosFiltros}
        abaDosFiltros={abaDosFiltros}
        definirAbaDosFiltros={definirAbaDosFiltros}
        busca={busca}
        definirBusca={definirBusca}
        cursosVisiveis={cursosVisiveis}
        selecionados={selecionados}
        alternarCurso={alternarCurso}
        porTurma={real}
      />
    </div>
  );
}

export default Turmas;
