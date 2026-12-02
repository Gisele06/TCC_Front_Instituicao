import { inst, post, del } from "./api.js";
export function mapearInteracoes(itens = []) {
  const a = itens.map((x) => ({
    id: String(x.id_comentario),
    pai: x.id_comentario_pai == null ? null : String(x.id_comentario_pai),
    autorNome: Number(x.anonimo)
      ? "Estudante anônimo"
      : x.nome_autor_exibido || "Estudante",
    autor: Number(x.anonimo)
      ? "Estudante anônimo"
      : x.nome_autor_exibido || "Instituição",
    anonima: !!Number(x.anonimo),
    texto: x.texto || "",
    data: new Date(x.data_hora).toLocaleString("pt-BR"),
    tipo: String(x.tipo_interacao).toUpperCase(),
    respondida: x.status === "respondida",
    curtidas: x.total_curtidas ?? x.curtidas ?? 0,
  }));
  const raizes = a
    .filter((x) => !x.pai)
    .map((x) => ({ ...x, respostas: a.filter((r) => r.pai === x.id) }));
  return {
    perguntas: raizes.filter((x) => x.tipo === "PERGUNTA"),
    comentarios: raizes.filter((x) => x.tipo !== "PERGUNTA"),
  };
}
export async function consultarInteracoes(id) {
  const d = await inst(`/feed/comunicados/${Number(id)}/interacoes`);
  return mapearInteracoes(d.interacoes?.itens || []);
}
export async function responderInteracao(id, i, conteudo) {
  await inst(
    `/feed/comunicados/${Number(id)}/interacoes/${Number(i)}/respostas`,
    post({ conteudo }),
  );
}
export async function excluirInteracao(id, i) {
  await inst(`/feed/comunicados/${Number(id)}/interacoes/${Number(i)}`, del);
}
