import {
  inst,
  post,
  patch,
  del,
  versaoSessao,
  usuarioAtual,
  idInstituicao,
  hidratarImagem,
  enviarImagem,
} from "./api.js";
const dados = new Map(),
  catalogos = new Map(),
  erros = new Map();
let versao = 0;
const listeners = new Set();

export function notificar() {
  versao++;
  listeners.forEach((f) => f());
}

export const escutar = (f) => {
  listeners.add(f);
  return () => listeners.delete(f);
};

export const obterVersao = () => versao;

export const obterErros = () =>
  [...erros.entries()].map(([r, e]) => `${r}: ${e}`);

export const ler = (r, def = []) => dados.get(r) ?? def;

export const catalogo = (r) => catalogos.get(r) || [];

export function definir(r, v) {
  dados.set(r, v);
  notificar();
  return v;
}

export function limparDados() {
  dados.clear();
  catalogos.clear();
  erros.clear();
  notificar();
}

globalThis.window?.addEventListener("bloom:instituicao:logout", limparDados);
const chaveLocal = (r, id) =>
  `bloom:inst:visual:v2:${usuarioAtual()?.id}:${idInstituicao()}:${r}:${id}`;

export function visual(r, id) {
  try {
    return JSON.parse(
      globalThis.localStorage?.getItem(chaveLocal(r, id)) || "{}",
    );
  } catch {
    return {};
  }
}

export function salvarVisual(r, id, d) {
  try {
    globalThis.localStorage?.setItem(
      chaveLocal(r, id),
      JSON.stringify({ ...visual(r, id), ...d }),
    );
  } catch {}
}

