CREATE TABLE uso (
  dia TEXT NOT NULL,        -- fecha argentina, AAAA-MM-DD
  sitio TEXT NOT NULL,      -- dirección desde la que se jugó
  evento TEXT NOT NULL,     -- nueva, visita, inicio o final
  cantidad INTEGER NOT NULL,
  PRIMARY KEY (dia, sitio, evento)
) WITHOUT ROWID;
