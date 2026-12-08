-- City Explorer, baza city_explorer
-- Tabelele destinatii si jurnal sunt create la laboratorul 5 si nu se ating aici.

-- ===== Laboratorul 6: conturile =====
-- Se ruleaza o singura data pe conexiunea city_explorer (DataGrip sau consola MariaDB).
-- UNIQUE pe email opreste doua conturi cu aceeasi adresa (eroarea ER_DUP_ENTRY -> 409).
-- Coloana se numeste parola_hash pentru ca nu contine niciodata parola, ci hash-ul bcrypt (60 de caractere).

DROP TABLE IF EXISTS utilizatori;

CREATE TABLE utilizatori (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(150) NOT NULL UNIQUE,
  parola_hash VARCHAR(255) NOT NULL,
  creat_la DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
