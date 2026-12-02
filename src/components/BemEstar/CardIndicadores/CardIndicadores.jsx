import "./CardIndicadores.css";
import LinhaDeIndicador from "./LinhaDeIndicador/LinhaDeIndicador.jsx";
import Painel from "../Painel/Painel.jsx";
import { iconesBemEstar } from "../../../js/Rotas_BEM_ESTAR/iconesBemEstar.js";

function CardIndicadores({ indicadores = [] }) {
  return (
    <Painel
      className="panorama-painel-indicadores"
      titulo="Indicadores de bem estar"
      icone={<img src={iconesBemEstar.estatisticas} alt="" />}
    >
      <div className="panorama-indicadores-lista">
        {!indicadores.length ? (
          <div className="panorama-indicadores-vazio" role="status">
            <div
              className="panorama-indicadores-vazio-icone"
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="M5 19V13M10 19V9M15 19V11M20 19V6"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <p className="panorama-indicadores-vazio-titulo">
              Sem indicadores disponíveis
            </p>
            <p className="panorama-indicadores-vazio-texto">
              Os indicadores serão calculados automaticamente a partir das
              avaliações registradas.
            </p>
          </div>
        ) : (
          indicadores.map((indicador) => (
            <LinhaDeIndicador
              key={indicador.id}
              icone={indicador.icone}
              titulo={indicador.titulo}
              descricao={indicador.descricao}
              valor={indicador.valor}
              variacao={indicador.variacao}
              sentido={indicador.sentido}
              tom={indicador.tom}
            />
          ))
        )}
      </div>
    </Painel>
  );
}

export default CardIndicadores;
