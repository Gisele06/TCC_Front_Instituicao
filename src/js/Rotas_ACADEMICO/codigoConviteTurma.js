import { inst, post, versaoSessao } from "../integracao/api.js";
export const DURACAO_CONVITE_MS = 15 * 60 * 1000;
const convites = new Map(),
  pendentes = new Map();
export function obterConviteAtivoDaTurma(id) {
  const v = convites.get(`${versaoSessao()}:${id}`);
  return v?.expiraEm > Date.now() ? v : null;
}
export async function criarNovoConviteDaTurma(id) {
  const k = `${versaoSessao()}:${id}`;
  if (pendentes.has(k)) return pendentes.get(k);
  const p = (async () => {
    const d = await inst(
      `/turmas/${Number(id)}/codigo-acesso/renovar`,
      post({}),
    );
    const c = d.codigo_acesso;
    if (!/^[A-Z0-9]{6}$/i.test(c?.codigo || ""))
      throw new Error("Código inválido retornado pelo servidor.");
    const expiraEm = new Date(c.expira_em).getTime();
    if (!Number.isFinite(expiraEm))
      throw new Error("Validade do código ausente.");
    const v = { codigo: c.codigo, expiraEm, turmaId: id };
    convites.set(k, v);
    return v;
  })().finally(() => pendentes.delete(k));
  pendentes.set(k, p);
  return p;
}
export const obterOuCriarConviteDaTurma = (id) =>
  Promise.resolve(obterConviteAtivoDaTurma(id) || criarNovoConviteDaTurma(id));
export const formatarTempoRestante = (ms) =>
  `${String(Math.floor(Math.max(0, ms) / 60000)).padStart(2, "0")}:${String(Math.floor(Math.max(0, ms) / 1000) % 60).padStart(2, "0")}`;
