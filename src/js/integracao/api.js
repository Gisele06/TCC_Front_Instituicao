const env = import.meta.env || {};
export const AUTH = env.VITE_API_AUTH_URL || "/api-auth/v1/bloom/autenticacao";
export const INST =
  env.VITE_API_INSTITUICAO_URL || "/api-instituicao/v1/bloom/instituicao";
const KEY = "bloom:instituicao:sessao:v2";
let sessao = null,
  perfil = null,
  instituicao = null,
  geracao = 0,
  renovacao = null;
try {
  sessao = JSON.parse(globalThis.sessionStorage?.getItem(KEY) || "null");
} catch {}
export class ApiError extends Error {
  constructor(message, status, detalhes) {
    super(message);
    this.status = status;
    this.detalhes = detalhes;
  }
}

export const post = (body) => ({ method: "POST", body });
export const patch = (body) => ({ method: "PATCH", body });
export const del = { method: "DELETE" };
export const versaoSessao = () => geracao;
export const usuarioAtual = () => perfil;
export const idInstituicao = () => instituicao;
export const temSessao = () => !!sessao?.access_token;
export function encerrarSessao() {
  geracao++;
  renovacao = null;
  for (const v of urls.values())
    Promise.resolve(v)
      .then((u) => {
        if (typeof u === "string" && u.startsWith("blob:"))
          URL.revokeObjectURL(u);
      })
      .catch(() => {});
  urls.clear();
  sessao = null;
  perfil = null;
  instituicao = null;
  globalThis.sessionStorage?.removeItem(KEY);
  globalThis.sessionStorage?.removeItem(KEY + ":instituicao");
  globalThis.sessionStorage?.removeItem("bloom_localizacao_usuario");
  globalThis.window?.dispatchEvent(new Event("bloom:instituicao:logout"));
}

function guardarTokens(d) {
  const t = d.token || d;
  if (!t.access_token || !t.refresh_token)
    throw new ApiError("Tokens ausentes na resposta.", 502);
  sessao = { ...t, expira: Date.now() + Number(t.expires_in || 0) * 1000 };
  globalThis.sessionStorage?.setItem(KEY, JSON.stringify(sessao));
}

