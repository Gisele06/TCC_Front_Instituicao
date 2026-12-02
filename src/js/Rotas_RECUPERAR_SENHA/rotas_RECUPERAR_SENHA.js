import { auth, post, senhaValida } from "../integracao/api.js";
let recuperacao = null,
  geracao = 0;
export async function iniciarRecuperacao(email) {
  recuperacao = null;
  const g = ++geracao;
  email = email.trim().toLowerCase();
  await auth("/recuperar-senha", post({ email }));
  if (g !== geracao) throw new Error("Solicitação substituída.");
  recuperacao = { email };
  return true;
}
export const validarRecuperacao = (s, c) => senhaValida(s) && s === c;
export async function redefinirSenha(email, codigo, senha, confirmarSenha) {
  if (
    !recuperacao ||
    recuperacao.email !== email.trim().toLowerCase() ||
    !/^\d{4}$/.test(codigo) ||
    !validarRecuperacao(senha, confirmarSenha)
  )
    throw new Error("Informe os quatro dígitos e uma senha válida.");
  const g = geracao;
  if (!recuperacao.token) {
    const d = await auth(
      "/recuperar-senha/validar-codigo",
      post({ email: recuperacao.email, codigo }),
    );
    if (g !== geracao) throw new Error("Solicitação substituída.");
    recuperacao.token = d.token_redefinicao;
    if (!recuperacao.token) throw new Error("Token de redefinição ausente.");
  }
  await auth(
    "/recuperar-senha/redefinir",
    post({
      email: recuperacao.email,
      token_redefinicao: recuperacao.token,
      nova_senha: senha,
      confirmar_nova_senha: confirmarSenha,
    }),
  );
  recuperacao = null;
  return true;
}

export async function concluirAcessoFuncionario(
  email,
  token,
  senha,
  confirmarSenha,
) {
  if (!token || !validarRecuperacao(senha, confirmarSenha))
    throw new Error("Informe uma senha válida e confirme-a.");
  await auth(
    "/recuperar-senha/redefinir",
    post({
      email,
      token_redefinicao: token,
      nova_senha: senha,
      confirmar_nova_senha: confirmarSenha,
    }),
  );
  return true;
}
