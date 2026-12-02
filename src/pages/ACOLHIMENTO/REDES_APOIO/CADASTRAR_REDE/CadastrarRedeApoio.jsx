import { enviarMidiaRede } from "../../../../js/integracao/api.js";
import { catalogo } from "../../../../js/integracao/dados.js";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Input from "../../../../components/Gerais/Input/Input.jsx";
import MapaRedesApoio from "../../../../components/Acolhimento/MapaRedesApoio/MapaRedesApoio.jsx";
import {
  cadastrarRedeApoio,
  atualizarRedeApoio,
  excluirRedeApoio,
  pesquisarRedesProximas,
  obterRedesApoio,
} from "../../../../js/Rotas_ACOLHIMENTO/rotas_ACOLHIMENTO.js";
import {
  CATEGORIAS_APOIO,
  COORDENADA_PADRAO,
  buscarEnderecosPorTexto,
  buscarEnderecoPorCoordenada,
  buscarEnderecoPorCep,
  formatarCep,
  formatarTelefone,
  lerLocalizacaoEmCache,
  obterLocalizacaoUsuario,
} from "../../../../js/Rotas_ACOLHIMENTO/mapaApoio.js";
import iconeRedesApoio from "../../../../img/icones/Acolhimento/redesApoio.png";
import iconeLocal from "../../../../img/icones/Acolhimento/local.png";
import "./CadastrarRedeApoio.css";

