import { ler } from "./dados.js";
export const dadosReais = () => true;
const dadosPeriodo = (series, transformar) =>
  Object.fromEntries(
    [7, 30, 90].map((n) => [
      `${n}d`,
      series
        .filter((x) => Date.parse(x.data) >= Date.now() - n * 86400000)
        .map(transformar),
    ]),
  );
const data = (x) =>
  new Date(String(x).slice(0, 10) + "T12:00:00").toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
  });
export const periodosReais = () =>
  dadosPeriodo(ler("panorama", {}).visao_geral?.series || [], (x) => ({
    ...x,
    data: data(x.data),
  }));
export const periodosHome = () =>
  dadosPeriodo(ler("home", {}).visao_geral?.series || [], (x) => ({
    data: data(x.data),
    bemEstar: x.bem,
    participacao: x.participacao,
    atencao: x.atencao,
  }));
