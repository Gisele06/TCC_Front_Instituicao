import { ler } from "../integracao/dados.js";
export function obterEventos() {
  return ler("eventos")
    .filter(
      (e) => !e.oculto && e.data >= new Date().toLocaleDateString("sv-SE"),
    )
    .sort((a, b) => a.data.localeCompare(b.data))
    .slice(0, 3)
    .map((e) => ({
      ...e,
      dia: e.data.slice(8, 10),
      mes: new Date(e.data + "T12:00:00")
        .toLocaleDateString("pt-BR", { month: "short" })
        .replace(".", ""),
      informacao: `${e.horaInicio} - ${e.horaFim} | ${e.local || e.turmas}`,
    }));
}
export function obterDadosRecentes() {
  const d = ler("home", {}).dados_recentes || {};
  return [
    {
      rotulo: "Total de alunos",
      valor: d.total_alunos ?? "—",
      icone: "iconeHistorico",
    },
    {
      rotulo: "Avaliações realizadas",
      valor: d.avaliacoes_realizadas ?? "—",
      icone: "iconeNota",
    },
    {
      rotulo: "Eventos feitos no mês",
      valor: d.eventos_mes_atual ?? "—",
      icone: "iconeCalendarioComPontos",
    },
    {
      rotulo: "Mensagens pendentes",
      valor: d.mensagens_pendentes ?? "—",
      icone: "iconeMensagem",
    },
  ];
}
export function obterIndicadoresHome() {
  const d = ler("home", {}).indicadores || {};
  return [
    ["indice_bem_estar", "Bem-estar", "sorriso"],
    ["participacao", "Participação", "pessoas"],
    ["turmas_em_atencao", "Turmas em atenção", "coracao"],
  ].map(([k, t, icone]) => {
    const x = d[k] || {};
    return {
      id: k,
      titulo: t,
      rotulo: t,
      icone,
      valor:
        x.valor == null
          ? "—"
          : k === "turmas_em_atencao"
            ? String(x.valor)
            : `${x.valor}%`,
      textoDoSelo:
        x.status === "indisponivel" || x.valor == null
          ? "Sem dados"
          : x.status || "—",
      textoDaVariacao:
        x.variacao_percentual == null ? "—" : `${x.variacao_percentual}%`,
      sentido: x.tendencia === "queda" ? "baixo" : "cima",
      tom: x.status || "neutro",
    };
  });
}
export const obterGraficoHome = () => [];
export const obterRotulosGraficoHome = () => [];