function CadastrarRedeApoio() {
  const navegar = useNavigate();
  const location = useLocation();
  const redeEdicao = location.state?.rede || null;
  const modoEdicao = Boolean(redeEdicao?.id);

  const [nome, definirNome] = useState(redeEdicao?.nome || "");
  const [categoria, definirCategoria] = useState(redeEdicao?.categoria || "");
  const [descricao, definirDescricao] = useState(redeEdicao?.descricao || "");
  const [telefone, definirTelefone] = useState(
    redeEdicao?.osm_tipo
      ? redeEdicao?.telefone || ""
      : formatarTelefone(redeEdicao?.telefone || redeEdicao?.contato || ""),
  );
  const [email, definirEmail] = useState(redeEdicao?.email || "");
  const [site, definirSite] = useState(redeEdicao?.site || "");
  const [endereco, definirEndereco] = useState(redeEdicao?.endereco || "");
  const [cep, definirCep] = useState(formatarCep(redeEdicao?.cep || ""));
  const [ponto, definirPonto] = useState(
    redeEdicao?.latitude != null && redeEdicao?.longitude != null
      ? { lat: Number(redeEdicao.latitude), lng: Number(redeEdicao.longitude) }
      : null,
  );
  const [localizacaoUsuario, definirLocalizacaoUsuario] = useState(() =>
    lerLocalizacaoEmCache(),
  );

  const [origemOsm, setOrigemOsm] = useState(
    redeEdicao?.osm_tipo && redeEdicao?.osm_id
      ? { osm_tipo: redeEdicao.osm_tipo, osm_id: redeEdicao.osm_id }
      : null,
  );
  const [candidatos, setCandidatos] = useState([]),
    [centro, setCentro] = useState(null),
    [categoriaBusca, setCategoriaBusca] = useState("Saúde mental");
  const [buscaLocais, setBuscaLocais] = useState(""),
    [buscandoLocais, setBuscandoLocais] = useState(false),
    [avisoLocais, setAvisoLocais] = useState("");
  const [fotoArquivo, setFotoArquivo] = useState(undefined);
  const buscaRef = useRef(0),
    buscaInicialRef = useRef(false),
    montagemRef = useRef(true),
    operacaoEnderecoRef = useRef(0);
  useEffect(() => {
    montagemRef.current = true;
    return () => {
      montagemRef.current = false;
      buscaRef.current++;
      operacaoEnderecoRef.current++;
    };
  }, []);
  const idOrigem = origemOsm
    ? `${origemOsm.osm_tipo}:${origemOsm.osm_id}`
    : null;
  async function procurarLocais(
    referencia = centro || localizacaoUsuario || COORDENADA_PADRAO,
    filtro = categoriaBusca,
  ) {
    const seq = ++buscaRef.current;
    setBuscandoLocais(true);
    setAvisoLocais("");
    setCandidatos([]);
    try {
      const dados = await pesquisarRedesProximas({
        ...referencia,
        categoria: filtro,
      });
      if (!montagemRef.current || seq !== buscaRef.current) return;
      const existentes = new Set(
        obterRedesApoio()
          .filter((r) => r.osm_tipo && r.osm_id)
          .map((r) => `${r.osm_tipo}:${r.osm_id}`),
      );
      const lista = dados.redes.filter((r) => !existentes.has(r.id));
      setCandidatos(lista);
      setAvisoLocais(
        lista.length
          ? `${lista.length} locais encontrados. Selecione um no mapa ou na lista.${dados.resultados_limitados ? " Resultados limitados; mova o mapa para pesquisar outra região." : ""}`
          : "Nenhum local novo encontrado nessa região e categoria.",
      );
    } catch (e) {
      if (montagemRef.current && seq === buscaRef.current)
        setAvisoLocais(e.message || "Não foi possível pesquisar os locais.");
    } finally {
      if (montagemRef.current && seq === buscaRef.current)
        setBuscandoLocais(false);
    }
  }
  function selecionarCandidato(rede) {
    operacaoEnderecoRef.current++;
    definirCarregandoMapa(false);
    ignorarProximaBuscaRef.current = true;
    definirSugestoes([]);
    setOrigemOsm({ osm_tipo: rede.osm_tipo, osm_id: rede.osm_id });
    setFotoArquivo(rede.foto_commons_arquivo || null);
    definirNome(String(rede.nome || "").slice(0, 150));
    definirCategoria(rede.categoria || "");
    definirDescricao(rede.descricao || "");
    definirTelefone(String(rede.telefone || "").slice(0, 20));
    definirEmail(rede.email || "");
    definirSite(rede.url_site_ou_rede_social || "");
    definirEndereco(String(rede.endereco || "").slice(0, 256));
    definirCep(formatarCep(rede.cep || ""));
    definirPonto({ lat: rede.latitude, lng: rede.longitude });
    setAvisoLocais(
      "Local selecionado. Confira os dados disponíveis antes de salvar.",
    );
  }
  const [sugestoes, definirSugestoes] = useState([]);
  const [buscandoSugestoes, definirBuscandoSugestoes] = useState(false);
  const [carregandoMapa, definirCarregandoMapa] = useState(false);
  const [erro, definirErro] = useState("");
  const [thumb, setThumb] = useState(null),
    [banner, setBanner] = useState(null),
    [salvando, setSalvando] = useState(false);
  const midiasHabilitadas =
    import.meta.env.VITE_API_REDES_MIDIA === "true" ||
    Boolean(redeEdicao && Object.hasOwn(redeEdicao, "id_midia_thumb"));

  const ignorarProximaBuscaRef = useRef(false);
  const caixaEnderecoRef = useRef(null);

  function voltarParaRedes() {
    navegar("/acolhimento?aba=redesApoio");
  }

  // Captura a localização real do computador ao abrir a tela
  useEffect(() => {
    let ativo = true;
    obterLocalizacaoUsuario().then((coords) => {
      if (ativo && coords) definirLocalizacaoUsuario(coords);
      if (
        import.meta.env.VITE_REDES_BUSCA_AUTOMATICA === "true" &&
        ativo &&
        !modoEdicao &&
        !buscaInicialRef.current
      ) {
        buscaInicialRef.current = true;
        procurarLocais(coords || COORDENADA_PADRAO);
      }
    });
    return () => {
      ativo = false;
    };
  }, []);

  // Fecha sugestões ao clicar fora
  useEffect(() => {
    if (!sugestoes.length) return;
    function aoClicarFora(evento) {
      if (!caixaEnderecoRef.current?.contains(evento.target)) {
        definirSugestoes([]);
      }
    }
    document.addEventListener("mousedown", aoClicarFora);
    return () => document.removeEventListener("mousedown", aoClicarFora);
  }, [sugestoes.length]);

  // Digitar o endereço busca sugestões próximas à localização real
  useEffect(() => {
    if (origemOsm) return;
    if (ignorarProximaBuscaRef.current) {
      ignorarProximaBuscaRef.current = false;
      return;
    }

    const consulta = endereco.trim();
    if (consulta.length < 4) {
      definirSugestoes([]);
      return;
    }

    const controlador = new AbortController();
    const temporizador = setTimeout(async () => {
      try {
        definirBuscandoSugestoes(true);
        const resultados = await buscarEnderecosPorTexto(
          consulta,
          controlador.signal,
          localizacaoUsuario,
        );
        definirSugestoes(resultados);
      } catch {
        // Ignora abortos durante digitação rápida
      } finally {
        definirBuscandoSugestoes(false);
      }
    }, 450);

    return () => {
      clearTimeout(temporizador);
      controlador.abort();
    };
  }, [endereco, localizacaoUsuario, origemOsm]);

  // Clicar ou arrastar no mapa preenche Endereço e CEP automaticamente
  async function aoEscolherPontoNoMapa({ lat, lng }) {
    if (origemOsm) {
      setAvisoLocais(
        "Para mudar as coordenadas de um local importado, use o modo manual ou selecione outro resultado.",
      );
      return;
    }
    const operacao = ++operacaoEnderecoRef.current;
    definirPonto({ lat, lng });
    definirSugestoes([]);
    definirCarregandoMapa(true);

    try {
      const resultado = await buscarEnderecoPorCoordenada(lat, lng);
      if (resultado && operacao === operacaoEnderecoRef.current) {
        ignorarProximaBuscaRef.current = true;
        if (resultado.endereco) definirEndereco(resultado.endereco);
        if (resultado.cep) definirCep(resultado.cep);
      }
    } catch {
      // Mantém a coordenada selecionada
    } finally {
      if (operacao === operacaoEnderecoRef.current)
        definirCarregandoMapa(false);
    }
  }

  // Digitar os 8 dígitos do CEP preenche Endereço e posiciona no mapa
  async function aoAlterarCep(valor) {
    const formatado = formatarCep(valor);
    definirCep(formatado);

    const digitos = formatado.replace(/\D/g, "");
    if (digitos.length !== 8 || origemOsm) return;
    const operacao = ++operacaoEnderecoRef.current;

    definirCarregandoMapa(true);
    try {
      const resultado = await buscarEnderecoPorCep(digitos);
      if (resultado && operacao === operacaoEnderecoRef.current) {
        ignorarProximaBuscaRef.current = true;
        if (resultado.endereco) definirEndereco(resultado.endereco);
        if (resultado.lat != null && resultado.lng != null) {
          definirPonto({ lat: resultado.lat, lng: resultado.lng });
        }
      }
    } catch {
      // Falha silenciosa se ViaCEP/Nominatim não responderem
    } finally {
      definirCarregandoMapa(false);
    }
  }

  function aoSelecionarSugestao(item) {
    ignorarProximaBuscaRef.current = true;
    definirEndereco(item.rotulo);
    if (item.cep) definirCep(item.cep);
    definirPonto({ lat: item.lat, lng: item.lng });
    definirSugestoes([]);
  }

  async function salvar(evento) {
    evento.preventDefault();
    if (salvando) return;
    definirErro("");

    if (
      !nome.trim() ||
      !categoria ||
      !endereco.trim() ||
      (!origemOsm && (!descricao.trim() || !telefone.trim() || !cep.trim()))
    ) {
      definirErro("Preencha todos os campos obrigatórios.");
      return;
    }

    const payload = {
      nome: nome.trim(),
      categoria,
      descricao: descricao.trim(),
      telefone: telefone.trim(),
      contato: telefone.trim(),
      email: email.trim(),
      site: site.trim(),
      endereco: endereco.trim(),
      cep: cep.trim(),
      latitude: ponto?.lat ?? null,
      longitude: ponto?.lng ?? null,
      ...(origemOsm || {}),
      ...(fotoArquivo !== undefined
        ? { foto_commons_arquivo: fotoArquivo }
        : {}),
    };

    setSalvando(true);
    try {
      if (midiasHabilitadas && thumb)
        payload.novoThumbId = await enviarMidiaRede(thumb);
      if (midiasHabilitadas && banner)
        payload.novoBannerId = await enviarMidiaRede(banner);
      if (modoEdicao) {
        await atualizarRedeApoio(redeEdicao.id, payload);
      } else {
        const salvo = await cadastrarRedeApoio(payload);
        if (fotoArquivo && !salvo?.foto_commons)
          window.alert(
            "Rede salva. A foto vinculada no Wikimedia não estava disponível ou não tinha licença compatível.",
          );
      }
      voltarParaRedes();
    } catch (e) {
      definirErro(
        e.status === 409
          ? "Este local já foi cadastrado ou está vinculado a outra instituição. O banco atual não permite repetir o identificador OpenStreetMap."
          : e.message || "Não foi possível salvar a rede de apoio.",
      );
    } finally {
      setSalvando(false);
    }
  }

  async function excluir() {
    if (!modoEdicao) return;
    if (!window.confirm("Deseja realmente excluir esta rede de apoio?")) return;
    try {
      await excluirRedeApoio(redeEdicao.id);
      voltarParaRedes();
    } catch (e) {
      definirErro(e.message || "Não foi possível excluir a rede de apoio.");
    }
  }

  return (
    <main className="cadastrar-rede-pagina">
      <header className="cadastrar-rede-cabecalho">
        <button
          type="button"
          className="cadastrar-rede-voltar"
          aria-label="Voltar para redes de apoio"
          onClick={voltarParaRedes}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="11 18 5 12 11 6" />
          </svg>
        </button>

        <div className="cadastrar-rede-cabecalho-texto">
          <h1>
            {modoEdicao ? "Editar rede de apoio" : "Cadastrar rede de apoio"}
          </h1>
          <p>
            {modoEdicao
              ? "Atualize os dados ou ajuste a localização da instituição no mapa."
              : "Preencha as informações abaixo para cadastrar uma nova rede de apoio."}
          </p>
        </div>
      </header>

      <form className="cadastrar-rede-formulario" onSubmit={salvar}>
        <div className="cadastrar-rede-grade">
          <section className="cadastrar-rede-card">
            <h2 className="cadastrar-rede-card-titulo">
              <img src={iconeRedesApoio} alt="" />
              Informações gerais
            </h2>

            <div className="cadastrar-rede-linha-dupla">
              <label className="cadastrar-rede-campo">
                <span className="cadastrar-rede-rotulo">
                  Nome da rede <em>*</em>
                </span>
                <input
                  type="text"
                  placeholder="Nome da rede"
                  value={nome}
                  onChange={(e) => definirNome(e.target.value)}
                  required
                />
              </label>

              <div className="cadastrar-rede-campo">
                <span className="cadastrar-rede-rotulo">
                  Categoria <em>*</em>
                </span>
                <Input
                  id="rede-categoria"
                  tipo="selecao"
                  nome="categoria"
                  rotulo="Categoria"
                  placeholder="Selecione as categorias"
                  valor={categoria}
                  aoAlterar={(e) => definirCategoria(e.target.value)}
                  obrigatorio
                  classeCampo="cadastrar-rede-select-bloom"
                >
                  {catalogo("categorias_rede_apoio")
                    .map((c) => ({ valor: c.nome, rotulo: c.nome }))
                    .map((cat) => (
                      <option key={cat.valor} value={cat.valor}>
                        {cat.rotulo}
                      </option>
                    ))}
                </Input>
              </div>
            </div>

            <label className="cadastrar-rede-campo cadastrar-rede-campo--cresce">
              <span className="cadastrar-rede-rotulo">
                Descrição{" "}
                {origemOsm ? <small>(se disponível)</small> : <em>*</em>}
              </span>
              <textarea
                placeholder="Descreva o que a rede oferece, público atendido, etc..."
                value={descricao}
                onChange={(e) => definirDescricao(e.target.value)}
                required={!origemOsm}
              />
            </label>

            <div className="cadastrar-rede-linha-dupla">
              <label className="cadastrar-rede-campo">
                <span className="cadastrar-rede-rotulo">
                  Telefone{" "}
                  {origemOsm ? <small>(se disponível)</small> : <em>*</em>}
                </span>
                <div className="cadastrar-rede-input-icone">
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M6.6 10.8a15.2 15.2 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.3 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.3 1l-2.2 2.2Z" />
                  </svg>
                  <input
                    type="tel"
                    placeholder="(00) 00000-0000"
                    value={telefone}
                    onChange={(e) =>
                      definirTelefone(
                        origemOsm
                          ? e.target.value.slice(0, 20)
                          : formatarTelefone(e.target.value),
                      )
                    }
                    required={!origemOsm}
                  />
                </div>
              </label>

              <label className="cadastrar-rede-campo">
                <span className="cadastrar-rede-rotulo">
                  Email <small>(opcional)</small>
                </span>
                <div className="cadastrar-rede-input-icone">
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm0 2v.4l8 5 8-5V7H4Zm16 10V9.7l-7.5 4.7a1 1 0 0 1-1 0L4 9.7V17h16Z" />
                  </svg>
                  <input
                    type="email"
                    placeholder="exemplo@gmail.com"
                    value={email}
                    onChange={(e) => definirEmail(e.target.value)}
                  />
                </div>
              </label>
            </div>

            <label className="cadastrar-rede-campo">
              <span className="cadastrar-rede-rotulo">
                Site ou rede social <small>(opcional)</small>
              </span>
              <div className="cadastrar-rede-input-icone">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7.1-7.1l-1.7 1.7" />
                  <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7.1 7.1l1.7-1.7" />
                </svg>
                <input
                  type="text"
                  placeholder="https://..."
                  value={site}
                  onChange={(e) => definirSite(e.target.value)}
                />
              </div>
            </label>
          </section>

          <section className="cadastrar-rede-card">
            <h2 className="cadastrar-rede-card-titulo">
              <img src={iconeLocal} alt="" />
              Localização no mapa
            </h2>

            {import.meta.env.VITE_REDES_BUSCA_AUTOMATICA === "true" &&
              !modoEdicao && (
                <div className="cadastrar-rede-campo">
                  <span className="cadastrar-rede-rotulo">
                    Encontrar pontos de apoio próximos
                  </span>
                  <select
                    aria-label="Categoria da pesquisa"
                    value={categoriaBusca}
                    onChange={(e) => {
                      setCategoriaBusca(e.target.value);
                      procurarLocais(
                        centro || localizacaoUsuario || COORDENADA_PADRAO,
                        e.target.value,
                      );
                    }}
                  >
                    <option value="todas">Todas as categorias</option>
                    {CATEGORIAS_APOIO.map((c) => (
                      <option key={c.valor} value={c.valor}>
                        {c.rotulo}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="cadastrar-rede-btn-salvar"
                    disabled={buscandoLocais}
                    onClick={() => procurarLocais()}
                  >
                    {buscandoLocais
                      ? "Pesquisando..."
                      : "Buscar nesta área do mapa"}
                  </button>
                  <small>
                    Posicione o mapa na região desejada.{" "}
                    {localizacaoUsuario
                      ? ""
                      : "Sem localização autorizada, a região inicial é apenas uma referência."}{" "}
                    Dados:{" "}
                    <a
                      href="https://www.geoapify.com/"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Geoapify
                    </a>{" "}
                    ·{" "}
                    <a
                      href="https://www.openstreetmap.org/copyright"
                      target="_blank"
                      rel="noreferrer"
                    >
                      © OpenStreetMap contributors
                    </a>
                    .
                  </small>
                  {avisoLocais && <p role="status">{avisoLocais}</p>}
                  {candidatos.length > 0 && (
                    <>
                      <input
                        aria-label="Filtrar resultados"
                        placeholder="Filtrar locais encontrados"
                        value={buscaLocais}
                        onChange={(e) => setBuscaLocais(e.target.value)}
                      />
                      <select
                        aria-label="Selecionar local encontrado"
                        value={idOrigem || ""}
                        onChange={(e) => {
                          const r = candidatos.find(
                            (x) => x.id === e.target.value,
                          );
                          if (r) selecionarCandidato(r);
                        }}
                      >
                        <option value="">
                          Escolha um local ou clique no mapa
                        </option>
                        {candidatos
                          .filter(
                            (r) =>
                              r.id === idOrigem ||
                              `${r.nome} ${r.endereco || ""}`
                                .toLowerCase()
                                .includes(buscaLocais.toLowerCase()),
                          )
                          .map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.nome} — {r.categoria}
                            </option>
                          ))}
                      </select>
                    </>
                  )}
                  {origemOsm && (
                    <button
                      type="button"
                      className="cadastrar-rede-btn-cancelar"
                      onClick={() => {
                        setOrigemOsm(null);
                        setFotoArquivo(null);
                        definirPonto(null);
                        definirNome("");
                        definirDescricao("");
                        definirTelefone("");
                        definirEmail("");
                        definirSite("");
                        definirEndereco("");
                        definirCep("");
                        setAvisoLocais("Cadastro manual ativo.");
                      }}
                    >
                      Cadastrar manualmente em vez disso
                    </button>
                  )}
                </div>
              )}
            <div className="cadastrar-rede-mapa-wrap">
              <MapaRedesApoio
                modo="selecao"
                pontoSelecionado={ponto}
                categoriaPonto={categoria || "Saúde mental"}
                aoEscolherPonto={aoEscolherPontoNoMapa}
                localizacaoUsuario={localizacaoUsuario}
                carregandoEndereco={carregandoMapa}
                candidatos={candidatos}
                candidatoSelecionadoId={idOrigem}
                aoSelecionarCandidato={selecionarCandidato}
                aoMudarCentro={setCentro}
                pontoArrastavel={!origemOsm}
              />
            </div>

            <div className="cadastrar-rede-endereco-box" ref={caixaEnderecoRef}>
              <label className="cadastrar-rede-campo">
                <span className="cadastrar-rede-rotulo">
                  Endereço <em>*</em>
                  {buscandoSugestoes && (
                    <small className="cadastrar-rede-status-busca">
                      procurando no mapa...
                    </small>
                  )}
                </span>
                <div className="cadastrar-rede-input-icone">
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M12 22s8-6.2 8-13a8 8 0 1 0-16 0c0 6.8 8 13 8 13Z" />
                    <circle cx="12" cy="9" r="2.6" fill="#faf9f2" />
                  </svg>
                  <input
                    type="text"
                    placeholder="Rua, número, bairro..."
                    value={endereco}
                    onChange={(e) => definirEndereco(e.target.value)}
                    required
                  />
                </div>
              </label>

              {sugestoes.length > 0 && (
                <ul className="cadastrar-rede-sugestoes" role="listbox">
                  {sugestoes.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => aoSelecionarSugestao(item)}
                      >
                        <strong>{item.rotulo}</strong>
                        {item.detalhe && <span>{item.detalhe}</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <label className="cadastrar-rede-campo cadastrar-rede-campo-cep">
              <span className="cadastrar-rede-rotulo">
                Cep {origemOsm ? <small>(se disponível)</small> : <em>*</em>}
              </span>
              <input
                type="text"
                inputMode="numeric"
                placeholder="00000-000"
                value={cep}
                onChange={(e) => aoAlterarCep(e.target.value)}
                required={!origemOsm}
              />
            </label>
          </section>
        </div>

        <section className="cadastrar-rede-card">
          <h2 className="cadastrar-rede-card-titulo">Fotos da rede de apoio</h2>
          {origemOsm ? (
            <>
              {fotoArquivo ? (
                <p>
                  Foto vinculada no Wikimedia Commons. A API consultará a
                  licença e os créditos ao salvar.{" "}
                  <a
                    href={`https://commons.wikimedia.org/wiki/${encodeURIComponent(fotoArquivo.replace(/ /g, "_"))}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Conferir arquivo
                  </a>
                  .
                </p>
              ) : redeEdicao?.foto_commons ? (
                <p>
                  <a
                    href={redeEdicao.foto_commons.pagina}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Foto: {redeEdicao.foto_commons.autor} ·{" "}
                    {redeEdicao.foto_commons.licenca}
                  </a>
                </p>
              ) : (
                <p>
                  O Geoapify não informou uma foto. Ao cadastrar, a API
                  verificará o registro original do OpenStreetMap; se não houver
                  arquivo compatível, será utilizada a imagem padrão.
                </p>
              )}
            </>
          ) : midiasHabilitadas ? (
            <>
              <label className="cadastrar-rede-campo">
                Foto de perfil
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={(e) => setThumb(e.target.files?.[0] || null)}
                />
              </label>
              {redeEdicao?.foto_thumb_url && (
                <img
                  src={redeEdicao.foto_thumb_url}
                  alt="Foto atual"
                  style={{ maxWidth: 100 }}
                />
              )}
              <label className="cadastrar-rede-campo">
                Banner
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={(e) => setBanner(e.target.files?.[0] || null)}
                />
              </label>
              {redeEdicao?.banner_url && (
                <img
                  src={redeEdicao.banner_url}
                  alt="Banner atual"
                  style={{ maxWidth: 180 }}
                />
              )}
            </>
          ) : (
            <p>
              Uma ilustração da categoria será exibida quando não houver
              fotografia cadastrada.
            </p>
          )}
        </section>
        <footer className="cadastrar-rede-rodape">
          <div className="cadastrar-rede-rodape-esquerda">
            {erro && (
              <p className="cadastrar-rede-erro" role="alert">
                {erro}
              </p>
            )}
            {modoEdicao && (
              <button
                type="button"
                className="cadastrar-rede-btn-excluir"
                onClick={excluir}
              >
                Excluir rede
              </button>
            )}
          </div>

          <div className="cadastrar-rede-rodape-acoes">
            <button
              type="button"
              className="cadastrar-rede-btn-cancelar"
              onClick={voltarParaRedes}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={salvando}
              className="cadastrar-rede-btn-salvar"
            >
              Salvar
            </button>
          </div>
        </footer>
      </form>
    </main>
  );
}

export default CadastrarRedeApoio;
