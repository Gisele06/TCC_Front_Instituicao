import { inst, post, patch, del, enviarImagem } from "../integracao/api.js";
import {
  ler,
  obter,
  carregar,
  idCatalogo,
  catalogo,
} from "../integracao/dados.js";
export const obterCargos = () => catalogo("cargos").map((c) => c.nome);
export const obterFuncionarios = () => ler("funcionarios");
export async function cadastrarFuncionario(d) {
  const url = d.foto ? await enviarImagem(d.foto) : undefined;
  const r = await inst(
    "/funcionarios",
    post({
      nome: d.nome,
      email: d.email,
      id_cargo: idCatalogo("cargos", d.cargo),
      url_foto: url,
    }),
  );
  if (r.token_reconciliacao) {
    await inst(
      "/funcionarios/vinculos/reconciliar",
      post({ token_reconciliacao: r.token_reconciliacao }),
    );
  }
  await carregar("funcionarios");
  const f = obterFuncionarios().find(
    (f) =>
      String(f.email).toLowerCase() === String(d.email).trim().toLowerCase(),
  );
  if (!f)
    throw new Error(
      "Vínculo pendente. Confira a API de autenticação antes de repetir.",
    );
  if (d.ativa === false) await atualizarFuncionario(f.id, { ativa: false });
  return obterFuncionarios();
}
export async function atualizarFuncionario(id, d) {
  const a = obter("funcionarios", id);
  if (!a) throw new Error("Funcionário não encontrado.");
  if (
    ["nome", "email", "cargo"].some((k) => d[k] !== undefined && d[k] !== a[k])
  )
    throw new Error(
      "A API permite alterar somente o status e desvincular funcionários; nome, e-mail e cargo não são editáveis.",
    );
  if (d.ativa !== undefined)
    await inst(
      `/funcionarios/${Number(id)}/status`,
      patch({ ativo: !!d.ativa }),
    );
  await carregar("funcionarios");
  return obterFuncionarios();
}
export async function excluirFuncionario(id) {
  await inst(`/funcionarios/${Number(id)}/vinculo`, del);
  await carregar("funcionarios");
  return obterFuncionarios();
}

export async function redefinirSenhaFuncionario(id) {
  try {
    const d = await inst(
      `/funcionarios/${Number(id)}/redefinir-senha`,
      post({}),
    );
    if (!d.redefinicao_senha?.codigo_enviado)
      throw new Error("Envio não confirmado pela API.");
    return true;
  } finally {
    await carregar("funcionarios").catch(() => {});
  }
}