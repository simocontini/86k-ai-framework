-- The first versioned migration defines tenant-local note IDs (DB-1, DB-7).
CREATE TABLE notes (
  tenant_id text NOT NULL CHECK (tenant_id <> ''),
  id        text NOT NULL CHECK (id <> ''),
  -- Match the whitespace and line terminators stripped by JavaScript's trim (DB-5).
  title     text NOT NULL CHECK (btrim(
    title,
    U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF'
  ) <> ''),
  PRIMARY KEY (tenant_id, id)
);