const n = (v) =>
  String(v ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();
const id = (v) => {
  const x = Number(v);
  if (!Number.isSafeInteger(x) || x <= 0)
    throw new Error("Selecione um registro válido da API.");
  return x;
};

export const idCatalogo = (c, v) => {
  const item = catalogo(c).find(
    (x) =>
      String(x.id) === String(v) ||
      n(x.nome || x.tipo || x.segmento || x.tag) === n(v),
  );
  if (!item) throw new Error(`Selecione uma opção válida de ${c}.`);
  return id(item.id);
};
const ids = (v) => [...new Set((v || []).map(id))];
const b = (v) => v === true || v === 1 || v === "1" || v === "true";
const hh = (v) => String(v || "").slice(0, 5);
const dt = (v) => String(v || "").slice(0, 10);
const dia = (v) =>
  ({
    segunda: "Seg",
    terca: "Ter",
    quarta: "Qua",
    quinta: "Qui",
    sexta: "Sex",
    sabado: "Sáb",
    domingo: "Dom",
  })[n(v).split("-")[0]] || v;
const evTipo = (v) =>
  ({
    Palestra: "Palestras",
    Oficina: "Oficinas",
    Campanha: "Campanhas",
    Festa: "Festas",
    Reunião: "Reuniões",
  })[v] || v;
const evVisual = (v) =>
  ({
    Palestras: "Palestra",
    Oficinas: "Oficina",
    Campanhas: "Campanha",
    Festas: "Festa",
    Reuniões: "Reunião",
  })[v] || v;
const comTipo = (v) =>
  ({
    aviso: "Avisos",
    informativo: "Informativos",
    orientacao: "Orientações",
    evento: "Eventos",
  })[v] || v;
const comVisual = (v) =>
  ({
    Avisos: "aviso",
    Informativos: "informativo",
    Orientações: "orientacao",
    Eventos: "evento",
  })[v] || v;
const recorrencia = (v) =>
  ["unica", "Não se repete", "nao_se_repete", ""].includes(v || "")
    ? "nao_se_repete"
    : "se_repete";
const chaves = {
  cursosAcademicos: ["/cursos", "cursos", "curso", "id_curso"],
  materias: ["/materias", "materias", "materia", "id_materia"],
  turmas: ["/turmas", "turmas", "turma", "id_turma"],
  salas: ["/salas", "salas", "sala", "id_sala"],
  eventos: ["/eventos", "eventos", "evento", "id_evento"],
  comunicados: ["/comunicados", "comunicados", "comunicado", "id_comunicado"],
  funcionarios: [
    "/funcionarios",
    "funcionarios",
    "funcionario",
    "id_funcionario",
  ],
  redesApoio: ["/redes-apoio", "redes_apoio", "rede_apoio", "id_rede_de_apoio"],
};

export function mapear(r, x) {
  const k = chaves[r]?.[3];
  const uid = String(x[k] ?? x.id);
  const v = visual(r, uid);
  const a = {
    ...x,
    id: uid,
    ativa: x.ativa === undefined ? true : b(x.ativa),
    descricao: x.descricao || "",
    ...v,
  };
  if (r === "cursosAcademicos")
    return {
      ...a,
      tipoCursoId: String(x.id_tipo_curso || ""),
      nome: x.nome || x.curso || "",
    };
  if (r === "salas")
    return { ...a, tipo: x.tipo || "", icone: v.icone || "formacao" };
  if (r === "materias")
    return {
      ...a,
      cursos: (x.cursos || []).map((c) => String(c.id_curso ?? c.id)),
      sigla: x.sigla || "",
    };
  if (r === "turmas")
    return {
      ...a,
      cursoId: String(x.id_curso),
      turnoId: String(x.id_turno || ""),
      inicio: hh(x.horario_inicio_aulas),
      fim: hh(x.horario_fim_aulas),
      intervalos: (x.intervalos || []).map((i) => ({
        id: String(i.id),
        inicio: hh(i.horario_inicio),
        fim: hh(i.horario_fim),
      })),
      horarios: (x.materias || []).map((h) => ({
        id: String(h.id_materia_turma),
        materiaId: String(h.id_materia),
        salaId: String(h.id_sala),
        dias: (h.dias || []).map((d) => dia(d.dia)),
        inicio: hh(h.horario_inicio),
        fim: hh(h.horario_fim),
      })),
    };
  if (r === "funcionarios")
    return {
      ...a,
      ativa: b(x.ativo),
      foto: x.url_foto || "",
      cargo: x.cargo || "",
      estadoCredencial: x.estado_credencial,
    };
  if (r === "redesApoio")
    return {
      ...a,
      site: x.url_site_ou_rede_social || "",
      contato: x.telefone,
      latitude: x.latitude == null ? null : Number(x.latitude),
      longitude: x.longitude == null ? null : Number(x.longitude),
    };
  if (r === "eventos")
    return {
      ...a,
      titulo: x.nome,
      categoria: evVisual(x.tipo),
      data: dt(x.data_evento),
      horaInicio: hh(x.horario_inicio),
      horaFim: hh(x.horario_fim),
      recorrencia:
        x.recorrencia === "se_repete"
          ? v.recorrencia || "Se repete"
          : "Não se repete",
      turmas:
        (x.turmas || []).length === 1
          ? String(x.turmas[0].id_turma)
          : "Todas as turmas",
      turmasIds: (x.turmas || []).map((t) => String(t.id_turma)),
      local: x.local_do_evento ?? v.local ?? "",
      gratuito: Number(x.custo || 0) === 0,
      valor: Number(x.custo || 0),
      valorFormatado: Number(x.custo || 0)
        ? Number(x.custo).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL",
          })
        : "Gratuito",
      imagem: x.url_imagem,
      imagemOriginal: x.url_imagem,
      oculto: v.oculto || x.status === "cancelado",
      comentarios: [],
      perguntas: [],
      permitirComentarios: v.permitirComentarios ?? true,
      permitirPerguntas: v.permitirPerguntas ?? true,
    };
  if (r === "comunicados") {
    const t = comVisual(x.tipo);
    return {
      ...a,
      titulo: x.nome,
      nome: x.nome,
      tipo: t,
      categoria:
        {
          aviso: "Aviso",
          informativo: "Informativo",
          orientacao: "Orientação",
          evento: "Evento",
        }[t] || x.tipo,
      icone:
        t === "evento"
          ? "iconeComunicadoEvento"
          : t === "orientacao"
            ? "iconeOrientacao"
            : "iconeAviso",
      data: dt(x.data_comunicado),
      horaInicio: hh(x.horario_inicio),
      horaFim: hh(x.horario_fim),
      recorrencia:
        x.recorrencia === "se_repete" ? v.recorrencia || "diaria" : "unica",
      turmas: "todas",
      salasIds: (x.salas || []).map((s) => String(s.id_sala)),
      tags: (x.tags || []).map((t) => t.tag || t.nome),
      corpo: x.conteudo || "",
      eventoId: x.id_evento ? String(x.id_evento) : null,
      imagem: x.url_imagem,
      imagemOriginal: x.url_imagem,
      oculto: !!v.oculto,
      permitirComentarios:
        x.permitir_comentarios == null ? true : b(x.permitir_comentarios),
      permitirPerguntas: b(x.permitir_perguntas_anonimas),
      permissoesServidor:
        x.permitir_comentarios != null && x.permitir_perguntas_anonimas != null,
    };
  }
  return a;
}

