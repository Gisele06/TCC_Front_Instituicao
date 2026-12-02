import { inst, post, patch } from "../integracao/api.js";
import {
  ler,
  salvar,
  remover,
  carregar,
  detalheDenuncia,
  mensagensDenuncia,
} from "../integracao/dados.js";
export const obterDenuncias = () =>
  ler("denuncias").map((d) => ({
    ...d,
    mensagens: obterMensagens(d.id).length,
  }));
export function obterEstatisticas() {
  const d = obterDenuncias();
  return [
    {
      icone: "clipboard",
      rotulo: "Recebidas",
      valor: d.filter((x) => x.status === "Recebida").length,
    },
    {
      icone: "repeat",
      rotulo: "Em andamento",
      valor: d.filter((x) => x.status === "Em andamento").length,
    },
    {
      icone: "check",
      rotulo: "Resolvidas",
      valor: d.filter((x) => x.status === "Resolvida").length,
    },
  ];
}
export const obterRedesApoio = () => ler("redesApoio");
export const obterMensagens = (id) =>
  id == null ? [] : ler("mensagens_" + id);
export async function enviarMensagem(id, texto) {
  if (!texto.trim()) throw new Error("Mensagem vazia.");
  await inst(
    `/denuncias/${Number(id)}/mensagens`,
    post({ conteudo: texto.trim() }),
  );
  return mensagensDenuncia(id);
}
export async function atualizarDenuncia(id, d) {
  const codigo_status = {
    Recebida: "enviada",
    "Em andamento": "em_andamento",
    Resolvida: "encerrada",
  }[d.status];
  if (!codigo_status) throw new Error("Status inválido.");
  await inst(`/denuncias/${Number(id)}/status`, patch({ codigo_status }));
  await detalheDenuncia(id);
}
export const cadastrarRedeApoio = (d) => salvar("redesApoio", d);
export const atualizarRedeApoio = (id, d) => salvar("redesApoio", d, id);
export const excluirRedeApoio = (id) => remover("redesApoio", id);
export async function marcarDenunciaVista(id) {
  await detalheDenuncia(id);
}
export const atualizarMensagens = mensagensDenuncia;

export async function pesquisarRedesProximas({
  lat,
  lng,
  categoria = "todas",
}) {
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 90 ||
    Math.abs(lng) > 180
  )
    throw new Error("Selecione uma localização válida.");
  const d = await inst(
    "/redes-apoio/proximas",
    post({ latitude: lat, longitude: lng, categoria }),
  );
  if (!Array.isArray(d.redes))
    throw new Error("Resposta de pesquisa inválida.");
  return {
    ...d,
    redes: d.redes
      .filter(
        (r) =>
          ["node", "way", "relation"].includes(r.osm_tipo) &&
          Number.isSafeInteger(Number(r.osm_id)) &&
          Number(r.osm_id) > 0 &&
          r.latitude != null &&
          r.longitude != null &&
          Number.isFinite(Number(r.latitude)) &&
          Number.isFinite(Number(r.longitude)),
      )
      .map((r) => ({
        ...r,
        id: `${r.osm_tipo}:${r.osm_id}`,
        latitude: Number(r.latitude),
        longitude: Number(r.longitude),
      })),
  };
}
