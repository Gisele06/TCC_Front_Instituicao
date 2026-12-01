import "./OperacoesInstitucionais.css";
import { useState } from "react";
import {
  listarLocais,
  salvarLocal,
  alterarLocal,
  gerarOcorrencias,
} from "../../js/Rotas_ACADEMICO/operacoesInstitucionais.js";
const hoje = () => new Date().toLocaleDateString("sv-SE");
export default function OperacoesInstitucionais({ secao, salas, turmas }) {
  const [ocupado, setOcupado] = useState(false),
    [aviso, setAviso] = useState(""),
    [locais, setLocais] = useState([]),
    [nome, setNome] = useState(""),
    [turma, setTurma] = useState(""),
    [inicio, setInicio] = useState(hoje),
    [fim, setFim] = useState(hoje);
  const executar = async (fn) => {
    if (ocupado) return;
    setOcupado(true);
    setAviso("");
    try {
      await fn();
    } catch (e) {
      setAviso(e.message);
    } finally {
      setOcupado(false);
    }
  };
  if (!["salas", "turmas"].includes(secao)) return null;
  return (
    <details className="operacoes-academicas">
      <summary>
        {secao === "salas"
          ? "Locais disponíveis nas denúncias"
          : "Ocorrências de aulas para avaliação"}
      </summary>
      {secao === "salas" ? (
        <div>
          <p>
            As salas ativas já aparecem automaticamente para os alunos. Cadastre
            aqui apenas ambientes adicionais.
          </p>
          <button
            disabled={ocupado}
            onClick={() =>
              executar(async () => setLocais(await listarLocais()))
            }
          >
            Consultar locais
          </button>
          <p>
            <input
              value={nome}
              maxLength={100}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Nome de outro ambiente"
            />{" "}
            <button
              disabled={ocupado || !nome.trim()}
              onClick={() =>
                executar(async () => {
                  await salvarLocal(nome);
                  setNome("");
                  setLocais(await listarLocais());
                })
              }
            >
              Cadastrar local
            </button>
          </p>
          {locais.map((l) => (
            <div key={l.id}>
              {l.nome} — {Number(l.ativo) ? "Ativo" : "Inativo"}{" "}
              <button
                disabled={ocupado}
                onClick={() =>
                  executar(async () => {
                    await alterarLocal(l.id, !Number(l.ativo));
                    setLocais(await listarLocais());
                  })
                }
              >
                {Number(l.ativo) ? "Desativar" : "Ativar"}
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div>
          <p>
            A grade vigente é usada automaticamente na semana atual. Se precisar
            registrar aulas de outros períodos, gere as ocorrências aqui (até 31
            dias).
          </p>
          <label>
            Turma{" "}
            <select value={turma} onChange={(e) => setTurma(e.target.value)}>
              <option value="">Selecione</option>
              {turmas
                .filter((t) => t.ativa)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nome}
                  </option>
                ))}
            </select>
          </label>{" "}
          <label>
            De{" "}
            <input
              type="date"
              value={inicio}
              onChange={(e) => setInicio(e.target.value)}
            />
          </label>{" "}
          <label>
            Até{" "}
            <input
              type="date"
              value={fim}
              onChange={(e) => setFim(e.target.value)}
            />
          </label>{" "}
          <button
            disabled={ocupado || !turma}
            onClick={() =>
              executar(async () => {
                const t = turmas.find((x) => x.id === turma);
                if (!t) throw new Error("Turma não encontrada");
                const r = await gerarOcorrencias(t, inicio, fim);
                setAviso(
                  `${r.criadas} aulas criadas; ${r.existentes} já existentes. ${r.falhas.join("; ")}`,
                );
              })
            }
          >
            Gerar aulas
          </button>
        </div>
      )}
      {aviso && <p role="status">{aviso}</p>}
    </details>
  );
}