async function hidratar(r, a) {
  for (const k of [
    "imagem",
    "foto",
    "url_midia_icone",
    "foto_thumb_url",
    "banner_url",
  ])
    if (a[k]) a[k] = await hidratarImagem(a[k]);
  return a;
}

async function listar(path, key) {
  let all = [];
  for (let page = 1; page <= 100; page++) {
    const d = await inst(`${path}?page=${page}&limit=100`);
    const a = d[key];
    if (!Array.isArray(a)) throw new Error(`Resposta sem ${key}.`);
    all.push(...a);
    const p = d.paginacao;
    if (
      !a.length ||
      a.length < 100 ||
      p?.has_next === false ||
      (p?.total_pages != null && page >= p.total_pages) ||
      (p?.total != null && all.length >= p.total)
    )
      break;
  }
  return all;
}

export async function carregar(r) {
  if (
    r === "funcionarios" &&
    String(
      usuarioAtual()?.tipo_perfil || usuarioAtual()?.perfilInstitucional || "",
    ).toLowerCase() !== "administrador"
  ) {
    definir(r, []);
    return [];
  }
  const g = versaoSessao();
  try {
    let v;
    if (chaves[r]) {
      const [path, key] = chaves[r];
      v = await Promise.all(
        (await listar(path, key)).map((x) => hidratar(r, mapear(r, x))),
      );
    } else if (r === "denuncias") {
      const all = [];
      for (let offset = 0; offset < 10000; offset += 100) {
        const d = await inst(`/denuncias?limite=100&offset=${offset}`);
        const a = d.lista_denuncias?.itens || [];
        all.push(...a);
        if (a.length < 100) break;
      }
      v = all.map((raw) => {
        const x = mapearDenuncia(raw);
        return {
          ...obter("denuncias", x.id),
          ...x,
          anexos: obter("denuncias", x.id)?.anexos || [],
        };
      });
    } else if (r === "home") v = await inst("/painel/home");
    else if (r === "panorama") v = await inst("/bem-estar/panorama");
    else if (r === "locais") v = (await inst("/locais")).locais || [];
    else throw new Error("Recurso desconhecido.");
    if (g === versaoSessao()) {
      erros.delete(r);
      definir(r, v);
    }
    return v;
  } catch (e) {
    if (g === versaoSessao()) {
      erros.set(r, e.message);
      console.warn("[Bloom] Falha ao carregar", r, e.message);
      notificar();
    }
    throw e;
  }
}

