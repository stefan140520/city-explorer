import jwt from 'jsonwebtoken'

// Middleware pus inaintea rutelor care modifica date.
// Fara antet "Authorization: Bearer <token>" sau cu un token invalid, ruta nu se mai executa.
export function cereToken(req, res, next) {
  const antet = req.headers.authorization ?? ''

  if (!antet.startsWith('Bearer ')) {
    return res.status(401).json({ eroare: 'Lipsește tokenul.' })
  }

  try {
    // verify nu intoarce false: arunca o eroare la semnatura gresita, token modificat sau expirat.
    // algorithms fixeaza algoritmul, ca un token cu alt "alg" in antet sa fie respins.
    req.utilizator = jwt.verify(antet.slice(7), process.env.JWT_SECRET, { algorithms: ['HS256'] })
  } catch {
    return res.status(401).json({ eroare: 'Token invalid sau expirat.' })
  }

  next()
}
