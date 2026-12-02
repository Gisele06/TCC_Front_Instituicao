import "./CardDistribuicao.css";
import BarraSegmentada from "./BarraSegmentada/BarraSegmentada.jsx";
import Painel from "../Painel/Painel.jsx";
import { iconesBemEstar } from "../../../js/Rotas_BEM_ESTAR/iconesBemEstar.js";

function CardDistribuicao({ distribuicao = [] }) {
  const temDados = distribuicao.some(
    (item) => Number(item.largura ?? item.valor ?? 0) > 0,
  );

  return (
    <Painel
      className="panorama-painel-distribuicao"
      titulo="Distribuição de bem-estar"
      icone={<img src={iconesBemEstar.graficoDePizza} alt="" />}
    >
      {temDados ? (
        <BarraSegmentada segmentos={distribuicao} />
      ) : (
        <div className="panorama-distribuicao-vazio" role="status">
          <div
            className="panorama-distribuicao-trilho-vazio"
            aria-hidden="true"
          />
          <p>Sem dados de distribuição para exibir.</p>
        </div>
      )}
    </Painel>
  );
}

export default CardDistribuicao;