export async function carregarCatalogos() {
  const g = versaoSessao();
  await Promise.allSettled(
    [
      "tipos_curso",
      "tipos_sala",
      "turnos",
      "dias_semana",
      "cargos",
      "tags",
      "categorias_rede_apoio",
    ].map(async (c) => {
      try {
        const d = await inst("/catalogos/" + c);
        if (g === versaoSessao()) {
          catalogos.set(c, d[c] || []);
          erros.delete("catálogo " + c);
        }
      } catch (e) {
        if (g === versaoSessao()) erros.set("catálogo " + c, e.message);
      }
    }),
  );
  if (g === versaoSessao()) notificar();
}

export async function atualizarTudo() {
  await Promise.allSettled([
    carregarCatalogos(),
    ...Object.keys(chaves).map(carregar),
    ...["denuncias", "home", "panorama", "locais"].map(carregar),
  ]);
}

export const obter = (r, i) =>
  i == null ? ler(r) : ler(r).find((x) => String(x.id) === String(i)) || null;
const enviarHora = (v) => (v?.length === 5 ? v + ":00" : v);
const todas = (v) =>
  !v || ["todas", "Todas as salas", "Todas as turmas"].includes(v);
export async function payload(r, d, ant = null) {
  const p = {};
  if (r === "cursosAcademicos")
    return { nome: d.nome, id_tipo_curso: id(d.tipoCursoId) };
  if (r === "salas")
    return {
      nome: d.nome,
      capacidade: Number(d.capacidade),
      descricao: d.descricao,
      id_tipo_sala: idCatalogo("tipos_sala", d.tipo),
      ativa: !!d.ativa,
    };
  if (r === "materias")
    return {
      nome: d.nome,
      sigla: d.sigla,
      descricao: d.descricao,
      ativa: !!d.ativa,
      ids_cursos: ids(d.cursos),
    };
  if (r === "turmas")
    return {
      nome: d.nome,
      descricao: d.descricao,
      id_curso: id(d.cursoId),
      id_turno: id(d.turnoId),
      ativa: !!d.ativa,
      horario_inicio_aulas: enviarHora(d.inicio),
      horario_fim_aulas: enviarHora(d.fim),
      intervalos: (d.intervalos || []).map((h) => ({
        horario_inicio: enviarHora(h.inicio),
        horario_fim: enviarHora(h.fim),
      })),
      materias: (d.horarios || []).map((h) => ({
        id_materia: id(h.materiaId),
        id_sala: id(h.salaId),
        horario_inicio: enviarHora(h.inicio),
        horario_fim: enviarHora(h.fim),
        ids_dias: ids(
          h.dias.map((d) => {
            const x = catalogo("dias_semana").find((v) => dia(v.nome) === d);
            return x?.id;
          }),
        ),
      })),
    };
  if (r === "redesApoio")
    return {
      nome: d.nome,
      categoria: d.categoria,
      descricao: d.descricao,
      telefone: d.telefone,
      endereco: d.endereco,
      cep: d.cep,
      email: d.email || null,
      url_site_ou_rede_social: d.site || null,
      latitude: d.latitude,
      longitude: d.longitude,
      ...(d.osm_tipo && d.osm_id
        ? { osm_tipo: d.osm_tipo, osm_id: d.osm_id }
        : {}),
      ...(Object.hasOwn(d, "foto_commons_arquivo")
        ? { foto_commons_arquivo: d.foto_commons_arquivo }
        : {}),
      ...(Object.hasOwn(d, "novoThumbId")
        ? { id_midia_thumb: d.novoThumbId }
        : {}),
      ...(Object.hasOwn(d, "novoBannerId")
        ? { id_midia_banner: d.novoBannerId }
        : {}),
    };
  if (["eventos", "comunicados"].includes(r)) {
    const imagem =
      d.imagem === ant?.imagem && ant?.imagemOriginal
        ? ant.imagemOriginal
        : await enviarImagem(d.imagem);
    const comum = {
      nome: d.titulo || d.nome,
      descricao: d.descricao,
      observacoes: d.observacoes || null,
      horario_inicio: enviarHora(d.horaInicio),
      horario_fim: enviarHora(d.horaFim),
      recorrencia: recorrencia(d.recorrencia),
      url_imagem: imagem,
    };
    if (r === "eventos")
      return {
        ...comum,
        tipo: evTipo(d.categoria),
        data_evento: d.data,
        local_do_evento: d.local || null,
        ids_turmas: todas(d.turmas)
          ? d.turmasIds?.length
            ? ids(d.turmasIds)
            : []
          : [id(d.turmas)],
        custo: Number(d.valor || 0),
        tipo_custo: d.gratuito ? "gratuito" : "pago",
      };
    const salas = d.salasIds || [];
    if (!salas.length)
      throw new Error(
        "Cadastre salas e associe a turma à grade antes de publicar.",
      );
    return {
      ...comum,
      tipo: comTipo(d.tipo),
      data_comunicado: d.data,
      ids_salas: ids(salas),
      ids_tags: (d.tags || []).map((t) => idCatalogo("tags", t)),
      conteudo: await prepararConteudo(d.corpo || d.descricao),
      id_evento: d.eventoId ? id(d.eventoId) : null,
      permitir_comentarios: d.permitirComentarios ?? true,
      permitir_perguntas_anonimas: d.permitirPerguntas ?? false,
    };
  }
  throw new Error("Recurso não suportado.");
}

