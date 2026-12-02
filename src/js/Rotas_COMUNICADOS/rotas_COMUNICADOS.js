import { obter, salvar, remover } from "../integracao/dados.js";
export const obterComunicadosDeExemplo = () => obter("comunicados");
export const obterComunicado = (id) => obter("comunicados", id);
export const cadastrarComunicado = (d) => salvar("comunicados", d);
export const atualizarComunicado = (id, d) => salvar("comunicados", d, id);
export const excluirComunicado = (id) => remover("comunicados", id);