export async function requisitar(
  base,
  rota,
  { method = "GET", body, token, headers = {}, blob = false } = {},
) {
  const multipart = body instanceof FormData;
  let r;
  try {
    r = await fetch(base.replace(/\/$/, "") + rota, {
      method,
      headers: {
        Accept: blob ? "*/*" : "application/json",
        ...(body !== undefined && !multipart
          ? { "Content-Type": "application/json" }
          : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body:
        body === undefined
          ? undefined
          : multipart
            ? body
            : JSON.stringify(body),
      signal: AbortSignal.timeout(
        rota.startsWith("/funcionarios") && method === "POST" ? 60000 : 45000,
      ),
    });
  } catch {
    throw new ApiError("Não foi possível conectar à API.", 0);
  }
  if (blob && r.ok) return r.blob();
  const d = await r.json().catch(() => null);
  if (!r.ok || d?.status === false)
    throw new ApiError(
      d?.message || `Erro HTTP ${r.status}.`,
      r.status,
      d?.response,
    );
  if (!d || !Object.hasOwn(d, "response"))
    throw new ApiError("Resposta inválida da API.", 502);
  return d.response;
}

export const auth = (r, o) => requisitar(AUTH, r, o);

async function renovar() {
  if (renovacao) return renovacao;
  const g = geracao,
    token = sessao?.refresh_token;
  if (!token) throw new ApiError("Sessão encerrada.", 401);
  const p = auth("/refresh-token", post({ refresh_token: token }))
    .then((d) => {
      if (g !== geracao) throw new ApiError("Sessão alterada.", 401);
      guardarTokens(d);
      return sessao.access_token;
    })
    .catch((e) => {
      if (g === geracao && [400, 401, 403].includes(e.status)) encerrarSessao();
      throw e;
    })
    .finally(() => {
      if (renovacao === p) renovacao = null;
    });
  renovacao = p;
  return p;
}

async function protegido(base, r, o = {}) {
  if (!temSessao()) throw new ApiError("Entre na sua conta.", 401);
  const g = geracao;
  let token = sessao.access_token;
  if (sessao.expira && sessao.expira <= Date.now() + 10000)
    token = await renovar();
  const executar = () =>
    requisitar(base, r, {
      ...o,
      token,
      headers: {
        ...(base === INST && instituicao
          ? { "x-instituicao-id": String(instituicao) }
          : {}),
        ...o.headers,
      },
    });
  let d;
  try {
    d = await executar();
  } catch (e) {
    if (e.status !== 401 || g !== geracao) throw e;
    token =
      sessao?.access_token !== token ? sessao?.access_token : await renovar();
    if (!token) throw e;
    d = await executar();
  }
  if (g !== geracao) throw new ApiError("Sessão alterada.", 401);
  return d;
}

export const inst = (r, o) => protegido(INST, r, o);

export const publico = (r, o) => requisitar(INST, r, o);

export async function consultarSessao() {
  const d = await protegido(AUTH, "/me");
  const u = d.usuario || {};
  if (
    !["administrador", "funcionario", "funcionário"].includes(
      String(u.tipo_perfil || u.nome_perfil).toLowerCase(),
    )
  )
    throw new ApiError("Conta sem perfil institucional.", 403);
  const v = await inst("/instituicoes/vinculadas");
  const lista = v.instituicoes || [];
  if (!lista.length)
    throw new ApiError("Conta sem instituição vinculada.", 403);
  let escolha = lista[0];
  if (lista.length > 1) {
    const anterior = lista.find(
      (x) =>
        String(x.id_instituicao) ===
        globalThis.sessionStorage?.getItem(KEY + ":instituicao"),
    );
    const valor = anterior
      ? String(anterior.id_instituicao)
      : globalThis.window?.prompt(
          "Selecione o ID da instituição:\n" +
            lista
              .map(
                (x) =>
                  `${x.id_instituicao} — ${x.nome_instituicao || x.nome || x.instituicao || ""}`,
              )
              .join("\n"),
          String(anterior?.id_instituicao || ""),
        );
    escolha = lista.find((x) => String(x.id_instituicao) === valor);
    if (!escolha) throw new ApiError("Selecione uma instituição válida.", 403);
  }
  instituicao = Number(escolha.id_instituicao);
  if (!Number.isSafeInteger(instituicao) || instituicao <= 0)
    throw new ApiError("ID institucional inválido.", 502);
  globalThis.sessionStorage?.setItem(KEY + ":instituicao", String(instituicao));
  const i = await inst("/instituicao");
  const unidade = i.instituicao || i;
  perfil = {
    ...u,
    id: u.id_usuario ?? u.id,
    nome: u.nome || u.nome_usuario,
    cargo: escolha.cargo || u.cargo || u.tipo_perfil,
    instituicao: unidade.nome,
    telefone: unidade.telefone || "",
    foto: await hidratarImagem(
      String(u.tipo_perfil || u.nome_perfil).toLowerCase() === "administrador"
        ? unidade.logo || ""
        : u.foto_funcionario || "",
    ),
    banner: await hidratarImagem(unidade.foto_da_unidade || ""),
    unidade,
    perfilInstitucional: u.tipo_perfil || u.nome_perfil,
  };
  return perfil;
}

export async function abrirSessao(d) {
  encerrarSessao();
  guardarTokens(d);
  try {
    return await consultarSessao();
  } catch (e) {
    encerrarSessao();
    throw e;
  }
}

export async function restaurarSessao() {
  if (!temSessao()) return null;
  try {
    return await consultarSessao();
  } catch (e) {
    encerrarSessao();
    throw e;
  }
}

const urls = new Map();
export async function hidratarImagem(v) {
  if (!v || typeof v !== "string") return v;
  let p;
  try {
    p = new URL(v, "http://localhost").pathname;
  } catch {
    return v;
  }
  const m = p.match(/^\/v1\/bloom\/instituicao(\/arquivos\/[^/]+)$/);
  if (!m) return v;
  const chave = `${geracao}:${instituicao}:${m[1]}`;
  if (!urls.has(chave)) {
    const g = geracao;
    urls.set(
      chave,
      inst(m[1], { blob: true })
        .then((b) => {
          if (g !== geracao) return "";
          return URL.createObjectURL(b);
        })
        .catch(() => {
          urls.delete(chave);
          return "";
        }),
    );
  }
  return urls.get(chave);
}

export async function enviarImagem(v) {
  if (!v) throw new Error("Selecione uma imagem obrigatória.");
  if (!String(v).startsWith("data:")) {
    if (/^https?:\/\//i.test(v)) return v;
    throw new Error("Selecione novamente a imagem.");
  }
  const b = await (await fetch(v)).blob();
  if (!/^image\/(jpeg|png|gif|webp)$/.test(b.type) || b.size > 15 * 1024 * 1024)
    throw new Error("Imagem inválida ou maior que 15 MB.");
  const f = new FormData();
  f.append(
    "file",
    b,
    `imagem.${b.type === "image/jpeg" ? "jpg" : b.type.split("/")[1]}`,
  );
  const d = await inst("/arquivos/upload", post(f));
  if (!d.arquivo?.url) throw new Error("URL de imagem ausente.");
  return d.arquivo.url;
}

export const senhaValida = (s) =>
  typeof s === "string" &&
  Array.from(s).length >= 8 &&
  new TextEncoder().encode(s).length <= 72 &&
  /\p{Lu}/u.test(s) &&
  /\p{N}/u.test(s) &&
  /[\p{P}\p{S}]/u.test(s);

export async function enviarMidiaRede(arquivo) {
  if (!arquivo) return null;
  if (
    !/^image\/(jpeg|png|gif|webp)$/.test(arquivo.type) ||
    arquivo.size > 15 * 1024 * 1024
  )
    throw new Error("Imagem inválida ou maior que 15 MB.");
  const f = new FormData();
  f.append(
    "file",
    arquivo,
    arquivo.name || "imagem." + arquivo.type.split("/")[1],
  );
  const d = await inst("/arquivos/upload", post(f));
  const id = Number(d.arquivo?.id_midia);
  if (!Number.isSafeInteger(id) || id <= 0)
    throw new Error("API não retornou ID da mídia.");
  return id;
}