export async function salvar(r, d, i = null) {
  const [path, , singular] = chaves[r];
  const ant = i == null ? null : obter(r, i);
  if (i != null && !ant) throw new Error("Registro não encontrado.");
  const g = versaoSessao();
  const v = { ...ant, ...d };
  const extra = {};
  for (const k of r === "salas"
    ? ["icone"]
    : r === "eventos"
      ? ["local", "recorrencia", "permitirComentarios", "permitirPerguntas"]
      : r === "comunicados"
        ? ["recorrencia"]
        : [])
    if (v[k] !== undefined) extra[k] = v[k];
  if (
    i != null &&
    Object.keys(d).every((k) => ["oculto", "reenviadoEm"].includes(k))
  ) {
    salvarVisual(r, i, d);
    return definir(
      r,
      ler(r).map((x) => (x.id === String(i) ? { ...x, ...d } : x)),
    ).find((x) => x.id === String(i));
  }
  let retorno;
  if (
    r === "comunicados" &&
    i != null &&
    Object.keys(d).every((k) =>
      ["permitirComentarios", "permitirPerguntas"].includes(k),
    )
  ) {
    const p = {};
    if ("permitirComentarios" in d)
      p.permitir_comentarios = d.permitirComentarios;
    if ("permitirPerguntas" in d)
      p.permitir_perguntas_anonimas = d.permitirPerguntas;
    retorno = await inst(`${path}/${id(i)}`, patch(p));
  } else if (
    r === "salas" &&
    i != null &&
    Object.keys(d).length === 1 &&
    "ativa" in d
  )
    retorno = await inst(`${path}/${id(i)}/status`, patch({ ativa: d.ativa }));
  else if (i != null && Object.keys(d).length === 1 && "ativa" in d)
    retorno = await inst(`${path}/${id(i)}`, patch({ ativa: d.ativa }));
  else
    retorno = await inst(
      path + (i == null ? "" : `/${id(i)}`),
      i == null
        ? post(await payload(r, v, ant))
        : patch(await payload(r, v, ant)),
    );
  if (g !== versaoSessao()) throw new Error("Sessão alterada.");
  const raw = retorno[singular];
  if (!raw)
    throw new Error(
      "API não retornou o registro salvo. Atualize a lista antes de tentar novamente.",
    );
  const item = mapear(r, raw);
  if (Object.keys(extra).length) salvarVisual(r, item.id, extra);
  const final = await hidratar(r, mapear(r, raw));
  if (g !== versaoSessao()) throw new Error("Sessão alterada.");
  definir(r, [final, ...ler(r).filter((x) => x.id !== final.id)]);
  if (
    r === "comunicados" &&
    (!final.permissoesServidor ||
      (v.permitirComentarios != null &&
        v.permitirComentarios !== final.permitirComentarios) ||
      (v.permitirPerguntas != null &&
        v.permitirPerguntas !== final.permitirPerguntas))
  )
    globalThis.window?.alert(
      "Comunicado salvo, mas o servidor não confirmou as permissões solicitadas. Confira a versão da API Instituição.",
    );
  return final;
}

