import { useState } from 'react';

export default function FormularDestinatie({ onAdd, seTrimite }) {
  const [valori, setValori] = useState({ oras: '', tara: '', zile: '' });
  const [erori, setErori] = useState({});

  function handleChange(e) {
    const { name, value } = e.target;
    setValori((curent) => ({ ...curent, [name]: value }));
  }

  function valideaza(v) {
    const err = {};
    if (v.oras.trim().length < 2) err.oras = 'Orașul are cel puțin două caractere.';
    if (v.tara.trim() === '') err.tara = 'Țara este obligatorie.';
    const numarZile = Number(v.zile);
    if (v.zile === '' || Number.isNaN(numarZile) || numarZile < 1 || numarZile > 30) {
      err.zile = 'Numărul de zile este între 1 și 30.';
    }
    return err;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validareErori = valideaza(valori);

    if (Object.keys(validareErori).length > 0) {
      setErori(validareErori);
      return;
    }

    const succes = await onAdd({
      oras: valori.oras.trim(),
      tara: valori.tara.trim(),
      zile: Number(valori.zile),
      vizitat: false,
    });

    if (succes) {
      setValori({ oras: '', tara: '', zile: '' });
      setErori({});
    }
  }

  return (
    <form className="formular" onSubmit={handleSubmit} noValidate>
      <div className="camp">
        <input
          name="oras"
          placeholder="Oraș"
          value={valori.oras}
          onChange={handleChange}
          className={erori.oras ? 'invalid' : ''}
        />
        {erori.oras && <p className="eroare-camp">{erori.oras}</p>}
      </div>
      <div className="camp">
        <input
          name="tara"
          placeholder="Țară"
          value={valori.tara}
          onChange={handleChange}
          className={erori.tara ? 'invalid' : ''}
        />
        {erori.tara && <p className="eroare-camp">{erori.tara}</p>}
      </div>
      <div className="camp">
        <input
          type="number"
          name="zile"
          placeholder="Zile"
          value={valori.zile}
          onChange={handleChange}
          className={erori.zile ? 'invalid' : ''}
        />
        {erori.zile && <p className="eroare-camp">{erori.zile}</p>}
      </div>
      <button type="submit" disabled={seTrimite}>
        {seTrimite ? 'Se trimite...' : 'Adaugă'}
      </button>
    </form>
  );
}