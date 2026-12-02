import { publico, post, senhaValida } from "../integracao/api.js";
export const validarCadastro = (d) =>
  senhaValida(d.senha) && d.senha === d.confirmarSenha;
export async function cadastrarUsuario(d) {
  if (!validarCadastro(d))
    throw new Error(
      "Use senha de 8 a 72 bytes, com maiúscula, número e símbolo.",
    );
  const segmento =
    {
      tecnico: "Ensino Técnico",
      medio: "Ensino Médio",
      superior: "Ensino Superior",
      "pos-graduacao": "Pós-graduação",
    }[d.segmento] || d.segmento;
  await publico(
    "/cadastro-conta",
    post({
      dados_usuario: { nome_completo: d.nome, email: d.email, cargo: d.cargo },
      dados_instituicao: {
        nome_instituicao: d.instituicao,
        ids_segmentos: [Number(d.segmento)],
        telefone: d.telefone.replace(/\D/g, ""),
        codigo_ibge_estado: Number(d.estado),
        codigo_ibge_cidade: Number(d.cidade),
      },
      definicao_senha: { senha: d.senha, confirmar_senha: d.confirmarSenha },
    }),
  );
  return true;
}
