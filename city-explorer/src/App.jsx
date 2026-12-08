import { useEffect, useState } from 'react';
import {
  getDestinatii,
  getStatistici,
  postDestinatie,
  patchVizitat,
  stergeDestinatie,
} from './api/destinatii.js';
import { citesteSesiune, scrieSesiune, stergeSesiune } from './sesiune.js';
import ListaDestinatii from './components/ListaDestinatii.jsx';
import FormularDestinatie from './components/FormularDestinatie.jsx';
import Rezumat from './components/Rezumat.jsx';
import Cautare from './components/Cautare.jsx';
import PanouStatistici from './components/PanouStatistici.jsx';
import PaginaAutentificare from './components/PaginaAutentificare.jsx';
import BaraCont from './components/BaraCont.jsx';
import './App.css';

// Transformă eroarea unei operații de scriere într-un rând de text pentru pagină.
// 401 vine din cereToken: token lipsă, expirat, modificat sau o sesiune scrisă de mână.
function explica(error) {
  if (error.status === 401) {
    return 'Serverul a refuzat operația: sesiunea nu este valabilă.';
  }

  return `Operația nu a reușit: ${error.message}`;
}

export default function App() {
  // Forma cu funcție: sesiunea se citește din localStorage o singură dată, la pornire,
  // deci supraviețuiește reîncărcării paginii
  const [sesiune, setSesiune] = useState(citesteSesiune);

  const [destinatii, setDestinatii] = useState([]);
  const [statistici, setStatistici] = useState({ total: 0, nevizitate: 0, zile: 0 });
  const [incarcare, setIncarcare] = useState(true);
  // Eroarea de încărcare a listei: dacă există, pagina nu se desenează
  const [eroare, setEroare] = useState(null);
  // Eroarea unei operații (adăugare, marcare, ștergere): apare ca un rând, pagina rămâne
  const [eroareActiune, setEroareActiune] = useState(null);

  const [cautare, setCautare] = useState('');
  const [seTrimite, setSeTrimite] = useState(false);

  async function reincarcaDate() {
    const [lista, stats] = await Promise.all([getDestinatii(), getStatistici()]);
    setDestinatii(lista);
    setStatistici(stats);
  }

  useEffect(() => {
    async function incarca() {
      try {
        await reincarcaDate();
      } catch (err) {
        setEroare(err.message);
      } finally {
        setIncarcare(false);
      }
    }
    incarca();
  }, []);

  // ===== Sesiunea =====

  function pornesteSesiune(noua) {
    scrieSesiune(noua);
    setSesiune(noua);
    setEroareActiune(null);
  }

  function handleIntrare(token, email) {
    pornesteSesiune({ rol: 'utilizator', email, token });
  }

  function handleVizitator() {
    pornesteSesiune({ rol: 'vizitator' });
  }

  // Șterge doar sesiunea din browser; serverul nu află nimic, tokenul rămâne valabil până la exp
  function handleIesire() {
    stergeSesiune();
    setSesiune(null);
    setEroareActiune(null);
  }

  // ===== Operațiile de scriere (cer token) =====

  async function handleToggle(id) {
    const dest = destinatii.find((d) => d.id === id);
    if (!dest) return;
    setEroareActiune(null);
    try {
      await patchVizitat(id, !dest.vizitat, sesiune.token);
      await reincarcaDate();
    } catch (err) {
      setEroareActiune(explica(err));
    }
  }

  async function handleAdd(nouaDestinatie) {
    setSeTrimite(true);
    setEroareActiune(null);
    try {
      await postDestinatie(nouaDestinatie, sesiune.token);
      await reincarcaDate();
      return true;
    } catch (err) {
      setEroareActiune(explica(err));
      return false;
    } finally {
      setSeTrimite(false);
    }
  }

  async function handleSterge(id) {
    setEroareActiune(null);
    try {
      await stergeDestinatie(id, sesiune.token);
    } catch (err) {
      setEroareActiune(explica(err));
      return;
    }

    // Serverul a confirmat (204): cardul iese din listă, iar rezumatul se recitește
    setDestinatii((curente) => curente.filter((d) => d.id !== id));
    try {
      setStatistici(await getStatistici());
    } catch (err) {
      setEroareActiune(`Destinația a fost ștearsă, dar rezumatul nu s-a actualizat: ${err.message}`);
    }
  }

  // Întoarcerile devreme stau după toate hook-urile (useState, useEffect),
  // altfel React oprește aplicația cu „Rendered fewer hooks than expected”
  if (!sesiune) {
    return <PaginaAutentificare onIntrare={handleIntrare} onVizitator={handleVizitator} />;
  }

  if (incarcare) return <p className="stare">Se încarcă destinațiile...</p>;
  if (eroare) return <p className="stare eroare">A apărut o eroare: {eroare}</p>;

  // Se calculează la fiecare randare, ca butoanele să apară imediat după intrarea în cont.
  // Doar ascunde ce nu are rost să fie arătat; serverul decide ce are voie să se întâmple.
  const autentificat = sesiune.rol === 'utilizator';

  const textCautare = cautare.trim().toLowerCase();
  const afisate = destinatii.filter(
    (d) =>
      d.oras.toLowerCase().includes(textCautare) ||
      d.tara.toLowerCase().includes(textCautare)
  );

  return (
    <main>
      <h1>City Explorer</h1>
      <BaraCont sesiune={sesiune} onIesire={handleIesire} />

      <PanouStatistici />
      <Rezumat
        total={statistici.total}
        nevizitate={statistici.nevizitate}
        zile={statistici.zile}
      />

      {eroareActiune && <p className="stare eroare">{eroareActiune}</p>}

      {autentificat ? (
        <FormularDestinatie onAdd={handleAdd} seTrimite={seTrimite} />
      ) : (
        <p className="doar-citire">
          Formularul de adăugare lipsește pentru că ești vizitator. Intră în cont ca să poți
          adăuga, marca sau șterge destinații.
        </p>
      )}
      <Cautare valoare={cautare} onChange={setCautare} />

      {destinatii.length === 0 ? (
        <p className="gol">
          Nu există nicio destinație.{autentificat && ' Adaugă prima din formular.'}
        </p>
      ) : afisate.length === 0 ? (
        <p className="gol">Niciun rezultat pentru „{cautare}”.</p>
      ) : (
        <ListaDestinatii
          destinatii={afisate}
          onToggle={handleToggle}
          onSterge={handleSterge}
          autentificat={autentificat}
        />
      )}
    </main>
  );
}
