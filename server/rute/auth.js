import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import pool from '../db.js'

const router = Router()

// Costul bcrypt: 2^10 treceri. Se scrie in hash, deci poate fi ridicat oricand pentru conturile noi.
const COST = 10

// Hash al unei parole pe care nu o are nimeni. Cand emailul nu exista, compare ruleaza pe el,
// ca raspunsul sa dureze cat la o parola gresita si durata sa nu spuna cine are cont.
const HASH_FALS = bcrypt.hashSync('nu-exista-niciun-cont-cu-parola-asta', COST)

const MESAJ_ESEC = 'Email sau parolă greșite.'

// POST /api/auth/inregistrare
router.post('/inregistrare', async (req, res) => {
  const { email, parola } = req.body ?? {}
  const emailCurat = typeof email === 'string' ? email.trim().toLowerCase() : ''

  if (!emailCurat.includes('@')) {
    return res.status(400).json({ eroare: 'Emailul lipsește sau nu conține @.' })
  }

  if (typeof parola !== 'string' || parola.length < 8) {
    return res.status(400).json({ eroare: 'Parola trebuie să aibă cel puțin 8 caractere.' })
  }

  // In baza ajunge doar hash-ul; parola nu se pastreaza nicaieri
  const parolaHash = await bcrypt.hash(parola, COST)

  try {
    const [rezultat] = await pool.query(
      'INSERT INTO utilizatori (email, parola_hash) VALUES (?, ?)',
      [emailCurat, parolaHash],
    )

    // Fara hash si fara parola in raspuns
    res.status(201).json({ id: String(rezultat.insertId), email: emailCurat })
  } catch (error) {
    // Constrangerea UNIQUE pe email: al doilea cont cu aceeasi adresa
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ eroare: 'Există deja un cont cu acest email.' })
    }

    // Orice alta eroare merge mai departe; Express 5 o transforma in 500
    throw error
  }
})

// POST /api/auth/autentificare
router.post('/autentificare', async (req, res) => {
  const { email, parola } = req.body ?? {}
  const emailCurat = typeof email === 'string' ? email.trim().toLowerCase() : ''
  const parolaPrimita = typeof parola === 'string' ? parola : ''

  const [randuri] = await pool.query(
    'SELECT id, email, parola_hash FROM utilizatori WHERE email = ?',
    [emailCurat],
  )
  const utilizator = randuri[0]

  // compare ruleaza in ambele situatii, deci email inexistent si parola gresita
  // dau acelasi raspuns, in aproximativ acelasi timp
  const corecta = await bcrypt.compare(parolaPrimita, utilizator?.parola_hash ?? HASH_FALS)

  if (!utilizator || !corecta) {
    return res.status(401).json({ eroare: MESAJ_ESEC })
  }

  // In token nu se pune nimic secret: continutul se citeste fara cheie
  const token = jwt.sign(
    { sub: String(utilizator.id), email: utilizator.email },
    process.env.JWT_SECRET,
    { expiresIn: '2h' },
  )

  res.json({ token, email: utilizator.email })
})

export default router
