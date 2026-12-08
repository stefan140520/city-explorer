const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

// Trimite email si parola la o ruta de autentificare si intoarce obiectul primit.
// La esec arunca o eroare cu mesajul venit de la server, ca el sa apara sub formular.
async function trimite(cale, email, parola) {
  const response = await fetch(`${API_URL}/auth/${cale}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, parola }),
  })

  // Corpul se citeste inainte de verificarea lui ok: mesajul de eroare se afla chiar in el
  const corp = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(corp.eroare || `Serverul a răspuns cu ${response.status}`)
  }

  return corp
}

// POST /api/auth/inregistrare -> { id, email }
export function inregistrare(email, parola) {
  return trimite('inregistrare', email, parola)
}

// POST /api/auth/autentificare -> { token, email }
export function autentificare(email, parola) {
  return trimite('autentificare', email, parola)
}
