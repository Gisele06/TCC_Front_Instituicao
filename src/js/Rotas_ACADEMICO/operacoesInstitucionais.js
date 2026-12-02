import { inst, post, patch } from "../integracao/api.js";
const iso = (v) => String(v ?? "").slice(0, 10);
const norm = (v) =>
  String(v ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();
const dia = (v) => norm(v).slice(0, 3);
const dias = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"];
export async function listarLocais() {
  return (await inst("/locais")).locais || [];
}
export async function sincronizarLocaisSalas(salas) {
  const locais = await listarLocais();
  const falhas = [];
  let criados = 0;
  for (const s of salas.filter((s) => s.ativa && s.nome?.trim())) {
    if (locais.some((l) => norm(l.nome) === norm(s.nome))) continue;
    try {
      const d = await inst(
        "/locais",
        post({
          nome: s.nome.trim(),
          ...(s.descricao?.trim()
            ? { descricao: s.descricao.trim().slice(0, 255) }
            : {}),
        }),
      );
      locais.push(d.local || { nome: s.nome });
      criados++;
    } catch (e) {
      falhas.push(`${s.nome}: ${e.message}`);
    }
  }
  return { criados, falhas };
}
export async function salvarLocal(nome) {
  if (!nome.trim() || nome.trim().length > 100)
    throw new Error("Informe um nome de até 100 caracteres.");
  return inst("/locais", post({ nome: nome.trim() }));
}
export async function alterarLocal(id, ativo) {
  return inst("/locais/" + Number(id), patch({ ativo }));
}
export function planejarOcorrencias(turma, inicio, fim, existentes = []) {
  const a = new Date(inicio + "T00:00:00Z"),
    b = new Date(fim + "T00:00:00Z");
  if (
    !Number.isFinite(+a) ||
    !Number.isFinite(+b) ||
    a > b ||
    (b - a) / 86400000 > 30 ||
    iso(a.toISOString()) !== inicio ||
    iso(b.toISOString()) !== fim
  )
    throw new Error("Selecione um intervalo válido de até 31 dias.");
  const chaves = new Set(
    existentes.map((x) => `${x.id_materia_turma}:${iso(x.data_aula)}`),
  );
  const lista = [];
  for (let t = +a; t <= +b; t += 86400000) {
    const d = new Date(t),
      data = iso(d.toISOString());
    for (const h of turma.horarios || []) {
      const k = `${h.id}:${data}`;
      if (!h.dias?.some((v) => dia(v) === dias[d.getUTCDay()]) || chaves.has(k))
        continue;
      if (!Number.isSafeInteger(Number(h.id)) || Number(h.id) <= 0)
        throw new Error("Grade sem ID válido. Salve a turma e recarregue.");
      lista.push({
        id_materia_turma: Number(h.id),
        data_aula: data,
        horario_inicio: h.inicio.length === 5 ? h.inicio + ":00" : h.inicio,
        horario_fim: h.fim.length === 5 ? h.fim + ":00" : h.fim,
        id_sala: Number(h.salaId),
        status: "prevista",
      });
      chaves.add(k);
    }
  }
  return lista;
}
export async function gerarOcorrencias(turma, inicio, fim) {
  planejarOcorrencias(turma, inicio, fim);
  const existentes = [];
  for (let page = 1; page <= 100; page++) {
    const d = await inst(
      `/aulas?id_turma=${Number(turma.id)}&data_inicio=${inicio}&data_fim=${fim}&page=${page}&limit=100`,
    );
    if (!Array.isArray(d.aulas))
      throw new Error("API não retornou a lista de aulas.");
    existentes.push(...d.aulas);
    if (d.aulas.length < 100) break;
    if (page === 100)
      throw new Error("Limite de consulta atingido; reduza o intervalo.");
  }
  const lista = planejarOcorrencias(turma, inicio, fim, existentes);
  let criadas = 0;
  const falhas = [];
  for (const item of lista) {
    try {
      await inst("/aulas", post(item));
      criadas++;
    } catch (e) {
      falhas.push(`${item.data_aula} ${item.horario_inicio}: ${e.message}`);
    }
  }
  return { criadas, existentes: existentes.length, falhas };
}