export async function remover(r, i) {
  const g = versaoSessao();
  const [path] = chaves[r];
  await inst(`${path}/${id(i)}`, del);
  if (g !== versaoSessao()) throw new Error("Sessão alterada.");
  definir(
    r,
    ler(r).filter((x) => String(x.id) !== String(i)),
  );
  return true;
}

export const mapearDenuncia = (x) => ({
  ...x,
  id: String(x.id),
  resumo: x.previa_relato || x.relato_completo || "",
  relato: x.relato_completo || "",
  data: new Date(x.data_recebimento).toLocaleString("pt-BR"),
  local: x.local || "",
  envolvidos: x.envolvidos || "",
  anonimo: b(x.anonima),
  status: ["encerrada", "resolvida", "concluida"].includes(x.codigo_status)
    ? "Resolvida"
    : x.codigo_status === "em_andamento"
      ? "Em andamento"
      : "Recebida",
  anexos: (x.evidencias || []).map((e) => ({ ...e, rotulo: e.nome })),
  mensagens: ler("mensagens_" + x.id).length,
});

export async function detalheDenuncia(i) {
  const g = versaoSessao();
  const d = await inst("/denuncias/" + id(i));
  if (g === versaoSessao()) {
    const x = mapearDenuncia(d.denuncia);
    x.anexos = await Promise.all(
      x.anexos.map(async (e) => ({
        ...e,
        urlVisual: await hidratarImagem(e.url),
      })),
    );
    if (g !== versaoSessao()) return d;
    definir(
      "denuncias",
      ler("denuncias").map((a) => (a.id === x.id ? { ...a, ...x } : a)),
    );
  }
  return d;
}

export async function mensagensDenuncia(i) {
  const g = versaoSessao();
  const d = await inst(`/denuncias/${id(i)}/mensagens`);
  const v = (d.mensagens || []).map((m) => ({
    ...m,
    id: String(m.id),
    texto: m.conteudo,
    autor:
      m.remetente_tipo === "estudante"
        ? "aluno"
        : m.remetente_tipo === "sistema"
          ? "sistema"
          : "voce",
    data: m.enviada_em,
    horario: new Date(m.enviada_em).toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  }));
  if (g === versaoSessao()) definir("mensagens_" + i, v);
  return v;
}

async function prepararConteudo(html) {
  if (typeof DOMParser === "undefined") return html;
  const doc = new DOMParser().parseFromString(String(html), "text/html");
  for (const el of doc.querySelectorAll(
    "script,iframe,object,embed,style,form,svg,math,link,meta",
  ))
    el.remove();
  for (const el of doc.body.querySelectorAll("*")) {
    for (const a of [...el.attributes]) {
      if (
        /^on/i.test(a.name) ||
        ["srcdoc", "srcset"].includes(a.name) ||
        (["src", "href"].includes(a.name) &&
          !/^https?:\/\//i.test(a.value) &&
          !(
            el.tagName === "IMG" &&
            a.name === "src" &&
            a.value.startsWith("data:image/")
          ))
      )
        el.removeAttribute(a.name);
    }
    if (el.tagName === "IMG") {
      const src = el.getAttribute("src");
      if (src?.startsWith("data:"))
        el.setAttribute("src", await enviarImagem(src));
    }
  }
  return doc.body.innerHTML;
}
