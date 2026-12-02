import { ler, definir } from "../integracao/dados.js";
import { inst, versaoSessao } from "../integracao/api.js";
const cats = [
  ["bem", "Bem", "var(--cor-bem)"],
  ["atencao", "Atenção", "var(--cor-atencao)"],
  ["regular", "Regular", "var(--cor-regular)"],
  ["alerta", "Alerta", "var(--cor-alerta-grafico)"],
];
const met = [
  ["sobrecarga", "sobrecarga_academica", "Sobrecarga", "desapontado"],
  ["sono", "qualidade_sono", "Uso noturno", "luaCrescente"],
  ["ansiedade", "ansiedade", "Ansiedade", "constrangido"],
  ["organizacao", "organizacao", "Organização", "coracao"],
  ["pertencimento", "pertencimento", "Pertencimento", "coracao"],
];
export const obterSeriesDeExemplo = () => [];
export const obterDatasDoGrafico = () => [];
export const obterDistribuicao = () => {
  const d = ler("panorama", {}).distribuicao_bem_estar || {};
  return cats
    .filter(([id]) => d[id] != null)
    .map(([id, rotulo, cor]) => ({
      id,
      rotulo,
      cor,
      valor: d[id],
      largura: d[id],
    }));
};
export const obterResumoGeral = () => {
  const x = ler("panorama", {}).bem_estar_geral || {};
  return {
    valor: x.percentual_atual ?? null,
    variacao: x.variacao_percentual == null ? "—" : `${x.variacao_percentual}%`,
    sentido: x.tendencia === "queda" ? "baixo" : "cima",
    situacao: x.status || "Sem dados",
  };
};
export const obterIndicadores = () =>
  (ler("panorama", {}).indicadores_detalhados || []).map((x) => ({
    id: x.id,
    icone: "coracao",
    titulo: x.titulo,
    descricao: x.subtitulo,
    valor: x.percentual == null ? "—" : `${x.percentual}%`,
    variacao: x.variacao_percentual == null ? "—" : `${x.variacao_percentual}%`,
    sentido: "cima",
    tom: "neutro",
  }));
export const obterCursos = () => ler("cursosAcademicos");
export async function carregarMetrica(valor, turmas = [], periodo = "30d") {
  const m = met.find((x) => x[0] === valor) || met[0];
  const p =
    {
      "7d": "ultimos_7_dias",
      "30d": "ultimos_30_dias",
      "90d": "ultimos_90_dias",
    }[periodo] || "ultimos_30_dias";
  const g = versaoSessao();
  const d = await inst(
    `/bem-estar/turmas?metrica=${m[1]}&periodo=${p}${turmas.length ? "&turmas_ids=" + turmas.join(",") : ""}`,
  );
  if (g === versaoSessao())
    definir(`metrica:${valor}:${turmas.join(",")}:${periodo}`, d);
  return d;
}
export function obterMetricas(turmas = [], periodo = "30d") {
  return met.map(([valor, codigo, rotulo, icone]) => {
    const x =
      ler(`metrica:${valor}:${turmas.join(",")}:${periodo}`, {})
        .detalhe_metrica || {};
    const serie = (x.series || []).filter((a) => a.valor != null);
    return {
      valor,
      rotulo,
      icone,
      titulo: x.titulo || rotulo,
      descricao: x.descricao || "Indicador coletivo da API.",
      percentual: x.percentual_atual ?? null,
      variacao: "—",
      situacao: x.status || "Sem dados",
      periodos: {
        "7d": periodo === "7d" ? serie : [],
        "30d": periodo === "30d" ? serie : [],
        "90d": periodo === "90d" ? serie : [],
      },
    };
  });
}
