import { obter, salvar, remover } from "../integracao/dados.js";
export const obterEventosDeExemplo = () => obter("eventos");
export const obterEvento = (id) => obter("eventos", id);
export const cadastrarEvento = (d) => salvar("eventos", d);
export const atualizarEvento = (id, d) => salvar("eventos", d, id);
export const excluirEvento = (id) => remover("eventos", id);
