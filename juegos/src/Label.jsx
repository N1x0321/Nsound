/** Texto con la bandera de Colombia dibujada: Windows no trae banderas y escribiría «co». */
export default function Label({ text }) {
  const [before, after] = text.split('🇨🇴');
  return after === undefined ? text : <>{before}<i className="flag" role="img" aria-label="Colombia" />{after}</>;
}
