import "./BarraSegmentada.css";

function BarraSegmentada({ segmentos, className = "" }) {
  const larguras = segmentos.map(
    (segmento) => segmento.largura ?? segmento.valor,
  );
  const total = larguras.reduce((soma, largura) => soma + largura, 0) || 1;
  let acumulado = 0;

  return (
    <div className={"bloom-barra-segmentada " + className}>
      <div
        className="bloom-barra-segmentada-trilho"
        role="img"
        aria-label="Distribuição"
      >
        {segmentos.map((segmento, indice) => {
          const largura = larguras[indice];
          if (!largura || largura <= 0) return null;

          const inicio = (acumulado / total) * 100;
          const parte = (largura / total) * 100;
          acumulado += largura;
          const temProximoVisivel = larguras
            .slice(indice + 1)
            .some((v) => v > 0);

          return (
            <span
              key={segmento.rotulo}
              className="bloom-barra-segmentada-parte"
              style={{
                left: `${inicio}%`,
                width: temProximoVisivel
                  ? `calc(${parte}% + var(--barra-arredondamento) * var(--un))`
                  : `${parte}%`,
                background: segmento.cor,
                zIndex: segmentos.length - indice,
              }}
            />
          );
        })}
      </div>

      <ul className="bloom-barra-segmentada-legenda">
        {segmentos.map((segmento) => (
          <li key={segmento.rotulo}>
            <strong>{segmento.valor}%</strong>
            <span>
              <i style={{ background: segmento.cor }} />
              {segmento.rotulo}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default BarraSegmentada;
