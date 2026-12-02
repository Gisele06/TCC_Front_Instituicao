import {
  auth,
  abrirSessao,
  usuarioAtual,
  encerrarSessao,
  post,
  patch,
  inst,
  enviarImagem,
  consultarSessao,
} from "../integracao/api.js";
import { atualizarTudo, limparDados, notificar } from "../integracao/dados.js";
export async function autenticarUsuario(email, senha) {
  const d = await auth(
    "/login",
    post({ email: String(email).trim().toLowerCase(), senha }),
  );
  if (d.troca_senha_obrigatoria) {
    if (!d.token_redefinicao) throw new Error("Token de redefinição ausente.");
    return d;
  }
  const u = await abrirSessao(d);
  await atualizarTudo();
  return u;
}
export const obterUsuarioLogado = usuarioAtual;
export function sairDaConta() {
  encerrarSessao();
  limparDados();
  return true;
}
export async function autenticarUsuarioGoogle(id_token) {
  const u = await abrirSessao(
    await auth("/login/social", post({ provider: "Google", id_token })),
  );
  await atualizarTudo();
  return u;
}
export async function atualizarPerfil(d) {
  const u = usuarioAtual();
  if (!u) throw new Error("Sessão encerrada.");
  if ((d.nome && d.nome !== u.nome) || (d.cargo && d.cargo !== u.cargo))
    throw new Error(
      "A API não oferece edição de nome/cargo da conta nesta tela.",
    );
  const payload = {};
  if (d.instituicao && d.instituicao !== u.instituicao)
    payload.nome = d.instituicao;
  if (d.telefone !== undefined) payload.telefone = d.telefone;
  if (d.foto) payload.logo = await enviarImagem(d.foto);
  if (d.banner) payload.foto_da_unidade = await enviarImagem(d.banner);
  if (Object.keys(payload).length) await inst("/instituicao", patch(payload));
  await consultarSessao();
  notificar();
}
export const obterAvisos = () => ({ gerais: 0, acolhimento: 0 });
export const marcarAvisosComoLidos = () => false;