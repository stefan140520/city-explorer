const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

// Aruncă o eroare cu mesajul de la server și păstrează codul HTTP în error.status,
// ca App.jsx să poată deosebi un refuz (401) de o eroare de validare (400).
async function aruncaEroareServer(response) {
  const body = await response.json().catch(() => ({}));
  const error = new Error(
    body.eroare || body.error || `Serverul a răspuns cu ${response.status}`
  );
  error.status = response.status;
  throw error;
}

// Antetele pentru rutele care cer cont
function anteteCuToken(token) {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

// Publică: fără token
export async function getDestinatii() {
  const response = await fetch(`${API_URL}/destinatii`);
  if (!response.ok) await aruncaEroareServer(response);
  return response.json();
}

// Publică: fără token
export async function getStatistici() {
  const response = await fetch(`${API_URL}/statistici`);
  if (!response.ok) await aruncaEroareServer(response);
  return response.json();
}

export async function postDestinatie(destinatie, token) {
  const response = await fetch(`${API_URL}/destinatii`, {
    method: "POST",
    headers: anteteCuToken(token),
    body: JSON.stringify(destinatie),
  });
  if (!response.ok) await aruncaEroareServer(response);
  return response.json();
}

export async function patchVizitat(id, vizitat, token) {
  const response = await fetch(`${API_URL}/destinatii/${id}`, {
    method: "PATCH",
    headers: anteteCuToken(token),
    body: JSON.stringify({ vizitat }),
  });
  if (!response.ok) await aruncaEroareServer(response);
  return response.json();
}

// 204 nu are corp, deci funcția nu întoarce nimic
export async function stergeDestinatie(id, token) {
  const response = await fetch(`${API_URL}/destinatii/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) await aruncaEroareServer(response);
}
