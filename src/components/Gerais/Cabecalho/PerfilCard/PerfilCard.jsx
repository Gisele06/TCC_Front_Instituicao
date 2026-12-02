import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import Input from "../../Input/Input.jsx";
import {
  obterUsuarioLogado,
  atualizarPerfil,
} from "../../../../js/Rotas_LOGIN/rotas_LOGIN.js";
import { lerImagemLocal } from "../../../../js/Gerais/arquivos.js";
import Icone from "../../Icone/Icone.jsx";
import "./PerfilCard.css";

const CURVA_SUAVE = [0.22, 1, 0.36, 1];

function PerfilCard({ foto, nomeUsuario, cargoUsuario, iconeSeta, aoSair }) {
  const [aberto, definirAberto] = useState(false);
  const [editar, definirEditar] = useState(false);
  const [salvando, definirSalvando] = useState(false);
  const [erro, definirErro] = useState("");
  const [novaFoto, definirFoto] = useState(null);
  const [novoBanner, definirBanner] = useState(null);
  const containerRef = useRef(null);
  const usuario = obterUsuarioLogado() || {};

  useEffect(() => {
    if (!aberto && !editar) return;

    function aoClicarFora(evento) {
      if (aberto && !containerRef.current?.contains(evento.target)) {
        definirAberto(false);
      }
    }

    function aoPressionarEsc(evento) {
      if (evento.key === "Escape") {
        if (editar && !salvando) {
          definirEditar(false);
        } else if (aberto) {
          definirAberto(false);
        }
      }
    }

    document.addEventListener("mousedown", aoClicarFora);
    window.addEventListener("keydown", aoPressionarEsc);
    return () => {
      document.removeEventListener("mousedown", aoClicarFora);
      window.removeEventListener("keydown", aoPressionarEsc);
    };
  }, [aberto, editar, salvando]);

  function abrirModalEdicao() {
    definirAberto(false);
    definirErro("");
    definirFoto(null);
    definirBanner(null);
    definirEditar(true);
  }

  function fecharModalEdicao() {
    if (salvando) return;
    definirEditar(false);
    definirErro("");
  }

  async function salvar(evento) {
    evento.preventDefault();
    if (salvando) return;

    const dados = Object.fromEntries(new FormData(evento.currentTarget));
    delete dados.arquivo;
    delete dados.arquivoBanner;
    if (novoBanner) dados.banner = novoBanner;
    if (novaFoto) dados.foto = novaFoto;

    definirSalvando(true);
    definirErro("");
    try {
      await atualizarPerfil(dados);
      definirEditar(false);
      definirAberto(false);
    } catch (e) {
      definirErro(e.message || "Não foi possível atualizar o perfil.");
    } finally {
      definirSalvando(false);
    }
  }

  const previaFoto = novaFoto || usuario.foto || (typeof foto === "string" ? foto : "");
  const previaBanner = novoBanner || usuario.banner || "";
  const inicialUsuario = String(nomeUsuario || usuario.nome || "U")
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <div className="bloom-barra-superior-usuario" ref={containerRef}>
      <button
        type="button"
        className="bloom-barra-superior-usuario-gatilho"
        aria-label="Opções da conta"
        aria-expanded={aberto}
        onClick={() => definirAberto((estado) => !estado)}
      >
        <Icone
          icone={foto}
          rotulo="foto de perfil"
          tamanho="48px"
          className="bloom-barra-superior-retrato"
        />
        <div className="bloom-barra-superior-usuario-informacao">
          <span className="bloom-barra-superior-usuario-nome">
            {nomeUsuario}
          </span>
          <span className="bloom-barra-superior-usuario-cargo">
            {cargoUsuario}
          </span>
        </div>
        <span
          className={`bloom-barra-superior-usuario-seta ${
            aberto ? "bloom-barra-superior-usuario-seta--aberta" : ""
          }`}
        >
          <Icone icone={iconeSeta} rotulo="v" tamanho="13px" />
        </span>
      </button>

      <AnimatePresence>
        {aberto && (
          <motion.div
            className="perfil-opcoes"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: CURVA_SUAVE }}
          >
            <button
              type="button"
              className="perfil-opcoes-item"
              onClick={abrirModalEdicao}
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M4 20h4l10.5-10.5a2.12 2.12 0 0 0-3-3L5 17v3Z"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinejoin="round"
                />
              </svg>
              Editar perfil
            </button>

            <div className="perfil-opcoes-divisor" />

            <button
              type="button"
              className="perfil-opcoes-item perfil-opcoes-item--sair"
              onClick={aoSair}
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Sair da conta
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {createPortal(
        <AnimatePresence>
          {editar && (
            <motion.div
              className="perfil-modal-fundo"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={fecharModalEdicao}
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="perfil-modal-titulo"
                className="perfil-modal"
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 8 }}
                transition={{ duration: 0.22, ease: CURVA_SUAVE }}
                onClick={(e) => e.stopPropagation()}
              >
                <header className="perfil-modal-cabecalho">
                  <div className="perfil-modal-cabecalho-textos">
                    <h2 id="perfil-modal-titulo">Editar perfil</h2>
                    <p>Atualize os dados da sua conta e da instituição.</p>
                  </div>

                  <button
                    type="button"
                    className="perfil-modal-fechar"
                    aria-label="Fechar janela"
                    onClick={fecharModalEdicao}
                    disabled={salvando}
                  >
                    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                        d="M6 6l12 12M18 6L6 18"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                </header>

                <form className="perfil-modal-form" onSubmit={salvar}>
                  <div className="perfil-modal-midia">
                    <div
                      className="perfil-modal-banner"
                      style={
                        previaBanner
                          ? { backgroundImage: `url(${previaBanner})` }
                          : undefined
                      }
                    >
                      {!previaBanner && (
                        <span className="perfil-modal-banner-vazio">
                          Banner da instituição
                        </span>
                      )}

                      <label className="perfil-modal-upload-banner">
                        <input
                          type="file"
                          name="arquivoBanner"
                          accept="image/*"
                          onChange={async (e) => {
                            const arquivo = e.target.files?.[0];
                            if (!arquivo) return;
                            try {
                              definirErro("");
                              definirBanner(await lerImagemLocal(arquivo));
                            } catch (erroBanner) {
                              definirErro(erroBanner.message);
                            }
                          }}
                        />
                        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path
                            d="M4 7a2 2 0 0 1 2-2h2l1.5-2h5L16 5h2a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Z"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinejoin="round"
                          />
                          <circle
                            cx="12"
                            cy="12.5"
                            r="3.2"
                            stroke="currentColor"
                            strokeWidth="1.7"
                          />
                        </svg>
                        Alterar banner
                      </label>
                    </div>

                    <div className="perfil-modal-avatar-area">
                      <div className="perfil-modal-avatar">
                        {previaFoto ? (
                          <img src={previaFoto} alt="Prévia da foto de perfil" />
                        ) : (
                          <span>{inicialUsuario}</span>
                        )}
                      </div>

                      <div className="perfil-modal-avatar-info">
                        <strong>{usuario.nome || nomeUsuario}</strong>
                        <span>{usuario.cargo || cargoUsuario}</span>
                      </div>

                      <label className="perfil-modal-upload-foto">
                        <input
                          type="file"
                          name="arquivo"
                          accept="image/*"
                          onChange={async (e) => {
                            const arquivo = e.target.files?.[0];
                            if (!arquivo) return;
                            try {
                              definirErro("");
                              definirFoto(await lerImagemLocal(arquivo));
                            } catch (erroFoto) {
                              definirErro(erroFoto.message);
                            }
                          }}
                        />
                        Alterar foto
                      </label>
                    </div>
                  </div>

                  <div className="perfil-modal-grade">
                    <label className="perfil-modal-campo">
                      <span>Nome</span>
                      <Input
                        tipo="texto"
                        nome="nome"
                        desabilitado
                        valorInicial={usuario.nome}
                        obrigatorio
                      />
                    </label>

                    <label className="perfil-modal-campo">
                      <span>Cargo</span>
                      <Input
                        tipo="texto"
                        nome="cargo"
                        desabilitado
                        valorInicial={usuario.cargo}
                        obrigatorio
                      />
                    </label>

                    <label className="perfil-modal-campo">
                      <span>Instituição</span>
                      <Input
                        tipo="texto"
                        nome="instituicao"
                        valorInicial={usuario.instituicao}
                        placeholder="Nome da instituição"
                      />
                    </label>

                    <label className="perfil-modal-campo">
                      <span>Telefone</span>
                      <Input
                        tipo="telefone"
                        nome="telefone"
                        valorInicial={usuario.telefone}
                        placeholder="(00) 00000-0000"
                      />
                    </label>
                  </div>

                  {erro && (
                    <p className="perfil-modal-erro" role="alert">
                      {erro}
                    </p>
                  )}

                  <footer className="perfil-modal-acoes">
                    <button
                      type="button"
                      className="perfil-modal-botao-cancelar"
                      onClick={fecharModalEdicao}
                      disabled={salvando}
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="perfil-modal-botao-salvar"
                      disabled={salvando}
                    >
                      {salvando ? "Salvando..." : "Salvar alterações"}
                    </button>
                  </footer>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </div>
  );
}

export default PerfilCard;